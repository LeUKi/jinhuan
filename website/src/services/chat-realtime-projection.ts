import type { Env } from '../env'
import type { ExecutionContext } from 'hono'
import { atReads, CHAT_SELECT, decorateMsgs } from '../legacy/live-app.js'
import { hydrateChatDecorations } from './chat-message-hydrate'
import type { ChatRealtimeAccess, ChatRealtimeAuth } from './chat-realtime-access'
import { chatCommandIds } from './chat-realtime-store'
import { finalizeChatMessageView } from './identity-mask'
import { hydrateChatPackets } from './chat-packet-projection'
import { botSpaceIds } from './chat-bot-space'

export type ChatRealtimeRow = {
  id: number; group_id: number; user_id: number; created_at: number; seq: number
  deleted: number; redpack_id: string | null; body: string
}
type ChatRealtimeEvent = {
  seq: number; group_id: number; message_id: number; kind: 'create' | 'update' | 'delete'; audience_user_id?: number | null
}

export async function hydrateChatRealtimeBatch(env: Env, groupId: number, messageIds: number[]) {
  const rows = messageIds.length ? (await env.DB.prepare(`${CHAT_SELECT}
    WHERE x.group_id=? AND x.id IN (SELECT value FROM json_each(?))`)
    .bind(groupId, JSON.stringify(messageIds)).all<ChatRealtimeRow>()).results : []
  const [decorations, reads, packets, botSpace] = await Promise.all([
    hydrateChatDecorations(env.DB, rows.map(row => row.id)),
    atReads({ env }, rows),
    hydrateChatPackets(env.DB, rows),
    botSpaceIds(env.DB, groupId, rows.map(row => row.id)),
  ])
  return { byId: new Map(rows.map(row => [row.id, row])), decorations, reads, packets, botSpace }
}

export async function projectChatRealtimeBatch(
  auth: ChatRealtimeAuth, access: ChatRealtimeAccess, groupId: number,
  batch: Awaited<ReturnType<typeof hydrateChatRealtimeBatch>>, events: ChatRealtimeEvent[], env: Env, _ctx?: ExecutionContext,
) {
  const empty = access.notifyOnly ? { itemIds: [], changedIds: [] } : { items: [], changed: [] }
  if (access.user.id !== auth.userId) return { ...empty, resync: true }
  const live = new Map<number, { row: ChatRealtimeRow; firstSeen: boolean }>()
  // BOT 空间的消息不进主消息流，只告诉客户端侧栏有变化（侧栏自己按接口读取，同样经过身份遮罩）。
  const botSpace = new Set<number>()
  for (const event of events) {
    if (event.group_id !== groupId || (event.audience_user_id != null && event.audience_user_id !== auth.userId)) continue
    const row = batch.byId.get(event.message_id)
    // 硬删除行已经不可用于权限判断，用通用重载信号修复缓存。
    if (!row || row.group_id !== groupId) return { ...empty, resync: true }
    if (row.created_at < access.joinedAt || row.id < access.historyFloor) continue
    if (batch.botSpace.has(row.id)) { botSpace.add(row.id); continue }
    const firstSeen = event.kind === 'create' || live.get(row.id)?.firstSeen === true
    live.set(row.id, { row, firstSeen })
  }
  const botSignal = botSpace.size ? { bot_space: botSpace.size } : {}
  if (!live.size) return { ...empty, ...botSignal }
  if (access.notifyOnly) {
    const itemIds: number[] = [], changedIds: number[] = []
    for (const { row, firstSeen } of live.values()) (firstSeen ? itemIds : changedIds).push(row.id)
    return { itemIds, changedIds, ...botSignal }
  }
  const rows = [...live.values()].map(item => item.row)
  const viewer = { env, get: (key: string) => key === 'user' ? access.user : undefined }
  const [messages, commandIds] = await Promise.all([
    decorateMsgs(viewer, rows, {
      decorations: batch.decorations, reads: batch.reads, packets: batch.packets, joinedAt: access.joinedAt, historyFloor: access.historyFloor,
    }),
    chatCommandIds(env.DB, auth.userId, rows.filter(row => row.user_id === auth.userId).map(row => row.id)),
  ])
  const items: typeof messages = [], changed: typeof messages = []
  for (const message of messages) {
    const entry = live.get(message.id)!
    const commandId = commandIds.get(message.id)
    const projected = { ...message, floor: entry.row.seq, ...(commandId ? { command_id: commandId } : {}) }
    const destination = entry.firstSeen ? items : changed
    destination.push(projected)
  }
  return finalizeChatMessageView(viewer, groupId, { items, changed, ...botSignal })
}
