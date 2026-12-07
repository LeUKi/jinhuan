import { Hono } from 'hono'
import type { Ctx } from '../types'
import { fail } from '../lib/http'
import { needHistoryReader } from '../services/chat-access'

export const chatMentions = new Hono<Ctx>()

const likeEscape = (s: string) => s.replace(/[\\%_]/g, x => '\\' + x)
// 一次最多检查读位置之后的 3000 条，控制长时间未读时的扫描量；客户端看完这一批再从最后一条接着要。
const SCAN = 3000
const LIMIT = 50

// 群聊右下角 @ 按钮：未读的「@我」和「回复我」，只返回编号和时间，内容仍走消息列表接口，可见范围与之一致。
// @ 的判断与群列表的 at_me 计数相同（正文 LIKE + 匿名群的 anon_mentions）。
chatMentions.get('/api/chat/groups/:id/mentions', async c => {
  const gid = Number(c.req.param('id'))
  if (!Number.isSafeInteger(gid) || gid < 1) fail(400, '群编号无效')
  const { u, g } = await needHistoryReader(c, gid)
  const after = Number(c.req.query('after') ?? 0)
  if (!Number.isSafeInteger(after) || after < 0) fail(400, '消息编号无效')
  const from = Math.max(after + 1, Number(g.history_floor) || 0)
  const { results } = await c.env.DB.prepare(`SELECT m.id, m.created_at,
      (m.reply_to IS NOT NULL AND EXISTS(SELECT 1 FROM chat_messages r WHERE r.id = m.reply_to AND r.user_id = ?3)) AS reply
    FROM chat_messages m
    WHERE m.id IN (SELECT id FROM chat_messages WHERE group_id = ?1 AND id >= ?2 ORDER BY id LIMIT ${SCAN})
      AND m.created_at >= ?4 AND m.deleted = 0 AND m.user_id != ?3
      AND ((instr(m.body, '@') > 0 AND (m.body LIKE ?5 ESCAPE '\\' OR EXISTS(SELECT 1 FROM anon_mentions am WHERE am.message_id = m.id AND am.user_id = ?3)))
        OR (m.reply_to IS NOT NULL AND EXISTS(SELECT 1 FROM chat_messages r WHERE r.id = m.reply_to AND r.user_id = ?3)))
    ORDER BY m.id LIMIT ${LIMIT + 1}`)
    .bind(gid, from, u.id, g.joined_at, `%@${likeEscape(u.username)}%`)
    .all<{ id: number; created_at: number; reply: number }>()
  c.header('Cache-Control', 'no-store')
  return c.json({
    items: results.slice(0, LIMIT).map(r => ({ id: r.id, at: r.created_at, kind: r.reply ? 'reply' : 'at' })),
    more: results.length > LIMIT,
  })
})
