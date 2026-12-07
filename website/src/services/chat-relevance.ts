// 「和我有关」：别人 @我（完整用户名，引用里的不算；匿名群按角色名点名）和回复我的消息。
// 发送、编辑时写入 chat_relevance，每人每条单独记看过（seen_at）和推过（pushed_at）；已读游标跳过不算看过。
// 撤回、退群由迁移 0249 的触发器清理；BOT 空间和提醒偏好在读取时判断。
import { mainStreamSql } from './chat-bot-space'

type Db = D1Database
export type RelevanceKind = 'at' | 'reply'

const QUOTE = /\[quote[^\]]*\][\s\S]*?(?:\[\/quote\]|$)/g
// 与消息里高亮 @ 的规则一致：前面不能紧挨字母、数字、@ 或点。
const AT = /(?<![\w@.])@([A-Za-z0-9_][\w.-]*)/g

export function relevanceNames(body: string, aliases: string[] = []): string[] {
  if (!body.includes('@')) return []
  let text = body.replace(QUOTE, ' ').slice(0, 4000)
  for (const alias of aliases) if (alias) text = text.replaceAll('@' + alias, ' ')
  const names = [...text.matchAll(AT)].map(x => x[1].replace(/[.-]+$/, '').toLowerCase())
  return [...new Set(names.filter(name => name.length >= 2 && name.length <= 32))].slice(0, 20)
}

// 收件人：被点名的成员记 at，原消息作者记 reply，同一人两者都有时记 at；不含发送者本人、机器人和发送时还没入群的人。
// ?2 点名的用户名（小写），?3 匿名群点名的真实成员；`m` 是只有一行的消息 CTE。
const TARGETS = `t(uid, kind) AS (
    SELECT u.id, 'at' FROM json_each(?2) n JOIN users u ON u.username = n.value COLLATE NOCASE
    UNION ALL SELECT value, 'at' FROM json_each(?3)
    UNION ALL SELECT p.user_id, 'reply' FROM m JOIN chat_messages p ON p.id = m.reply_to AND p.group_id = m.group_id
  ),
  r(uid, kind) AS (
    SELECT cm.user_id, MIN(t.kind) FROM m JOIN t JOIN chat_members cm ON cm.group_id = m.group_id AND cm.user_id = t.uid
    JOIN users u ON u.id = cm.user_id AND u.kind = 'user'
    WHERE cm.user_id <> m.user_id AND m.created_at >= cm.joined_at GROUP BY cm.user_id
  )`
const MESSAGE = `id, group_id, user_id, reply_to, created_at FROM chat_messages`

// 和新消息的 INSERT 放在同一批里：同批内该群刚插入的消息编号最大（后续插入可能已改写 last_insert_rowid()）。
export function newMessageRelevance(db: Db, gid: number, names: string[], anonIds: number[]) {
  return db.prepare(`WITH m AS (SELECT ${MESSAGE} WHERE id = (SELECT MAX(id) FROM chat_messages WHERE group_id = ?1)), ${TARGETS}
    INSERT OR IGNORE INTO chat_relevance(user_id, message_id, group_id, kind, created_at)
    SELECT r.uid, m.id, m.group_id, r.kind, m.created_at FROM m JOIN r`)
    .bind(gid, JSON.stringify(names), JSON.stringify(anonIds))
}

// 编辑后按新正文重算：不再相关的删掉，类型变了的改掉，新点名的补上。看过的保留；编辑新增的 @ 只计数不推送。
export function editedMessageRelevance(db: Db, mid: number, names: string[], anonIds: number[], t: number) {
  const args = [mid, JSON.stringify(names), JSON.stringify(anonIds)] as const
  const head = `WITH m AS (SELECT ${MESSAGE} WHERE id = ?1 AND deleted = 0), ${TARGETS}`
  return [
    db.prepare(`${head} DELETE FROM chat_relevance WHERE message_id = ?1 AND user_id NOT IN (SELECT uid FROM r)`).bind(...args),
    db.prepare(`${head} UPDATE chat_relevance SET kind = (SELECT kind FROM r WHERE r.uid = chat_relevance.user_id)
      WHERE message_id = ?1 AND kind <> (SELECT kind FROM r WHERE r.uid = chat_relevance.user_id)`).bind(...args),
    db.prepare(`${head} INSERT OR IGNORE INTO chat_relevance(user_id, message_id, group_id, kind, created_at, pushed_at)
      SELECT r.uid, m.id, m.group_id, r.kind, m.created_at, ?4 FROM m JOIN r`).bind(...args, t),
  ]
}

// 提醒设置里的「群聊 @我」「群聊回复我」同时决定哪些算「和我有关」：群列表、群内跳转、铃铛、推送一致。
export function relevanceKinds(user: { notif_prefs?: string | null }): RelevanceKind[] {
  let prefs: Record<string, unknown> = {}
  try { prefs = JSON.parse(user.notif_prefs || '{}') } catch {}
  return (['at', 'reply'] as const).filter(kind => prefs[kind === 'at' ? 'chat_at' : 'chat_reply'] !== false)
}
export const kindsSql = (kinds: RelevanceKind[], alias = 'r') =>
  kinds.length ? `${alias}.kind IN (${kinds.map(k => `'${k}'`).join(',')})` : '0'

// 某人在某群未看过的「和我有关」，主消息流以外（BOT 空间）的不算。`r` 是 chat_relevance，`x` 是消息。
export const unseenRelevanceFrom = (kinds: RelevanceKind[]) => `chat_relevance r INDEXED BY idx_chat_relevance_unseen
  CROSS JOIN chat_messages x ON x.id = r.message_id
  WHERE r.seen_at IS NULL AND ${kindsSql(kinds)} AND ${mainStreamSql('x')}`

// 消息真正显示在屏幕上、从铃铛打开、铃铛全部已读时记为看过；只更新还没看过的，避免重复触发实时事件。
export function markRelevanceSeen(db: Db, uid: number, ids: number[], t: number) {
  return db.prepare(`UPDATE chat_relevance SET seen_at = ?3
    WHERE user_id = ?1 AND message_id IN (SELECT value FROM json_each(?2)) AND seen_at IS NULL`)
    .bind(uid, JSON.stringify(ids), t)
}
export function markAllRelevanceSeen(db: Db, uid: number, t: number) {
  return db.prepare('UPDATE chat_relevance SET seen_at = ?2 WHERE user_id = ?1 AND seen_at IS NULL').bind(uid, t)
}

// 定期清理：90 天前的记录不再计数，也不再用于 @ 已读回执（回执退回到按已读游标判断）。
export function pruneRelevance(db: Db, t: number) {
  return db.prepare('DELETE FROM chat_relevance WHERE created_at < ?').bind(t - 90 * 86400)
}
