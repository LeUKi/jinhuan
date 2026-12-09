import { Hono } from 'hono'
import type { C, Ctx } from '../types'
import { randHex } from '../lib/crypto'
import { boundedJson, fail, sameOrigin } from '../lib/http'
import { isChatAdmin, isOwner } from '../services/auth'
import { assertChatHistory, assertCurrentAccess, needMember } from '../services/chat-access'
import { activityMessageId } from '../services/chat-polls'
import { chatExileViews, requireGroupSpeaking } from '../services/chat-exile'
import { exileAuthorLabel, isAnonGroup } from '../services/anon-identity'

export const chatExile = new Hono<Ctx>()
const groupBase='/api/chat/groups/:id/exile'
const currentMember=(gid:string,uid:string)=>`EXISTS(
  SELECT 1 FROM chat_members m JOIN users u ON u.id=m.user_id
  WHERE m.group_id=${gid} AND m.user_id=${uid} AND u.kind='user' AND u.disabled=0
    AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=m.group_id AND b.user_id=m.user_id))`
async function exileRoom(c:C,gid:number) {
  const {u,g}=await needMember(c,gid)
  await assertCurrentAccess(c,u.id,gid)
  if(g.is_abyss) fail(400,'地狱修罗内不开放驱逐投票')
  c.header('cache-control','private, no-store')
  return {u,g}
}

chatExile.post(groupBase, async c=>{
  sameOrigin(c)
  const gid=activityMessageId(c.req.param('id')),db=c.env.DB,{u,g}=await exileRoom(c,gid)
  if(!isChatAdmin(u)&&!isOwner(c,u)) fail(403,'只有管理员可以发起驱逐投票')
  await requireGroupSpeaking(c,gid,u.id)
  const body=await boundedJson(c,512),mid=activityMessageId(String(body.message_id??''))
  const target=await db.prepare(`SELECT m.id,m.user_id,m.created_at,u.name,u.username
    FROM chat_messages m JOIN users u ON u.id=m.user_id
    WHERE m.id=? AND m.group_id=? AND m.deleted=0 AND m.system_kind IS NULL AND u.kind='user' AND u.disabled=0`)
    .bind(mid,gid).first<{id:number;user_id:number;created_at:number;name:string|null;username:string}>()
  if(!target) return fail(404,'这位成员的消息不存在')
  assertChatHistory(g,target.id,target.created_at)
  if(target.user_id===u.id) fail(400,'不能发起驱逐自己的投票')
  const label=isAnonGroup(gid)?await exileAuthorLabel(db,gid,target):target.name||target.username
  const id=randHex(16)
  const [,insert]=await db.batch([
    db.prepare(`UPDATE chat_exile_proposals SET state='expired'
      WHERE group_id=?1 AND target_id=?2 AND state='open' AND expires_at<=unixepoch()`).bind(gid,target.user_id),
    db.prepare(`INSERT OR IGNORE INTO chat_exile_proposals(id,group_id,target_id,creator_id,target_label,created_at,expires_at)
      SELECT ?1,?2,?3,?4,?5,unixepoch(),unixepoch()+600
      WHERE ${currentMember('?2','?3')} AND ${currentMember('?2','?4')}
        AND NOT EXISTS(SELECT 1 FROM chat_exile_mutes WHERE group_id=?2 AND user_id IN (?3,?4) AND until_at>unixepoch())
        AND EXISTS(SELECT 1 FROM chat_messages WHERE id=?6 AND group_id=?2 AND user_id=?3 AND deleted=0 AND system_kind IS NULL)`)
      .bind(id,gid,target.user_id,u.id,label,mid),
  ])
  if(!insert.meta.changes) return fail(409,'该成员不在群内、已有进行中的驱逐投票，或暂时不能发起投票')
  return c.json({ok:true})
})

chatExile.post(groupBase+'/:mid/vote', async c=>{
  sameOrigin(c)
  const gid=activityMessageId(c.req.param('id')),mid=activityMessageId(c.req.param('mid')),db=c.env.DB
  const {u,g}=await exileRoom(c,gid)
  const {agree}=await boundedJson(c,512)
  if(typeof agree!=='boolean') return fail(400,'请选择同意或不同意')
  const message=await db.prepare(`SELECT id,created_at,system_ref FROM chat_messages
    WHERE id=? AND group_id=? AND system_kind='chat_exile' AND deleted=0`).bind(mid,gid)
    .first<{id:number;created_at:number;system_ref:string}>()
  if(!message) return fail(404,'驱逐投票不存在')
  assertChatHistory(g,message.id,message.created_at)
  const choice=Number(agree)
  const vote=await db.prepare(`INSERT OR IGNORE INTO chat_exile_votes(proposal_id,user_id,agree)
    SELECT p.id,?3,?4 FROM chat_exile_proposals p
    JOIN chat_messages m ON m.system_kind='chat_exile' AND m.system_ref=p.id AND m.group_id=p.group_id
    WHERE m.id=?1 AND p.group_id=?2 AND m.deleted=0 AND p.state='open' AND p.expires_at>unixepoch()
      AND ${currentMember('p.group_id','p.target_id')} AND ${currentMember('p.group_id','?3')}
      AND m.created_at>=(SELECT joined_at FROM chat_members WHERE group_id=p.group_id AND user_id=?3)`)
    .bind(mid,gid,u.id,choice).run()
  const result=(await chatExileViews(db,u.id,[message.system_ref])).get(message.system_ref)
  if(!vote.meta.changes&&result?.my_vote!==choice) return fail(409,'你已投票，或投票已结束')
  return c.json(result)
})
