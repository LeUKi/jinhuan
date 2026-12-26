// 随机装扮：设置的清洗、抽取和「今天换过没有」的判断。浏览器和服务端共用同一份规则，
// 服务端只负责把设置存进 users.deco 的 rnd 字段；抽出来的装扮仍走原来的保存接口，由它校验是否拥有。
export const RANDOM_KINDS = [
  ['outfit', '套装称号'], ['badge', '徽章'], ['bubble', '社区气泡'], ['title', '社区称号'],
  ['cbadge', '社区徽章'], ['reply', '社区回应框'], ['frame', '头像框'],
]
const KIND_IDS = RANDOM_KINDS.map(([id]) => id)
const KEY_RE = /^[a-z0-9][a-z0-9:_-]{0,59}$/i
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_PER_KIND = 80

// 设置只留认识的字段：kinds 里出现的分类才参与随机，空数组表示这一类里拥有的全部参与
export function cleanDecoRandom(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const out = {}, kinds = {}
  if (input.daily === true) out.daily = true
  if (typeof input.day === 'string' && DAY_RE.test(input.day)) out.day = input.day
  const source = input.kinds && typeof input.kinds === 'object' && !Array.isArray(input.kinds) ? input.kinds : {}
  for (const kind of KIND_IDS) {
    if (!Array.isArray(source[kind])) continue
    kinds[kind] = [...new Set(source[kind].filter((v) => typeof v === 'string' && KEY_RE.test(v)))].slice(0, MAX_PER_KIND)
  }
  if (Object.keys(kinds).length) out.kinds = kinds
  return Object.keys(out).length ? out : null
}

// 按北京时间算「今天」，和站里其他每日结算一致
export const randomDay = (ms = Date.now()) => new Date(ms + 8 * 3600_000).toISOString().slice(0, 10)
export const dailyRollDue = (config, ms = Date.now()) => !!config?.daily && !!config.kinds && config.day !== randomDay(ms)

const OUTFIT_FIELDS = ['gr', 'ft', 'fn', 'fl', 'fp', 'fxp', 'pt', 'ot', 'rt']
const COMMUNITY_KIND = { bubble: 'bubble', title: 'title', cbadge: 'badge', reply: 'reply', frame: 'frame' }
const wornKey = (deco, kind) => {
  if (kind === 'outfit') return deco.ft ? 'ft:' + deco.ft : deco.pt ? 'pt:' + deco.pt : deco.ot ? 'ot:' + deco.ot : deco.rt ? 'rt:' + deco.rt : ''
  if (kind === 'badge') return deco.bd || ''
  return deco.community?.[COMMUNITY_KIND[kind]] || ''
}

// owned：每一类里现在确实能戴的东西。outfit 是 [{key, apply}]，其余是 id 数组。
// 返回 { deco, changed: [分类…] }；某一类候选为空就原样保留。候选多于一个时不抽到正戴着的那件，保证看得出变化。
export function rollDeco(current, config, owned, rand = Math.random) {
  const deco = { ...(current || {}) }, changed = []
  if (deco.community) deco.community = { ...deco.community }
  for (const kind of KIND_IDS) {
    const chosen = config?.kinds?.[kind]
    if (!Array.isArray(chosen)) continue
    const have = (owned?.[kind] || []).map((item) => (typeof item === 'string' ? { key: item } : item)).filter((item) => item?.key)
    let pool = chosen.length ? have.filter((item) => chosen.includes(item.key)) : have
    if (!pool.length) continue
    const worn = wornKey(deco, kind)
    if (pool.length > 1) pool = pool.filter((item) => item.key !== worn)
    const pick = pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]
    if (pick.key === worn) continue
    if (kind === 'outfit') {
      for (const field of OUTFIT_FIELDS) delete deco[field]
      Object.assign(deco, pick.apply || {})
    } else if (kind === 'badge') {
      deco.bd = pick.key; deco.badge_mode = 'custom'
    } else {
      const part = COMMUNITY_KIND[kind]
      deco.community = { ...(deco.community || {}), [part]: pick.key }
      if (part === 'bubble') delete deco.bb
      if (part === 'badge' && deco.badge_mode === 'none') deco.badge_mode = 'set'
    }
    changed.push(kind)
  }
  return { deco, changed }
}

// 把各个接口给的「已拥有」整理成 rollDeco 要的样子
export function ownedForRandom({ raffle = [], personal = [], official = [], unlocks = [], badges = [], skins = [], bubbles = [], all = false } = {}) {
  const outfit = [
    ...raffle.filter((x) => x.enabled && x.permanent_level > 0).map((x) => ({ key: 'ft:' + x.id, name: x.name,
      apply: { ft: x.id, fn: x.level, fp: x.permanent_level || 0, fxp: x.expires_at || 0, ...(x.level === x.permanent_level ? {} : { fl: x.permanent_level }) } })),
    ...personal.map((x) => ({ key: 'pt:' + x.id, name: x.name, apply: { pt: x.id } })),
    ...official.map((x) => ({ key: 'ot:' + x.id, name: x.name || x.id, apply: { ot: x.id } })),
    ...(all || unlocks.includes('title:guangjie') ? [{ key: 'rt:guangjie', name: '广结善缘', apply: { rt: 'guangjie' } }] : []),
  ]
  const live = skins.filter((x) => !x.archived)
  const part = (kind, gate = () => true) => live.filter((x) => x.components?.[kind] && gate(x)).map((x) => ({ key: x.id, name: x.name }))
  const mine = new Set(bubbles)
  return {
    outfit,
    badge: badges.filter((x) => all || x.n > 0).map((x) => ({ key: x.id, name: x.name || x.id })),
    bubble: part('bubble', (x) => all || mine.has(x.id)),
    title: part('title'), cbadge: part('badge'), reply: part('reply'), frame: part('frame'),
  }
}
