import type {C} from '../types'
import type {Env} from '../env'
import {randHex} from '../lib/crypto'
import {fail} from '../lib/http'
import {now} from '../lib/time'
import {needUser} from './auth'
import {activityDay,activityDayStart,baseActivity,markActivityToday,requireActivity} from './site-activity'

export const abyssUploadDay = (key:string) => /^h\/(\d+)\/[a-f0-9]{24}\.[a-z0-9]{1,8}$/.exec(key)?.[1]
type Room = {group_id:number;day:number;open_apply:number}
type Visit = {visits:number;last_day:number;identity_slot:number}
const identities=['魅魔','夜魇','冥河摆渡人','巡狱鬼差','骨灯引路人','影魔','炼狱术士','灰烬领主','无面判官','业火守门人','梦魇收集者','血月使徒']
const loadRoom = (db:D1Database) => db.prepare('SELECT r.group_id,r.day,p.open_apply FROM abyss_chat r JOIN chat_group_policy p USING(group_id)').first<Room>()
export const abyssVisit = (db:D1Database,uid:number) => db.prepare('SELECT visits,last_day,identity_slot FROM abyss_chat_visits WHERE user_id=?').bind(uid).first<Visit>()
export const abyssIdentity = (slot:number|null|undefined) => identities[(slot??0)-1]??null
export const abyssTodayIdentity = (record:Visit|null,day=activityDay(now())) => record?.last_day===day ? abyssIdentity(record.identity_slot):null
const protectedRoom = `SELECT group_id FROM abyss_chat WHERE day<?1`

export function abyssRoomView(room:Room,record:Visit|null) {
  return {id:room.group_id,day:room.day,resets_at:activityDayStart(room.day+1),visits:record?.visits??0,identity:abyssTodayIdentity(record,room.day)}
}

export async function advanceAbyss(db:D1Database,time=now()) {
  const day=activityDay(time), room=await loadRoom(db)
  if(!room || room.day>=day) return room
  const messages=`SELECT id FROM chat_messages WHERE group_id IN (${protectedRoom})`
  const byMessage=['chat_reactions','chat_boosts','chat_message_favorites','chat_relevance','chat_media_audit_refs','chat_media_audit_issues']
  await db.batch([
    ...byMessage.map(table=>db.prepare(`DELETE FROM ${table} WHERE message_id IN (${messages})`).bind(day)),
    ...['chat_polls','chat_rollcalls','chat_join_reqs','chat_kick_notes','chat_realtime_commands','chat_messages','chat_members'].map(
      table=>db.prepare(`DELETE FROM ${table} WHERE group_id IN (${protectedRoom})`).bind(day)),
    db.prepare(`DELETE FROM chat_bans WHERE kind='left' AND group_id IN (${protectedRoom})`).bind(day),
    db.prepare(`DELETE FROM abyss_chat_invites WHERE day<?1 AND EXISTS(${protectedRoom})`).bind(day),
    db.prepare('UPDATE abyss_chat SET day=?1 WHERE day<?1').bind(day),
  ])
  return {...room,day}
}

export async function maintainAbyss(env:Env,time=now()) {
  await advanceAbyss(env.DB,time)
  const until=activityDayStart(activityDay(time))
  const pending=await env.DB.prepare(`SELECT key FROM upload_operations WHERE key GLOB 'h/*' AND created_at<?1 AND lease_until<=?2
    UNION SELECT u.key FROM uploads u WHERE u.key GLOB 'h/*' AND u.created_at<?1
      AND NOT EXISTS(SELECT 1 FROM upload_operations o WHERE o.key=u.key AND o.lease_until>?2) LIMIT 100`)
    .bind(until,time).all<{key:string}>()
  const keys=pending.results.map(r=>r.key)
  if(!keys.length) return
  await env.BUCKET.delete(keys)
  await env.DB.batch(['upload_operations','uploads'].map(table=>env.DB.prepare(`DELETE FROM ${table} WHERE key IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(keys))))
}

export async function abyssStatus(c:C,group?:number) {
  const u=needUser(c),db=c.env.DB,room=await advanceAbyss(db)
  if(!room || (group!==undefined&&room.group_id!==group)) return fail(404,'群不存在')
  await markActivityToday(db,u.id,now())
  const [progress,record,membership]=await Promise.all([
    baseActivity(db,u.id),abyssVisit(db,u.id),
    db.prepare('SELECT 1 FROM chat_members WHERE group_id=? AND user_id=?').bind(room.group_id,u.id).first(),
  ])
  return {...abyssRoomView(room,record),...progress,joined:!!membership,open:!!room.open_apply}
}

export async function joinAbyss(c:C,gid:number,body:{adult_content_ack?:unknown}) {
  const u=needUser(c),db=c.env.DB,room=await advanceAbyss(db)
  if(!room||room.group_id!==gid||!room.open_apply) return fail(404,'这个群不开放申请')
  if(body.adult_content_ack!==true) return fail(400,'请先确认已成年并了解群聊规则')
  if(u.silenced) return fail(403,'当前账号在禁言中')
  await markActivityToday(db,u.id,now())
  await requireActivity(db,u.id,3)
  const t=now()
  try {
    await db.batch([
      db.prepare("DELETE FROM chat_bans WHERE group_id=? AND user_id=? AND kind='left'").bind(gid,u.id),
      db.prepare(`INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at,last_read)
        VALUES(?1,?2,?3,(SELECT COALESCE(MAX(id),0) FROM chat_messages WHERE group_id=?1))`).bind(gid,u.id,t),
    ])
  } catch(e) {
    if(String(e).includes('abyss_membership_expired')) return fail(403,'当前无法入群，请刷新后检查今日资格','abyss_membership_expired')
    throw e
  }
  const record=await abyssVisit(db,u.id)
  return {ok:true,joined:true,visits:record?.visits??0,identity:abyssTodayIdentity(record,room.day)}
}

export async function createAbyssInvite(c:C) {
  const u=needUser(c),db=c.env.DB,room=await advanceAbyss(db)
  if(!room) return fail(404,'群不存在')
  const token=randHex(18)
  const result=await db.prepare(`INSERT INTO abyss_chat_invites(token,user_id,day)
    SELECT ?,?,r.day FROM abyss_chat r JOIN chat_members m ON m.group_id=r.group_id AND m.user_id=?
    WHERE r.day=(unixepoch()+28800)/86400 AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=r.group_id AND b.user_id=m.user_id)
    ON CONFLICT(user_id,day) DO UPDATE SET token=abyss_chat_invites.token RETURNING token,day`)
    .bind(token,u.id,u.id).first<{token:string;day:number}>()
  if(!result) return fail(403,'请先申请加入今日地狱修罗')
  return {url:'/chat/'+room.group_id+'?abyss='+result.token,expires_at:activityDayStart(result.day+1)}
}

export async function resolveAbyssInvite(c:C,token:string) {
  needUser(c)
  if(!/^[a-f0-9]{36}$/.test(token)) return fail(404,'邀请已失效')
  const db=c.env.DB
  const room=await db.prepare(`SELECT r.group_id,r.day FROM abyss_chat r JOIN abyss_chat_invites i ON i.day=r.day
    JOIN chat_members m ON m.group_id=r.group_id AND m.user_id=i.user_id
    WHERE i.token=? AND r.day=? AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=r.group_id AND b.user_id=i.user_id)`)
    .bind(token,activityDay(now())).first<Pick<Room,'group_id'|'day'>>()
  if(!room) return fail(404,'邀请已失效，可在群聊列表重新申请')
  return {id:room.group_id,expires_at:activityDayStart(room.day+1)}
}

export async function checkAbyssMedia(c:C,key?:string) {
  const user=needUser(c),db=c.env.DB,day=activityDay(now())
  if(key && abyssUploadDay(key)!==String(day)) return fail(404,'附件已失效')
  const access=await db.prepare(`SELECT 1 FROM abyss_chat r JOIN chat_members m ON m.group_id=r.group_id AND m.user_id=?
    WHERE r.day=? AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=r.group_id AND b.user_id=m.user_id)
    AND (? IS NULL OR EXISTS(SELECT 1 FROM uploads a WHERE a.key=? AND a.used=1))`)
    .bind(user.id,day,key??null,key??null).first()
  if(!access) return fail(404,'附件不可用')
  return day
}
