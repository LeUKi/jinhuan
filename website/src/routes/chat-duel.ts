import { Hono } from 'hono'
import type { C, Ctx } from '../types'
import { needUser } from '../services/auth'
import { assertCurrentAccess } from '../services/chat-access'
import { requireGroupSpeaking } from '../services/chat-exile'
import { activityMessageId, checkPollPosting } from '../services/chat-polls'
import { isAnonGroup, publicChatName } from '../services/anon-identity'
import { boundedJson, fail, sameOrigin } from '../lib/http'

// 群聊牌局联机：这里只管登录、群成员和请求格式，牌桌和规则在 server/chat-duel.mjs。
// 看牌桌用长轮询：带上手里的 rev，没有变化就等，最多 10 秒。
export const chatDuel = new Hono<Ctx>()
const base = '/api/chat/groups/:gid/duels'

chatDuel.use(base + '/*', async (c, next) => { c.header('cache-control', 'private, no-store'); await next() })

async function enter(c: C) {
  const hub = c.env.DUEL ?? fail(503, '这里还不能联机，先和电脑打吧', 'duel_offline')
  const user = needUser(c), gid = activityMessageId(c.req.param('gid')), db = c.env.DB
  await assertCurrentAccess(c, user.id, gid)
  if (await db.prepare("SELECT 1 FROM chat_group_policy WHERE group_id=? AND kind='abyss'").bind(gid).first()) fail(403, '地狱修罗里不开牌局')
  return { hub, user, gid, db }
}
type Room = Awaited<ReturnType<typeof enter>>
const person = async ({ db, gid, user }: Room) => ({
  id: user.id, name: await publicChatName(db, gid, user), avatar: isAnonGroup(gid) ? '' : user.avatar ?? '',
})
const table = (c: C) => {
  const id = c.req.param('id') ?? ''
  return /^[a-f\d]{32}$/.test(id) ? id : fail(400, '牌桌编号无效')
}
const count = (raw: string | undefined) => { const n = Number(raw ?? 0); return Number.isSafeInteger(n) && n >= 0 ? n : 0 }
async function reply(c: C, run: () => unknown) {
  try { return c.json(await run() as object) } catch (error) {
    const { status, message } = error as { status?: number; message: string }
    if (status === 400 || status === 403 || status === 404 || status === 409) return fail(status, message)
    throw error
  }
}

chatDuel.get(base, async (c) => {
  c.header('cache-control', 'private, no-store')
  const r = await enter(c)
  const out = await r.hub.lobbyLook(r.gid, r.user.id, count(c.req.query('rev')))
  // 等的时候可能被移出群，发出去之前再查一次。
  await assertCurrentAccess(c, r.user.id, r.gid)
  return c.json(out as object)
})
chatDuel.post(base, async (c) => {
  sameOrigin(c)
  const r = await enter(c), body = await boundedJson(c, 1000)
  await checkPollPosting(c, r.user)
  await requireGroupSpeaking(c, r.gid, r.user.id)
  const user = await person(r)
  return reply(c, () => r.hub.open(r.gid, user, body))
})
// 战绩榜：只算两个以上真人的局，只列还在群里的人。匿名群不留名次。
chatDuel.get(base + '/record', async (c) => {
  const { gid, db, user } = await enter(c)
  if (isAnonGroup(gid)) return c.json({ rows: [], recent: [] })
  const rows = await db.prepare(`SELECT r.user_id=?2 AS mine,COALESCE(NULLIF(u.name,''),u.username) AS name,u.avatar,COUNT(*) AS games,SUM(r.won) AS wins,
      (SELECT x.hero FROM chat_duel_results x WHERE x.group_id=?1 AND x.user_id=r.user_id AND x.humans>1 GROUP BY x.hero ORDER BY COUNT(*) DESC,MAX(x.id) DESC LIMIT 1) AS hero
    FROM chat_duel_results r JOIN users u ON u.id=r.user_id JOIN chat_members m ON m.group_id=r.group_id AND m.user_id=r.user_id
    WHERE r.group_id=?1 AND r.humans>1 GROUP BY r.user_id ORDER BY wins DESC,games,MAX(r.id) LIMIT 50`).bind(gid, user.id).all()
  const recent = await db.prepare('SELECT hero,identity,players,humans,won,finished_at FROM chat_duel_results WHERE group_id=? AND user_id=? ORDER BY id DESC LIMIT 20').bind(gid, user.id).all()
  return c.json({ rows: rows.results, recent: recent.results })
})
chatDuel.get(base + '/:id', async (c) => {
  const r = await enter(c), id = table(c)
  return reply(c, async () => {
    const out = await r.hub.look(r.gid, id, r.user.id, { rev: count(c.req.query('rev')), after: count(c.req.query('after')), epoch: c.req.query('epoch') ?? '' })
    await assertCurrentAccess(c, r.user.id, r.gid)
    return out
  })
})
chatDuel.post(base + '/:id', async (c) => {
  sameOrigin(c)
  const r = await enter(c), id = table(c), body = await boundedJson(c, 2000)
  if (body.do === 'call') {
    await checkPollPosting(c, r.user)
    await requireGroupSpeaking(c, r.gid, r.user.id)
  }
  const user = await person(r)
  return reply(c, () => r.hub.command(r.gid, id, user, body))
})
