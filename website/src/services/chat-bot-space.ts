// BOT 空间：群里机器人相关的消息放到侧边栏，不进入主消息流、未读数、@ / 回复通知、推送和最新消息预览。
// 归属在读取时计算，不在消息上落标记：站长 / 群管标记或移回成员后，这个成员的历史消息也跟着移动。
// 一条消息属于 BOT 空间，当且仅当（红包永远留在群聊里）：
//  1. 发送者是本群登记的机器人（chat_bot_installations / chat_group_bot_identity 里的 bot 账号）；
//  2. 发送者被站长或群管在本群标记为 BOT（chat_bot_members），且这条不是系统提醒；
//  3. 消息是在 BOT 空间里发的，或者触发了本群机器人指令（chat_bot_space_messages）。
// `m` 是 chat_messages 的表别名。
export const botSpaceSql = (m = 'x') => `(${m}.redpack_id IS NULL AND (
  EXISTS(SELECT 1 FROM chat_bot_space_messages bs_msg WHERE bs_msg.message_id=${m}.id)
  OR EXISTS(SELECT 1 FROM chat_bot_installations bs_bot WHERE bs_bot.bot_id=${m}.user_id AND bs_bot.group_id=${m}.group_id)
  OR EXISTS(SELECT 1 FROM chat_group_bot_identity bs_id WHERE bs_id.bot_id=${m}.user_id AND bs_id.group_id=${m}.group_id)
  OR ((${m}.system_kind IS NULL OR ${m}.system_kind='chat_bot')
    AND EXISTS(SELECT 1 FROM chat_bot_members bs_mem WHERE bs_mem.group_id=${m}.group_id AND bs_mem.user_id=${m}.user_id))))`

// 主消息流的过滤条件（依赖迁移 0240 的表）。
export const mainStreamSql = (m = 'x') => `NOT ${botSpaceSql(m)}`

// 一批消息里哪些属于 BOT 空间（实时投递按批计算一次，所有订阅共用）。
export async function botSpaceIds(db: D1Database, groupId: number, ids: number[]) {
  if (!ids.length) return new Set<number>()
  const rows = await db.prepare(`SELECT x.id FROM chat_messages x
    WHERE x.group_id=? AND x.id IN (SELECT value FROM json_each(?)) AND ${botSpaceSql('x')}`)
    .bind(groupId, JSON.stringify(ids)).all<{ id: number }>()
  return new Set(rows.results.map(row => row.id))
}
