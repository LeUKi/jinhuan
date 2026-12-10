const suffixes=new Set(['输掉了唧唧','重振雄风','长枪依在','屹立不倒'])
const names=new Map()
let started=false,requesting=false

function apply(el,state) {
  const entry=names.get(el)
  if(!entry) return
  entry.state=state
  const suffix=state&&suffixes.has(state.suffix)&&state.expires_at*1000>Date.now()?`(${state.suffix})`:''
  el.textContent=entry.base+suffix
}

// 每次从原文生成；绝不通过剥离括号猜原名。
export function rouletteNickname(el,person) {
  if(person?.anon?.generic) return el
  names.set(el,{base:el.textContent,state:person?.roulette_nickname??null,key:person?.id??person?.username??null})
  apply(el,person?.roulette_nickname??null)
  if(!started) {
    started=true
    setInterval(tick,1000)
    setInterval(refresh,15000)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();void refresh()}})
    window.addEventListener('roulette-nickname-change',()=>void refresh())
  }
  return el
}

export function updateRouletteNickname(person) {
  const key=person?.id??person?.username
  if(key==null) return
  for(const [el,entry] of names) if(entry.key===key) apply(el,person.roulette_nickname??null)
}

function tick() {
  for(const [el,entry] of names) {
    if(!el.isConnected) {names.delete(el);continue}
    if(entry.state&&entry.state.expires_at*1000<=Date.now()) apply(el,null)
  }
}

async function refresh() {
  if(requesting||document.hidden) return
  requesting=true
  try {
    const groups=new Map()
    for(const el of names.keys()) {
      if(!el.isConnected) {names.delete(el);continue}
      const gid=el.dataset.rouletteGroup,mid=Number(el.dataset.rouletteMessage)
      if(!gid||!Number.isSafeInteger(mid)||mid<=0) continue
      if(!groups.has(gid)) groups.set(gid,new Map())
      const messages=groups.get(gid)
      if(!messages.has(mid)) messages.set(mid,[])
      messages.get(mid).push(el)
    }
    for(const [gid,messages] of groups) {
      const ids=[...messages.keys()]
      for(let i=0;i<ids.length;i+=100) {
        const response=await fetch(`/api/chat/groups/${gid}/roulette/nicknames?messages=${ids.slice(i,i+100).join(',')}`,{credentials:'same-origin',cache:'no-store'})
        if(!response.ok) continue
        const data=await response.json()
        for(const item of data.items||[]) for(const el of messages.get(item.id)||[]) {
          const key=names.get(el)?.key
          for(const [other,entry] of names) if(other===el||(key!=null&&entry.key===key)) apply(other,item.roulette_nickname)
        }
      }
    }
  } catch {} finally {requesting=false}
}
