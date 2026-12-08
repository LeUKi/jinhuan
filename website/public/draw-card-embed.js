// 「抽一下」群聊晒卡解析、序列化与聊天内嵌卡片渲染（风格同 novel-excerpt.js）
const HEAD = /^\[draw-card:v1:([a-f0-9]{16}):(N|R|SR|SSR|UR):([a-z]{2,16}):(\d{1,3})\]\n([^\n]{1,120})\n([^\n]{1,140})\n([^\n]{0,200})(?:\n([\s\S]{0,200}))?$/

export function parseDrawCard(body) {
  if (typeof body !== 'string' || body.length > 900) return null
  const ref = /^\[draw-card:v2:([a-f0-9]{16})\](?:\n([^\n]{1,180}))?$/.exec(body.trim())
  if (ref) return {cardId:ref[1],live:true,theme:'jinhuan',note:ref[2] || ''}
  const m = HEAD.exec(body.trim())
  if (!m) return null
  const score = Number(m[4])
  if (!Number.isFinite(score) || score < 0 || score > 100) return null
  // 旧聊天里的历史快照也只信任卡号；退出后应由当前卡池决定展示内容。
  if (m[3] === 'jinhuan') return {cardId:m[1],live:true,theme:m[3],note:(m[8] || '').trim()}
  return {
    cardId: m[1],
    rarity: m[2],
    theme: m[3],
    score,
    headline: m[5],
    meta: m[6],
    talents: m[7],
    note: (m[8] || '').trim(),
  }
}

export function serializeDrawCard(card, note = '') {
  const clean = (s, max) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max)
  if (card.theme === 'jinhuan') {
    if (!/^[a-f0-9]{16}$/.test(card.id)) throw Error('分享卡片格式无效')
    const extra = clean(note,180)
    return `[draw-card:v2:${card.id}]`+(extra?'\n'+extra:'')
  }
  const headline = clean(card.form_label ? `${card.name} · ${card.form_label}` : card.name, 120)
  const meta = clean(`${card.theme_name || card.theme}${card.era ? ' · ' + card.era : ''}`, 140)
  const talents = clean((card.talents || []).map((t) => `[${t.rarity}]${t.name}`).join(' · '), 200) || '抽一下典藏'
  const extra = clean(note, 180)
  const out = `[draw-card:v1:${card.id}:${card.rarity}:${card.theme}:${Math.round(card.score)}]\n${headline}\n${meta}\n${talents}${extra ? '\n' + extra : ''}`
  if (!parseDrawCard(out)) throw Error('分享卡片格式无效')
  return out
}

// 只投影旧群像分享，不改历史消息；引用和收藏转发也只带当前可查看的卡号。
export function currentDrawShare(body) {
  if (!body?.startsWith('[draw-card:v1:')) return body
  const item = parseDrawCard(body)
  return item?.live ? serializeDrawCard({theme:'jinhuan',id:item.cardId},item.note) : body
}

export function drawSharePreview(body) {
  if (!body?.startsWith('[draw-card:')) return null
  const item = parseDrawCard(body)
  return item?.live ? '[尽欢群像卡]'+(item.note?' '+item.note:'') : null
}

const resolving = new Map()
export function drawChatCard(item, h, { onInspect, loadCard } = {}) {
  if (!document.getElementById('draw-styles')) {
    const link = document.createElement('link')
    link.id = 'draw-styles'
    link.rel = 'stylesheet'
    link.href = '/draw.css?v=portrait6'
    document.head.append(link)
  }
  const href = `/draw?card=${item.cardId}`
  if (item.live) {
    const name = h('strong',{class:'dr-chat-name'},'尽欢群像卡')
    const meta = h('div',{class:'dr-chat-meta'},'')
    const open = onInspect ? h('button',{type:'button',class:'dr-chat-btn',onclick:()=>onInspect(item.cardId)},'查看当前卡面')
      : h('a',{class:'dr-chat-btn',href,'data-link':''},'查看当前卡面')
    const article = h('article',{class:'dr-chat-card','data-theme':'jinhuan'},
      name,meta,item.note && h('p',{class:'dr-chat-note'},`「${item.note}」`),open)
    if (loadCard) queueMicrotask(async () => {
      if (!article.isConnected) return
      try {
        if (!resolving.has(item.cardId)) {
          const fetchCard = Promise.resolve().then(() => loadCard(item.cardId)).finally(() => resolving.delete(item.cardId))
          resolving.set(item.cardId,fetchCard)
        }
        const detail = await resolving.get(item.cardId)
        if (!article.isConnected) return
        if (detail.heroMoved) {
          name.textContent = '英雄殿 · 群像卡'
          open.textContent = '去英雄殿看卡'
          if (!onInspect) open.href = '/heroes/collection?card=' + encodeURIComponent(item.cardId)
          return
        }
        const {card} = detail
        if (card.theme !== 'jinhuan') return
        name.textContent = card.name+' · '+card.title
        meta.textContent = (card.portrait?.edition_name || card.rarity)+' · '+card.score+' 分'
      } catch { /* 查询失败时保留可重试的详情链接。 */ }
    })
    return article
  }
  return h('article', { class: `dr-chat-card r-${item.rarity}`, 'data-theme': item.theme, 'aria-label': `抽一下卡牌 ${item.headline}` },
    h('div', { class: 'dr-chat-head' },
      h('span', { class: `dr-rbadge r-${item.rarity}` }, item.rarity),
      h('span', { class: 'dr-chat-kicker' }, '抽一下 · 晒卡'),
      h('span', { class: 'dr-chat-score' }, `${item.score} 分`)),
    h('strong', { class: 'dr-chat-name' }, item.headline),
    h('div', { class: 'dr-chat-meta' }, item.meta),
    item.talents && h('div', { class: 'dr-chat-talents' }, item.talents),
    item.note && h('p', { class: 'dr-chat-note' }, `「${item.note}」`),
    h('div', { class: 'dr-chat-foot' },
      onInspect
        ? h('button', { type: 'button', class: 'dr-chat-btn', onclick: () => onInspect(item.cardId) }, '查看 3D 卡面 ✦')
        : h('a', { class: 'dr-chat-btn', href, 'data-link': '' }, '查看 3D 卡面 ✦'),
      h('a', { class: 'dr-chat-go', href: '/draw', 'data-link': '' }, '去抽一下 ↗')))
}
