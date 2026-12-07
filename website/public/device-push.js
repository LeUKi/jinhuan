// 此设备的后台通知（Web Push）。站内提醒的分类开关、群的通知等级另有设置，这里只管这台设备收不收、收哪些。
// 推送内容不含消息正文和发送者；退出当前登录会话后服务端自动解绑，同一账号重新登录时页面会自动重新绑定。
const OWNER_KEY = 'jh-push-owner', SCOPE_KEY = 'jh-push-scope'
const SCOPES = [[0, '全部', '和我有关的（@我、回复我、私信）立即推送；「所有消息」的群里的普通消息每 5 分钟最多一条'], [1, '只推和我有关的', '只推 @我、回复我和私信']]
const store = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, String(value)) } catch {} }

// 同一页面里的几处入口（提醒设置、群设置）共用一份状态。
const controllers = new Map()
function controller(api, userId) {
  const existing = controllers.get(userId)
  if (existing) return existing
  const state = { phase: 'checking', text: '正在检查设备通知…', enabled: false, failed: false, scope: 0, busy: false }
  const listeners = new Set()
  let registration, subscription, config
  const emit = () => listeners.forEach(fn => fn())
  const set = (patch) => { Object.assign(state, patch); emit() }
  async function init() {
    if (!globalThis.isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
      return set({ phase: 'unsupported', text: '当前浏览器不支持后台通知。iPhone / iPad 可将本站添加到主屏幕后，从主屏幕打开。' })
    if (Notification.permission === 'denied') return set({ phase: 'denied', text: '浏览器已禁止通知，请在浏览器或系统设置中允许后重试。' })
    try {
      config = await api('/push/config')
      if (!config.available) return set({ phase: 'unavailable', text: '后台通知尚未配置，请稍后再试。' })
      await navigator.serviceWorker.register('/sw.js')
      registration = await navigator.serviceWorker.ready
      subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        const s = await api('/push/status', { method: 'POST', body: { endpoint: subscription.endpoint } })
        set({ phase: 'ready', enabled: s.enabled, failed: s.failed, scope: s.scope === 1 ? 1 : 0,
          text: s.failed ? '推送近期失败，会定期重试；也可关闭后重新开启。' : s.enabled ? '已开启。' : '此设备尚未为当前登录开启后台通知。' })
        if (s.enabled) store(SCOPE_KEY, s.scope === 1 ? 1 : 0)
      } else set({ phase: 'ready', enabled: false, text: '开启后，离开页面也能收到 @我、回复我和私信的提醒。' })
    } catch (error) { config = null; set({ phase: 'error', text: '检查失败：' + error.message }) }
  }
  async function enable() {
    if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw Error('未获通知权限，请在浏览器设置中允许通知。')
    const raw = atob(config.public_key.replaceAll('-', '+').replaceAll('_', '/')), key = Uint8Array.from(raw, c => c.charCodeAt(0))
    // A subscription from a revoked session or another account is replaced only on explicit enable.
    if (subscription) { await subscription.unsubscribe(); subscription = null }
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
    try { await api('/push/subscription', { method: 'POST', body: { ...subscription.toJSON(), scope: state.scope } }) }
    catch (error) { await subscription.unsubscribe().catch(() => {}); subscription = null; throw error }
    store(OWNER_KEY, userId); store(SCOPE_KEY, state.scope)
    set({ enabled: true, failed: false, text: '已开启。' })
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
  const run = (task) => async () => {
    if (state.busy) return
    set({ busy: true })
    try { if (!config) await init(); else await task() } catch (error) { set({ text: error.message }) }
    finally { set({ busy: false }) }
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

const buttonText = (state) => state.phase === 'error' ? '重新检查' : state.enabled ? '关闭此设备通知' : '开启此设备通知'
const canPress = (state) => !state.busy && ['ready', 'error'].includes(state.phase)

// 提醒设置里的完整设置：开关和推送范围。
export function devicePushSettings({ api, h, userId }) {
  const c = controller(api, userId)
  const text = h('p', { class: 'muted sm', role: 'status' })
  const button = h('button', { class: 'btn sm', type: 'button', onclick: c.toggle })
  const scopes = h('div', { class: 'device-push-scope', role: 'radiogroup', 'aria-label': '此设备推送哪些消息' })
  const box = h('section', { class: 'device-push-settings' }, h('strong', null, '此设备的后台通知'),
    h('p', { class: 'muted sm' }, '离开页面时推送到这台设备；正在看的会话不推，在站内其他页面只弹站内横幅。通知里不含消息内容，同一会话 10 秒内合并为一条。'),
    text, button, scopes)
  let shown = false
  const draw = () => {
    if (box.isConnected) shown = true
    else if (shown) return off()
    const s = c.state
    text.textContent = s.text
    button.textContent = buttonText(s)
    button.disabled = !canPress(s)
    scopes.hidden = !(s.phase === 'ready')
    scopes.replaceChildren(...SCOPES.map(([value, label, hint]) => h('label', { class: 'device-push-opt' },
      h('input', { type: 'radio', name: 'device-push-scope-' + userId, checked: s.scope === value, disabled: s.busy, onchange: () => c.setScope(value) }),
      h('span', null, h('b', null, label), h('small', { class: 'muted' }, hint)))))
  }
  const off = c.listen(draw)
  draw()
  return box
}

// 群设置「消息通知」里的一行：此设备是否开着后台通知，没开可以直接开。
export function devicePushRow({ api, h, userId }) {
  const c = controller(api, userId)
  const text = h('span', { class: 'muted sm' })
  const button = h('button', { class: 'btn btn-ghost sm', type: 'button', onclick: c.toggle })
  const row = h('div', { class: 'device-push-row' }, h('span', null, h('b', null, '此设备'), ' ', text), button)
  let shown = false
  const draw = () => {
    if (row.isConnected) shown = true
    else if (shown) return off()
    const s = c.state
    text.textContent = s.phase === 'ready' ? (s.enabled ? (s.scope === 1 ? '后台通知已开启（只推和我有关的）' : '后台通知已开启') + (s.failed ? '，近期推送失败' : '') : '未开启后台通知') : s.text
    button.textContent = s.enabled ? '关闭' : s.phase === 'error' ? '重新检查' : '开启'
    button.hidden = !['ready', 'error'].includes(s.phase)
    button.disabled = !canPress(s)
  }
  const off = c.listen(draw)
  draw()
  return row
}
