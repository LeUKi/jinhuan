import type { C } from '../types'
import { randHex } from '../lib/crypto'
import { fail } from '../lib/http'
import { now } from '../lib/time'

export function chatOneReason(value:unknown) {
  const reason=typeof value==='string'?value.trim():''
  if ([...reason].length>500) return fail(400,'入群理由最多 500 字')
  if ((reason.match(/[\p{L}\p{N}]/gu)?.length??0)<=30) return fail(400,'请填写超过 30 字的入群理由，空格和标点不计')
  return reason
}

export async function submitChatOneRequest(db:D1Database,uid:number,reason:string) {
  const time=now()
  await db.prepare(`INSERT INTO chat_join_reqs(group_id,user_id,status,created_at,reason,review_key)
    SELECT 1,?1,0,?2,?3,?4 WHERE NOT EXISTS(SELECT 1 FROM chat_members WHERE group_id=1 AND user_id=?1)
    ON CONFLICT(group_id,user_id) DO UPDATE SET status=0,created_at=excluded.created_at,reason=excluded.reason,review_key=excluded.review_key
    WHERE chat_join_reqs.status=0 AND chat_join_reqs.review_key IS NULL
      OR chat_join_reqs.status=1 OR chat_join_reqs.status=2 AND chat_join_reqs.created_at<=?2-600`)
    .bind(uid,time,reason,randHex(16)).run()
  const entry=await db.prepare('SELECT status FROM chat_join_reqs WHERE group_id=1 AND user_id=?').bind(uid).first<{status:number}>()
  if(entry?.status===0) return {ok:true,req:0}
  if(entry?.status===2) return fail(429,'刚申请过，过一会儿再试')
  return {ok:true,joined:!!await db.prepare('SELECT 1 FROM chat_members WHERE group_id=1 AND user_id=?').bind(uid).first()}
}

export async function reviewChatOneRequest(c:C,key:string,approve:boolean) {
  if(!/^[a-f\d]{32}$/.test(key)) return fail(404,'待审核申请不存在')
  const db=c.env.DB,time=now()
  const pending=`SELECT r.user_id FROM chat_join_reqs r JOIN users u ON u.id=r.user_id
    WHERE r.group_id=1 AND r.status=0 AND r.review_key=?1 AND r.reason IS NOT NULL
      AND u.kind='user' AND u.disabled=0`
  const checks=approve?[
    db.prepare(`DELETE FROM chat_bans WHERE group_id=1 AND user_id=(${pending})`).bind(key),
    db.prepare(`INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at,last_read)
      SELECT 1,r.user_id,?2,COALESCE((SELECT max(id) FROM chat_messages WHERE group_id=1),0)
      FROM (${pending}) r`).bind(key,time),
  ]:[]
  const results=await db.batch([
    ...checks,
    db.prepare(`UPDATE chat_join_reqs SET status=?2,created_at=CASE WHEN ?2=2 THEN ?3 ELSE created_at END
      WHERE group_id=1 AND user_id=(${pending})`).bind(key,approve?1:2,time),
  ])
  if(!results.at(-1)?.meta.changes) return fail(409,'此申请已处理、已撤回或账号不可用')
  return {ok:true}
}
