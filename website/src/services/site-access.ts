import { getCookie } from 'hono/cookie'
import type { MiddlewareHandler } from 'hono'
import type { C, Ctx } from '../types'
import { sha256 } from '../lib/crypto'
import { now } from '../lib/time'
import { findSessionUser } from './auth'
import { isChatBotProtocol } from './chat-bot-protocol'

const publicAssets=/^\/(?:assets\/app-[\w-]+\.(?:js|css)|logo\.svg|favicon\.svg|sw\.js)$/
const authPages=new Set(['/login','/register','/reset','/i','/auth/email/verify','/account-password.html'])
const authApi=new Set([
  '/api/auth/config','/api/auth/login','/api/auth/password-login','/api/auth/register',
  '/api/auth/token/check','/api/auth/email/verify','/api/auth/reset/request','/api/auth/reset/confirm',
  '/api/auth/google/pending','/api/auth/google/complete',
  '/auth/login','/auth/callback','/auth/google/start','/auth/google/callback','/auth/github/start','/auth/github/callback',
  '/auth/logout','/auth/dev',
  '/oauth/authorize','/oauth/token','/oauth/userinfo','/oauth/revoke','/oauth/jwks.json',
  '/.well-known/openid-configuration','/.well-known/oauth-authorization-server',
  '/hb/balance','/hb/transfer','/hb/query',
])
const invitePage=/^\/i\/[A-HJ-NP-Z2-9]{8}$/i
const inviteCheck=/^\/api\/invites\/[A-HJ-NP-Z2-9]{8}$/i
const externalMiniApp=/^\/api\/miniapp\/(?:read|write|production|sandbox|gallery|bottles)(?:\/|$)/
const noCache={'cache-control':'private, no-store','cdn-cache-control':'no-store'}
export const siteUnavailable=(c:C)=>c.html(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>503 Service Temporarily Unavailable</title></head>
<body><center><h1>503 Service Temporarily Unavailable</h1></center><hr><center>nginx</center></body></html>`,503,{...noCache,'x-robots-tag':'noindex, nofollow'})
function keepPrivate(c:Parameters<MiddlewareHandler<Ctx>>[0]) {
  if(c.res.status===101) return
  const res=new Response(c.res.body,c.res)
  for(const [name,value] of Object.entries(noCache)) res.headers.set(name,value)
  c.res=res
}

export const siteAccess:MiddlewareHandler<Ctx>=async(c,next)=>{
  const path=c.req.path,read=c.req.method==='GET'||c.req.method==='HEAD'
  c.set('user',null)
  if(path==='/'&&read) return siteUnavailable(c)
  if(read&&publicAssets.test(path)) return next()
  const sid=getCookie(c,'sid')
  if(sid){
    const sessionId=await sha256(sid)
    const u=await findSessionUser(c.env.DB,sessionId)
    if(u){
      c.set('user',u)
      c.set('sessionId',sessionId)
      const time=now(), updates=[]
      if(time-(u.last_seen??0)>120) updates.push(c.env.DB.prepare('UPDATE users SET last_seen=? WHERE id=?').bind(time,u.id))
      if(time-u.session_seen_at>120) updates.push(c.env.DB.prepare('UPDATE sessions SET seen_at=? WHERE id=?').bind(time,sessionId))
      if(updates.length) c.executionCtx.waitUntil(c.env.DB.batch(updates).catch(()=>{}))
      if(path==='/api/internal/session-check') return c.body(null,204,noCache)
      await next()
      keepPrivate(c)
      return
    }
  }
  if(path==='/api/me'&&read) return c.json({user:null},200,noCache)
  if(path==='/api/me/login-password'&&read) return c.json({error:'请先登录'},401,noCache)
  if(authApi.has(path)||read&&(authPages.has(path)||invitePage.test(path)||inviteCheck.test(path))||
    externalMiniApp.test(path)||isChatBotProtocol(c.req.method,path)){
    await next()
    keepPrivate(c)
    return
  }
  if(path==='/api/internal/session-check') return c.body(null,401,noCache)
  if(read&&(!path.startsWith('/api/')||c.req.header('accept')?.includes('text/html'))) return siteUnavailable(c)
  return c.json({error:'服务暂时不可用',code:'site_unavailable'},503,noCache)
}
