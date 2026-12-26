import test from 'node:test'
import assert from 'node:assert/strict'
import { createEmojiUsage, orderTabs, readTabOrder, saveTabOrder } from '../../public/emoji-usage.js'

const DAY = 86400e3
function memory(initial = {}) {
  const data = new Map(Object.entries(initial))
  return { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k), data }
}

test('用得多的排前面，次数相同时最近用的在前', () => {
  let t = 1e12; const u = createEmojiUsage(memory(), () => t)
  u.hit('a'); t += 1000; u.hit('b'); t += 1000; u.hit('b'); t += 1000; u.hit('c')
  assert.deepEqual(u.frequent(), ['b', 'c', 'a'])
})

test('久不用的会退下去，最后从常用里消失', () => {
  let t = 1e12; const u = createEmojiUsage(memory(), () => t)
  for (let i = 0; i < 5; i++) u.hit('old')
  t += 30 * DAY; u.hit('new'); u.hit('new')
  assert.deepEqual(u.frequent(), ['new', 'old'])
  t += 120 * DAY; u.hit('fresh')
  assert.deepEqual(u.frequent(), ['fresh'])
})

test('置顶的固定在最前，取消后回到自动排序', () => {
  let t = 1e12; const u = createEmojiUsage(memory(), () => t)
  u.hit('a'); u.hit('a'); u.hit('b'); u.pin('z'); u.pin('b')
  assert.deepEqual(u.frequent(), ['z', 'b', 'a'])
  assert.equal(u.pinned('b'), true)
  u.unpin('b'); u.unpin('z')
  assert.deepEqual(u.frequent(), ['a', 'b'])
  t += 400 * DAY; u.pin('z')
  assert.deepEqual(u.frequent(), ['z'], '置顶不受时间影响')
})

test('从常用拿掉后不再出现，再用会重新计数', () => {
  const u = createEmojiUsage(memory(), () => 1e12)
  u.hit('a'); u.pin('a'); u.forget('a')
  assert.deepEqual(u.frequent(), [])
  u.hit('a'); assert.deepEqual(u.frequent(), ['a'])
})

test('旧的最近用过列表会带过来并保持先后', () => {
  const s = memory({ 'emo-recent': JSON.stringify(['x', 'y', 'z']) })
  const u = createEmojiUsage(s, () => 1e12)
  assert.deepEqual(u.frequent(), ['x', 'y', 'z'])
  u.hit('z'); assert.deepEqual(u.frequent(), ['z', 'x', 'y'])
})

test('只保留有限条目，损坏的数据不报错', () => {
  let t = 1e12; const s = memory({ 'emo-use': '{bad' }); const u = createEmojiUsage(s, () => t)
  for (let i = 0; i < 200; i++) { t += 1; u.hit('k' + i) }
  assert.equal(Object.keys(JSON.parse(s.data.get('emo-use')).use).length, 80)
  assert.equal(u.frequent().length, 32)
  const broken = createEmojiUsage(memory({ 'emo-use': JSON.stringify({ pins: 'no', use: { a: 'x', b: [1, 1e12] } }) }), () => 1e12)
  assert.deepEqual(broken.frequent(), ['b'])
})

test('分类顺序：存过的在前，新分类按默认顺序跟在后面', () => {
  const pages = ['fav', 'pick', 'p:B站', 'p:贴吧', 'p:牌局小人'].map(key => ({ key }))
  assert.deepEqual(orderTabs(pages, ['p:贴吧', 'fav', '已下架']).map(p => p.key), ['p:贴吧', 'fav', 'pick', 'p:B站', 'p:牌局小人'])
  assert.deepEqual(orderTabs(pages, []).map(p => p.key), pages.map(p => p.key))
  const s = memory(); saveTabOrder(s, ['a', 'b']); assert.deepEqual(readTabOrder(s), ['a', 'b'])
  saveTabOrder(s, []); assert.deepEqual(readTabOrder(s), [])
})
