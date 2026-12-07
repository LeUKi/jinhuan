import { Hono } from 'hono'
import type { Ctx } from '../types'
import { fail } from '../lib/http'
import { needHistoryReader } from '../services/chat-access'
import { relevanceKinds, unseenRelevanceFrom } from '../services/chat-relevance'

export const chatMentions = new Hono<Ctx>()

const LIMIT = 50

// 群聊右下角 @ 按钮：还没看过的「@我」和「回复我」（chat_relevance），只返回编号和时间，内容仍走消息列表接口。
// 已读游标跳过的也在这里，直到消息真正显示在屏幕上；提醒设置里关掉的类型、BOT 空间里的不算，与群列表的 @ 数一致。
chatMentions.get('/api/chat/groups/:id/mentions', async c => {
  const gid = Number(c.req.param('id'))
  if (!Number.isSafeInteger(gid) || gid < 1) fail(400, '群编号无效')
  const { u, g } = await needHistoryReader(c, gid)
  const after = Number(c.req.query('after') ?? 0)
  if (!Number.isSafeInteger(after) || after < 0) fail(400, '消息编号无效')
  const from = Math.max(after + 1, Number(g.history_floor) || 0)
  const { results } = await c.env.DB.prepare(`SELECT r.message_id AS id, r.created_at, r.kind FROM ${unseenRelevanceFrom(relevanceKinds(u))}
      AND r.user_id = ?1 AND r.group_id = ?2 AND r.message_id >= ?3 AND x.created_at >= ?4
    ORDER BY r.message_id LIMIT ${LIMIT + 1}`)
    .bind(u.id, gid, from, g.joined_at)
    .all<{ id: number; created_at: number; kind: 'at' | 'reply' }>()
  c.header('Cache-Control', 'no-store')
  return c.json({
    items: results.slice(0, LIMIT).map(r => ({ id: r.id, at: r.created_at, kind: r.kind })),
    more: results.length > LIMIT,
  })
})
