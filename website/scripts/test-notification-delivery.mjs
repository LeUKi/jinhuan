// Run with Node 24: node scripts/test-notification-delivery.mjs
import assert from 'node:assert/strict'
import { createECDH, createHash, randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { build } from 'esbuild'
import webpush from 'web-push'
import { D1Database } from '../server/d1.mjs'
import { initializeChatRealtimeTestDb } from './chat-realtime-test-db.mjs'

const require = createRequire(import.meta.url)
// Decode with the subscription's actual browser-side ECDH key.
const ece = createRequire(require.resolve('web-push'))('http_ece')
const website = fileURLToPath(new URL('../', import.meta.url))
const bundle = await build({ absWorkingDir: website, entryPoints: ['src/services/web-push.ts'],
  platform: 'node', target: 'node24', format: 'cjs', bundle: true, packages: 'external', write: false, logLevel: 'silent' })
const service = { exports: {} }
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(require, service, service.exports)
const { badgeCount, pushChatMessage, pushDm, runWebPush } = service.exports

const vapid = webpush.generateVAPIDKeys()
let nextUser = 1000
function fixture(t, extra = {}) {
  const DB = new D1Database(':memory:')
  t.after(() => DB.close())
  const db = DB.sqlite
  initializeChatRealtimeTestDb(db)
  const env = { DB, PUSH_VAPID_PUBLIC_KEY: vapid.publicKey, PUSH_VAPID_PRIVATE_KEY: vapid.privateKey, ...extra }
  let now = Math.floor(Date.now() / 1000)
  t.mock.method(Date, 'now', () => now * 1000)
  const advance = seconds => { now += seconds }
  const run = (sql, ...params) => db.prepare(sql).run(...params)
  const row = (sql, ...params) => db.prepare(sql).get(...params)
  const devices = new Map()
  const requests = []
  let status = 201
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    // No network path exists, even if the target or request shape is wrong.
    requests.push({ url: String(url), options })
    return new Response(null, { status })
  })
  function user() {
    const id = ++nextUser
    run('INSERT INTO users(id,username,created_at,updated_at,last_seen) VALUES(?,?,?,?,?)',
      id, 'delivery-' + id, now - 200000, now, now)
    return id
  }
  function device(uid, base = 'https://fcm.googleapis.com/fcm/send/') {
    const key = createECDH('prime256v1')
    const publicKey = key.generateKeys().toString('base64url')
    const auth = randomBytes(16)
    const id = 'device-' + uid, sid = 'session-' + uid, endpoint = base + id
    run('INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,?)', sid, uid, now + 100000)
    run('INSERT INTO web_push_subscriptions(id,user_id,session_id,endpoint,p256dh,auth,next_check_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',
      id, uid, sid, endpoint, publicKey, auth.toString('base64url'), now, now)
    const d = { uid, id, sid, endpoint, key, auth }
    devices.set(endpoint, d)
    return d
  }
  function received() {
    return requests.splice(0).map(({ url, options }) => {
      const d = devices.get(url)
      assert.ok(d, 'request must reach only a fixture subscription')
      assert.equal(options.method, 'POST')
      assert.equal(options.redirect, 'manual')
      assert.equal(new Headers(options.headers).get('content-encoding'), 'aes128gcm')
      const clear = ece.decrypt(Buffer.from(options.body), { version: 'aes128gcm', privateKey: d.key, authSecret: d.auth })
      const payload = JSON.parse(clear.toString())
      assert.equal(payload.binding, createHash('sha256').update(d.sid + d.id).digest('hex'))
      assert.doesNotMatch(clear.toString(), /fixture-private-body|delivery-\d+/)
      return { uid: d.uid, kind: payload.kind, url: payload.url, badge: payload.badge }
    })
  }
  function group(id, users) {
    run('INSERT INTO chat_groups(id,name,created_at) VALUES(?,?,?)', id, 'fixture', now - 200000)
    for (const uid of users) run('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(?,?,?)', id, uid, now - 190000)
  }
  function message(gid, sender, age = 0) {
    return Number(run('INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at) VALUES(?,?,?,?,?)',
      gid, sender, 'fixture-private-body', now - age, now - age).lastInsertRowid)
  }
  function relevant(gid, mid, recipient, age = 0) {
    run("INSERT INTO chat_relevance(user_id,message_id,group_id,kind,created_at) VALUES(?,?,?,'at',?)",
      recipient, mid, gid, now - age)
  }
  function thread(low, high) {
    return Number(run('INSERT INTO dm_threads(user_low,user_high,created_at) VALUES(?,?,?)', low, high, now).lastInsertRowid)
  }
  function dm(tid, sender) {
    const mid = Number(run('INSERT INTO dm_messages(thread_id,sender_id,body,client_nonce,created_at) VALUES(?,?,?,?,?)',
      tid, sender, 'fixture-private-body', crypto.randomUUID(), now).lastInsertRowid)
    run('UPDATE dm_threads SET last_message_id=?,last_at=? WHERE id=?', mid, now, tid)
    return mid
  }
  return { env, run, row, device, user, group, message, relevant, thread, dm, received, advance,
    setStatus: next => { status = next }, time: () => now, tick: () => runWebPush(env, now) }
}

const pendingCases = {
  eligible: () => {},
  leave: (f, d) => f.run('DELETE FROM chat_members WHERE group_id=8 AND user_id=?', d.uid),
  ban: (f, d) => f.run("INSERT INTO chat_bans(group_id,user_id,kind,created_at) VALUES(8,?,'kick',?)", d.uid, f.time()),
  mute: (f, d) => f.run('UPDATE chat_members SET notify_level=2 WHERE group_id=8 AND user_id=?', d.uid),
  changeScope: (f, d) => f.run('UPDATE web_push_subscriptions SET scope=1 WHERE id=?', d.id),
  expiredSession: (f, d) => f.run('UPDATE sessions SET expires_at=? WHERE id=?', f.time() - 1, d.sid),
  read: (f, d, mid) => f.run('UPDATE chat_members SET last_read=? WHERE group_id=8 AND user_id=?', mid, d.uid),
  withdraw: (f, d, mid) => f.run('UPDATE chat_messages SET deleted=1 WHERE id=?', mid),
}
for (const [scenario, change] of Object.entries(pendingCases)) {
  await test('pending ordinary message stays bound to its original group and subscription: ' + scenario, async t => {
    const f = fixture(t), recipient = f.user(), sender = f.user(), d = f.device(recipient)
    f.group(8, [recipient, sender]); f.group(9, [recipient, sender])
    const first = f.message(9, sender)
    await pushChatMessage(f.env, first)
    assert.deepEqual(f.received(), [{ uid: recipient, kind: 'group', url: '/chat/9', badge: 0 }])
    f.advance(1)
    const mid = f.message(8, sender)
    await pushChatMessage(f.env, mid)
    // A later unrelated unread message exists in another allowed group.
    f.message(9, sender)
    const queued = f.row('SELECT pending_at,last_message_id FROM web_push_subscriptions WHERE id=?', d.id)
    assert.equal(queued.last_message_id, mid)
    assert.equal(queued.pending_at, f.time())
    assert.deepEqual(f.received(), [])
    change(f, d, mid)
    f.advance(301)
    await f.tick()
    assert.deepEqual(f.received(), scenario === 'eligible' ? [{ uid: recipient, kind: 'group', url: '/chat/8', badge: 0 }] : [])
    await f.tick()
    assert.deepEqual(f.received(), [])
  })
}

for (const mode of ['immediate', 'cron']) {
  await test('both directions of adjacent DMs reach their distinct recipients: ' + mode, async t => {
    const f = fixture(t), low = f.user(), high = f.user(), tid = f.thread(low, high)
    f.device(low); f.device(high)
    const a = f.dm(tid, low), b = f.dm(tid, high)
    if (mode === 'immediate') { await pushDm(f.env, tid, a); await pushDm(f.env, tid, b) }
    else { f.advance(16); await f.tick() }
    assert.deepEqual(f.received().sort((x, y) => x.uid - y.uid),
      [low, high].map(uid => ({ uid, kind: 'dm', url: '/dm/' + tid, badge: 1 })))
    const cursors = f.row('SELECT push_low,push_high FROM dm_threads WHERE id=?', tid)
    assert.equal(cursors.push_high, a)
    assert.equal(cursors.push_low, b)
    f.advance(16); await f.tick()
    assert.deepEqual(f.received(), [])
  })
}

for (const kind of ['group', 'relevant', 'dm']) {
  await test('a transient provider failure is retried without replaying success: ' + kind, async t => {
    const f = fixture(t), recipient = f.user(), sender = f.user(), d = f.device(recipient)
    const tid = kind === 'dm' ? f.thread(recipient, sender) : null
    f.group(8, [recipient, sender])
    const mid = tid ? f.dm(tid, sender) : f.message(8, sender)
    if (kind === 'relevant') f.relevant(8, mid, recipient)
    f.setStatus(503)
    if (tid) await pushDm(f.env, tid, mid)
    else await pushChatMessage(f.env, mid)
    const first = f.received()
    assert.deepEqual(first.map(r => [r.uid, r.kind]), [[recipient, kind]])
    assert.equal(f.row('SELECT failures FROM web_push_subscriptions WHERE id=?', d.id).failures, 1)
    f.setStatus(201); f.advance(301); await f.tick()
    assert.deepEqual(f.received(), first)
    assert.equal(f.row('SELECT failures FROM web_push_subscriptions WHERE id=?', d.id).failures, 0)
    f.advance(301); await f.tick()
    assert.deepEqual(f.received(), [])
  })
}

await test('badge excludes expired anonymous mentions for an ordinary member, including delivered badge', async t => {
  const f = fixture(t), uid = f.user(), sender = f.user()
  f.device(uid); f.group(1, [uid, sender]); f.group(8, [uid, sender])
  f.relevant(1, f.message(1, sender, 86460), uid, 86460)
  f.relevant(1, f.message(1, sender, 60), uid, 60)
  assert.equal(await badgeCount(f.env, uid, ['at']), 1)
  assert.equal(await badgeCount({ ...f.env, ADMIN_USER_IDS: String(uid) }, uid, ['at']), 2)
  await pushChatMessage(f.env, f.message(8, sender))
  assert.deepEqual(f.received(), [{ uid, kind: 'group', url: '/chat/8', badge: 1 }])
})

const RELAY = 'https://push.example.org/up'
await test('a relay host the operator listed receives pushes; an unlisted one is disabled, not dropped', async t => {
  const trusted = fixture(t, { PUSH_EXTRA_ENDPOINT_HOSTS: 'push.example.org' })
  let recipient = trusted.user(), sender = trusted.user(), d = trusted.device(recipient, RELAY)
  let tid = trusted.thread(recipient, sender)
  await pushDm(trusted.env, tid, trusted.dm(tid, sender))
  assert.deepEqual(trusted.received().map(r => [r.uid, r.kind]), [[recipient, 'dm']])
  assert.ok(trusted.row('SELECT 1 AS ok FROM web_push_subscriptions WHERE id=?', d.id))

  const plain = fixture(t)
  recipient = plain.user(); sender = plain.user(); d = plain.device(recipient, RELAY)
  tid = plain.thread(recipient, sender)
  await pushDm(plain.env, tid, plain.dm(tid, sender))
  assert.deepEqual(plain.received(), [])
  assert.equal(plain.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id).enabled, 0)
})

await test('a briefly unreachable relay is re-checked after minutes; a browser push platform still waits hours', async t => {
  for (const [base, wait] of [[RELAY, 300], ['https://fcm.googleapis.com/fcm/send/', 6 * 3600]]) {
    const f = fixture(t, { PUSH_EXTRA_ENDPOINT_HOSTS: 'push.example.org' })
    const recipient = f.user(), sender = f.user(), d = f.device(recipient, base), tid = f.thread(recipient, sender)
    f.setStatus(503)
    await pushDm(f.env, tid, f.dm(tid, sender))
    for (let strike = 2; strike <= 3; strike++) { f.advance(301); await f.tick() }
    assert.equal(f.received().length, 3)
    const off = f.row('SELECT enabled,failures,next_check_at FROM web_push_subscriptions WHERE id=?', d.id)
    assert.deepEqual([off.enabled, off.failures, off.next_check_at - f.time()], [0, 3, wait])
    // 到点之前不碰它，到点后恢复（两次 tick 隔开 10 秒以上，不落进同一个合并窗口）
    f.setStatus(201); f.advance(wait - 11); await f.tick()
    assert.equal(f.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id).enabled, 0)
    f.advance(11); await f.tick()
    assert.equal(f.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id).enabled, 1)
  }
})

await test('a relay that answers 4xx is treated like any other broken subscription', async t => {
  const f = fixture(t, { PUSH_EXTRA_ENDPOINT_HOSTS: 'push.example.org' })
  const recipient = f.user(), sender = f.user(), d = f.device(recipient, RELAY), tid = f.thread(recipient, sender)
  f.setStatus(403)
  await pushDm(f.env, tid, f.dm(tid, sender))
  for (let strike = 2; strike <= 3; strike++) { f.advance(301); await f.tick() }
  const off = f.row('SELECT enabled,next_check_at FROM web_push_subscriptions WHERE id=?', d.id)
  assert.deepEqual([off.enabled, off.next_check_at - f.time()], [0, 6 * 3600])
})

await test('a re-enabled device counts failures from zero, so one more failure does not stop it again', async t => {
  const f = fixture(t, { PUSH_EXTRA_ENDPOINT_HOSTS: 'push.example.org' })
  const recipient = f.user(), sender = f.user(), d = f.device(recipient, RELAY), tid = f.thread(recipient, sender)
  const state = () => Object.values(f.row('SELECT enabled,failures FROM web_push_subscriptions WHERE id=?', d.id))
  f.setStatus(503)
  await pushDm(f.env, tid, f.dm(tid, sender))
  for (let strike = 2; strike <= 3; strike++) { f.advance(301); await f.tick() }
  assert.equal(f.received().length, 3)
  assert.deepEqual(state(), [0, 3])
  // 中继刚起来还不稳：重新启用后又失败一次，只记一次，不会马上再停用
  f.advance(300); await f.tick()
  assert.equal(f.received().length, 1)
  assert.deepEqual(state(), [1, 1])
  f.setStatus(201); f.advance(301); await f.tick()
  assert.deepEqual(f.received().map(r => [r.uid, r.kind]), [[recipient, 'dm']])
  assert.deepEqual(state(), [1, 0])
})

function pausedFixture(t, kind, base, pause) {
  const f = fixture(t, { PUSH_EXTRA_ENDPOINT_HOSTS: 'push.example.org' })
  const recipient = f.user(), sender = f.user(), d = f.device(recipient, base)
  const tid = kind === 'dm' ? f.thread(recipient, sender) : null
  f.group(8, [recipient, sender])
  // 设备连续失败 3 次后停用，到点再试
  f.run('UPDATE web_push_subscriptions SET enabled=0,failures=3,next_check_at=? WHERE id=?', f.time() + pause, d.id)
  const send = async () => {
    const mid = tid ? f.dm(tid, sender) : f.message(8, sender)
    if (tid) await pushDm(f.env, tid, mid)
    else { f.relevant(8, mid, recipient); await pushChatMessage(f.env, mid) }
    return mid
  }
  const claimed = mid => tid ? f.row('SELECT push_low FROM dm_threads WHERE id=?', tid).push_low >= mid
    : f.row('SELECT pushed_at FROM chat_relevance WHERE message_id=? AND user_id=?', mid, recipient).pushed_at !== null
  return { f, d, tid, recipient, send, claimed }
}

for (const kind of ['relevant', 'dm']) {
  await test('a mention or DM waits for a relay that is about to be retried, until the tick that re-enables it: ' + kind, async t => {
    const { f, d, recipient, send, claimed } = pausedFixture(t, kind, RELAY, 300)
    const first = await send()
    f.advance(60); await f.tick()
    assert.deepEqual(f.received(), [])
    assert.ok(!claimed(first))
    // 已经到点，定时任务还没跑到推送这一步：这时来的消息也等着，不会把前面压着的一起认领掉
    f.advance(240)
    const second = await send()
    assert.ok(!claimed(first) && !claimed(second))
    f.advance(20); await f.tick()
    assert.equal(f.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id).enabled, 1)
    assert.deepEqual(f.received().map(r => [r.uid, r.kind]), [[recipient, kind]])
    assert.ok(claimed(first) && claimed(second))
    f.advance(60); await f.tick()
    assert.deepEqual(f.received(), [])
  })

  await test('a mention or DM keeps waiting when the cron is minutes late to re-enable a relay: ' + kind, async t => {
    const { f, d, recipient, send, claimed } = pausedFixture(t, kind, RELAY, 300)
    const first = await send()
    // 到点后定时任务迟迟没跑到推送（被跳过，或者前面的任务拖了几分钟），这时又来一条
    f.advance(300 + 180)
    const second = await send()
    assert.ok(!claimed(first) && !claimed(second))
    f.advance(20); await f.tick()
    assert.equal(f.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id).enabled, 1)
    assert.deepEqual(f.received().map(r => [r.uid, r.kind]), [[recipient, kind]])
    assert.ok(claimed(first) && claimed(second))
  })

  await test('a six-hour pause of a browser push platform does not hold mentions or DMs: ' + kind, async t => {
    const { f, send, claimed } = pausedFixture(t, kind, 'https://fcm.googleapis.com/fcm/send/', 6 * 3600)
    assert.ok(claimed(await send()))
    assert.deepEqual(f.received(), [])
  })
}

await test('a paused relay taken off the list stops holding DMs at once', async t => {
  const { f, d, tid, send, claimed } = pausedFixture(t, 'dm', RELAY, 300)
  const mid = await send()
  assert.ok(!claimed(mid))
  // 停用期间站长撤掉了这个中继：定时任务不会再启用它，压着的私信下一分钟就认领，不再等
  delete f.env.PUSH_EXTRA_ENDPOINT_HOSTS
  f.advance(60); await f.tick()
  assert.equal(f.row('SELECT push_low FROM dm_threads WHERE id=?', tid).push_low, mid)
  f.advance(240); await f.tick()
  assert.equal(f.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id).enabled, 0)
  assert.deepEqual(f.received(), [])
})

await test('a device whose relay host is no longer listed stays disabled until the host is listed again', async t => {
  const f = fixture(t, { PUSH_EXTRA_ENDPOINT_HOSTS: 'push.example.org' })
  const recipient = f.user(), sender = f.user(), d = f.device(recipient, RELAY), tid = f.thread(recipient, sender)
  const enabled = () => f.row('SELECT enabled FROM web_push_subscriptions WHERE id=?', d.id)?.enabled
  // 站长暂时撤掉了这个中继：不发请求，只停用；定时任务不会重新启用它，也不会绕过白名单去推
  delete f.env.PUSH_EXTRA_ENDPOINT_HOSTS
  const missed = f.dm(tid, sender)
  await pushDm(f.env, tid, missed)
  assert.equal(enabled(), 0)
  // 这不算很快会重试：下一分钟照旧认领，恢复后不补推
  f.advance(60); await f.tick()
  assert.equal(f.row('SELECT push_low FROM dm_threads WHERE id=?', tid).push_low, missed)
  for (let i = 0; i < 3; i++) { f.advance(301); await f.tick() }
  assert.equal(enabled(), 0)
  assert.deepEqual(f.received(), [])
  // 主机重新被允许：定时任务启用它之前来的私信也等着，下一分钟恢复时推出
  f.env.PUSH_EXTRA_ENDPOINT_HOSTS = 'push.example.org'
  f.advance(60)
  const back = f.dm(tid, sender)
  await pushDm(f.env, tid, back)
  assert.deepEqual(f.received(), [])
  assert.equal(f.row('SELECT push_low FROM dm_threads WHERE id=?', tid).push_low, missed)
  f.advance(20); await f.tick()
  assert.equal(enabled(), 1)
  assert.deepEqual(f.received().map(r => [r.uid, r.kind]), [[recipient, 'dm']])
  assert.equal(f.row('SELECT push_low FROM dm_threads WHERE id=?', tid).push_low, back)
  // 推送平台说订阅已经没了（404 / 410）照旧删除
  f.setStatus(410); f.advance(11)
  await pushDm(f.env, tid, f.dm(tid, sender))
  assert.equal(f.received().length, 1)
  assert.equal(enabled(), undefined)
})
