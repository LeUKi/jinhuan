// 联机牌桌检查：几个人各自领自己的局面、各自提交操作，把整局打完。运行：node --test tests/unit/chat-duel-hub.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { createDuelHub } from '../../server/chat-duel.mjs'

const people = Array.from({ length: 8 }, (_, i) => ({ id: 101 + i, name: '群友' + i, avatar: '' }))
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
function memory() {
  const rows = new Map(), results = [], calls = []
  return { rows, results, calls, load: async () => [...rows.values()].map((data) => ({ data })), save: async (id, gid, data) => void rows.set(id, data), remove: async (id) => void rows.delete(id), result: async (r) => void results.push(r), call: async (r) => void calls.push(r) }
}
const status = (code) => (error) => error.status === code

// 一个自动点牌的群友：只看服务器发给他的那一份。
function guest(hub, gid, id, user, { until = () => false } = {}) {
  const me = { frames: 0, refused: 0, leaks: [], last: null, stop: false }
  let after = 0, epoch = '', rev = 0
  me.run = (async () => {
    while (!me.stop) {
      const f = await hub.look(gid, id, user.id, { rev, after, epoch }).catch((error) => { if (error.status === 404) return null; throw error })
      if (!f) return
      rev = f.rev
      me.last = f
      me.frames++
      const g = f.game
      if (!g) { if (f.state === 'ended') return; continue }
      if (epoch === f.epoch) for (const e of g.log) assert.ok(e.seq > after, '记录重复')
      after = g.seq
      epoch = f.epoch
      if (!g.ended) g.players.forEach((p, i) => {
        if (i === f.seat) return
        if ([p.hand, p.cargo, p.masks].some((x) => x !== undefined && typeof x !== 'number')) me.leaks.push('手牌')
        if (p.identity && p.identity !== '主公' && !p.dead) me.leaks.push('身份')
      })
      if (f.state === 'ended' || until(f)) return
      const p = g.pending
      if (!p) continue
      const act = (move) => { try { hub.command(gid, id, user, { do: 'act', move: { id: p.id, ...move } }); return true } catch (error) { if (error.status !== 409) throw error; me.refused++; return false } }
      // 单号座位关掉自动发动，每个能选的技能都要自己答。
      if (g.phase === 'play' && f.seat % 2 && !g.players[f.seat].wary) hub.command(gid, id, user, { do: 'ask', on: true })
      if (p.kind === 'play') {
        let done = false
        for (let n = 0; n < 6 && !done; n++) { const card = pick(g.players[f.seat].hand || [{}]); done = act({ card: card.no, name: card.name, target: pick(g.players.map((_, i) => i)) }) }
        if (!done) act({ skip: true })
      } else if (p.skip && Math.random() < 0.3) act({ skip: true })
      else if (p.kind === 'cards') act({ pick: p.choices.map((_, i) => i).slice(0, Math.max(1, p.min)) })
      else if (p.kind === 'players') act({ pick: pick(p.choices) })
      else if (p.kind === 'pick') act({ pick: 0 })
      else act({ pick: Math.floor(Math.random() * p.choices.length) })
    }
  })()
  return me
}
function room(hub, count, options, wants = []) {
  const { id } = hub.open(2, people[0], { options, want: wants[0] })
  for (let i = 1; i < count; i++) hub.command(2, id, people[i], { do: 'sit', want: wants[i] })
  for (let i = 1; i < count; i++) hub.command(2, id, people[i], { do: 'ready', on: true })
  if (hub.tables.get(id).seats.includes(null)) hub.command(2, id, people[0], { do: 'bot', seat: 'all' })
  return id
}

test('开桌规矩：坐满、准备、房主权限、踢人、换房主', async () => {
  const store = memory(), hub = createDuelHub({ store, speed: 100 })
  const { id } = hub.open(2, people[0], { options: { size: 3, identity: false }, call: true })
  assert.equal(store.calls.length, 1)
  assert.throws(() => hub.command(2, id, people[1], { do: 'start' }), status(403))
  assert.throws(() => hub.command(2, id, people[0], { do: 'start' }), /空位/)
  assert.throws(() => hub.command(3, id, people[1], { do: 'sit' }), status(404), '别的群进不来')
  hub.command(2, id, people[1], { do: 'sit' })
  hub.command(2, id, people[2], { do: 'sit' })
  assert.throws(() => hub.command(2, id, people[3], { do: 'sit' }), /坐满/)
  assert.equal(hub.tables.get(id).seats.every((seat) => seat.ready), true, '坐下就算准备好')
  hub.command(2, id, people[1], { do: 'sit' })
  assert.equal(hub.tables.get(id).seats[1].uid, people[1].id, '再点一次邀请不换位置')
  hub.command(2, id, people[1], { do: 'ready', on: false })
  assert.throws(() => hub.command(2, id, people[0], { do: 'start' }), /准备|空位/)
  assert.throws(() => hub.command(2, id, people[1], { do: 'kick', seat: 2 }), status(403))
  hub.command(2, id, people[0], { do: 'kick', seat: 2 })
  assert.throws(() => hub.command(2, id, people[2], { do: 'sit' }), status(403), '被请出去的人回不来')
  hub.command(2, id, people[0], { do: 'bot', seat: 2 })
  assert.throws(() => hub.command(2, id, people[0], { do: 'options', options: { size: 1 } }) && hub.command(2, id, people[0], { do: 'start' }), /准备|空位/)
  hub.command(2, id, people[0], { do: 'leave' })
  assert.equal(hub.tables.get(id).host, people[1].id)
  hub.command(2, id, people[1], { do: 'leave' })
  assert.equal(hub.tables.size, 0, '没人了就散桌')
  await hub.stop()
})
for (const [count, options] of [[2, { size: 2, identity: false }], [3, { size: 5 }], [5, { size: 5 }], [4, { size: 4 }], [8, { size: 8 }], [3, { size: 3, identity: false }]])
  test(`${count} 个真人打完 ${options.size} 人${options.identity === false ? '混战' : '身份场'}，谁都看不到别人的手牌和身份`, { timeout: 120000 }, async () => {
    const store = memory(), hub = createDuelHub({ store, speed: 200 })
    const id = room(hub, count, options)
    hub.command(2, id, people[0], { do: 'start' })
    const all = people.slice(0, count).map((user) => guest(hub, 2, id, user))
    const watcher = count < 8 && guest(hub, 2, id, people[7])
    await Promise.all([...all, watcher].filter(Boolean).map((g) => g.run))
    for (const g of [...all, watcher].filter(Boolean)) assert.deepEqual(g.leaks, [])
    assert.equal(all[0].last.state, 'ended')
    if (watcher) assert.equal(watcher.last.seat, -1)
    assert.equal(store.results[0].rows.length, count)
    // 再来一局
    hub.command(2, id, people[0], { do: 'again' })
    assert.equal(hub.tables.get(id).state, 'waiting')
    await hub.stop()
  })
test('不该你动、过期、伪造的操作都被拒绝，局面不变', { timeout: 60000 }, async () => {
  const hub = createDuelHub({ store: memory(), speed: 200 })
  const id = room(hub, 2, { size: 2, identity: false }, ['张飞', '貂蝉'])
  hub.command(2, id, people[0], { do: 'start' })
  const table = hub.tables.get(id)
  const { room: r } = table.duel
  while (r.phase === 'hero') { for (const p of r.players) if (p.pending) table.duel.expire(p); await sleep(1) }
  while (!r.players.some((p) => p.pending?.kind === 'play')) { for (const p of r.players) if (p.pending) table.duel.expire(p); await sleep(1) }
  const at = r.players.findIndex((p) => p.pending)
  const user = people.find((u) => u.id === table.seats[at].uid), other = people.find((u) => u.id === table.seats[1 - at].uid)
  const { pending } = r.players[at], before = JSON.stringify([r.players.map((p) => [p.hp, p.hand.length]), r.seq])
  const bad = (who, move) => assert.throws(() => hub.command(2, id, who, { do: 'act', move }), (e) => [400, 403, 409].includes(e.status))
  bad(other, { id: pending.id, skip: true })
  bad(people[5], { id: pending.id, skip: true })
  bad(user, { id: pending.id + 1, skip: true })
  bad(user, { id: pending.id, card: r.players[1 - at].hand[0].no, name: 'sha', target: 1 - at })
  bad(user, { id: pending.id, card: 9999, name: 'sha', target: 1 - at })
  bad(user, { id: pending.id, card: r.players[at].hand[0].no, name: 'wuzhong__', target: '__proto__' })
  bad(user, { id: pending.id, skill: 'constructor' })
  bad(user, null)
  assert.equal(JSON.stringify([r.players.map((p) => [p.hp, p.hand.length]), r.seq]), before)
  await hub.stop()
})
test('发呆两次交给电脑，说一声就能接回来', { timeout: 60000 }, async () => {
  const hub = createDuelHub({ store: memory(), speed: 100 })
  const id = room(hub, 2, { size: 2, identity: false, pace: 'fast' })
  hub.command(2, id, people[0], { do: 'start' })
  const table = hub.tables.get(id)
  for (let n = 0; n < 400 && !table.seats.some((s) => s.idle); n++) await sleep(20)
  const at = table.seats.findIndex((s) => s.idle)
  assert.ok(at >= 0 && table.duel.room.players[at].auto)
  if (table.state === 'playing') {
    hub.command(2, id, people.find((u) => u.id === table.seats[at].uid), { do: 'auto', on: false })
    assert.equal(table.duel.room.players[at].auto, false)
  }
  await hub.stop()
})
test('掉线十几秒交给电脑，重新连上自动接回来', { timeout: 60000 }, async () => {
  const hub = createDuelHub({ store: memory() })
  const id = room(hub, 2, { size: 2, identity: false, pace: 'slow' })
  hub.command(2, id, people[0], { do: 'start' })
  const table = hub.tables.get(id)
  const seat = table.seats.find((s) => s.uid === people[1].id), at = table.seats.indexOf(seat)
  const stay = setInterval(() => void hub.look(2, id, people[0].id, { rev: 0 }), 1000)
  for (let n = 0; n < 150 && !seat.away; n++) await sleep(100)
  assert.ok(seat.away && table.duel.room.players[at].auto)
  assert.ok(!table.seats[1 - at].away)
  await hub.look(2, id, people[1].id, { rev: 0 })
  assert.ok(!seat.away && !table.duel.room.players[at].auto)
  clearInterval(stay)
  await hub.stop()
})
test('服务器重启后接着打，手牌、体力、记录都对得上', { timeout: 120000 }, async () => {
  for (let round = 0; round < 6; round++) {
    const store = memory(), hub = createDuelHub({ store, speed: 200 })
    const id = room(hub, 3, { size: 5 })
    hub.command(2, id, people[0], { do: 'start' })
    const turns = 1 + round
    const all = people.slice(0, 3).map((user) => guest(hub, 2, id, user, { until: (f) => f.game.round >= turns }))
    await Promise.all(all.map((g) => g.run))
    if (hub.tables.get(id).state !== 'playing') { await hub.stop(); continue }
    const look = (h) => h.tables.get(id).duel.room.players.map((p) => [p.role, p.hp, p.identity, p.hand.map((c) => c.no)])
    await hub.stop()
    const saved = JSON.parse(store.rows.get(id)), before = look(hub)
    const next = createDuelHub({ store, speed: 200 })
    await next.ready
    const table = next.tables.get(id)
    assert.equal(table.broken, undefined)
    assert.equal(table.state, 'playing')
    assert.ok(saved.inputs.length > 0)
    if (table.duel.room.step === saved.step) assert.deepEqual(look(next), before)
    const rest = people.slice(0, 3).map((user) => guest(next, 2, id, user))
    await Promise.all(rest.map((g) => g.run))
    assert.equal(table.state, 'ended')
    assert.equal(store.results.length, 1)
    await next.stop()
  }
})
