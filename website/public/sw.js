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
    for (const k of await caches.keys()) if (k.startsWith('jh-')) await caches.delete(k)
    await self.clients.claim()
  })())
})
