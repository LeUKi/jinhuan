import {Hono} from 'hono'
import {getCookie} from 'hono/cookie'
import type {Ctx} from '../types'
import {needUser} from '../services/auth'
import {boundedJson,fail,sameOrigin} from '../lib/http'
import {sha256} from '../lib/crypto'
import {now} from '../lib/time'
import {pushConfigured,validPushEndpoint,validPushKey} from '../services/web-push'

export const webPush=new Hono<Ctx>()
webPush.use('/api/push/*',async(c,next)=>{needUser(c);c.header('cache-control','no-store');await next()})
webPush.get('/api/push/config',async c=>c.json({available:pushConfigured(c.env),public_key:pushConfigured(c.env)?c.env.PUSH_VAPID_PUBLIC_KEY:null}))
webPush.post('/api/push/subscription',async c=>{
 sameOrigin(c);const user=needUser(c),body=await boundedJson(c,4096)
 if(!pushConfigured(c.env))fail(503,'设备通知尚未配置')
 const keys=body.keys as Record<string,unknown>|undefined
 if(!validPushEndpoint(c.env,body.endpoint)||!keys||!validPushKey(keys.p256dh,65)||!validPushKey(keys.auth,16))return fail(400,'设备订阅无效或推送平台暂不支持')
 const id=await sha256(body.endpoint),sid=await sha256(getCookie(c,'sid')??''),t=now()
 // 后台轮换只能更新这个会话原先启用的订阅，并保留它的推送范围和节流状态。
 if ('old_endpoint' in body) {
  if(!validPushEndpoint(c.env,body.old_endpoint))return fail(400,'原设备订阅无效')
  const updated=await c.env.DB.prepare(`UPDATE OR IGNORE web_push_subscriptions
   SET id=?1,endpoint=?2,p256dh=?3,auth=?4,failures=0,updated_at=?5
   WHERE id=?6 AND user_id=?7 AND session_id=?8 AND enabled=1
   AND EXISTS(SELECT 1 FROM sessions WHERE id=?8 AND user_id=?7 AND expires_at>?5) RETURNING id`)
   .bind(id,body.endpoint,keys.p256dh,keys.auth,t,await sha256(body.old_endpoint),user.id,sid).first()
  if(!updated)return fail(409,'设备订阅已失效，请在当前账号中重新开启通知')
  return c.json({ok:true})
 }
 const scope=body.scope===0||body.scope===1?body.scope:null
 const [,row]=await c.env.DB.batch([
  c.env.DB.prepare(`INSERT INTO web_push_subscriptions(id,user_id,session_id,endpoint,p256dh,auth,next_check_at,last_message_id,updated_at,scope)
 SELECT ?1,?2,?3,?4,?5,?6,?7,0,?7,COALESCE(?8,0)
 WHERE EXISTS(SELECT 1 FROM sessions WHERE id=?3 AND user_id=?2 AND expires_at>?7)
 AND ((SELECT COUNT(*) FROM web_push_subscriptions WHERE user_id=?2)<10 OR EXISTS(SELECT 1 FROM web_push_subscriptions WHERE id=?1 AND user_id=?2))
 ON CONFLICT(id) DO UPDATE SET user_id=excluded.user_id,session_id=excluded.session_id,endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth=excluded.auth,enabled=1,failures=0,updated_at=excluded.updated_at,
 scope=CASE WHEN ?8 IS NOT NULL THEN ?8 WHEN web_push_subscriptions.user_id=excluded.user_id THEN web_push_subscriptions.scope ELSE 0 END,
 pushed_at=CASE WHEN web_push_subscriptions.user_id=excluded.user_id THEN web_push_subscriptions.pushed_at ELSE 0 END,pending_at=NULL`)
  .bind(id,user.id,sid,body.endpoint,keys.p256dh,keys.auth,t,scope),
  c.env.DB.prepare('SELECT id FROM web_push_subscriptions WHERE id=? AND user_id=? AND session_id=?').bind(id,user.id,sid),
 ])
 if(!row.results.length)fail(409,'设备数量已达上限或登录已过期，请在账号安全中清理旧会话后重试')
 return c.json({ok:true})
})
// 设备推送范围：0 全部（含「所有消息」的群的普通消息），1 只推和我有关的（@我、回复我、私信）。
webPush.put('/api/push/scope',async c=>{
 sameOrigin(c);const user=needUser(c),body=await boundedJson(c,4096)
 if(!validPushEndpoint(c.env,body.endpoint)||(body.scope!==0&&body.scope!==1))return fail(400,'设置无效')
 const row=await c.env.DB.prepare('UPDATE web_push_subscriptions SET scope=?4,pending_at=NULL WHERE id=?1 AND user_id=?2 AND session_id=?3 RETURNING scope')
  .bind(await sha256(body.endpoint),user.id,await sha256(getCookie(c,'sid')??''),body.scope).first<{scope:number}>()
 if(!row)fail(404,'此设备尚未开启通知')
 return c.json({ok:true,scope:row!.scope})
})
webPush.post('/api/push/status',async c=>{
 sameOrigin(c);const user=needUser(c),body=await boundedJson(c,4096)
 if(!validPushEndpoint(c.env,body.endpoint))return fail(400,'设备订阅无效')
 const id=await sha256(body.endpoint),sid=await sha256(getCookie(c,'sid')??'')
 const row=await c.env.DB.prepare('SELECT enabled,failures,scope FROM web_push_subscriptions WHERE id=? AND user_id=? AND session_id=?').bind(id,user.id,sid).first<{enabled:number;failures:number;scope:number}>()
 return c.json({enabled:!!row?.enabled,failed:!!row?.failures,scope:row?.scope??0,binding:row?.enabled?await sha256(sid+id):null})
})
webPush.delete('/api/push/subscription',async c=>{
 sameOrigin(c);const user=needUser(c),body=await boundedJson(c,4096)
 if(!validPushEndpoint(c.env,body.endpoint))return fail(400,'设备订阅无效')
 await c.env.DB.prepare('DELETE FROM web_push_subscriptions WHERE id=? AND user_id=? AND session_id=?').bind(await sha256(body.endpoint),user.id,await sha256(getCookie(c,'sid')??'')).run()
 return c.json({ok:true})
})
