// 「抽一下」接口测试：权限、1 群隐私（主动加入 / 匿名 / 退出 / 持有者）、内容审核边界、D币原子性与并发。
// Run after npm run build:server. Uses an isolated local SQLite database and object store.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { D1Database } from '../server/d1.mjs'
import { testLegacyPortraitIsolation } from './test-draw-portraits.mjs'

const website = fileURLToPath(new URL('../', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'draw-test-'))
const key = 'draw-test-local-fixture-key'
// 与 /auth/dev 的 devId 一致，用来提前把站长写进 ADMIN_USER_IDS
const devId = (name) => -(Number.parseInt(createHash('sha256').update('dev:' + name.toLowerCase()).digest('hex').slice(0, 12), 16) % 0xe8d4a51000) - 1
const OWNER = 'draw-owner'
mkdirSync(join(root, 'data/db'), { recursive: true })
mkdirSync(join(root, 'config'))
writeFileSync(join(root, 'config/.env'), `DEV_LOGIN_KEY=${key}\nRATE_LIMIT=off\nMAIN_ACTIVATION=off\nADMIN_USER_IDS=${devId(OWNER)}\n`, { mode: 0o600 })
const db = new DatabaseSync(join(root, 'data/db/meme-hall.sqlite'))
const listener = createServer().listen(0, '127.0.0.1')
await once(listener, 'listening')
const port = listener.address().port
await new Promise(resolve => listener.close(resolve))
const origin = `http://127.0.0.1:${port}`
let child, d1, logs = ''
const passed = []
const ok = (name) => passed.push(name)

async function login(username, { admin = false, old = true, group1 = true } = {}) {
  const result = await fetch(origin + '/auth/dev', { method: 'POST', redirect: 'manual',
    body: new URLSearchParams({ key, username, admin: admin ? '1' : '0', tl: '2' }) })
  assert.equal(result.status, 302)
  const id = db.prepare('SELECT id FROM users WHERE username=?').get(username).id
  if (old) db.prepare('UPDATE users SET created_at=unixepoch()-40*86400 WHERE id=?').run(id) // 不是新用户
  if (group1) db.prepare('INSERT OR IGNORE INTO chat_members(group_id,user_id,joined_at) VALUES(1,?,unixepoch()-10*86400)').run(id)
  return { id, username, cookie: result.headers.getSetCookie().find(c => c.startsWith('sid=')).split(';')[0] }
}

async function call(path, { user, method = 'GET', body, from = origin } = {}) {
  const headers = { origin: from }
  if (user) headers.cookie = user.cookie
  if (body) { headers['content-type'] = 'application/json'; body = JSON.stringify(body) }
  const res = await fetch(origin + '/api' + path, { method, headers, body })
  return { status: res.status, data: await res.json().catch(() => null) }
}
async function api(path, expected, opts = {}) {
  const { status, data } = await call(path, opts)
  assert.equal(status, expected, `${opts.method || 'GET'} ${path}: ${data?.error || 'unexpected status'}`)
  return data
}
const balance = (uid) => Number(db.prepare('SELECT balance FROM coin52_wallets WHERE user_id=?').get(uid)?.balance ?? 0)
const setBalance = (uid, n) => {
  db.prepare('INSERT OR IGNORE INTO coin52_wallets(user_id,updated_at) VALUES(?,unixepoch())').run(uid)
  db.prepare('UPDATE coin52_wallets SET balance=? WHERE user_id=?').run(n, uid)
}
const open = (user, body) => call('/draw/open', { user, method: 'POST', body: { request_id: randomUUID(), ...body } })
const buy = (user, packId) => call('/draw/market/buy', { user, method: 'POST', body: { pack_id: packId } })

try {
  db.exec(readFileSync(join(website, 'schema.sql'), 'utf8'))
  // schema.sql 是 2026-11-25 的生产快照，之后的迁移在这里补上；快照里也没有 1 群匿名的表（0180–0183），一并补上
  for (const file of readdirSync(join(website, 'migrations')).filter(f => (f >= '0180' && f < '0190') || f >= '0222').sort()) db.exec(readFileSync(join(website, 'migrations', file), 'utf8'))
  db.exec("INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES (1,'迷友',unixepoch()-60)")
  child = spawn(process.execPath, ['server/main.mjs'], { cwd: website, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), MEME_ROOT: root, ENV_FILE: join(root, 'config/.env'), CLIENT_DIR: join(website, 'public'), DISABLE_CRON: '1' } })
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { logs = (logs + chunk).slice(-12000) })
  let ready = false
  for (let i = 0; i < 150 && child.exitCode === null; i++) {
    if (await fetch(origin + '/api/me').then(r => r.ok).catch(() => false)) { ready = true; break }
    await delay(50)
  }
  assert.ok(ready, 'local server did not start')

  const owner = await login(OWNER, { admin: true })
  const alice = await login('draw-alice')   // 1 群实名，主动加入
  const bob = await login('draw-bob')       // 1 群开着匿名，也点了加入
  const carol = await login('draw-carol')   // 1 群实名，没加入（默认）
  const dave = await login('draw-dave', { group1: false }) // 普通玩家
  const erin = await login('draw-erin', { group1: false })
  const newbie = await login('draw-newbie', { old: false, group1: false })
  db.prepare('INSERT INTO anon_members(group_id,user_id,anon,changed_at) VALUES(1,?,1,unixepoch()-5*86400)').run(bob.id)

  // ---------- 路由与权限 ----------
  assert.equal((await call('/draw/home')).status, 401); ok('未登录不能进')
  const nb = await call('/draw/home', { user: newbie })
  assert.equal(nb.status, 403); assert.equal(nb.data.code, 'newbie_locked'); ok('新用户被挡（会看到真实群友卡面）')
  assert.equal((await call('/draw/opt-out', { user: alice, method: 'PUT', body: { on: false }, from: 'https://evil.example' })).status, 403); ok('跨站写入被拒')
  const home = await api('/draw/home', 200, { user: dave })
  assert.equal(home.player.opt_out, true, '默认不在卡池'); assert.equal(home.jinhuan_member_count, 0); ok('默认不加入群像卡池')

  for (const u of [alice, bob]) await api('/draw/opt-out', 200, { user: u, method: 'PUT', body: { on: false } })
  const pool = (await api('/draw/pool-members?q=draw', 200, { user: dave })).members.map(m => m.username)
  assert.deepEqual(pool.sort(), ['draw-alice','draw-bob']); ok('主动报名的群友均进池，未报名的站长和群友不进池')
  assert.equal((await api('/draw/my-profile', 200, { user: bob })).me.in_outer_pool, true)
  await api('/draw/opt-out', 200, { user: bob, method: 'PUT', body: { on: true } })
  db.prepare('INSERT INTO anon_members(group_id,user_id,anon,changed_at) VALUES(1,?,1,unixepoch())').run(alice.id)

  // ---------- 隐私：旧卡随本人状态隐藏 ----------
  const gift = await api('/draw/gift', 200, { user: dave, method: 'POST', body: { code: 'HUANHUAN' } })
  assert.equal(gift.card.target_user_id, alice.id); assert.equal(gift.card.name.includes('draw-alice'), true)
  const cardId = gift.card.id
  const seen = async () => (await api('/draw/collection', 200, { user: dave })).cards.find(c => c.id === cardId)
  await api('/draw/opt-out', 200, { user: alice, method: 'PUT', body: { on: true } })
  let c = await seen()
  assert.equal(c.name, '尽欢群友'); assert.equal(c.avatar, null); assert.equal(c.username, null); assert.equal(c.target_user_id, null)
  assert.ok(!JSON.stringify(c).includes('draw-alice')); ok('退出后旧卡隐藏名字/头像/用户名/天赋')
  await api('/draw/opt-out', 200, { user: alice, method: 'PUT', body: { on: false } })
  assert.equal((await seen()).target_user_id, alice.id)
  const visible = await seen()
  db.prepare('UPDATE anon_members SET anon=0 WHERE user_id=?').run(alice.id)
  assert.deepEqual(await seen(), visible)
  db.prepare('UPDATE anon_members SET anon=1 WHERE user_id=?').run(alice.id)
  assert.deepEqual(await seen(), visible)
  assert.equal((await api('/draw/cards/' + cardId, 200, { user: erin })).card.target_user_id, alice.id)
  ok('匿名时可获卡，切换匿名不改变旧卡、头像、天赋或晒卡详情')

  const other = await api('/draw/cards/' + cardId, 200, { user: erin })
  assert.equal(other.holder, null); assert.equal(other.card.batch_id, '')
  assert.equal((await api('/draw/cards/' + cardId, 200, { user: dave })).holder.id, dave.id); ok('晒卡编号查不到持有者（本人除外）')
  const lb = await api('/draw/leaderboard', 200, { user: erin })
  assert.ok(lb.best_cards.length > 0 && lb.best_cards.every(x => x.card.id === '' && x.card.batch_id === '')); ok('榜单不带卡牌编号')

  // ---------- 卡面配置与投稿 ----------
  for (const image of ['https://tracker.example/p.gif', '/img/../api/me']) {
    assert.equal((await call('/draw/my-profile', { user: alice, method: 'PUT', body: { forms: { N: { custom_bg: image } } } })).status, 400)
  }
  const prof = await api('/draw/my-profile', 200, { user: alice, method: 'PUT', body: { forms: {
    N: { talents: [{ name: '冒名', desc: 'x', rarity: 'N', by_uid: carol.id, by_name: 'draw-carol' }] },
    R: { custom_avatar: origin + '/img/a/ok.webp', custom_bg: '/draw-bg/tech.webp' } } } })
  assert.equal(prof.profile.forms.N.custom_avatar, ''); assert.equal(prof.profile.forms.N.custom_bg, '')
  assert.equal(prof.profile.forms.R.custom_avatar, '/img/a/ok.webp'); assert.equal(prof.profile.forms.R.custom_bg, '/draw-bg/tech.webp')
  assert.equal(prof.profile.forms.N.talents[0].by_name, undefined); ok('卡面图片只收站内地址；不能伪造投稿署名')
  assert.equal((await call('/draw/my-profile', { user: dave, method: 'PUT', body: { target_user_id: alice.id, forms: {} } })).status, 403); ok('不能改别人的卡面')

  assert.equal((await call('/draw/submissions', { user: dave, method: 'POST', body: { target_user_id: carol.id, kind: 'quote', content: '写没加入的人' } })).status, 404)
  assert.equal((await call('/draw/submissions', { user: dave, method: 'POST', body: { target_user_id: bob.id, kind: 'quote', content: '已明确退出的人' } })).status, 404); ok('不能给未加入或明确退出的人投稿')
  const sub = (await api('/draw/submissions', 200, { user: dave, method: 'POST', body: { target_user_id: alice.id, kind: 'title', content: '早睡冠军'.repeat(10) } })).submission
  assert.equal(sub.content.length, 18); ok('投稿长度截断')
  assert.equal((await call(`/draw/submissions/${sub.id}/review`, { user: owner, method: 'POST', body: { action: 'approve' } })).status, 403); ok('站长不能替本人采纳')
  assert.equal((await call(`/draw/submissions/${sub.id}/review`, { user: erin, method: 'POST', body: { action: 'reject' } })).status, 403)
  await api(`/draw/submissions/${sub.id}/review`, 200, { user: alice, method: 'POST', body: { action: 'approve' } })
  const sub2 = (await api('/draw/submissions', 200, { user: dave, method: 'POST', body: { target_user_id: alice.id, kind: 'quote', content: '不当内容' } })).submission
  await api(`/draw/submissions/${sub2.id}/review`, 200, { user: owner, method: 'POST', body: { action: 'reject' } }); ok('本人采纳、站长可婉拒')

  // ---------- 创意工坊 ----------
  setBalance(dave.id, 0)
  const pack = (await api('/draw/custom-packs', 200, { user: dave, method: 'POST', body: { name: '测试包', card_count: 10, min_rarity: 'N', price: 0 } })).pack
  assert.equal(pack.price, 1700)
  const urCard = { pack_id: pack.id, name: '自制满分', rarity: 'UR', stats: [100, 100, 100, 100, 100, 100] }
  assert.equal((await call('/draw/custom-cards', { user: dave, method: 'POST', body: { ...urCard, pack_id: 'mix-basic' } })).status, 403); ok('普通用户不能往官方包挂卡')
  const made = (await api('/draw/custom-cards', 200, { user: dave, method: 'POST', body: urCard })).card
  assert.equal(made.custom_avatar, '')
  assert.equal((await call('/draw/custom-cards', { user: dave, method: 'POST', body: { ...urCard, custom_avatar: 'https://tracker.example/a.png' } })).status, 400)
  assert.equal((await call('/draw/custom-cards', { user: erin, method: 'POST', body: { ...urCard, pack_id: pack.id } })).status, 403); ok('不能往别人的卡包挂卡；外链头像被拒绝')
  const edit = { card_ids: [made.id], set_title: true, title: '新标题' }
  await api('/draw/custom-cards/batch', 403, { user: erin, method: 'POST', body: edit })
  const updated = await api('/draw/custom-cards/batch', 200, { user: dave, method: 'POST', body: edit })
  assert.equal(updated.updated, 1)
  assert.equal(db.prepare('SELECT title FROM draw_custom_cards WHERE id=?').get(made.id).title, edit.title); ok('仅本人可以批量编辑自己的卡牌')
  assert.equal((await call('/draw/custom-cards', { user: erin, method: 'POST', body: { ...urCard, id: made.id } })).status, 403)
  await api('/draw/custom-cards/' + made.id, 200, { user: owner, method: 'DELETE' })
  await api('/draw/custom-cards', 200, { user: dave, method: 'POST', body: urCard }); ok('管理员可以下架共创卡')

  // 只有 UR 共创卡的最低价包：稀有度仍按掷骰，六维按稀有度夹住
  setBalance(dave.id, 1700 * 3); const daveBefore = balance(dave.id), ownerBefore = balance(owner.id)
  const rar = []
  assert.equal((await open(dave, { pack_id: pack.id, use_free: false })).status, 409); ok('背包空时须先买包')
  for (let i = 0; i < 3; i++) {
    assert.equal((await buy(dave, pack.id)).status, 200)
    const r = await open(dave, { pack_id: pack.id, use_free: false })
    assert.equal(r.status, 200, r.data?.error)
    rar.push(...r.data.cards)
  }
  assert.ok(rar.some(x => x.rarity !== 'UR'), '只放 UR 卡不应每张都出 UR')
  // 正常掷出的 UR 可以满分，其他稀有度不会
  assert.ok(rar.every(x => x.rarity === 'UR' || x.score < 100)); ok('共创包不能刷 UR / 满分')
  assert.equal(balance(dave.id), daveBefore - 5100); assert.equal(balance(owner.id), ownerBefore + 5100); ok('付费转给站长，账目平衡')

  // ---------- D币并发 ----------
  // 1) 余额只够一包时并发买：只成功一次
  setBalance(erin.id, 250)
  assert.equal((await buy(erin, 'theme-world')).status, 409); ok('货架专属包不能绕过槽位购买')
  const shots = await Promise.all(Array.from({ length: 6 }, () => buy(erin, 'mix-basic')))
  assert.equal(shots.filter(s => s.status === 200).length, 1, shots.map(s => s.status).join(','))
  assert.equal(balance(erin.id), 50)
  assert.equal(db.prepare("SELECT COUNT(*) n FROM coin52_ledger WHERE user_id=? AND kind='draw-market-buy'").get(erin.id).n, 1); ok('并发购买不会多扣/多发')
  // 2) 同一个开包请求编号重放：只消耗一份库存
  const rid = randomUUID()
  const [a1, a2] = await Promise.all([open(erin, { request_id: rid, pack_id: 'mix-basic', use_free: false }), open(erin, { request_id: rid, pack_id: 'mix-basic', use_free: false })])
  assert.ok([a1, a2].some(x => x.status === 200))
  assert.equal((await open(erin, { request_id: rid, pack_id: 'mix-basic', use_free: false })).status, 200)
  assert.equal(db.prepare("SELECT qty FROM draw_pack_inventory WHERE user_id=? AND pack_id='mix-basic'").get(erin.id)?.qty ?? 0, 0)
  assert.equal(balance(erin.id), 50); ok('同一请求编号幂等')
  // 3) 免费包只剩 1 个、余额 0：并发只开出一包
  db.prepare('UPDATE draw_players SET free_packs=1,free_refill_at=unixepoch() WHERE user_id=?').run(erin.id); setBalance(erin.id, 0)
  const free = await Promise.all(Array.from({ length: 5 }, () => open(erin, { pack_id: 'mix-basic' })))
  assert.equal(free.filter(s => s.status === 200).length, 1)
  assert.equal(db.prepare('SELECT free_packs FROM draw_players WHERE user_id=?').get(erin.id).free_packs, 0); ok('免费包并发不重复使用')
  // 4) 传说棱镜包：同档并发「领取入背包」+「直接开」只能成一次；不同档并发不能把别人的领取记录冲掉
  db.prepare('UPDATE draw_players SET level=12,exp=0 WHERE user_id=?').run(erin.id)
  for (let round = 0; round < 3; round++) {
    db.prepare('DELETE FROM draw_market_state WHERE user_id=?').run(erin.id)
    db.prepare("DELETE FROM draw_pack_inventory WHERE user_id=? AND pack_id='legend-pack'").run(erin.id)
    const opened0 = db.prepare("SELECT COUNT(*) n FROM draw_cards WHERE user_id=? AND pack_id='legend-pack'").get(erin.id).n
    await Promise.all([
      call('/draw/market/claim-legend', { user: erin, method: 'POST', body: { level: 5 } }),
      open(erin, { pack_id: 'legend-pack', free_legend_level: 5 }),
      call('/draw/market/claim-legend', { user: erin, method: 'POST', body: { level: 10 } }),
      open(erin, { pack_id: 'legend-pack', free_legend_level: 10 }),
    ])
    const inv = db.prepare("SELECT qty FROM draw_pack_inventory WHERE user_id=? AND pack_id='legend-pack'").get(erin.id)?.qty ?? 0
    const opened = db.prepare("SELECT COUNT(*) n FROM draw_cards WHERE user_id=? AND pack_id='legend-pack'").get(erin.id).n - opened0
    const claimed = JSON.parse(db.prepare('SELECT claimed_legend_levels c FROM draw_market_state WHERE user_id=?').get(erin.id).c)
    assert.deepEqual(claimed, [5, 10]); assert.equal(inv + opened, 2, `round ${round}: ${inv} in bag + ${opened} opened`)
  }
  ok('传说棱镜包每档只能领一次（HTTP 并发冒烟）')
  // 5) 货架同一槽位：买入背包和直接开并发，只成功一次
  setBalance(erin.id, 100000)
  const market = await api('/draw/market', 200, { user: erin })
  const slot = market.shelf.slots[0]
  const before = balance(erin.id)
  const both = await Promise.all([
    call('/draw/market/buy', { user: erin, method: 'POST', body: { pack_id: slot.pack.id, market_slot_idx: 0 } }),
    open(erin, { pack_id: slot.pack.id, market_slot_idx: 0, use_free: false }),
  ])
  assert.equal(both.filter(s => s.status === 200).length, 1, both.map(s => s.status + ':' + s.data?.error).join(' | '))
  assert.equal(balance(erin.id), before - slot.pack.price); ok('货架槽位不能重复购买（HTTP 并发冒烟）')
  // 6) 刷新集市余额不足不扣款
  setBalance(erin.id, 50)
  assert.equal((await call('/draw/market/refresh', { user: erin, method: 'POST', body: {} })).status, 409)
  assert.equal(balance(erin.id), 50); ok('余额不足刷新不扣款')

  // ---------- 确定性并发：在开包的读和写之间插入另一个请求 ----------
  // 通过 HTTP 的并发在本地单进程里撞不到读写窗口（原版代码在上面的并发用例里也能过），
  // 这里直接调用服务层，在 openDrawPack 提交事务之前先把竞争请求跑完。
  const bundle = join(root, 'draw-services.mjs')
  await build({ stdin: { contents: "export * from './src/services/draw.ts'; export * from './src/services/draw-ugc.ts'", resolveDir: website, loader: 'ts' },
    bundle: true, platform: 'node', format: 'esm', outfile: bundle, logLevel: 'silent' })
  const svc = await import(pathToFileURL(bundle).href)
  d1 = new D1Database(join(root, 'data/db/meme-hall.sqlite'))
  let hook = null
  const racy = Object.create(d1)
  racy.batch = async (stmts) => { if (hook) { const run = hook; hook = null; await run() } return d1.batch(stmts) }
  const nowS = () => Math.floor(Date.now() / 1000)
  const legendState = () => ({
    claimed: JSON.parse(db.prepare('SELECT claimed_legend_levels c FROM draw_market_state WHERE user_id=?').get(erin.id)?.c ?? '[]'),
    bag: db.prepare("SELECT qty FROM draw_pack_inventory WHERE user_id=? AND pack_id='legend-pack'").get(erin.id)?.qty ?? 0,
    opened: db.prepare("SELECT COUNT(*) n FROM draw_cards WHERE user_id=? AND pack_id='legend-pack' AND batch_id LIKE 'eeee%'").get(erin.id).n,
  })
  const raceOpen = async (body) => {
    try { await svc.openDrawPack(racy, { uid: erin.id, ownerIds: [owner.id], t: nowS(), ...body }); return 'ok' }
    catch (e) { if (e instanceof svc.DrawGameError) return e.status; throw e }
  }
  const raceId = () => 'eeee' + randomUUID().slice(4)
  const resetLegend = () => {
    db.prepare('DELETE FROM draw_market_state WHERE user_id=?').run(erin.id)
    db.prepare("DELETE FROM draw_pack_inventory WHERE user_id=? AND pack_id='legend-pack'").run(erin.id)
    db.prepare("DELETE FROM draw_cards WHERE user_id=? AND batch_id LIKE 'eeee%'").run(erin.id)
  }
  db.prepare('UPDATE draw_players SET level=12 WHERE user_id=?').run(erin.id)
  // 同一档：直接开包读完状态后，「领取入背包」抢先提交
  resetLegend()
  hook = () => svc.claimFreeLegendPackToInventory(d1, { uid: erin.id, playerLevel: 12, level: 5, t: nowS() })
  assert.equal(await raceOpen({ packId: 'legend-pack', freeLegendLevel: 5, requestId: raceId() }), 409)
  let st = legendState()
  assert.deepEqual(st.claimed, [5]); assert.equal(st.bag + st.opened, 1); ok('传说包同档：读写之间被领走后开包失败')
  // 不同档：开 5 档时 10 档刚领完，不能把 10 档的领取记录冲掉（否则 10 档能反复领）
  resetLegend()
  hook = () => svc.claimFreeLegendPackToInventory(d1, { uid: erin.id, playerLevel: 12, level: 10, t: nowS() })
  assert.equal(await raceOpen({ packId: 'legend-pack', freeLegendLevel: 5, requestId: raceId() }), 'ok')
  st = legendState()
  assert.deepEqual(st.claimed, [5, 10]); assert.equal(st.bag + st.opened, 2); ok('传说包不同档：领取记录追加不覆盖')
  // 货架槽位：开包读完货架后，同一槽位先被买入背包
  setBalance(erin.id, 100000)
  const m2 = await svc.getDrawMarket(d1, erin.id, 12, 0, 0, balance(erin.id), nowS())
  const s0 = m2.shelf.slots.find((x) => !x.bought)
  hook = () => svc.buyMarketPack(d1, { uid: erin.id, packId: s0.pack.id, marketSlotIdx: s0.slot_idx, ownerIds: [owner.id], t: nowS() })
  const b0 = balance(erin.id)
  assert.equal(await raceOpen({ packId: s0.pack.id, marketSlotIdx: s0.slot_idx, useFree: false, requestId: randomUUID() }), 409)
  assert.equal(balance(erin.id), b0 - s0.pack.price); ok('货架槽位：读写之间被买走后开包失败且只扣一次')

  await testLegacyPortraitIsolation({api,db,d1,login,svc,viewer:dave,website,root,ok})
  console.log(`抽一下：${passed.length} 项通过\n- ` + passed.join('\n- '))
} catch (error) {
  if (logs) console.error(logs)
  throw error
} finally {
  if (child && child.exitCode === null && !child.signalCode) {
    const stopped = once(child, 'exit')
    child.kill('SIGTERM')
    await stopped
  }
  try { d1?.sqlite.close() } catch {}
  db.close()
  try { rmSync(root, { recursive: true, force: true }) } catch {}
}
