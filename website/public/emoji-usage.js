// 表情面板的「常用」和分类顺序，只存在本机 localStorage，不发请求。
// 常用 = 手动置顶（按置顶先后）+ 自动统计（次数随时间衰减，久不用的慢慢退下去）。
const USE_KEY = 'emo-use', ORDER_KEY = 'eb-order', LEGACY_KEY = 'emo-recent'
const HALF_LIFE = 14 * 86400e3, MAX_TRACKED = 80, MAX_PINS = 40, FLOOR = 0.05
const validKey = k => typeof k === 'string' && k.length > 0 && k.length <= 80

export function createEmojiUsage(storage, now = Date.now) {
  const decayed = ([score, at], t) => score * 0.5 ** (Math.max(0, t - at) / HALF_LIFE)
  function read() {
    let data = null
    try { data = JSON.parse(storage.getItem(USE_KEY)) } catch {}
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      // 第一次使用新逻辑：把旧的「最近用过」按先后顺序带过来，越近的分数越高。
      let recent = []
      try { recent = JSON.parse(storage.getItem(LEGACY_KEY)) || [] } catch {}
      const t = now(), use = {}
      if (Array.isArray(recent)) recent.filter(validKey).slice(0, 24).forEach((k, i) => { use[k] ||= [1 - i * 0.02, t] })
      return { pins: [], use }
    }
    const pins = Array.isArray(data.pins) ? [...new Set(data.pins.filter(validKey))].slice(0, MAX_PINS) : []
    const use = {}
    if (data.use && typeof data.use === 'object') for (const [k, v] of Object.entries(data.use)) {
      if (validKey(k) && Array.isArray(v) && Number.isFinite(v[0]) && Number.isFinite(v[1]) && v[0] > 0) use[k] = [v[0], v[1]]
    }
    return { pins, use }
  }
  function write(data) {
    const t = now()
    const kept = Object.entries(data.use).map(([k, v]) => [k, v, decayed(v, t)]).filter(x => x[2] >= FLOOR)
      .sort((a, b) => b[2] - a[2]).slice(0, MAX_TRACKED)
    try { storage.setItem(USE_KEY, JSON.stringify({ v: 1, pins: data.pins, use: Object.fromEntries(kept.map(([k, v]) => [k, v])) })) } catch {}
  }
  return {
    // 用了一次：先按时间衰减旧分数，再加一。
    hit(k) {
      if (!validKey(k)) return
      const data = read(), t = now()
      data.use[k] = [(data.use[k] ? decayed(data.use[k], t) : 0) + 1, t]
      write(data)
    },
    pinned: k => read().pins.includes(k),
    tracked: k => !!read().use[k],
    pin(k) { if (!validKey(k)) return; const data = read(); data.pins = [...data.pins.filter(x => x !== k), k].slice(-MAX_PINS); write(data) },
    unpin(k) { const data = read(); data.pins = data.pins.filter(x => x !== k); write(data) },
    // 从常用里拿掉：取消置顶并清掉统计，之后再用会重新计数。
    forget(k) { const data = read(); data.pins = data.pins.filter(x => x !== k); delete data.use[k]; write(data) },
    pins: () => read().pins,
    // 置顶的在前，其余按当前分数从高到低；分数相同时最近用的在前。
    frequent(limit = 32) {
      const data = read(), t = now(), pins = new Set(data.pins)
      const auto = Object.entries(data.use).filter(([k]) => !pins.has(k)).map(([k, v]) => [k, decayed(v, t), v[1]])
        .filter(x => x[1] >= FLOOR).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, limit).map(x => x[0])
      return [...data.pins, ...auto]
    },
  }
}

// 分类顺序：存过的按存的顺序排在前面，没存过的（比如以后新加的表情包）保持默认先后跟在后面。
export function readTabOrder(storage) {
  try { const order = JSON.parse(storage.getItem(ORDER_KEY)); return Array.isArray(order) ? order.filter(validKey) : [] } catch { return [] }
}
export function saveTabOrder(storage, keys) {
  try { keys?.length ? storage.setItem(ORDER_KEY, JSON.stringify(keys.filter(validKey).slice(0, 200))) : storage.removeItem(ORDER_KEY) } catch {}
}
export function orderTabs(pages, order) {
  const rank = new Map(order.map((k, i) => [k, i]))
  return pages.map((p, i) => [p, rank.has(p.key) ? rank.get(p.key) : Infinity, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0])
}
