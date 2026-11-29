// 群聊右下角 @ 按钮的数据接口：只返回读位置之后、可见范围内、别人发的未撤回的 @我 / 回复我
import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { Hono } from 'hono'
import { D1Database } from '../server/d1.mjs'

// 入群校验另有覆盖；这里换成从测试请求头取当前用户和群，只验证查询本身
const memberStub = {
  name: 'chat-access-stub',
  setup(b) {
    b.onResolve({ filter: /services\/chat-access$/ }, () => ({ path: 'chat-access', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'js', contents: 'export async function needMember(c){return {u:c.get("user"),g:c.get("group")}}' }))
  },
}
const { outputFiles: [bundle] } = await build({
  entryPoints: [fileURLToPath(new URL('../src/routes/chat-mentions.ts', import.meta.url))],
  bundle: true, format: 'esm', platform: 'node', write: false, plugins: [memberStub],
})
const { chatMentions } = await import('data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64'))

const ME = 7, OTHER = 8
async function fixture(t, { joined = 100, floor = 0, username = 'tester' } = {}) {
  const db = new D1Database(':memory:')
  t.after(() => db.close())
  await db.exec(`CREATE TABLE chat_messages (id INTEGER PRIMARY KEY, group_id INTEGER NOT NULL, user_id INTEGER NOT NULL, body TEXT NOT NULL DEFAULT '',
      reply_to INTEGER, deleted INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    CREATE TABLE anon_mentions (message_id INTEGER NOT NULL, user_id INTEGER NOT NULL, PRIMARY KEY (message_id, user_id));`)
  const app = new Hono()
  app.use('*', async (c, next) => {
    c.set('user', { id: ME, username })
    c.set('group', { id: 1, joined_at: joined, history_floor: floor })
    await next()
  })
  app.route('/', chatMentions)
  app.onError((error, c) => c.json({ error: error.message }, error.status ?? 500))
  const add = (id, user, body, { group = 1, reply = null, deleted = 0, at = 200 } = {}) =>
    db.prepare('INSERT INTO chat_messages (id, group_id, user_id, body, reply_to, deleted, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, group, user, body, reply, deleted, at).run()
  const get = async (after) => {
    const res = await app.request('http://chat.test/api/chat/groups/1/mentions' + (after == null ? '' : '?after=' + after), {}, { DB: db })
    const text = await res.text()
    return { status: res.status, body: res.ok ? JSON.parse(text) : text }
  }
  return { db, add, get }
}

test('按编号升序返回读位置之后的 @我 和回复我', async t => {
  const { add, get } = await fixture(t)
  await add(10, ME, '我自己发的')
  await add(11, OTHER, '旧的 @tester 已读过')
  await add(20, OTHER, '@tester 看这里')
  await add(21, OTHER, '回复你一下', { reply: 10 })
  await add(22, OTHER, '和你无关')
  await add(23, OTHER, '回复别人', { reply: 22 })
  await add(24, OTHER, '@TESTER 大小写不敏感')
  const { status, body } = await get(11)
  assert.equal(status, 200)
  assert.deepEqual(body, { items: [
    { id: 20, at: 200, kind: 'at' },
    { id: 21, at: 200, kind: 'reply' },
    { id: 24, at: 200, kind: 'at' },
  ], more: false })
})

test('不返回自己发的、撤回的、别的群的和可见范围之外的消息', async t => {
  const { add, get } = await fixture(t, { joined: 100, floor: 15 })
  await add(5, ME, '入群前我发的')
  await add(12, OTHER, '@tester 低于历史下界')
  await add(16, ME, '@tester 自己 @ 自己')
  await add(17, OTHER, '@tester 已撤回', { deleted: 1 })
  await add(18, OTHER, '@tester 别的群', { group: 2 })
  await add(19, OTHER, '@tester 入群前', { at: 50 })
  await add(30, OTHER, '@tester 可见')
  const { body } = await get(0)
  assert.deepEqual(body.items.map(x => x.id), [30])
})

test('匿名群的 @ 记录在 anon_mentions；用户名里的 LIKE 通配符按字面匹配', async t => {
  const { db, add, get } = await fixture(t, { username: 'a_b' })
  await add(20, OTHER, '@某个匿名代号 你好')
  await db.prepare('INSERT INTO anon_mentions (message_id, user_id) VALUES (20, ?)').bind(ME).run()
  await add(21, OTHER, '@axb 不是我')
  await add(22, OTHER, '@a_b 是我')
  const { body } = await get(0)
  assert.deepEqual(body.items.map(x => x.id), [20, 22])
})

test('一次最多 50 条，more 表示还有，可从最后一条接着要', async t => {
  const { add, get } = await fixture(t)
  for (let id = 100; id < 160; id++) await add(id, OTHER, `@tester 第 ${id} 条`)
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
