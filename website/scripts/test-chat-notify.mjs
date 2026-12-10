// 通知改版的端到端检查：「和我有关」在群列表、@ 按钮、铃铛之间一致；通知等级和旧的免打扰开关同步；
// 私信免打扰、从第一条未读打开；设备推送的范围设置。先执行 npm run build:server。使用独立的本地 SQLite。
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import webPush from 'web-push'
import { initializeChatRealtimeTestDb } from './chat-realtime-test-db.mjs'

const website = fileURLToPath(new URL('../', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'chat-notify-'))
const key = 'chat-notify-local-fixture'
const GID = 8
const vapid = webPush.generateVAPIDKeys()
mkdirSync(join(root, 'data/db'), { recursive: true })
mkdirSync(join(root, 'config'))
writeFileSync(join(root, 'config/.env'), `DEV_LOGIN_KEY=${key}\nRATE_LIMIT=off\nMAIN_ACTIVATION=off\nPUSH_VAPID_PUBLIC_KEY=${vapid.publicKey}\nPUSH_VAPID_PRIVATE_KEY=${vapid.privateKey}\nPUSH_EXTRA_ENDPOINT_HOSTS=push.example.org, Relay.Example.NET\n`, { mode: 0o600 })
const db = new DatabaseSync(join(root, 'data/db/meme-hall.sqlite'))
const freePort = async () => {
  const listener = createServer().listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const { port } = listener.address()
  await new Promise(resolve => listener.close(resolve))
  return port
}
const port = await freePort()
const origin = `http://127.0.0.1:${port}`
let child, logs = ''

async function login(username) {
  const result = await fetch(origin + '/auth/dev', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ key, username, admin: '0', tl: '2' }) })
  assert.equal(result.status, 302)
  const id = db.prepare('SELECT id FROM users WHERE username=?').get(username).id
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(?,?,unixepoch()-60)').run(GID, id)
  return { id, username, cookie: result.headers.getSetCookie().find(cookie => cookie.startsWith('sid=')).split(';')[0] }
}
async function api(path, expected, { who, method = 'GET', body } = {}) {
  const headers = { origin }
  if (who) headers.cookie = who.cookie
  if (body) { headers['content-type'] = 'application/json'; body = JSON.stringify(body) }
  const result = await fetch(origin + '/api' + path, { method, headers, body })
  const data = await result.json()
  assert.equal(result.status, expected, `${method} ${path}: ${data.error || 'unexpected status ' + result.status}`)
  return data
}
const groups = who => api('/chat/groups', 200, { who })
const row = async who => (await groups(who)).groups.find(g => g.id === GID)
const send = (who, body, extra = {}) => api(`/chat/groups/${GID}/messages`, 200, { who, method: 'POST', body: { body, ...extra } }).then(d => d.message)
const mentions = async who => (await api(`/chat/groups/${GID}/mentions`, 200, { who })).items.map(x => [x.id, x.kind])
const bell = async who => (await api('/notifs', 200, { who })).items.filter(n => n.unread && n.kind.startsWith('chat_')).map(n => [n.kind, n.meme_id])
const nonce = () => crypto.randomUUID().replaceAll('-', '')

try {
  initializeChatRealtimeTestDb(db)
  db.exec(`INSERT INTO chat_groups(id,name,created_at) VALUES (${GID},'通知测试',unixepoch()-60)`)
  child = spawn(process.execPath, ['server/main.mjs'], { cwd: website, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), MEME_ROOT: root, ENV_FILE: join(root, 'config/.env'), CLIENT_DIR: join(website, 'public'), DISABLE_CRON: '1' } })
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { logs = (logs + chunk).slice(-12000) })
  let ready = false
  for (let i = 0; i < 150 && child.exitCode === null; i++) {
    if (await fetch(origin + '/api/me').then(result => result.ok).catch(() => false)) { ready = true; break }
    await delay(50)
  }
  assert.ok(ready, 'local server did not start')

  const alice = await login('notify-alice')
  const bob = await login('notify-bob')

  // 1. @我：群列表的 @ 数和预览、@ 按钮、铃铛三处一致
  const mine = await send(bob, '我先说一句')
  const at = await send(alice, `@${bob.username} 看这里`)
  let g = await row(bob)
  assert.equal(g.at_me, 1)
  assert.equal(g.rel.id, at.id)
  assert.equal(g.rel.kind, 'at')
  assert.equal(g.notify_level, 0)
  assert.deepEqual(await mentions(bob), [[at.id, 'at']])
  assert.deepEqual(await bell(bob), [['chat_at', at.id]])

  // 2. 已读游标跳过不算看过：@ 数仍在（记为 at_past，等级 0 时仍计入红色总数）
  await api(`/chat/groups/${GID}/read`, 200, { who: bob, method: 'POST', body: { id: at.id } })
  g = await row(bob)
  assert.equal(g.unread, 0)
  assert.equal(g.at_me, 1)
  assert.equal(g.at_past, 1)
  assert.deepEqual(await mentions(bob), [[at.id, 'at']])

  // 3. 真正显示在屏幕上后报告看过：三处一起清掉；别的群、别人的不受影响
  assert.equal((await api(`/chat/groups/${GID}/seen`, 200, { who: bob, method: 'POST', body: { ids: [at.id, 999999] } })).seen, 1)
  assert.equal((await api(`/chat/groups/${GID}/seen`, 200, { who: bob, method: 'POST', body: { ids: [at.id] } })).seen, 0)
  g = await row(bob)
  assert.equal(g.at_me, 0)
  assert.equal(g.rel, null)
  assert.deepEqual(await mentions(bob), [])
  assert.deepEqual(await bell(bob), [])

  // 4. 回复我；从铃铛打开单条记为看过，铃铛全部已读也一样
  const reply = await send(alice, '回复你', { reply_to: mine.id })
  assert.deepEqual(await mentions(bob), [[reply.id, 'reply']])
  assert.equal((await row(bob)).rel.kind, 'reply')
  await api('/notifs/read', 200, { who: bob, method: 'POST', body: { item: { kind: 'chat_reply', meme_id: reply.id, user_id: alice.id, at: reply.created_at } } })
  assert.deepEqual(await mentions(bob), [])
  const again = await send(alice, `@${bob.username} 再来一次`)
  assert.deepEqual(await mentions(bob), [[again.id, 'at']])
  await api('/notifs/read', 200, { who: bob, method: 'POST', body: {} })
  assert.deepEqual(await mentions(bob), [])
  assert.equal((await row(bob)).at_me, 0)

  // 5. 撤回后不再算
  const gone = await send(alice, `@${bob.username} 马上撤回`)
  assert.equal((await row(bob)).at_me, 1)
  await api(`/chat/messages/${gone.id}`, 200, { who: alice, method: 'DELETE' })
  assert.equal((await row(bob)).at_me, 0)

  // 6. 通知等级与旧的免打扰开关同步
  assert.equal((await api(`/chat/groups/${GID}/notify`, 200, { who: bob, method: 'PUT', body: { level: 2 } })).notify_level, 2)
  g = await row(bob)
  assert.equal(g.notify_level, 2)
  assert.equal(g.muted, true)
  const quiet = await send(alice, `@${bob.username} 静音时仍可在群里查看`)
  assert.deepEqual(await mentions(bob), [[quiet.id, 'at']])
  assert.deepEqual(await bell(bob), [], '完全静音的群不应出现在铃铛内')
  assert.equal((await api(`/chat/groups/${GID}/mute`, 200, { who: bob, method: 'PUT', body: { muted: true } })).notify_level, 2, '旧开关打开时保留更严格的等级')
  assert.equal((await api(`/chat/groups/${GID}/mute`, 200, { who: bob, method: 'PUT', body: { muted: false } })).notify_level, 0)
  assert.equal((await api(`/chat/groups/${GID}/mute`, 200, { who: bob, method: 'PUT', body: { muted: true } })).notify_level, 1)
  await api(`/chat/groups/${GID}/notify`, 400, { who: bob, method: 'PUT', body: { level: 3 } })

  // 7. 实际可见的主消息流计数；撤回、自己发的和 BOT 空间的消息均不计入。
  const initialUnread = (await row(bob)).unread
  for (let i = 0; i < 105; i++) db.prepare("INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,seq) VALUES(?,?,?,unixepoch(),unixepoch(),(SELECT COALESCE(MAX(seq),0)+1 FROM chat_messages WHERE group_id=?))").run(GID, alice.id, '刷屏 ' + i, GID)
  const extra = db.prepare("INSERT INTO chat_messages(group_id,user_id,body,deleted,created_at,updated_at,seq) VALUES(?,?,?, ?,unixepoch(),unixepoch(),(SELECT COALESCE(MAX(seq),0)+1 FROM chat_messages WHERE group_id=?))")
  extra.run(GID, alice.id, '已撤回', 1, GID)
  extra.run(GID, bob.id, '自己发的', 0, GID)
  const bot = extra.run(GID, alice.id, 'BOT 空间', 0, GID)
  db.prepare("INSERT INTO chat_bot_space_messages(message_id,group_id,source) VALUES(?,?,'panel')").run(bot.lastInsertRowid, GID)
  g = await row(bob)
  assert.equal(g.unread, initialUnread + 105)

  // 匿名群的 24 小时保留期同样约束群列表预览与铃铛；以前的消息仍留在存储中。
  db.exec("INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(1,'匿名测试',unixepoch()-259200)")
  db.prepare('INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at) VALUES(1,?,unixepoch()-259200)').run(bob.id)
  db.prepare('UPDATE chat_members SET joined_at=unixepoch()-259200 WHERE group_id=1 AND user_id=?').run(bob.id)
  const expired = extra.run(1, alice.id, '过期的匿名提醒', 0, 1).lastInsertRowid
  db.prepare('UPDATE chat_messages SET created_at=unixepoch()-90000 WHERE id=?').run(expired)
  db.prepare("INSERT INTO chat_relevance(user_id,message_id,group_id,kind,created_at) VALUES(?,?,1,'at',unixepoch()-90000)").run(bob.id, expired)
  const anonGroup = (await groups(bob)).groups.find(x => x.id === 1)
  assert.equal(anonGroup.at_me, 0)
  assert.equal(anonGroup.rel, null)
  assert.equal((await api('/notifs', 200, {who:bob})).items.some(x => x.gid === 1 && x.meme_id === Number(expired)), false)

  // 铃铛即使只展示 60 条也返回完整计数。
  const beforeBell = (await api('/notifs', 200, {who:bob})).unread
  db.exec('BEGIN')
  for (let i=0;i<1005;i++) {
    const added=extra.run(GID,alice.id,'批量测试提醒',0,GID)
    db.prepare("INSERT INTO chat_relevance(user_id,message_id,group_id,kind,created_at) VALUES(?,?,?,'at',unixepoch())").run(bob.id,added.lastInsertRowid,GID)
  }
  db.exec('COMMIT')
  const largeBell = await api('/notifs', 200, {who:bob})
  assert.equal(largeBell.unread, beforeBell + 1005)
  assert.ok(largeBell.items.length <= 60)

  // 8. 私信：从第一条未读打开；免打扰后不计入总数
  const first = await api(`/dm/users/${bob.id}/messages`, 200, { who: alice, method: 'POST', body: { body: '在吗', nonce: nonce() } })
  const thread = first.thread_id
  await api(`/dm/threads/${thread}/messages`, 200, { who: alice, method: 'POST', body: { body: '有事找你', nonce: nonce() } })
  let list = await groups(bob)
  assert.equal(list.dm_unread, 2)
  assert.equal(list.dm_latest.thread, thread)
  let view = await api(`/dm/threads/${thread}/messages`, 200, { who: bob })
  assert.equal(view.thread.first_unread, first.message.id)
  assert.equal(view.thread.muted, false)
  assert.equal((await api(`/dm/threads/${thread}/mute`, 200, { who: bob, method: 'PUT', body: { muted: true } })).muted, true)
  list = await groups(bob)
  assert.equal(list.dm_unread, 0, '免打扰的私信不计入总数')
  const threads = (await api('/dm/threads', 200, { who: bob })).threads
  assert.equal(threads.find(t => t.id === thread).muted, 1)
  assert.equal(threads.find(t => t.id === thread).unread, 2)
  await api(`/dm/threads/${thread}/read`, 200, { who: bob, method: 'PUT', body: { through: view.messages.at(-1).id } })
  view = await api(`/dm/threads/${thread}/messages`, 200, { who: bob })
  assert.equal(view.thread.first_unread, 0)
  assert.equal(view.thread.muted, true)

  // 9. 设备推送：订阅时带范围，可单独修改；换推送地址时沿用旧设备的范围并删掉旧记录
  const keys = { p256dh: Buffer.alloc(65, 4).toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') }
  const endpoint = 'https://fcm.googleapis.com/fcm/send/chat-notify-fixture-a'
  await api('/push/subscription', 200, { who: bob, method: 'POST', body: { endpoint, keys, scope: 1 } })
  let status = await api('/push/status', 200, { who: bob, method: 'POST', body: { endpoint } })
  assert.deepEqual([status.enabled, status.scope], [true, 1])
  assert.equal((await api('/push/scope', 200, { who: bob, method: 'PUT', body: { endpoint, scope: 0 } })).scope, 0)
  await api('/push/scope', 404, { who: alice, method: 'PUT', body: { endpoint, scope: 1 } })
  await api('/push/scope', 200, { who: bob, method: 'PUT', body: { endpoint, scope: 1 } })
  const moved = 'https://fcm.googleapis.com/fcm/send/chat-notify-fixture-b'
  await api('/push/subscription', 409, { who: alice, method: 'POST', body: { endpoint: moved, keys, old_endpoint: endpoint } })
  assert.equal((await api('/push/status', 200, { who: alice, method: 'POST', body: { endpoint: moved } })).enabled, false)
  await api('/push/subscription', 200, { who: bob, method: 'POST', body: { endpoint: moved, keys, old_endpoint: endpoint } })
  status = await api('/push/status', 200, { who: bob, method: 'POST', body: { endpoint: moved } })
  assert.deepEqual([status.enabled, status.scope], [true, 1])
  assert.equal((await api('/push/status', 200, { who: bob, method: 'POST', body: { endpoint } })).enabled, false)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM web_push_subscriptions WHERE user_id=?').get(bob.id).n, 1)

  // 10. 站长另外信任的推送中继：只认配置里的完整主机名，其余要求（https、标准端口、有路径）不变
  for (const relay of ['https://push.example.org/upAbCdEf123456', 'https://relay.example.net/upAbCdEf123456']) {
    await api('/push/subscription', 200, { who: alice, method: 'POST', body: { endpoint: relay, keys } })
    assert.equal((await api('/push/status', 200, { who: alice, method: 'POST', body: { endpoint: relay } })).enabled, true)
    await api('/push/subscription', 200, { who: alice, method: 'DELETE', body: { endpoint: relay } })
  }
  for (const bad of ['https://other.example.org/up1', 'https://sub.push.example.org/up1', 'https://push.example.org.evil.test/up1',
    'https://push.example.org:8443/up1', 'http://push.example.org/up1', 'https://push.example.org/', 'https://user@push.example.org/up1'])
    await api('/push/subscription', 400, { who: alice, method: 'POST', body: { endpoint: bad, keys } })
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM web_push_subscriptions WHERE user_id=?').get(alice.id).n, 0)

  console.log('通知改版：和我有关三处一致、看过与已读分开、撤回清理、通知等级与旧开关同步、未读不封顶、私信免打扰与第一条未读、设备推送范围、额外的推送中继主机名均通过')
} catch (error) {
  console.error(logs)
  throw error
} finally {
  child?.kill()
  if (child && child.exitCode === null) await once(child, 'exit').catch(() => {})
  db.close()
  rmSync(root, { recursive: true, force: true })
}
