// 只缓存图片类静态资源：表情、贴纸、壁纸、伪装图标。用户图片每次走服务端鉴权。
// 页面、脚本、接口一律不碰，照常走网络，免得发版后用到旧代码
const STATIC = 'jh-static-v1' // 表情 / 贴纸 / 壁纸：数量有限，全留着
const STATIC_RE = /^\/(stickers|emoji|wallpapers|disguise)\/.+\.(png|jpe?g|gif|webp|svg|avif)$/i // packs.json 之类不缓存

// 推送只带种类、计数和跳转地址，不含消息正文和发送者。和我有关的按群、私信按会话各占一条（同一条会被新的替换），
// 普通群消息全站共用一条。图标角标用推送带来的数（没看过的 @我 / 回复我 + 私信未读）。
const KINDS=new Set(['relevant','dm','group'])
const TAG_RE=/^jh-(rel-g\d{1,16}|dm-\d{1,16}|group-message)$/
function safeUrl(value){
 try{
  const u=new URL(String(value),location.origin)
  if(u.origin!==location.origin||!/^\/(chat|dm)(\/\d{1,16})?$/.test(u.pathname))return '/chat'
  const m=u.searchParams.get('m')
  return u.pathname+(m&&/^\d{1,16}$/.test(m)?'?m='+m:'')
 }catch{return '/chat'}
}
async function setBadge(n){
 if(!Number.isSafeInteger(n)||n<0||!self.navigator?.setAppBadge)return
 try{if(n)await self.navigator.setAppBadge(n);else await self.navigator.clearAppBadge()}catch{}
}
self.addEventListener('push',e=>{
 e.waitUntil((async()=>{
  let data;try{data=e.data?.json()}catch{return}
  if(!data||typeof data.binding!=='string')return
  const sub=await self.registration.pushManager.getSubscription()
  if(!sub)return
  // A logged-out/rebound browser must not show an old account's queued notification.
  let state
  try{const res=await fetch('/api/push/status',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint}),signal:AbortSignal.timeout(5000)});if(!res.ok)return;state=await res.json()}catch{return}
  if(!state.enabled||state.binding!==data.binding)return
  const kind=KINDS.has(data.kind)?data.kind:'group'
  const url=safeUrl(data.url),path=url.split('?')[0]
  const tag=typeof data.tag==='string'&&TAG_RE.test(data.tag)?data.tag:'jh-group-message'
  const body=typeof data.body==='string'&&data.body.length<=80?data.body:'群聊有新消息'
  await setBadge(data.badge)
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  if(windows.some(w=>w.visibilityState==='visible'&&w.focused&&new URL(w.url).pathname===path))return
  await self.registration.showNotification('尽欢',{body,tag,renotify:kind!=='group',data:{url},icon:'/favicon.svg'})
 })())
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
  const url=safeUrl(e.notification.data?.url),path=url.split('?')[0]
  const windows=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(w=>new URL(w.url).origin===location.origin)
  // 已经开着的页面直接切过去，由页面自己打开那个会话并跳到那条消息。
  const target=windows.find(w=>new URL(w.url).pathname===path)||windows.find(w=>w.focused)||windows[0]
  if(target){await target.focus();target.postMessage({type:'jh-open',url});return}
  await self.clients.openWindow(url)
 })())
})
// 浏览器更换了推送地址（订阅过期、密钥轮换）：重新订阅并告诉服务端替换旧设备，不用用户重新开启。
self.addEventListener('pushsubscriptionchange',e=>{
 e.waitUntil((async()=>{
  const old=e.oldSubscription
  if(!old?.endpoint)return
  let sub=e.newSubscription
  if(!sub){
   let key=old?.options?.applicationServerKey
   if(!key){
    const config=await fetch('/api/push/config',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).catch(()=>null)
    if(!config?.public_key)return
    const raw=atob(config.public_key.replaceAll('-','+').replaceAll('_','/'));key=Uint8Array.from(raw,c=>c.charCodeAt(0))
   }
   sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
  }
  await fetch('/api/push/subscription',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},
   body:JSON.stringify({...sub.toJSON(),old_endpoint:old.endpoint})}).catch(()=>{})
 })())
})

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = new Set([STATIC])
    for (const k of await caches.keys()) if (k.startsWith('jh-') && !keep.has(k)) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || req.headers.has('range')) return // 视频拖进度条走网络
  const url = new URL(req.url)
  if (url.origin !== location.origin) return
  if (!STATIC_RE.test(url.pathname)) return
  e.respondWith((async () => {
    const c = await caches.open(STATIC)
    const hit = await c.match(req, { ignoreVary: true })
    if (hit) return hit
    const res = await fetch(req)
    const type = res.headers.get('content-type') || ''
    // 只存完整的图片（视频太大不存）
    if (res.ok && res.status === 200 && type.startsWith('image/')) {
      e.waitUntil(c.put(req, res.clone()).catch(() => {}))
    }
    return res
  })())
})
