import webpush from 'web-push'
import type {Env} from '../env'
import {sha256} from '../lib/crypto'
import {now} from '../lib/time'
import {mainStreamSql} from './chat-bot-space'
import {kindsSql, relevanceKinds, type RelevanceKind} from './chat-relevance'

export function pushConfigured(env:Env){return !!(env.PUSH_VAPID_PUBLIC_KEY&&env.PUSH_VAPID_PRIVATE_KEY)}
// Exact provider hosts only. Never follow a redirect supplied by a subscription.
export function validPushEndpoint(value:unknown):value is string{
 if(typeof value!=='string'||value.length>2048)return false
 try{
  const u=new URL(value)
  return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname.length>1&&
   (u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname==='web.push.apple.com'||/^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname))
 }catch{return false}
}
export function validPushKey(value:unknown,bytes:number):value is string{
 if(typeof value!=='string'||!/^[A-Za-z0-9_-]+={0,2}$/.test(value))return false
 try{const raw=atob(value.replaceAll('-','+').replaceAll('_','/'));return raw.length===bytes&&(bytes!==65||raw.charCodeAt(0)===4)}catch{return false}
}

// ---------- 何时推 ----------
// 「和我有关」（@我、回复我）和私信：正在看那个会话的什么都不做；在站内其他页面的由页面弹应用内横幅；
// 没有正在使用的页面就立即推到设备，同一会话 10 秒内合并成一条。离开页面时补推还没看到、也没推过的。
// 普通群消息（通知等级为「所有消息」的群、设备选了「全部」）：首条立即推，之后每台设备 5 分钟最多一条。
// 推送内容不含消息正文和发送者；每分钟的定时任务只做兜底：进程重启丢掉的合并、离开后的补推、5 分钟冷却后的普通消息。
const RECENT=6*3600 // 补推范围
const SETTLE=15 // 实时路径来不及处理的，定时任务 15 秒后兜底
const GROUP_GAP=300
const MERGE_MS=10_000
const RETRY_DISABLED=6*3600 // 连续失败 3 次停用的设备，6 小时后再试一次

type Device={id:string;user_id:number;session_id:string;endpoint:string;p256dh:string;auth:string;failures:number;scope:number;pushed_at:number;pending_at:number|null}
export type PushPayload={kind:'relevant'|'dm'|'group';body:string;url:string;tag:string;badge:number}

const presenceOf=(env:Env,uid:number)=>env.CHAT_REALTIME?.presence?.of(uid)??null
// 有页面正在使用：不推到设备（看着那个会话的什么都不需要，其他页面由应用内横幅提醒）。
const inUse=(env:Env,uid:number)=>!!presenceOf(env,uid)?.active

const DEVICES=`SELECT p.id,p.user_id,p.session_id,p.endpoint,p.p256dh,p.auth,p.failures,p.scope,p.pushed_at,p.pending_at
 FROM web_push_subscriptions p JOIN sessions s ON s.id=p.session_id AND s.user_id=p.user_id JOIN users u ON u.id=p.user_id
 WHERE p.enabled=1 AND s.expires_at>?2 AND u.disabled=0 AND u.kind='user'`
const devicesOf=async(env:Env,uid:number,t:number)=>(await env.DB.prepare(`${DEVICES} AND p.user_id=?1`).bind(uid,t).all<Device>()).results

async function deliver(env:Env,device:Device,payload:PushPayload,t:number){
 let status=0
 try{
  if(!validPushEndpoint(device.endpoint))status=410
  else{
   const ordinary=payload.kind==='group'
   const details=webpush.generateRequestDetails({endpoint:device.endpoint,keys:{p256dh:device.p256dh,auth:device.auth}},
    JSON.stringify({...payload,binding:await sha256(device.session_id+device.id)}),
    {vapidDetails:{subject:'https://52dmeme.com',publicKey:env.PUSH_VAPID_PUBLIC_KEY!,privateKey:env.PUSH_VAPID_PRIVATE_KEY!},
     TTL:ordinary?GROUP_GAP:RECENT,urgency:ordinary?'normal':'high',contentEncoding:'aes128gcm'})
   const response=await fetch(details.endpoint,{method:details.method,headers:details.headers,body:details.body as BodyInit,redirect:'manual',signal:AbortSignal.timeout(5000)})
   status=response.status
   await response.body?.cancel()
  }
 }catch{status=0} // No endpoint, keys, message or provider response in logs.
 // 重新绑定到其他会话的设备不受旧任务影响。
 const guard='id=?1 AND session_id=?2'
 if(status>=200&&status<300){
  if(device.failures)await env.DB.prepare(`UPDATE web_push_subscriptions SET failures=0 WHERE ${guard}`).bind(device.id,device.session_id).run()
  return true
 }
 // 用户关掉了通知权限、卸载了应用或订阅过期：推送平台返回 404 / 410，删除这台设备。
 if(status===404||status===410)await env.DB.prepare(`DELETE FROM web_push_subscriptions WHERE ${guard}`).bind(device.id,device.session_id).run()
 else await env.DB.prepare(`UPDATE web_push_subscriptions SET failures=failures+1,enabled=CASE WHEN failures+1>=3 THEN 0 ELSE enabled END,next_check_at=?3 WHERE ${guard}`)
  .bind(device.id,device.session_id,t+RETRY_DISABLED).run()
 return false
}
const deliverAll=(env:Env,devices:Device[],payload:PushPayload,t:number)=>Promise.all(devices.map(d=>deliver(env,d,payload,t)))

// 图标角标：没看过的「和我有关」（完全静音的群除外）+ 没静音的私信未读数。页面在线时由页面自己设置。
export async function badgeCount(db:D1Database,uid:number,kinds:RelevanceKind[]){
 const row=await db.prepare(`SELECT
  (SELECT COUNT(*) FROM chat_relevance r INDEXED BY idx_chat_relevance_unseen CROSS JOIN chat_messages x ON x.id=r.message_id
    JOIN chat_members cm ON cm.group_id=r.group_id AND cm.user_id=r.user_id
    WHERE r.user_id=?1 AND r.seen_at IS NULL AND ${kindsSql(kinds)} AND cm.notify_level<2 AND ${mainStreamSql('x')})
  +(SELECT COUNT(*) FROM dm_threads t JOIN dm_messages m INDEXED BY idx_dm_messages_thread ON m.thread_id=t.id AND m.id>t.read_low
    WHERE t.user_low=?1 AND t.mute_low=0 AND t.last_message_id>t.read_low AND m.sender_id<>?1)
  +(SELECT COUNT(*) FROM dm_threads t JOIN dm_messages m INDEXED BY idx_dm_messages_thread ON m.thread_id=t.id AND m.id>t.read_high
    WHERE t.user_high=?1 AND t.mute_high=0 AND t.last_message_id>t.read_high AND m.sender_id<>?1) AS n`).bind(uid).first<{n:number}>()
 return row?.n??0
}

// 同一账号同一会话 10 秒内只推一次，期间来的在窗口结束时合并推出（取那时的状态）。
const merging=new Map<string,{last:number;timer?:ReturnType<typeof setTimeout>}>()
function merged(key:string,run:()=>Promise<unknown>){
 const t=Date.now(),entry=merging.get(key)
 if(entry?.timer)return Promise.resolve()
 if(entry&&t-entry.last<MERGE_MS){
  entry.timer=setTimeout(()=>{entry.timer=undefined;entry.last=Date.now();run().catch(()=>console.error('web_push_merge_failed'))},entry.last+MERGE_MS-t)
  return Promise.resolve()
 }
 if(merging.size>2000)for(const [k,v] of merging)if(!v.timer&&t-v.last>=MERGE_MS)merging.delete(k)
 merging.set(key,{last:t})
 return run()
}

// 定时任务里逐个处理会被慢的推送平台拖住，限制并发。
async function pool<T>(items:T[],size:number,run:(item:T)=>Promise<unknown>){
 let next=0
 await Promise.all(Array.from({length:Math.min(size,items.length)},async()=>{while(next<items.length)await run(items[next++]).catch(()=>console.error('web_push_task_failed'))}))
}

const userKinds=async(db:D1Database,uid:number)=>relevanceKinds(await db.prepare('SELECT notif_prefs FROM users WHERE id=?').bind(uid).first<{notif_prefs:string|null}>()??{})

// 认领这个群里还没看过、也没推过的「和我有关」，符合条件的合并成一条推出去。认领即记为推过，没有设备的也不再重复检查。
async function pushRelevantGroup(env:Env,uid:number,gid:number){
 const t=now()
 const claimed=(await env.DB.prepare(`UPDATE chat_relevance SET pushed_at=?3
  WHERE user_id=?1 AND group_id=?2 AND seen_at IS NULL AND pushed_at IS NULL AND created_at>?4 RETURNING message_id,kind`)
  .bind(uid,gid,t,t-RECENT).all<{message_id:number;kind:RelevanceKind}>()).results
 if(!claimed.length)return
 const kinds=await userKinds(env.DB,uid)
 const level=(await env.DB.prepare('SELECT notify_level FROM chat_members WHERE group_id=? AND user_id=?').bind(gid,uid).first<{notify_level:number}>())?.notify_level
 if(level===undefined||level>=2)return
 const wanted=claimed.filter(r=>kinds.includes(r.kind))
 if(!wanted.length)return
 const visible=new Set((await env.DB.prepare(`SELECT x.id FROM chat_messages x WHERE x.id IN (SELECT value FROM json_each(?1)) AND x.deleted=0 AND ${mainStreamSql('x')}`)
  .bind(JSON.stringify(wanted.map(r=>r.message_id))).all<{id:number}>()).results.map(r=>r.id))
 const items=wanted.filter(r=>visible.has(r.message_id)).sort((a,b)=>a.message_id-b.message_id)
 if(!items.length)return
 const devices=await devicesOf(env,uid,t)
 if(!devices.length)return
 const first=items[0]
 await deliverAll(env,devices,{kind:'relevant',tag:'jh-rel-g'+gid,url:`/chat/${gid}?m=${first.message_id}`,badge:await badgeCount(env.DB,uid,kinds),
  body:items.length>1?`群聊里有 ${items.length} 条和你有关的新消息`:first.kind==='at'?'有人在群聊里 @了你':'有人回复了你的群消息'},t)
}

type Thread={id:number;user_low:number;user_high:number;last_message_id:number;sender:number|null}
const side=(thread:Thread,uid:number)=>thread.user_low===uid?'low':'high'

// 私信：认领这个会话里还没推过的未读（推送位置记到最后一条），合并成一条。
async function pushDmThread(env:Env,uid:number,tid:number){
 const t=now()
 const thread=await env.DB.prepare('SELECT id,user_low,user_high FROM dm_threads WHERE id=? AND ? IN (user_low,user_high)').bind(tid,uid).first<Thread>()
 if(!thread)return
 const s=side(thread,uid)
 const claimed=await env.DB.prepare(`UPDATE dm_threads SET push_${s}=last_message_id
  WHERE id=?1 AND push_${s}<last_message_id AND read_${s}<last_message_id AND mute_${s}=0 AND last_at>?3
  RETURNING (SELECT COUNT(*) FROM dm_messages m WHERE m.thread_id=?1 AND m.id>dm_threads.read_${s} AND m.sender_id<>?2) AS n`)
  .bind(tid,uid,t-RECENT).first<{n:number}>()
 if(!claimed?.n)return
 const devices=await devicesOf(env,uid,t)
 if(!devices.length)return
 await deliverAll(env,devices,{kind:'dm',tag:'jh-dm-'+tid,url:'/dm/'+tid,badge:await badgeCount(env.DB,uid,await userKinds(env.DB,uid)),
  body:claimed.n>1?`你有 ${claimed.n} 条新私信`:'你收到一条新私信'},t)
}

// 普通群消息：对设备选了「全部」、这个群是「所有消息」、自己不在线的成员。冷却中的记下 pending_at，冷却结束后由定时任务补一条。
async function pushOrdinary(env:Env,gid:number,mid:number,sender:number,t:number){
 const {results}=await env.DB.prepare(`${DEVICES} AND p.scope=0 AND p.user_id<>?3
  AND EXISTS(SELECT 1 FROM chat_members cm WHERE cm.group_id=?1 AND cm.user_id=p.user_id AND cm.notify_level=0 AND cm.last_read<?4)
  AND NOT EXISTS(SELECT 1 FROM chat_relevance r WHERE r.message_id=?4 AND r.user_id=p.user_id)
  AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=?1 AND b.user_id=p.user_id)`).bind(gid,t,sender,mid).all<Device>()
 const due=results.filter(d=>!inUse(env,d.user_id))
 const now_=due.filter(d=>t-d.pushed_at>=GROUP_GAP),later=due.filter(d=>t-d.pushed_at<GROUP_GAP&&d.pending_at==null)
 if(later.length)await env.DB.prepare('UPDATE web_push_subscriptions SET pending_at=?2 WHERE id IN (SELECT value FROM json_each(?1)) AND pending_at IS NULL')
  .bind(JSON.stringify(later.map(d=>d.id)),t).run()
 if(!now_.length)return
 // 先占住冷却，并发的消息不会再推一次。
 const claimed=new Set((await env.DB.prepare(`UPDATE web_push_subscriptions SET pushed_at=?2,pending_at=NULL WHERE id IN (SELECT value FROM json_each(?1)) AND pushed_at<=?3 RETURNING id`)
  .bind(JSON.stringify(now_.map(d=>d.id)),t,t-GROUP_GAP).all<{id:string}>()).results.map(r=>r.id))
 const badges=new Map<number,number>()
 for(const uid of new Set(now_.filter(d=>claimed.has(d.id)).map(d=>d.user_id)))badges.set(uid,await badgeCount(env.DB,uid,await userKinds(env.DB,uid)))
 await Promise.all(now_.filter(d=>claimed.has(d.id)).map(d=>deliver(env,d,{kind:'group',tag:'jh-group-message',url:'/chat/'+gid,body:'群聊有新消息',badge:badges.get(d.user_id)??0},t)))
}

// 发出一条群消息后调用（不等待）。
export async function pushChatMessage(env:Env,mid:number){
 if(!pushConfigured(env))return
 const t=now()
 const message=await env.DB.prepare(`SELECT x.id,x.group_id,x.user_id,${mainStreamSql('x')} AS main FROM chat_messages x WHERE x.id=? AND x.deleted=0`).bind(mid).first<{id:number;group_id:number;user_id:number;main:number}>()
 if(!message?.main)return
 const {results}=await env.DB.prepare('SELECT user_id FROM chat_relevance WHERE message_id=? AND seen_at IS NULL AND pushed_at IS NULL').bind(mid).all<{user_id:number}>()
 await Promise.all([
  ...results.filter(r=>!inUse(env,r.user_id)).map(r=>merged(`${r.user_id}:g${message.group_id}`,()=>pushRelevantGroup(env,r.user_id,message.group_id))),
  pushOrdinary(env,message.group_id,mid,message.user_id,t),
 ])
}

// 发出一条私信后调用（不等待）。
export async function pushDm(env:Env,tid:number){
 if(!pushConfigured(env))return
 const thread=await env.DB.prepare('SELECT t.id,t.user_low,t.user_high,t.last_message_id,m.sender_id AS sender FROM dm_threads t JOIN dm_messages m ON m.id=t.last_message_id WHERE t.id=?').bind(tid).first<Thread>()
 if(!thread?.sender)return
 const to=thread.sender===thread.user_low?thread.user_high:thread.user_low
 if(inUse(env,to))return
 await merged(`${to}:dm${tid}`,()=>pushDmThread(env,to,tid))
}

// 账号最后一个页面不再使用时（实时连接报告离开或断开）调用：补推期间没看到、也没推过的。
export async function chatPushAway(env:Env,uid:number){
 if(!pushConfigured(env)||inUse(env,uid))return
 const t=now()
 const [groups,threads]=await Promise.all([
  env.DB.prepare(`SELECT DISTINCT group_id FROM chat_relevance INDEXED BY idx_chat_relevance_unseen
   WHERE user_id=?1 AND seen_at IS NULL AND pushed_at IS NULL AND created_at>?2`).bind(uid,t-RECENT).all<{group_id:number}>(),
  env.DB.prepare(`SELECT id FROM dm_threads WHERE last_at>?2 AND (
    (user_low=?1 AND mute_low=0 AND push_low<last_message_id AND read_low<last_message_id)
    OR (user_high=?1 AND mute_high=0 AND push_high<last_message_id AND read_high<last_message_id))
   AND (SELECT sender_id FROM dm_messages WHERE id=last_message_id)<>?1`).bind(uid,t-RECENT).all<{id:number}>(),
 ])
 await Promise.all([
  ...groups.results.map(g=>merged(`${uid}:g${g.group_id}`,()=>pushRelevantGroup(env,uid,g.group_id))),
  ...threads.results.map(x=>merged(`${uid}:dm${x.id}`,()=>pushDmThread(env,uid,x.id))),
 ])
}

// 每分钟的兜底。
export async function runWebPush(env:Env,t:number){
 if(!pushConfigured(env))return {relevant:0,dm:0,group:0}
 const db=env.DB
 // 连续失败停用的设备到点再试；再失败会重新停用。
 await db.prepare('UPDATE web_push_subscriptions SET enabled=1 WHERE enabled=0 AND next_check_at<=?').bind(t).run()
 const [relevant,threads,pending]=await Promise.all([
  db.prepare(`SELECT DISTINCT user_id,group_id FROM chat_relevance INDEXED BY idx_chat_relevance_push
   WHERE seen_at IS NULL AND pushed_at IS NULL AND created_at>?1 AND created_at<=?2 ORDER BY created_at DESC LIMIT 500`).bind(t-RECENT,t-SETTLE).all<{user_id:number;group_id:number}>(),
  db.prepare(`SELECT t.id,t.user_low,t.user_high,t.last_message_id,m.sender_id AS sender FROM dm_threads t INDEXED BY idx_dm_threads_last_at
   JOIN dm_messages m ON m.id=t.last_message_id
   WHERE t.last_at>?1 AND t.last_at<=?2 AND (
    (m.sender_id=t.user_high AND t.mute_low=0 AND t.push_low<t.last_message_id AND t.read_low<t.last_message_id)
    OR (m.sender_id=t.user_low AND t.mute_high=0 AND t.push_high<t.last_message_id AND t.read_high<t.last_message_id)) LIMIT 200`).bind(t-RECENT,t-SETTLE).all<Thread>(),
  db.prepare(`SELECT p.id,p.user_id,p.pending_at FROM web_push_subscriptions p INDEXED BY idx_web_push_pending
   WHERE p.pending_at IS NOT NULL AND p.pushed_at<=? AND p.enabled=1 LIMIT 100`).bind(t-GROUP_GAP).all<{id:string;user_id:number;pending_at:number}>(),
 ])
 const away=(uid:number)=>!inUse(env,uid)
 // 正在使用的账号留到离开时再推（离开时由实时连接直接触发），这里跳过。
 await pool(relevant.results.filter(r=>away(r.user_id)),4,r=>merged(`${r.user_id}:g${r.group_id}`,()=>pushRelevantGroup(env,r.user_id,r.group_id)))
 await pool(threads.results.map(x=>({x,to:x.sender===x.user_low?x.user_high:x.user_low})).filter(({to})=>away(to)),4,({x,to})=>merged(`${to}:dm${x.id}`,()=>pushDmThread(env,to,x.id)))
 // 冷却结束：冷却期间来过、现在仍未读的普通群消息补一条；人在线或已经读完就不推。
 await pool(pending.results,4,async p=>{
  const group=away(p.user_id)?await db.prepare(`SELECT cm.group_id FROM chat_members cm WHERE cm.user_id=?1 AND cm.notify_level=0
   AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=cm.group_id AND b.user_id=?1)
   AND EXISTS(SELECT 1 FROM chat_messages m WHERE m.group_id=cm.group_id AND m.id>cm.last_read AND m.created_at>=?2 AND m.deleted=0 AND m.user_id<>?1 AND ${mainStreamSql('m')})
   LIMIT 1`).bind(p.user_id,p.pending_at).first<{group_id:number}>():null
  const device=await db.prepare(`UPDATE web_push_subscriptions SET pending_at=NULL${group?',pushed_at=?3':''} WHERE id=?1 AND pending_at=?2 RETURNING *`)
   .bind(p.id,p.pending_at,...group?[t]:[]).first<Device>()
  if(group&&device)await deliver(env,device,{kind:'group',tag:'jh-group-message',url:'/chat/'+group.group_id,body:'群聊有新消息',badge:await badgeCount(db,p.user_id,await userKinds(db,p.user_id))},t)
 })
 return {relevant:relevant.results.length,dm:threads.results.length,group:pending.results.length}
}
