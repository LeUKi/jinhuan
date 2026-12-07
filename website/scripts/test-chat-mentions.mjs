// 「和我有关」（chat_relevance）：发送、编辑时写入，撤回、退群时清理，群聊右下角 @ 按钮只列还没看过的。
// 使用完整的 schema.sql 和迁移，触发器（实时事件、撤回、退群）一并覆盖。
import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { Hono } from 'hono'
import { D1Database } from '../server/d1.mjs'
import { initializeChatRealtimeTestDb } from './chat-realtime-test-db.mjs'

// 入群和可见范围校验另有覆盖；这里换成从测试请求头取当前用户和群，只验证查询本身
const accessStub = {
  name: 'chat-access-stub',
  setup(b) {
    b.onResolve({ filter: /services\/chat-access$/ }, () => ({ path: 'chat-access', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'js', contents: 'export async function needHistoryReader(c){return {u:c.get("user"),g:c.get("group")}}' }))
  },
}
const website = fileURLToPath(new URL('../', import.meta.url))
const { outputFiles: [bundle] } = await build({
  stdin: { contents: "export * from './src/routes/chat-mentions.ts'; export * from './src/services/chat-relevance.ts'", resolveDir: website, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', write: false, plugins: [accessStub],
})
const { chatMentions, relevanceNames, newMessageRelevance, editedMessageRelevance, markRelevanceSeen, markAllRelevanceSeen, pruneRelevance } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64'))

const ME = 7, OTHER = 8, THIRD = 9, BOT = 10
async function fixture(t, { joined = 100, floor = 0, prefs = null } = {}) {
  const db = new D1Database(':memory:')
  t.after(() => db.close())
  initializeChatRealtimeTestDb(db.sqlite)
  db.sqlite.exec(`INSERT INTO users(id,username,kind,created_at,updated_at) VALUES
      (${ME},'tester','user',1,1),(${OTHER},'other','user',1,1),(${THIRD},'a_b','user',1,1),(${BOT},'robot','bot',1,1);
    INSERT INTO chat_groups(id,name,created_at) VALUES (1,'一群',1),(2,'二群',1);
    INSERT INTO chat_members(group_id,user_id,joined_at) VALUES (1,${ME},${joined}),(1,${OTHER},1),(1,${THIRD},1),(1,${BOT},1),(2,${ME},1),(2,${OTHER},1);`)
  const user = { id: ME, username: 'tester', notif_prefs: prefs && JSON.stringify(prefs) }
  const app = new Hono()
  app.use('*', async (c, next) => {
    c.set('user', user)
    c.set('group', { id: 1, joined_at: joined, history_floor: floor })
    await next()
  })
  app.route('/', chatMentions)
  app.onError((error, c) => c.json({ error: error.message }, error.status ?? 500))
  // 与 createChatMessage 一样：消息和「和我有关」放在同一批里写入
  const send = (id, from, body, { group = 1, reply = null, anon = [], at = 200 } = {}) => db.batch([
    db.prepare('INSERT INTO chat_messages(id,group_id,user_id,body,reply_to,created_at,updated_at) VALUES (?,?,?,?,?,?,?)').bind(id, group, from, body, reply, at, at),
    newMessageRelevance(db, group, relevanceNames(body), anon),
  ])
  const rows = (where = '1') => db.sqlite.prepare(`SELECT user_id AS user, message_id AS id, kind, seen_at AS seen, pushed_at AS pushed FROM chat_relevance WHERE ${where} ORDER BY message_id, user_id`).all()
    .map(r => ({ ...r }))
  const get = async (after) => {
    const res = await app.request('http://chat.test/api/chat/groups/1/mentions' + (after == null ? '' : '?after=' + after), {}, { DB: db })
    const text = await res.text()
    return { status: res.status, body: res.ok ? JSON.parse(text) : text }
  }
  return { db, send, rows, get, user }
}

test('点名的用户名：去掉引用、忽略大小写、前面紧挨字母或点的不算', () => {
  assert.deepEqual(relevanceNames('@Tester 你好 @other.x @a_b'), ['tester', 'other.x', 'a_b'])
  assert.deepEqual(relevanceNames('[quote=x]@tester 旧话[/quote] 没有点名'), [])
  assert.deepEqual(relevanceNames('mail@tester.com a.@tester'), [])
  assert.deepEqual(relevanceNames('@tester @TESTER'), ['tester'])
  assert.deepEqual(relevanceNames('@'+'a'.repeat(40)+' @Alice. @Coder',['Coder']), ['alice'])
  assert.deepEqual(relevanceNames('[quote]@tester 未闭合引用'), [])
  assert.deepEqual(relevanceNames('没有 at'), [])
})

test('发送时记下 @我 和回复我：同一人两者都有记 @，不含发送者、机器人和入群前的消息', async t => {
  const { send, rows } = await fixture(t, { joined: 150 })
  await send(10, ME, '我说的话')
  await send(11, OTHER, '回复你', { reply: 10 })
  await send(12, OTHER, '@tester 又回复又点名', { reply: 10 })
  await send(13, ME, '@tester 自己点自己')
  await send(14, OTHER, '@robot 叫机器人')
  await send(15, OTHER, '@tester 入群前', { at: 120 })
  await send(16, OTHER, '[quote]@tester[/quote] 引用里的不算')
  await send(17, OTHER, '@某个代号 匿名群点名', { anon: [ME] })
  await send(18, OTHER, '@a_b 不是我')
  assert.deepEqual(rows(), [
    { user: ME, id: 11, kind: 'reply', seen: null, pushed: null },
    { user: ME, id: 12, kind: 'at', seen: null, pushed: null },
    { user: ME, id: 17, kind: 'at', seen: null, pushed: null },
    { user: THIRD, id: 18, kind: 'at', seen: null, pushed: null },
  ])
})

test('@ 按钮按编号升序列出还没看过的；已读游标跳过的仍在，看过的不再出现', async t => {
  const { db, send, get } = await fixture(t)
  await send(10, ME, '我说的话')
  await send(20, OTHER, '@tester 看这里')
  await send(21, OTHER, '回复你一下', { reply: 10 })
  await send(22, OTHER, '和你无关')
  await send(24, OTHER, '@TESTER 大小写不敏感')
  await send(25, OTHER, '@tester 别的群', { group: 2 })
  await db.prepare('UPDATE chat_members SET last_read=99 WHERE group_id=1 AND user_id=?').bind(ME).run()
  let { status, body } = await get(0)
  assert.equal(status, 200)
  assert.deepEqual(body, { items: [{ id: 20, at: 200, kind: 'at' }, { id: 21, at: 200, kind: 'reply' }, { id: 24, at: 200, kind: 'at' }], more: false })
  await markRelevanceSeen(db, ME, [20, 24], 300).run()
  ;({ body } = await get(0))
  assert.deepEqual(body.items.map(x => x.id), [21])
  ;({ body } = await get(21))
  assert.deepEqual(body.items, [])
})

test('提醒设置关掉「群聊回复我」后不算和我有关', async t => {
  const { send, get } = await fixture(t, { prefs: { chat_reply: false } })
  await send(10, ME, '我说的话')
  await send(11, OTHER, '回复你', { reply: 10 })
  await send(12, OTHER, '@tester 点名')
  assert.deepEqual((await get(0)).body.items.map(x => x.id), [12])
})

test('可见范围：历史下界之前、入群之前的不列出', async t => {
  const { db, send, get } = await fixture(t, { joined: 100, floor: 15 })
  await send(12, OTHER, '@tester 低于历史下界')
  await send(30, OTHER, '@tester 可见')
  // 入群前的消息不会写入；这里直接补一条，确认读取时也按入群时间过滤
  await db.prepare("INSERT INTO chat_messages(id,group_id,user_id,body,created_at,updated_at) VALUES (31,1,?,'@tester 补的',50,50)").bind(OTHER).run()
  await db.prepare("INSERT INTO chat_relevance(user_id,message_id,group_id,kind,created_at) VALUES (?,31,1,'at',50)").bind(ME).run()
  assert.deepEqual((await get(0)).body.items.map(x => x.id), [30])
})

test('编辑后按新正文重算：去掉点名就删掉，新点名补上但不再推送，回复改成点名改类型', async t => {
  const { db, send, rows } = await fixture(t)
  await send(10, ME, '我说的话')
  await send(11, OTHER, '@tester 点名', { reply: null })
  await send(12, OTHER, '回复你', { reply: 10 })
  const edit = (id, body) => db.batch([
    db.prepare('UPDATE chat_messages SET body=? WHERE id=?').bind(body, id),
    ...editedMessageRelevance(db, id, relevanceNames(body), [], 400),
  ])
  await edit(11, '@a_b 改成点别人')
  await edit(12, '@tester 回复里又点名')
  assert.deepEqual(rows(), [
    { user: THIRD, id: 11, kind: 'at', seen: null, pushed: 400 },
    { user: ME, id: 12, kind: 'at', seen: null, pushed: null },
  ])
})

test('撤回、退群时清理；只有没看过的变化才发实时事件', async t => {
  const { db, send, rows } = await fixture(t)
  const events = () => db.sqlite.prepare("SELECT COUNT(*) AS n FROM chat_realtime_user_events WHERE user_id=? AND kind='read'").get(ME).n
  const start = events()
  await send(11, OTHER, '@tester 一')
  await send(12, OTHER, '@tester 二')
  await send(13, OTHER, '@tester 三')
  assert.equal(events(), start + 3)
  await markRelevanceSeen(db, ME, [11], 300).run()
  await markRelevanceSeen(db, ME, [11], 301).run()
  assert.equal(events(), start + 4, '重复记看过不再触发')
  await db.prepare('UPDATE chat_messages SET deleted=1 WHERE id=12').run()
  assert.deepEqual(rows().map(r => r.id), [11, 13])
  assert.equal(events(), start + 5)
  await db.prepare('DELETE FROM chat_members WHERE group_id=1 AND user_id=?').bind(ME).run()
  assert.deepEqual(rows(), [])
})

test('铃铛全部已读记下全部看过；90 天前的记录定期清理', async t => {
  const { db, send, rows } = await fixture(t)
  await send(11, OTHER, '@tester 旧的', { at: 1000 })
  await send(12, OTHER, '@tester 新的', { at: 1000 + 91 * 86400 })
  await markAllRelevanceSeen(db, ME, 5000).run()
  assert.deepEqual(rows().map(r => r.seen), [5000, 5000])
  await pruneRelevance(db, 1000 + 91 * 86400).run()
  assert.deepEqual(rows().map(r => r.id), [12])
})

test('一次最多 50 条，more 表示还有，可从最后一条接着要', async t => {
  const { send, get } = await fixture(t)
  for (let id = 100; id < 160; id++) await send(id, OTHER, `@tester 第 ${id} 条`)
  const first = await get(0)
  assert.equal(first.body.items.length, 50)
  assert.equal(first.body.more, true)
  const next = await get(first.body.items.at(-1).id)
  assert.deepEqual(next.body.items.map(x => x.id), Array.from({ length: 10 }, (_, i) => 150 + i))
  assert.equal(next.body.more, false)
})

test('after 不是非负整数时拒绝', async t => {
  const { get } = await fixture(t)
  assert.equal((await get(-1)).status, 400)
  assert.equal((await get('abc')).status, 400)
  assert.equal((await get(null)).status, 200)
})
