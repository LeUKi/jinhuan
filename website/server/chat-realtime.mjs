import { WebSocket, WebSocketServer } from 'ws'
import { createChatRpc, MAX_RPC_REQUEST_BYTES, REQUEST_HEADERS } from './chat-rpc.mjs'

const ENDPOINT = '/api/chat/ws'
const PAGE_SIZE = 32
const SWEEP_MS = 1000
const WAKE_MS = 25
const PING_MS = 30000
// 登录用户都保持一条连接（群列表、已读回执也走它），上限按在线人数留余量。
const MAX_CONNECTIONS = 4096
const MAX_SUBSCRIPTIONS = 8
const MAX_READERS = 8
const MAX_SUBSCRIPTION_BYTES = 2048
const MAX_QUEUE_BYTES = 512 * 1024
const MAX_FRAMES_PER_SWEEP = 64
const TURN_BUDGET_MS = 8
const AUTH_CHUNK_SIZE = 8
const REPLAY_FRAMES_WITH_LIVE = 8
const MAX_CACHED_PAGES = 8
const SWEEP_LANES = ['live', 'live', 'live', 'replay', 'audit']
const isCursor = (n) => Number.isSafeInteger(n) && n >= 0
const isId = (n) => isCursor(n) && n > 0
// 账号级推送：自己的已读、入群退群、私信、群资料很快推；没打开的群来新消息时，群列表最多每 10 秒推一次
// （打开着的群由消息帧在客户端自己更新未读和最新一条）。
const INBOX_SELF_MS = 800
const INBOX_GROUP_MS = 10000
const INBOX_CONCURRENCY = 4
const READS_MS = 3000
const MAX_READ_IDS = 100
const EVENT_WINDOW = 20000
// 在线状态：页面报告 active（看得见、有焦点、2 分钟内有操作）/ idle / hidden，以及正在看的会话（g:群号、dm:会话号）。
// 账号所有连接都不是 active 并持续 AWAY_MS 后，交给推送补发离开前没看到的「和我有关」和私信。
const PRESENCE_STATES = new Set(['active', 'idle', 'hidden'])
const MAX_VIEWS = 4
const AWAY_MS = 3000
// 新页面连上后马上报告状态；PRESENCE_GRACE_MS 内还没报告的是不会报告的旧页面，不再算正在使用，
// 否则一个没刷新的旧标签页连着，这个账号就一条推送都收不到。
const PRESENCE_GRACE_MS = 10000

// CHAT_REALTIME_GROUPS：不填 / all / * = 所有群；off / none / 0 / false = 关闭；逗号分隔的群号 = 只开这些群。
export function parseChatRealtimeGroups(config) {
  const raw = String(config ?? '').trim().toLowerCase()
  if (/^(off|none|0|false|no)$/.test(raw)) return { all: false, ids: new Set() }
  if (raw === '' || raw === 'all' || raw === '*') return { all: true, ids: new Set() }
  return { all: false, ids: new Set(raw.split(',').map((s) => s.trim()).filter((s) => /^\d+$/.test(s)).map(Number).filter(isId)) }
}

function deliveryFrame(access, projection) {
  if (projection.resync) return null
  // bot_space：本批有几条 BOT 空间消息（只给数量，侧栏自己读取内容）。
  const bot = projection.bot_space > 0 ? { bot_space: projection.bot_space } : {}
  if (!access.notifyOnly) return { type: 'batch', items: projection.items, changed: projection.changed, ...bot }
  // 站长的匿名群推送只含消息编号，详情由同一会话主动回读。
  const { itemIds, changedIds } = projection
  if (!Array.isArray(itemIds) || !Array.isArray(changedIds) || itemIds.length + changedIds.length > PAGE_SIZE ||
      !itemIds.every(isId) || !changedIds.every(isId)) return null
  return { type: 'notify', item_ids: itemIds, changed_ids: changedIds, ...bot }
}

export function createChatRealtime(groupsConfig, openReader) {
  const { all, ids } = parseChatRealtimeGroups(groupsConfig)
  // 调用方只用 has / size：size 为 0 表示整体关闭（不挂 WebSocket，接口也不发实时游标）
  const groups = { all, has: (id) => isId(id) && (all || ids.has(id)), get size() { return all ? Infinity : ids.size } }
  const available = []
  const waiting = []
  let readers = 0
  let closed = false

  async function acquire() {
    if (closed) throw new Error('实时群聊已停止')
    const idle = available.pop()
    if (idle) return idle
    if (readers < MAX_READERS) {
      const db = openReader()
      readers++
      return db
    }
    const ready = await new Promise((resolve, reject) => waiting.push({ resolve, reject }))
    return ready ?? acquire()
  }

  async function withSnapshot(read) {
    const db = await acquire()
    let reusable = true
    try {
      db.beginReadSnapshot()
      const result = await read(db)
      db.endReadSnapshot(true)
      return result
    } catch (error) {
      try { db.endReadSnapshot(false) } catch { reusable = false }
      throw error
    } finally {
      if (closed || !reusable) {
        db.close()
        readers--
        // 失效连接由等待中的调用重新申请。
        const next = waiting.shift()
        if (next) next.resolve(undefined)
      } else {
        const next = waiting.shift()
        if (next) next.resolve(db)
        else available.push(db)
      }
    }
  }

  const present = new Map()
  const presence = {
    graceMs: PRESENCE_GRACE_MS,
    // state 为 pending：刚连上、还没报告，graceMs 内按正在使用处理
    set(userId, key, state, views) {
      if (!isId(userId)) return
      if (!present.has(userId)) present.set(userId, new Map())
      present.get(userId).set(key, { state, views, at: Date.now() })
    },
    pending(userId, key) { return present.get(userId)?.get(key)?.state === 'pending' },
    drop(userId, key) {
      const mine = present.get(userId)
      if (!mine) return
      mine.delete(key)
      if (!mine.size) present.delete(userId)
    },
    // 没连接的账号 connected=false；推送据此决定立即推、只弹应用内横幅还是什么都不做。
    of(userId) {
      const mine = present.get(userId)
      const views = new Set(), t = Date.now()
      let active = false
      for (const p of mine?.values() || []) {
        if (p.state !== 'active' && !(p.state === 'pending' && t - p.at < presence.graceMs)) continue
        active = true
        for (const view of p.views) views.add(view)
      }
      return { connected: !!mine?.size, active, views }
    },
  }

  return {
    groups,
    withSnapshot,
    presence,
    close() {
      closed = true
      for (const db of available.splice(0)) db.close()
      for (const waiter of waiting.splice(0)) waiter.reject(new Error('实时群聊已停止'))
    },
  }
}

export function attachChatRealtime(server, env, api, context, makeRequest, dispatchWorker) {
  const realtime = env.CHAT_REALTIME
  const { DB } = env
  const wss = new WebSocketServer({
    noServer: true, clientTracking: false, perMessageDeflate: false,
    maxPayload: dispatchWorker ? MAX_RPC_REQUEST_BYTES : MAX_SUBSCRIPTION_BYTES,
    maxFragments: 16, maxBufferedChunks: 64,
  })
  const clients = new Set()
  const handshakes = new Set()
  const streams = new Map()
  const queued = new Set()
  const pages = new Map()
  let closed = false
  let busy = false
  let revisitStreams = false
  let mergeTimer
  let continuation
  const rpc = createChatRpc(env, api, context, dispatchWorker, MAX_QUEUE_BYTES, sendFrame)

  function wake() {
    if (closed || !streams.size) return
    // 补发已在运行时，下个切片就检查其他群的新提交，避免等合并窗口才发现在线消息。
    if (busy || continuation) {
      revisitStreams = true
      return
    }
    if (mergeTimer) return
    // 首次工作合并新提交，已经排队的工作独立续发，避免每片再等一次。
    mergeTimer = setTimeout(() => {
      mergeTimer = undefined
      for (const stream of streams.values()) queued.add(stream)
      continueSweep()
    }, WAKE_MS)
  }

  function continueSweep() {
    if (!closed && !busy && !continuation && (queued.size || revisitStreams)) continuation = setTimeout(sweep, 0)
  }

  function remove(client, group) {
    const sub = client.groups.get(group)
    if (!sub) return
    client.groups.delete(group)
    const stream = streams.get(group)
    stream.subs.delete(sub)
    if (!stream.subs.size) {
      streams.delete(group)
      queued.delete(stream)
      pages.delete(group + ':live')
      pages.delete(group + ':replay')
    }
  }

  function sendFrame(ws, text, bytes = Buffer.byteLength(text)) {
    if (ws.readyState !== WebSocket.OPEN) return false
    if (ws.bufferedAmount + bytes > MAX_QUEUE_BYTES) {
      ws.terminate()
      return false
    }
    ws.send(text)
    return true
  }

  function send(sub, data) {
    const { client, group, subscription } = sub
    if (client.ws.readyState !== WebSocket.OPEN) return false
    const text = JSON.stringify({ ...data, group, subscription })
    const bytes = Buffer.byteLength(text)
    if (bytes > MAX_QUEUE_BYTES) {
      stop(sub, 'reset')
      return false
    }
    return sendFrame(client.ws, text, bytes)
  }

  function stop(sub, type) {
    // 关闭慢连接时丢掉尚未写完的帧，防止旧权限范围的数据继续出队。
    if ((type === 'revoked' || type === 'disabled') && sub.client.ws.bufferedAmount) sub.client.ws.terminate()
    else send(sub, { type })
    remove(sub.client, sub.group)
  }

  function receive(client, bytes, binary) {
    if (closed || client.ws.readyState !== WebSocket.OPEN) return
    const now = Date.now()
    if (now >= client.commandWindow) {
      client.commandWindow = now + 5000
      client.commands = 0
    }
    if (binary || ++client.commands > 64) return client.ws.terminate()
    let command
    try { command = JSON.parse(bytes.toString()) } catch {}
    if (command?.type === 'presence') return updatePresence(client, command)
    if (command?.type === 'inbox') return watchInbox(client)
    if (command?.type === 'reads') return watchReads(client, command)
    if (command?.type === 'rpc_request') return rpc.receive(client, command)
    if (bytes.length > MAX_SUBSCRIPTION_BYTES || !command || !isId(command.group) || (command.subscription !== undefined && !isId(command.subscription))) {
      return client.ws.close(1008, '无效的订阅请求')
    }
    const { group, cursor, subscription, type, mode = 'live', generation } = command
    const existing = client.groups.get(group)
    if (type === 'unsubscribe') {
      if (subscription === undefined || existing?.subscription === subscription) remove(client, group)
      return
    }
    if (type !== 'subscribe' || !isCursor(cursor) || (mode !== 'live' && mode !== 'shadow')
      || (generation !== undefined && (typeof generation !== 'string' || !generation.length || generation.length > 256))
      || (!existing && client.groups.size >= MAX_SUBSCRIPTIONS)) return client.ws.close(1008, '无效的订阅请求')
    const sub = { client, group, cursor, subscription, mode, ready: false, generation, checkAccessAt: 0 }
    if (!realtime.groups.has(group)) return send(sub, { type: 'disabled' })
    remove(client, group)
    if (!streams.has(group)) streams.set(group, { group, subs: new Set(), nextLane: 0 })
    streams.get(group).subs.add(sub)
    client.groups.set(group, sub)
    wake()
  }

  // origin：账号级推送内部转发用（去掉握手头）；request：群聊 RPC 按白名单取头
  function connect(ws, auth, origin, request) {
    const authKey = api.chatRealtimeAuthKey(auth)
    const client = { ws, auth, authKey, origin, request, groups: new Map(), rpcInFlight: new Set(), alive: true, commandWindow: 0, commands: 0, inbox: null }
    clients.add(client)
    // 刚连上还没报告状态：短时间内按正在使用处理，避免同时收到系统通知；到时仍没报告的旧页面不再挡推送。
    if (realtime.presence) {
      realtime.presence.set(auth.userId, client, 'pending', [])
      client.presenceTimer = setTimeout(() => {
        if (realtime.presence.pending(auth.userId, client)) checkAway(auth.userId)
      }, realtime.presence.graceMs + 50)
    }
    ws.on('error', () => ws.terminate())
    ws.on('pong', () => { client.alive = true })
    ws.on('message', (bytes, binary) => receive(client, bytes, binary))
    ws.on('close', () => {
      for (const group of client.groups.keys()) remove(client, group)
      inboxes.delete(client)
      client.inbox = null
      clients.delete(client)
      clearTimeout(client.presenceTimer)
      realtime.presence?.drop(auth.userId, client)
      checkAway(auth.userId)
    })
    rpc.start(client)
  }

  function updatePresence(client, { state, views }) {
    if (!PRESENCE_STATES.has(state) || !Array.isArray(views) || views.length > MAX_VIEWS
      || !views.every(v => typeof v === 'string' && /^(g|dm):[1-9]\d{0,15}$/.test(v))) return client.ws.close(1008, '无效的状态')
    const userId = client.auth.userId
    clearTimeout(client.presenceTimer)
    realtime.presence?.set(userId, client, state, state === 'active' ? views : [])
    if (state !== 'active') checkAway(userId)
  }
  const awayTimers = new Map()
  function checkAway(userId) {
    if (closed || !api.chatPushAway || awayTimers.has(userId) || realtime.presence?.of(userId).active !== false) return
    awayTimers.set(userId, setTimeout(() => {
      awayTimers.delete(userId)
      if (closed || realtime.presence.of(userId).active) return
      context().waitUntil(api.chatPushAway(env, userId))
    }, AWAY_MS))
  }

  // ---------- 账号级推送：群列表和 @ 已读回执 ----------
  // 内容由同一会话转发到现有的 HTTP 处理函数生成，可见范围、匿名处理与轮询接口完全一致；
  // 何时推由 chat_realtime_events（消息）和 chat_realtime_user_events（已读、入群退群、私信、群资料）决定。
  const inboxes = new Set()
  let eventCursor = null, userCursor = null, userEvents = true, checking = false, recheck = false, inboxTimer, running = 0

  function internal(client, path) {
    const request = new Request(new URL(path, client.origin.url), { headers: client.origin.headers, redirect: 'manual' })
    Object.defineProperty(request, 'cf', { value: client.origin.cf })
    return api.default.fetch(request, env, context())
  }
  function sendClient(client, data) {
    const { ws } = client
    if (ws.readyState !== WebSocket.OPEN) return false
    const text = JSON.stringify(data)
    if (ws.bufferedAmount + Buffer.byteLength(text) > MAX_QUEUE_BYTES) { ws.terminate(); return false }
    ws.send(text)
    return true
  }
  const due = (state, gap) => { state.due = Math.min(state.due, Math.max(Date.now(), state.sent + gap)) }

  function watchInbox(client) {
    // 重复订阅（客户端重连后的补齐）立即重推一次
    if (!client.inbox) {
      client.inbox = { groups: new Set(), due: Infinity, sent: 0, busy: false, failures: 0 }
      inboxes.add(client)
    }
    client.inbox.due = 0
    void checkInbox()
  }
  function watchReads(client, { group, subscription, ids }) {
    const sub = client.groups.get(group)
    if (!sub || sub.subscription !== subscription) return
    if (!Array.isArray(ids) || ids.length > MAX_READ_IDS || !ids.every(isId)) return client.ws.close(1008, '无效的订阅请求')
    const next = [...new Set(ids)].sort((a, b) => a - b)
    const changed = next.join() !== (sub.reads?.ids || []).join()
    sub.reads = { ids: next, due: sub.reads?.due ?? Infinity, sent: sub.reads?.sent || 0, busy: !!sub.reads?.busy }
    // 新登记的 @ 先补一次当前已读，之后只在群里有人读了才推
    if (changed && next.length) { due(sub.reads, READS_MS); scheduleInbox() }
  }

  async function checkInbox() {
    if (checking) { recheck = true; return }
    if (closed) return
    const readers = [...streams.values()].some(stream => [...stream.subs].some(sub => sub.reads?.ids.length))
    if (!inboxes.size && !readers) { eventCursor = userCursor = null; return }
    checking = true
    try {
      await realtime.withSnapshot(async (db) => {
        const head = await db.prepare('SELECT COALESCE(MAX(seq),0) seq FROM chat_realtime_events').first()
        let users = 0
        if (userEvents) {
          try { users = (await db.prepare('SELECT COALESCE(MAX(seq),0) seq FROM chat_realtime_user_events').first()).seq }
          catch (error) { userEvents = false; console.error('群聊账号事件表不可用，群列表只按消息推送', error?.message) }
        }
        if (eventCursor === null) { eventCursor = head.seq; userCursor = users; return }
        if (head.seq > eventCursor) {
          const changed = head.seq - eventCursor > EVENT_WINDOW ? null : new Set((await db.prepare(
            'SELECT DISTINCT group_id FROM chat_realtime_events WHERE seq>? AND seq<=?').bind(eventCursor, head.seq).all()).results.map(r => r.group_id))
          eventCursor = head.seq
          for (const client of inboxes) {
            // 自己正订阅着的群，客户端从消息帧里更新群列表，不必为它重推
            if (!changed || [...client.inbox.groups].some(g => changed.has(g) && !client.groups.has(g))) due(client.inbox, INBOX_GROUP_MS)
          }
        }
        if (users > userCursor) {
          const rows = users - userCursor > EVENT_WINDOW ? null : (await db.prepare(
            'SELECT DISTINCT user_id,group_id,kind FROM chat_realtime_user_events WHERE seq>? AND seq<=?').bind(userCursor, users).all()).results
          userCursor = users
          for (const client of inboxes) {
            const mine = !rows || rows.some(r => r.user_id === client.auth.userId || (r.user_id === 0 && client.inbox.groups.has(r.group_id)))
            if (mine) due(client.inbox, INBOX_SELF_MS)
          }
          for (const row of rows || []) {
            if (row.kind !== 'read' || !row.group_id) continue
            for (const sub of streams.get(row.group_id)?.subs || []) {
              if (sub.reads?.ids.length && sub.client.auth.userId !== row.user_id) due(sub.reads, READS_MS)
            }
          }
        }
      })
    } catch (error) {
      if (!closed) console.error('群聊账号推送检查失败', error?.message)
    } finally {
      checking = false
    }
    scheduleInbox()
    if (recheck) { recheck = false; void checkInbox() }
  }

  function scheduleInbox() {
    clearTimeout(inboxTimer)
    inboxTimer = undefined
    if (closed) return
    const t = Date.now()
    let next = Infinity
    for (const client of inboxes) {
      const state = client.inbox
      if (state.busy) continue
      if (state.due <= t && running < INBOX_CONCURRENCY) void pushInbox(client)
      else next = Math.min(next, state.due)
    }
    for (const stream of streams.values()) {
      for (const sub of stream.subs) {
        const state = sub.reads
        if (!state?.ids.length || state.busy) continue
        if (state.due <= t && running < INBOX_CONCURRENCY) void pushReads(sub)
        else next = Math.min(next, state.due)
      }
    }
    if (next < Infinity) inboxTimer = setTimeout(scheduleInbox, Math.max(20, next - t))
  }

  async function pushInbox(client) {
    const state = client.inbox
    state.busy = true
    state.due = Infinity
    running++
    try {
      const response = await internal(client, '/api/chat/groups')
      if (client.inbox !== state) return
      if (response.status === 401 || response.status === 403) {
        // 会话失效：客户端退回 HTTP，由它自己处理登录状态
        sendClient(client, { type: 'inbox_revoked' })
        inboxes.delete(client)
        client.inbox = null
        return
      }
      if (!response.ok) throw new Error('群列表 ' + response.status)
      const data = await response.json()
      state.groups = new Set((data.groups || []).map(g => g.id))
      state.failures = 0
      state.sent = Date.now()
      sendClient(client, { type: 'inbox', data })
    } catch (error) {
      if (client.inbox !== state) return
      state.failures++
      state.due = Math.min(state.due, Date.now() + Math.min(60000, 2000 * 2 ** state.failures))
      if (state.failures === 3) console.error('群列表推送失败', error?.message)
    } finally {
      state.busy = false
      running--
      scheduleInbox()
    }
  }

  async function pushReads(sub) {
    const state = sub.reads
    state.busy = true
    state.due = Infinity
    running++
    try {
      const response = await internal(sub.client, `/api/chat/groups/${sub.group}/reads?ids=${state.ids.join(',')}`)
      if (sub.reads !== state || sub.client.groups.get(sub.group) !== sub) return
      if (!response.ok) return
      const { reads } = await response.json()
      state.sent = Date.now()
      send(sub, { type: 'reads', reads })
    } catch {} finally {
      state.busy = false
      running--
      scheduleInbox()
    }
  }

  function reject(socket, code, reason) {
    if (socket.destroyed) return
    socket.once('error', () => socket.destroy())
    socket.end('HTTP/1.1 ' + code + ' ' + reason + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
  }

  async function upgrade(req, socket, head) {
    if (closed || req.url !== ENDPOINT || req.method !== 'GET') return reject(socket, 404, 'Not Found')
    if (handshakes.size + clients.size >= MAX_CONNECTIONS) return reject(socket, 503, 'Service Unavailable')
    const onError = () => socket.destroy()
    socket.on('error', onError)
    socket.pause()
    handshakes.add(socket)
    const deadline = setTimeout(() => socket.destroy(), 5000)
    try {
      const request = makeRequest(req)
      if (request.headers.get('origin') !== new URL(request.url).origin) return reject(socket, 403, 'Forbidden')
      const auth = await api.authenticateChatRealtime(request, env, context())
      if (closed || socket.destroyed) return
      if (!auth) return reject(socket, 401, 'Unauthorized')
      // 内部转发群列表 / 已读回执时只带会话 Cookie 和来源信息（与群聊 RPC 同一白名单）
      const headers = new Headers()
      for (const name of REQUEST_HEADERS) { const value = request.headers.get(name); if (value !== null) headers.set(name, value) }
      const origin = { url: new URL(request.url).origin, headers, cf: request.cf }
      wss.handleUpgrade(req, socket, head, (ws) => {
        connect(ws, auth, origin, request)
        socket.resume()
      })
    } catch (error) {
      console.error('群聊实时握手失败', error?.message)
      reject(socket, 503, 'Service Unavailable')
    } finally {
      clearTimeout(deadline)
      handshakes.delete(socket)
      socket.removeListener('error', onError)
    }
  }

  async function eventPage(db, group, lane, after, initial) {
    const key = group + ':' + lane
    const cached = pages.get(key)
    if (cached?.revision === initial && cached.after <= after && after < cached.last) return cached

    const { results: events } = await db.prepare(
      'SELECT seq,group_id,message_id,kind,audience_user_id FROM chat_realtime_events WHERE group_id=? AND seq>? ORDER BY seq LIMIT ?',
    ).bind(group, after, PAGE_SIZE).all()
    const page = { revision: initial, after, events, last: events.at(-1).seq }
    // 只在数据库版本一致时复用公共页，权限和个人字段每次从当前读快照查询。
    pages.delete(key)
    pages.set(key, page)
    if (pages.size > MAX_CACHED_PAGES) pages.delete(pages.keys().next().value)
    return page
  }

  async function scan(stream, deadline) {
    const { group, subs } = stream
    const initial = DB.revision()
    const current = () => !closed && DB.revision() === initial

    return realtime.withSnapshot(async (db) => {
      const readEnv = { ...env, DB: db }
      const checkedAt = Date.now()
      const now = Math.floor(checkedAt / 1000)
      const status = await db.prepare(
        'SELECT COALESCE((SELECT seq FROM chat_realtime_pruned WHERE group_id=?1),0) floor, '
        + 'COALESCE((SELECT MAX(seq) FROM chat_realtime_events WHERE group_id=?1),0) latest, '
        + 'COALESCE((SELECT disabled FROM chat_realtime_controls WHERE group_id=?1),0) disabled, '
        + 'COALESCE((SELECT shadow FROM chat_realtime_controls WHERE group_id=?1),0) shadow',
      ).bind(group).first()
      if (!current()) return true
      const head = Math.max(status.floor, status.latest)
      const mode = status.shadow ? 'shadow' : 'live'
      const controls = [], lanes = { live: [], replay: [], audit: [] }
      for (const sub of subs) {
        if (status.disabled || sub.mode !== mode) controls.push(sub)
        else if (!sub.ready || sub.cursor !== head) lanes[sub.ready ? 'live' : 'replay'].push(sub)
        else if (checkedAt >= sub.checkAccessAt) lanes.audit.push(sub)
      }
      if (controls.length) {
        let processed = 0
        for (const sub of controls) {
          if (processed >= MAX_FRAMES_PER_SWEEP || (processed && performance.now() >= deadline)) return true
          if (!current()) return true
          stop(sub, status.disabled ? 'disabled' : 'reset')
          processed++
        }
        return !!(lanes.live.length || lanes.replay.length || lanes.audit.length)
      }

      // 有实时待发时限制补拉份额，空闲时让补拉使用整个切片。
      let lane
      for (let i = 0; i < SWEEP_LANES.length; i++) {
        lane = SWEEP_LANES[stream.nextLane]
        if (lanes[lane].length) break
        stream.nextLane = (stream.nextLane + 1) % SWEEP_LANES.length
      }
      const candidates = lanes[lane]
      if (!candidates.length) return false
      stream.nextLane = (stream.nextLane + 1) % SWEEP_LANES.length
      const limit = lane === 'replay' && lanes.live.length ? REPLAY_FRAMES_WITH_LIVE : MAX_FRAMES_PER_SWEEP
      const needsPage = sub => sub.cursor >= status.floor && sub.cursor < head
      const anchor = candidates.slice(0, limit).find(needsPage)
      const page = anchor ? await eventPage(db, group, lane, anchor.cursor, initial) : null
      const targets = candidates.filter(sub => !needsPage(sub) || (page && page.after <= sub.cursor && sub.cursor < page.last)).slice(0, limit)
      const ctx = context()
      let more = targets.length < candidates.length ||
        Object.entries(lanes).some(([name, waiting]) => name !== lane && waiting.length)
      let processed = 0

      for (let start = 0; start < targets.length; start += AUTH_CHUNK_SIZE) {
        if (processed && performance.now() >= deadline) return true
        const cohort = targets.slice(start, start + AUTH_CHUNK_SIZE).filter(sub => subs.has(sub))
        if (!cohort.length) continue
        const auths = [...new Map(cohort.map(({ client }) => [client.authKey, client.auth])).values()]
        const permissions = await api.getChatRealtimeAccessBatch(auths, group, readEnv, ctx)
        if (!current()) return true
        for (const sub of cohort) {
          if (processed && performance.now() >= deadline) return true
          if (!subs.has(sub)) continue
          const access = permissions.get(sub.client.authKey)
          if (!access || (sub.generation !== undefined && sub.generation !== access.generation)) stop(sub, 'revoked')
          else if (sub.cursor < status.floor || sub.cursor > head) stop(sub, 'reset')
          else {
            sub.generation = access.generation
            sub.checkAccessAt = checkedAt + SWEEP_MS
            if (sub.cursor < head) {
              page.rows ??= await api.hydrateChatRealtimeBatch(readEnv, group, [...new Set(page.events.map(event => event.message_id))])
              const events = sub.cursor === page.after ? page.events : page.events.filter(event => event.seq > sub.cursor)
              const projection = await api.projectChatRealtimeBatch(sub.client.auth, access, group, page.rows, events, readEnv, ctx)
              // 投影中的并发提交使剩余帧重新取数，已经撤销的订阅不会继续发送。
              if (!current()) return true
              if (!subs.has(sub)) continue
              const frame = deliveryFrame(access, projection)
              if (!frame) stop(sub, 'reset')
              else if (send(sub, { ...frame, from: sub.cursor, cursor: page.last, state_cursor: head,
                now: page.last === head ? now : undefined,
              })) sub.cursor = page.last
              else if (subs.has(sub)) remove(sub.client, group)
            }
            if (subs.has(sub)) {
              if (!sub.ready && sub.cursor === head) sub.ready = send(sub, { type: 'ready', cursor: head, now })
              more ||= !sub.ready || sub.cursor < head
              // 已处理的订阅放回队尾，下一片先服务前面仍待发的订阅。
              subs.delete(sub)
              subs.add(sub)
            }
          }
          processed++
        }
      }
      return more
    })
  }

  async function sweep() {
    continuation = undefined
    busy = true
    if (revisitStreams) {
      for (const stream of streams.values()) queued.add(stream)
      revisitStreams = false
    }
    const deadline = performance.now() + TURN_BUDGET_MS
    const queuedAtStart = queued.size
    try {
      for (let i = 0; i < queuedAtStart && queued.size && (i === 0 || performance.now() < deadline); i++) {
        if (closed) return
        const stream = queued.values().next().value
        queued.delete(stream)
        if (!stream.subs.size) continue
        try {
          if (await scan(stream, deadline) && stream.subs.size) queued.add(stream)
        } catch (error) {
          if (closed) return
          console.error('群聊实时扫描失败', stream.group, error?.message)
          for (const sub of stream.subs) stop(sub, 'disabled')
        }
      }
    } finally {
      busy = false
      continueSweep()
    }
  }

  let inboxWake
  const wakeInbox = () => { if (!inboxWake && !closed) inboxWake = setTimeout(() => { inboxWake = undefined; void checkInbox() }, WAKE_MS) }
  const onCommit = () => { wake(); wakeInbox() }
  const periodic = setInterval(onCommit, SWEEP_MS)
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.alive || client.ws.bufferedAmount > MAX_QUEUE_BYTES) client.ws.terminate()
      else if (client.ws.readyState === WebSocket.OPEN) {
        client.alive = false
        client.ws.ping()
      }
    }
  }, PING_MS)
  DB.onCommit(onCommit)
  server.on('upgrade', upgrade)
  return async () => {
    closed = true
    server.off('upgrade', upgrade)
    DB.onCommit(undefined)
    clearTimeout(inboxWake)
    clearTimeout(inboxTimer)
    clearTimeout(mergeTimer)
    clearTimeout(continuation)
    for (const timer of awayTimers.values()) clearTimeout(timer)
    clearInterval(periodic)
    clearInterval(heartbeat)
    for (const socket of handshakes) socket.destroy()
    const closing = [...clients].map(({ ws }) => new Promise(resolve => {
      ws.once('close', resolve)
      ws.close(1012, '服务器重启')
    }))
    const deadline = setTimeout(() => {
      for (const client of clients) client.ws.terminate()
    }, 1000)
    await Promise.all(closing)
    clearTimeout(deadline)
    await rpc.drain()
    wss.close()
    realtime.close()
  }
}
