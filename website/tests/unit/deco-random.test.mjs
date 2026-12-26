import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanDecoRandom, dailyRollDue, ownedForRandom, randomDay, rollDeco } from '../../public/deco-random.js'

test('设置只保留认识的分类和合法的条目', () => {
  const c = cleanDecoRandom({ daily: true, day: '2026-12-26', extra: 1, kinds: { frame: ['a-b', 'a-b', '<x>', 5], bogus: ['x'], badge: 'no' } })
  assert.deepEqual(c, { daily: true, day: '2026-12-26', kinds: { frame: ['a-b'] } })
  assert.equal(cleanDecoRandom({ daily: false }), null)
  assert.equal(cleanDecoRandom('x'), null)
  assert.equal(cleanDecoRandom({ kinds: { frame: Array.from({ length: 200 }, (_, i) => 'k' + i) } }).kinds.frame.length, 80)
})

test('每天只换一次，按北京时间跨天', () => {
  const at = Date.UTC(2026, 11, 26, 15, 59) // 北京时间 26 日 23:59
  assert.equal(randomDay(at), '2026-12-26')
  assert.equal(randomDay(at + 60_000), '2026-12-27')
  assert.equal(dailyRollDue({ daily: true, day: '2026-12-26', kinds: { frame: [] } }, at), false)
  assert.equal(dailyRollDue({ daily: true, day: '2026-12-26', kinds: { frame: [] } }, at + 60_000), true)
  assert.equal(dailyRollDue({ day: '2026-12-01', kinds: { frame: [] } }, at), false)
  assert.equal(dailyRollDue({ daily: true }, at), false)
})

test('只在勾选且拥有的装扮里抽，没参与的分类不动', () => {
  const owned = { frame: ['f1', 'f2'], bubble: ['b1'], badge: ['night'] }
  const cur = { t: '摸鱼', bd: 'water', community: { frame: 'f1', reply: 'r9' } }
  for (let i = 0; i < 50; i++) {
    const { deco, changed } = rollDeco(cur, { kinds: { frame: ['f2', 'f3-not-owned'], bubble: ['zz-not-owned'] } }, owned)
    assert.equal(deco.community.frame, 'f2')
    assert.equal(deco.community.reply, 'r9')
    assert.equal(deco.community.bubble, undefined)
    assert.equal(deco.bd, 'water')
    assert.deepEqual(changed, ['frame'])
  }
  assert.deepEqual(cur.community, { frame: 'f1', reply: 'r9' })
})

test('候选多于一件时不会抽到正戴着的；空数组表示这一类全部参与', () => {
  const owned = { frame: ['f1', 'f2', 'f3'] }
  const seen = new Set()
  for (let i = 0; i < 200; i++) seen.add(rollDeco({ community: { frame: 'f1' } }, { kinds: { frame: [] } }, owned).deco.community.frame)
  assert.deepEqual([...seen].sort(), ['f2', 'f3'])
  assert.deepEqual(rollDeco({ community: { frame: 'f1' } }, { kinds: { frame: ['f1'] } }, owned).changed, [])
})

test('换套装时先清掉旧套装的字段，换气泡时取下精选气泡', () => {
  const owned = ownedForRandom({ raffle: [{ id: 'cat', name: '猫', enabled: true, level: 3, permanent_level: 2 }, { id: 'trial', enabled: true, level: 1, permanent_level: 0 }],
    official: [{ id: 'mod' }], unlocks: [], badges: [{ id: 'night', n: 2 }, { id: 'gone', n: 0 }],
    skins: [{ id: 'sk-a', name: 'A', components: { bubble: true, frame: true } }, { id: 'sk-b', name: 'B', archived: true, components: { frame: true } }, { id: 'sk-c', name: 'C', components: { bubble: true } }], bubbles: ['sk-a'] })
  assert.deepEqual(owned.outfit.map((x) => x.key), ['ft:cat', 'ot:mod'])
  assert.deepEqual(owned.badge.map((x) => x.key), ['night'])
  assert.deepEqual(owned.bubble.map((x) => x.key), ['sk-a'])
  assert.deepEqual(owned.frame.map((x) => x.key), ['sk-a'])
  const { deco } = rollDeco({ ot: 'mod', bb: 'aurora', badge_mode: 'none' }, { kinds: { outfit: ['ft:cat'], bubble: [], badge: [] } }, owned, () => 0)
  assert.equal(deco.ot, undefined)
  assert.deepEqual([deco.ft, deco.fn, deco.fl, deco.fp], ['cat', 3, 2, 2])
  assert.equal(deco.bb, undefined)
  assert.equal(deco.community.bubble, 'sk-a')
  assert.deepEqual([deco.bd, deco.badge_mode], ['night', 'custom'])
})
