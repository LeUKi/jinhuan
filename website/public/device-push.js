// 此设备的后台通知（Web Push）。站内提醒的分类开关、群的通知等级另有设置，这里只管这台设备收不收、收哪些。
// 推送内容不含消息正文和发送者；退出当前登录会话后服务端自动解绑，同一账号重新登录时页面会自动重新绑定。
import { onRemoval } from '/resource-memory.js?v=472f7fbf'

const OWNER_KEY = 'jh-push-owner', SCOPE_KEY = 'jh-push-scope', NUDGE_KEY = 'jh-push-nudge-later'
// 聊天列表顶部的引导卡片点「以后再说」后隐藏多久。只记在这个浏览器，不上传。
const NUDGE_SNOOZE_MS = 24 * 3600 * 1000
const SCOPES = [[0, '全部', '和我有关的（@我、回复我、私信）立即推送；「所有消息」的群里的普通消息每 5 分钟最多一条'], [1, '只推和我有关的', '只推 @我、回复我和私信']]
const store = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, String(value)) } catch {} }
const stored = (key) => { try { return localStorage.getItem(key) } catch { return null } }

// 平台只用来给出「被阻止后怎么改回来」的步骤，以及 iPhone 上要先添加到主屏幕的提示。
const UA = navigator.userAgent
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1)
const STANDALONE = globalThis.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
const ANDROID = /Android/.test(UA)
const MAC_SAFARI = !IOS && /Macintosh/.test(UA) && /Safari\//.test(UA) && !/Chrome\/|Chromium\/|Edg\//.test(UA)
const FIREFOX = /Firefox\//.test(UA)
const EDGE_ANDROID = ANDROID && /\bEdgA\//.test(UA)
function unblockSteps() {
  if (IOS) return ['打开系统「设置」→「通知」', '找到本站（主屏幕上的名字），打开「允许通知」']
  if (ANDROID && STANDALONE) return ['长按桌面上的本站图标，进入「应用信息」→「通知」', '打开通知']
  if (ANDROID) return ['点地址栏左侧的图标，进入「权限」', '把「通知」改为「允许」']
  if (MAC_SAFARI) return ['打开 Safari「设置」→「网站」→「通知」', '把本站改为「允许」']
  if (FIREFOX) return ['点地址栏左侧的图标', '清除「通知」的阻止，再回来点「开启」']
  return ['点地址栏左侧的网站信息图标', '把「通知」改为「允许」']
}
const unusableEndpoint = endpoint => /(^|\.)invalid$/i.test(new URL(endpoint).hostname)
function pushServiceText() {
  if (EDGE_ANDROID) return 'Edge 未能建立推送订阅。请检查网络、更新 Edge 后重试，也可以在其他支持通知的浏览器中开启。'
  if (ANDROID) return '浏览器未能建立推送订阅。请检查网络和系统中此浏览器的通知权限，再试一次。'
  return '浏览器未能建立推送订阅。请检查网络和本站的通知权限，再试一次。'
}
const permission = () => globalThis.Notification?.permission || 'default'
const TEXT = {
  idle: '开启后，离开页面也能收到 @我、回复我和私信的提醒。',
  granted: '浏览器已允许通知，开启时不会再弹出授权。',
  recovered: '浏览器已允许通知，点一下完成开启。',
  dismissed: '刚才没有选择允许。可以再试一次，也可以在本站的权限设置里允许通知。',
  denied: '需要在浏览器设置里改回允许：',
}

// 同一页面里的几处入口（提醒设置、群设置、顶栏下拉、列表卡片）共用一份状态。
const controllers = new Map()
const pendingNudges = new WeakSet()
function controller(api, userId) {
  const existing = controllers.get(userId)
  if (existing) return existing
  // permission：浏览器的授权（default 还没决定 / granted / denied）；dismissed：这次打开页面后关掉过授权弹窗；
  // recovered：被阻止后用户在设置里改回了允许，还差点一下完成订阅
  const state = { phase: 'checking', text: '正在检查设备通知…', enabled: false, failed: false, scope: 0, busy: false, permission: permission(), dismissed: false, recovered: false }
  const listeners = new Set()
  let registration, subscription, config
  const emit = () => listeners.forEach(fn => fn())
  const set = (patch) => { Object.assign(state, patch); emit() }
  const denied = () => set({ phase: 'denied', permission: 'denied', enabled: false, failed: false, recovered: false, dismissed: false, text: TEXT.denied })
  async function init() {
    if (!globalThis.isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      if (IOS && !STANDALONE) return set({ phase: 'ios', text: 'iPhone / iPad 要先在 Safari 里把本站添加到主屏幕（底部「分享」→「添加到主屏幕」），从主屏幕打开后再开启。' })
      return set({ phase: 'unsupported', text: IOS ? '当前系统版本不支持后台通知，需要 iOS 16.4 及以上。' : '当前浏览器不支持后台通知。' })
    }
    if (permission() === 'denied') return denied()
    try {
      config = await api('/push/config')
      if (!config.available) return set({ phase: 'unavailable', text: '后台通知尚未配置，请稍后再试。' })
      await navigator.serviceWorker.register('/sw.js')
      registration = await navigator.serviceWorker.ready
      subscription = await registration.pushManager.getSubscription()
      const now = permission()
      if (now === 'denied') return denied()
      if (subscription && now === 'granted') {
        if (unusableEndpoint(subscription.endpoint)) return set({ phase: 'ready', permission: now, enabled: false, failed: false, text: pushServiceText() })
        const s = await api('/push/status', { method: 'POST', body: { endpoint: subscription.endpoint } })
        if (permission() === 'denied') return denied()
        set({ phase: 'ready', permission: now, enabled: s.enabled, failed: s.failed, scope: s.scope === 1 ? 1 : 0,
          text: s.failed ? '推送近期失败，会定期重试；也可关闭后重新开启。' : s.enabled ? '已开启。' : '此设备尚未为当前登录开启后台通知。' })
        if (s.enabled) store(SCOPE_KEY, s.scope === 1 ? 1 : 0)
      } else set({ phase: 'ready', permission: now, enabled: false, failed: false, text: now === 'granted' ? TEXT.granted : state.dismissed ? TEXT.dismissed : TEXT.idle })
    } catch (error) { config = null; set({ phase: 'error', text: '检查失败：' + error.message }) }
  }
  async function enable() {
    if (permission() !== 'granted') {
      // 必须在点击里直接调用，Safari、Firefox 才会弹出授权框
      let result
      try { result = await Notification.requestPermission() }
      catch {
        if (permission() === 'denied') return denied()
        return set({ permission: permission(), dismissed: true, text: '浏览器未能完成授权。请检查本站的通知权限后再试。' })
      }
      if (result === 'denied') return denied()
      if (result !== 'granted') return set({ permission: 'default', dismissed: true, text: TEXT.dismissed })
    }
    set({ permission: 'granted', dismissed: false, recovered: false })
    const raw = atob(config.public_key.replaceAll('-', '+').replaceAll('_', '/')), key = Uint8Array.from(raw, c => c.charCodeAt(0))
    // A subscription from a revoked session or another account is replaced only on explicit enable.
    if (subscription) {
      try { await subscription.unsubscribe(); subscription = null }
      catch { throw Error('浏览器未能清理旧的推送订阅。请检查网络后重试。') }
    }
    try { subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) }
    catch (error) {
      if (permission() === 'denied') return denied()
      if (error?.name === 'NotAllowedError') throw Error('浏览器没有允许创建推送订阅。请检查本站的通知权限后重试。')
      throw Error(pushServiceText())
    }
    if (unusableEndpoint(subscription.endpoint)) {
      await subscription.unsubscribe().catch(() => {}); subscription = null
      throw Error(pushServiceText())
    }
    try { await api('/push/subscription', { method: 'POST', body: { ...subscription.toJSON(), scope: state.scope } }) }
    catch (error) { await subscription.unsubscribe().catch(() => {}); subscription = null; throw error }
    store(OWNER_KEY, userId); store(SCOPE_KEY, state.scope)
    set({ enabled: true, failed: false, text: '已开启。' })
    pendingNudges.delete(api_)
  }
  async function disable() {
    await api('/push/subscription', { method: 'DELETE', body: { endpoint: subscription.endpoint } })
    set({ enabled: false })
    store(OWNER_KEY, null)
    await navigator.clearAppBadge?.().catch(() => {})
    for (const n of await registration.getNotifications()) if (/^jh-/.test(n.tag)) n.close()
    try { await subscription.unsubscribe(); subscription = null } catch { throw Error('服务端通知已关闭；浏览器订阅清理失败，重新开启时会再次清理。') }
    set({ text: '此设备已关闭后台通知。' })
  }
  // 用户去浏览器或系统设置里改了授权，回到页面时重新检查，不用刷新。
  // 支持权限变化事件的浏览器立即生效；其余在页面重新获得焦点或回到前台时检查。
  function recheck() {
    const now = permission()
    if (now === state.permission || state.busy || state.phase === 'checking') return
    const was = state.permission
    config = null
    set({ phase: 'checking', permission: now, enabled: false, failed: false, dismissed: false, recovered: false })
    init().then(() => { if (was === 'denied' && now === 'granted' && state.phase === 'ready' && !state.enabled) set({ text: TEXT.recovered, recovered: true }) })
  }
  navigator.permissions?.query({ name: 'notifications' }).then(status => status.addEventListener?.('change', recheck)).catch(() => {})
  addEventListener('focus', recheck)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck() })
  const run = (task) => async () => {
    if (state.busy) return
    set({ busy: true })
    try { if (!config) await init(); else await task() } catch (error) { set({ text: error.message }) }
    finally { set({ busy: false }); recheck() }
  }
  const api_ = {
    state, listen(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    toggle: run(() => state.enabled ? disable() : enable()),
    setScope: (scope) => run(async () => {
      if (!state.enabled) { set({ scope }); return }
      const r = await api('/push/scope', { method: 'PUT', body: { endpoint: subscription.endpoint, scope } })
      store(SCOPE_KEY, r.scope)
      set({ scope: r.scope })
    })(),
  }
  controllers.set(userId, api_)
  init()
  return api_
}

const canPress = (state) => !state.busy && ['ready', 'error'].includes(state.phase)
// 按钮文字：没开时按授权状态区分「开启」「再试一次」「完成开启」，免得用户以为必须去设置里改
function actionText(state) {
  if (state.phase === 'error') return '重新检查'
  if (state.enabled) return '关闭此设备通知'
  if (state.dismissed) return '再试一次'
  if (state.recovered) return '完成开启'
  return '开启此设备通知'
}
function statusText(state) {
  if (state.phase === 'denied') return ['浏览器已阻止', 'bad']
  if (state.phase === 'ios') return ['需添加到主屏幕', 'warn']
  if (state.phase === 'unsupported') return ['不支持', '']
  if (state.phase === 'unavailable') return ['未配置', '']
  if (state.phase === 'error') return ['检查失败', 'bad']
  if (state.phase === 'checking') return ['检查中', '']
  if (state.enabled) return state.failed ? ['近期推送失败', 'warn'] : ['已开启', 'ok']
  return ['未开启', '']
}

// 一块完整的设备通知控件：状态、说明、被阻止时的恢复步骤、开关按钮、开启后的推送范围。
// effect(state)：可选，开启后补一句「在这个会话里会推什么」。
function devicePushView(c, { h, userId, scopes = 'radio', effect, title = '此设备的后台通知', cls = '' }) {
  const pill = h('span', { class: 'device-push-pill' })
  const text = h('p', { class: 'muted sm device-push-text', role: 'status' })
  const steps = h('ol', { class: 'muted sm device-push-steps' })
  const note = h('p', { class: 'muted sm device-push-note' }, '改好后回到这个页面会自动识别。')
  const button = h('button', { class: 'btn btn-ghost sm', type: 'button', onclick: c.toggle })
  const scopeBox = h('div', { class: 'device-push-scope' + (scopes === 'seg' ? ' inline' : ''), role: 'radiogroup', 'aria-label': '此设备推送哪些消息' })
  const effectLine = h('p', { class: 'muted sm device-push-effect' })
  const el = h('section', { class: 'device-push-view ' + cls },
    h('div', { class: 'device-push-head' }, h('strong', null, title), pill), text, steps, note, scopeBox, effectLine, button)
  const draw = () => {
    const s = c.state
    const [label, tone] = statusText(s)
    pill.textContent = label
    pill.className = 'device-push-pill' + (tone ? ' ' + tone : '')
    text.textContent = s.text
    // 「已开启」状态标签已经说明了，不再重复一行
    text.hidden = s.text === '已开启。'
    const denied = s.phase === 'denied'
    steps.hidden = note.hidden = !denied
    if (denied) steps.replaceChildren(...unblockSteps().map(step => h('li', null, step)))
    button.textContent = actionText(s)
    button.className = s.enabled ? 'btn-text sm device-push-off' : 'btn sm ' + (s.phase === 'ready' ? 'btn-primary' : 'btn-ghost')
    button.hidden = !['ready', 'error'].includes(s.phase)
    button.disabled = !canPress(s)
    scopeBox.hidden = !(s.phase === 'ready' && s.enabled)
    scopeBox.replaceChildren(...SCOPES.map(([value, label, hint]) => scopes === 'seg'
      ? h('button', { class: 'btn sm ' + (s.scope === value ? 'btn-primary' : 'btn-ghost'), type: 'button', role: 'radio', 'aria-checked': String(s.scope === value), title: hint, disabled: s.busy, onclick: () => c.setScope(value) }, label)
      : h('label', { class: 'device-push-opt' },
        h('input', { type: 'radio', name: 'device-push-scope-' + userId, checked: s.scope === value, disabled: s.busy, onchange: () => c.setScope(value) }),
        h('span', null, h('b', null, label), h('small', { class: 'muted' }, hint)))))
    const line = s.phase === 'ready' && s.enabled && effect ? effect(s) : ''
    effectLine.textContent = line
    effectLine.hidden = !line
  }
  return { el, draw }
}
// 浮层、面板关掉以后不再跟着状态重画。refresh：外面的设置（如群的通知等级）变了，手动重画一次。
function mount(c, view) {
  view.draw()
  view.el.refresh = view.draw
  // 调用方同步插入节点。未插入的视图无需订阅；插入的在离开文档时释放。
  queueMicrotask(() => {
    if (!view.el.isConnected) return
    onRemoval(view.el, c.listen(view.draw))
    view.draw()
  })
  return view.el
}

// 提醒设置里的完整设置：开关和推送范围。
export function devicePushSettings({ api, h, userId }) {
  const c = controller(api, userId)
  const view = devicePushView(c, { h, userId })
  return h('section', { class: 'device-push-settings' },
    h('p', { class: 'muted sm' }, '离开页面时推送到这台设备；正在看的会话不推，在站内其他页面只弹站内横幅。通知里不含消息内容，同一会话 10 秒内合并为一条。'),
    mount(c, view))
}

// 群设置「消息通知」下面的一块：此设备是否开着后台通知，没开可以直接开。
export function devicePushRow({ api, h, userId, effect }) {
  const c = controller(api, userId)
  return mount(c, devicePushView(c, { h, userId, scopes: 'seg', effect, title: '此设备', cls: 'device-push-row' }))
}

// 顶栏通知下拉里的一块，和群设置里的同一个开关。
export function devicePushMenu({ api, h, userId, effect }) {
  const c = controller(api, userId)
  return mount(c, devicePushView(c, { h, userId, scopes: 'seg', effect, cls: 'device-push-menu' }))
}

// 聊天列表顶部的引导卡片。只在这台设备还没开、浏览器也还没决定（从没问过或关掉过弹窗）时出现；
// iPhone 的 Safari 标签页里改为教用户添加到主屏幕。被阻止、已开启、主动关过的都不再打扰。
// 「以后再说」记在这个浏览器的 localStorage，24 小时内不再出现，不上传、不跨设备。
export function devicePushNudge({ api, h, userId }) {
  const box = h('section', { class: 'push-nudge', 'aria-label': '开启设备通知', hidden: true })
  const snoozedAt = Number(stored(NUDGE_KEY)) || 0
  if (Date.now() - snoozedAt < NUDGE_SNOOZE_MS) return box
  // 授权之后继续显示本轮开启的结果，直到启用成功或点「以后再说」。
  const iosTab = IOS && !STANDALONE && !('PushManager' in window)
  if (!iosTab && (!('Notification' in window) || (permission() !== 'default' && !pendingNudges.has(controllers.get(userId))))) return box
  const c = controller(api, userId)
  let closed = false, flash = 0, offered = false
  const close = () => { closed = true; box.hidden = true; box.replaceChildren() }
  const snooze = () => { store(NUDGE_KEY, Date.now()); pendingNudges.delete(c); close() }
  const later = () => h('button', { class: 'btn-text sm', type: 'button', onclick: snooze }, '以后再说')
  const enable = label => h('button', { class: 'btn btn-primary sm', type: 'button', disabled: c.state.busy, onclick: () => {
    pendingNudges.add(c)
    return c.toggle()
  } }, label)
  const card = (title, body, ...actions) => [
    h('strong', null, title), h('p', { class: 'muted' }, body), h('div', { class: 'push-nudge-acts' }, ...actions),
    h('button', { class: 'push-nudge-x', type: 'button', 'aria-label': '以后再说', title: '以后再说（24 小时内不再显示）', onclick: snooze }, '×')]
  const draw = () => {
    if (closed) return
    const s = c.state
    let kids = null
    if (s.phase === 'ios') kids = card('添加到主屏幕才能收通知', '在 Safari 点底部「分享」→「添加到主屏幕」，从主屏幕打开后再开启。', later())
    else if (s.phase === 'ready' && !s.enabled && s.permission === 'default') {
      offered = true
      kids = s.dismissed ? card('尚未获得通知权限', s.text, enable('再试一次'), later())
        : card('别错过 @你的消息', '开启后，离开页面也能收到 @我、回复我和私信。', enable('开启通知'), later())
    } else if (s.phase === 'ready' && s.enabled && (offered || pendingNudges.has(c))) {
      // 刚在卡片或下拉里开启：提示一下再收起
      offered = true
      if (!flash) flash = setTimeout(close, 2500)
      kids = [h('p', { class: 'push-nudge-ok' }, '已开启，离开页面也能收到提醒')]
    } else if (pendingNudges.has(c)) {
      if (s.phase === 'denied') kids = card('浏览器已阻止通知', unblockSteps().join('。'), later())
      else if (s.phase === 'ready' && s.busy) kids = card('正在开启设备通知', '正在注册此设备的推送订阅…', later())
      else if (s.phase === 'ready' && s.recovered) kids = card('浏览器已允许通知', s.text, enable('完成开启'), later())
      else if (s.phase === 'ready' || s.phase === 'error') kids = card('未能开启设备通知', s.text, enable(s.phase === 'error' ? '重新检查' : '再试一次'), later())
    }
    box.hidden = !kids
    box.replaceChildren(...(kids || []))
  }
  mount(c, { el: box, draw })
  return box
}
