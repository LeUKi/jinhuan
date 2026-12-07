import { Hono } from 'hono'
import type { C, Ctx, User } from '../types'
import { fail, sameOrigin } from '../lib/http'
import { now } from '../lib/time'
import { isChatAdmin, isOwner } from '../services/auth'
import { isAnonGroup } from '../services/anon-identity'
import { assertCurrentAccess, needHistoryReader, needMember } from '../services/chat-access'
import { botSpaceSql } from '../services/chat-bot-space'
import { finalizeChatMessageView } from '../services/identity-mask'
import { b33Internal, CHAT_SELECT, decorateMsgs } from '../legacy/live-app.js'

// BOT 空间侧栏：群里机器人相关消息的独立消息流，以及站长 / 群管把成员标记为 BOT、移回群聊。
// 归属规则见 src/services/chat-bot-space.ts。
export const chatBotSpace = new Hono<Ctx>()
const PAGE = 40

function groupParam(c: C) {
  const raw = c.req.param('id') ?? ''
  const gid = Number(raw)
  if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(gid)) fail(400, '群编号无效')
  return gid
}
const cursor = (raw: string | undefined) => /^[1-9]\d{0,15}$/.test(raw ?? '') && Number.isSafeInteger(Number(raw)) ? Number(raw) : 0

// 站长任何群都能管；群管（管理员 / gadmin）不能管匿名群和站长内部群，和移出成员的权限一致。
async function canManage(c: C, u: User, gid: number) {
  if (isOwner(c, u)) return true
  if (!isChatAdmin(u) || isAnonGroup(gid)) return false
  return !(await b33Internal(c.env.DB, gid))
}

chatBotSpace.get('/api/chat/groups/:id/bot-space', async c => {
  c.header('Cache-Control', 'private, no-store')
  const gid = groupParam(c)
  const { u, g } = await needHistoryReader(c, gid)
  const before = cursor(c.req.query('before')), after = cursor(c.req.query('after'))
  // 候选只从机器人账号、被标记成员和侧栏消息里找，避免为了几条机器人消息扫全群历史；最终归属仍以 botSpaceSql 为准。
  const candidates = `WITH bs_users AS (
      SELECT bot_id AS uid FROM chat_bot_installations WHERE group_id=?1
      UNION SELECT bot_id FROM chat_group_bot_identity WHERE group_id=?1
      UNION SELECT user_id FROM chat_bot_members WHERE group_id=?1
    ), bs_candidates AS (
      SELECT message_id AS id FROM chat_bot_space_messages WHERE group_id=?1
      UNION SELECT m.id FROM bs_users CROSS JOIN chat_messages m ON m.user_id=bs_users.uid AND m.group_id=?1
    )`
  const visible = `x.group_id=?1 AND x.id IN (SELECT id FROM bs_candidates) AND x.id>=?2 AND x.created_at>=?3 AND ${botSpaceSql('x')}`
  const db = c.env.DB
  // 小红点：只要最新一条的编号
  if (c.req.query('peek') === '1') {
    const latest = await db.prepare(`${candidates} SELECT MAX(x.id) AS latest FROM chat_messages x WHERE ${visible} AND x.deleted=0`)
      .bind(gid, g.history_floor, g.joined_at).first<number>('latest')
    return c.json({ latest: latest ?? 0 })
  }
  let rows: any[], more: boolean
  if (after) {
    rows = (await db.prepare(`${candidates} ${CHAT_SELECT} WHERE ${visible} AND x.id>?4 ORDER BY x.id ASC LIMIT ${PAGE + 1}`)
      .bind(gid, g.history_floor, g.joined_at, after).all()).results
    more = rows.length > PAGE
    rows = rows.slice(0, PAGE)
  } else {
    rows = (await db.prepare(`${candidates} ${CHAT_SELECT} WHERE ${visible} AND (?4=0 OR x.id<?4) ORDER BY x.id DESC LIMIT ${PAGE + 1}`)
      .bind(gid, g.history_floor, g.joined_at, before).all()).results
    more = rows.length > PAGE
    rows = rows.slice(0, PAGE).reverse()
  }
  const decorated = await (decorateMsgs as any)(c, rows, { joinedAt: g.joined_at, historyFloor: g.history_floor })
  const items = decorated.map((m: any, i: number) => ({ ...m, floor: rows[i].seq, bot_space: true }))
  const view = await finalizeChatMessageView(c, gid, { items, more, can_manage: await canManage(c, u, gid) })
  ;(c as any).set('chatMessageViewFinalized', true)
  return c.json(view)
})

// 被标记为 BOT 的成员和最近的标记记录，只给能管理的人看（匿名群只有站长能管，所以不会泄露真名）。
chatBotSpace.get('/api/chat/groups/:id/bot-space/members', async c => {
  c.header('Cache-Control', 'private, no-store')
  const gid = groupParam(c)
  const { u } = await needMember(c, gid)
  if (!await canManage(c, u, gid)) fail(403, '只有站长或群管能管理 BOT 成员')
  const [members, log] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT u.id,u.username,u.name,u.avatar,b.marked_at,a.username AS marked_by_username,a.name AS marked_by_name
      FROM chat_bot_members b JOIN users u ON u.id=b.user_id LEFT JOIN users a ON a.id=b.marked_by
      WHERE b.group_id=? ORDER BY b.marked_at DESC`).bind(gid),
    c.env.DB.prepare(`SELECT l.action,l.at,u.username,u.name,a.username AS actor_username,a.name AS actor_name
      FROM chat_bot_member_log l LEFT JOIN users u ON u.id=l.user_id LEFT JOIN users a ON a.id=l.actor_id
      WHERE l.group_id=? ORDER BY l.at DESC,l.id DESC LIMIT 20`).bind(gid),
  ])
  return c.json({ members: members.results, log: log.results })
})

async function markTarget(c: C) {
  sameOrigin(c)
  const gid = groupParam(c)
  const { u } = await needMember(c, gid)
  await assertCurrentAccess(c, u.id, gid)
  if (!await canManage(c, u, gid)) fail(403, '只有站长或群管能管理 BOT 成员')
  const raw = c.req.param('uid') ?? ''
  if (!/^-?[1-9]\d{0,15}$/.test(raw) || !Number.isSafeInteger(Number(raw))) fail(400, '成员编号无效')
  return { gid, u, uid: Number(raw) }
}

chatBotSpace.put('/api/chat/groups/:id/bot-space/members/:uid', async c => {
  const { gid, u, uid } = await markTarget(c)
  const target = await c.env.DB.prepare(`SELECT u.id,u.kind,u.is_admin FROM chat_members cm JOIN users u ON u.id=cm.user_id
    WHERE cm.group_id=? AND cm.user_id=?`).bind(gid, uid).first<{ id: number; kind: string; is_admin: number }>()
  if (!target || target.kind !== 'user') fail(404, '这个人不在群里')
  if (isOwner(c, target!)) fail(400, '不能把站长标记为 BOT')
  if (target!.is_admin && !isOwner(c, u)) fail(400, '管理员只能由站长标记')
  const t = now()
  const [inserted] = await c.env.DB.batch([
    c.env.DB.prepare('INSERT OR IGNORE INTO chat_bot_members(group_id,user_id,marked_by,marked_at) VALUES(?,?,?,?)').bind(gid, uid, u.id, t),
    c.env.DB.prepare(`INSERT INTO chat_bot_member_log(group_id,user_id,action,actor_id,at) SELECT ?,?,'mark',?,? WHERE changes()>0`).bind(gid, uid, u.id, t),
  ])
  return c.json({ ok: true, changed: inserted.meta.changes > 0 })
})

chatBotSpace.delete('/api/chat/groups/:id/bot-space/members/:uid', async c => {
  const { gid, u, uid } = await markTarget(c)
  const t = now()
  const [removed] = await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM chat_bot_members WHERE group_id=? AND user_id=?').bind(gid, uid),
    c.env.DB.prepare(`INSERT INTO chat_bot_member_log(group_id,user_id,action,actor_id,at) SELECT ?,?,'unmark',?,? WHERE changes()>0`).bind(gid, uid, u.id, t),
  ])
  return c.json({ ok: true, changed: removed.meta.changes > 0 })
})
