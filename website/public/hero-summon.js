const PITY = [['sr','史诗'],['ur','炫彩'],['special','神圣']]
const SESSION = 'heroes.summon.pending.'
const strength = ['n','r','sr','ssr','ur','special']

function readPending(uid) {
  try {
    const item=JSON.parse(sessionStorage.getItem(SESSION+uid))
    return item && typeof item.id==='string' && typeof item.set==='string' ? item : null
  } catch { return null }
}

function storePending(uid,item) {
  try {
    if(item) sessionStorage.setItem(SESSION+uid,JSON.stringify(item))
    else sessionStorage.removeItem(SESSION+uid)
  } catch { /* In-page retries also retain the original request. */ }
}

function newRequestId(){
  return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
}

function roomProgress(room){
  if(!Number.isFinite(room?.earned))return null
  return [...room.scenes,...room.furniture].filter(item=>item.at<=room.earned)
}

export function mountHeroSummon({h,api,get,user,sets,home,content,button,selectField,makeDialog,openDetail,dossier,cardBack,tier,tiers,alive}){
  if(!document.getElementById('hero-summon-style')){
    document.head.append(h('link',{id:'hero-summon-style',rel:'stylesheet',href:'/hero-summon.css?v=seals1'}))
  }
  let wish=readPending(user.id),count=wish?.count || 1
  const requestedSet=new URLSearchParams(location.search).get('set')
  let chosen=wish?.set ?? (sets.some(s=>s.set_key===requestedSet)?requestedSet:'')
  let busy=false, result=null, room=null, bonus=[]
  const labels=Object.fromEntries(tiers)
  const options=[['','全部故事'],...sets.map(s=>[s.set_key,s.name+' · '+s.label])]
  const optionsText=()=>options.find(([key])=>key===chosen)?.[1] || '已收起的故事'
  const getRoom=()=>get('/heroes/room').then(roomProgress).catch(()=>null)
  const initialRoom=getRoom().then(value=>{room=value;return value})
  let revision=0
  const legacy=()=>!!wish && !Object.hasOwn(wish,'cost')
  const unitCost=()=>home.economy.unit_cost
  const expense=()=>wish?.cost ?? unitCost()*count
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
  const dismiss=(dialog)=>{if(dialog.open)dialog.close()}

  function progress(){
    const economy=home.economy
    return h('section',{class:'hs-pity','aria-label':'保底进度'},
      h('h3',null,'保底进度'),h('div',null,PITY.map(([key,label])=>{
        const threshold=economy.thresholds[key]
        const left=Math.max(1,threshold-economy.pity[key])
        return h('div',{class:'hs-meter','data-tier':key},
          h('span',null,label+(key==='special'?'':'及以上')),h('b',null,'剩 '+left+' 抽'),
          h('progress',{max:threshold,value:economy.pity[key],'aria-label':label+'保底已累计 '+economy.pity[key]+' 抽'}))
      })))
  }

  function reward(){
    if(!bonus.length)return null
    return h('div',{class:'hs-room-reward',role:'status'},h('strong',null,'小屋新解锁'),h('span',null,bonus.join('、')),
      h('a',{href:'/heroes','data-link':''},'去小屋布置'))
  }

  function render(message=''){
    const econ=home.economy
    const section=h('div',{class:'hh-home hs-home'})
    const stage=h('div',{class:'hh-summon-stage','aria-busy':String(busy),'data-open':String(!!result?.cards.length)})
    stage.append(h('div',{class:'hh-orbits','aria-hidden':'true'},h('i'),h('i'),h('i'),h('i')))
    if(result?.cards.length){
      const recent=result.cards[0]
      stage.append(h('button',{type:'button',class:'hh-reveal-card','aria-label':'查看本次召唤结果',onclick:()=>reveal(result,true)},dossier(h,recent)))
    }else stage.append(h('div',{class:'hh-deck'},cardBack(h)))
    const text=h('div',{class:'hh-summon-copy'},h('p',{class:'hh-overline'},'英雄殿 · 召唤'),
      h('h2',null,'召唤英雄'),h('p',{class:'hh-intro'},'选一条故事线，揭开属于它的英雄卡。'))
    const selector=selectField(h,'召唤故事线',options,chosen,value=>{chosen=value})
    selector.querySelector('select').disabled=busy||!!wish
    const counts=h('div',{class:'hs-quantities',role:'group','aria-label':'召唤数量'},[1,10].map(n=>h('button',{
      type:'button','aria-pressed':String(n===count),disabled:busy||!!wish,onclick:()=>{count=n;render()}},
      h('b',null,n===1?'单抽':'十连'),h('small',null,(unitCost()*n)+' D币'))))
    const price=expense(),low=econ.balance<price
    let caption=busy?'正在开封…':legacy()?'查询上次免费召唤':wish?'重试本次召唤':'召唤'+(count===1?'一张':'十张')+' · '+price+' D币'
    const summon=button(caption,()=>wish?draw():confirmPayment(),'hh-primary hh-summon-button')
    summon.disabled=busy||(!wish&&(low||!sets.length))
    text.append(selector,counts,h('p',{class:'hs-wallet'},'我的余额 ',h('strong',null,econ.balance+' D币')),
      h('div',{class:'hh-summon-actions'},summon,result&&button('查看本次结果',()=>reveal(result,true))))
    if(message)text.append(h('p',{class:'hh-note',role:'alert'},message))
    else if(!wish&&low)text.append(h('p',{class:'hh-note',role:'status'},'余额不足，还差 '+(price-econ.balance)+' D币。'))
    else if(!sets.length)text.append(h('p',{class:'hh-note',role:'status'},'当前暂无开放的英雄故事。'))
    else if(legacy())text.append(h('p',{class:'hh-note'},'本次只查询旧记录，不会扣费。'))
    const rules=h('details',{class:'hh-rules'},h('summary',null,'召唤规则与概率'),
      h('p',null,'十连逐张独立结算并累计保底。选择全部故事时，同阶优先获得尚未点亮的故事线。'),
      h('dl',null,tiers.filter(([key])=>Number.isFinite(home.rates[key])).map(([key,label])=>h('div',null,
        h('dt',null,tier(h,key,label)),h('dd',null,home.rates[key]+'%')))))
    text.append(rules);section.append(stage,text)
    content.replaceChildren(section,progress())
    const roomReward=reward();if(roomReward)content.append(roomReward)
  }

  function confirmPayment(){
    if(busy||wish)return
    const price=expense()
    const d=makeDialog('确认召唤','hs-confirm')
    const pay=button('确认支付 '+price+' D币',async()=>{
      if(busy||wish)return
      // Keep the same request and exact price if the response is lost or this tab reloads.
      wish={id:newRequestId(),set:chosen,count,cost:price,room:null}
      storePending(user.id,wish)
      dismiss(d);void draw(true)
    },'hh-primary')
    d.append(h('div',{class:'hs-dialog-body'},h('h2',null,'确认召唤'),h('p',null,optionsText()+' · '+(count===1?'单抽':'十连')),
      h('dl',{class:'hs-cost'},h('div',null,h('dt',null,'本次支付'),h('dd',null,price+' D币')),
        h('div',null,h('dt',null,'余额变化'),h('dd',null,home.economy.balance+' → '+(home.economy.balance-price)+' D币'))),
      h('div',{class:'hh-reader-actions'},button('取消',()=>dismiss(d)),pay)))
  }

  async function draw(confirmed=false){
    if(busy||!wish)return
    busy=true;bonus=[];render()
    const pending=wish
    try {
      if(confirmed) {
        const current=await getRoom() ?? await initialRoom
        if(!alive())return
        pending.room=current?.map(item=>item.id) ?? null;storePending(user.id,pending)
      }
      const data=await api('/heroes/draw',{method:'POST',body:{request_id:pending.id,
        ...(pending.set?{set_key:pending.set}:{}),...(legacy()?{}:{count:pending.count,confirmed_cost:pending.cost})}})
      if(!alive())return
      const cards=data.cards ?? (data.card?[data.card]:[])
      const receipt={cards,cost:data.cost??0,balance:data.balance??home.economy.balance,
        unavailable:data.unavailable_count??0,replayed:!!data.replayed}
      const serial=++revision
      home.economy={...home.economy,balance:receipt.balance,pity:data.pity??home.economy.pity}
      wish=null;storePending(user.id,null);busy=false;result=receipt;render()
      const display=reveal(receipt)
      // Only this response can update its own reveal. Pending baselines survive refresh/replay.
      void Promise.all([getRoom(),get('/heroes/home').catch(()=>null)]).then(([now,summary])=>{
        if(!alive()||serial!==revision||busy)return
        room=now
        if(Array.isArray(pending.room)&&now)bonus=now.filter(i=>!pending.room.includes(i.id)).map(i=>i.name)
        if(summary)home=summary
        render()
        if(display.open&&bonus.length){const el=reward();display.append(el)}
      })
    } catch(e){
      if(!alive())return
      busy=false
      // Concurrent wallet activity can request reuse of the very same id.
      if(e.status>=400 && e.status<500 && e.status!==429 && e.code!=='hero_retry'){
        wish=null;storePending(user.id,null)
        const serial=++revision
        get('/heroes/home').then(now=>{if(alive()&&serial===revision&&!busy){home=now;render(e.message)}}).catch(()=>{})
      }
      render(e.message || '结果尚未确认，请重试本次召唤。')
    }
  }

  function reveal(receipt,overview=false){
    const cards=receipt.cards
    const d=makeDialog('召唤结果','hs-receipt')
    const body=h('div',{class:'hs-receipt-body'});d.append(body)
    let index=0,all=overview||(cards.length>1&&reduced()),sealed=!all&&!reduced()
    const title=card=>card.pity_floor ? labels[card.pity_floor]+'保底'+(card.pity_upgraded?' · 升阶':'') : ''
    const summary=()=>h('p',{class:'hs-receipt-summary'},(receipt.replayed?'已确认原记录 · ':'')+'本次 '+receipt.cost+' D币 · 余额 '+receipt.balance+' D币'+(receipt.unavailable?' · '+receipt.unavailable+' 张已收起':''))
    const previous=()=>{index=Math.max(0,index-1);sealed=false;paint()}
    const next=()=>{index++;sealed=false;paint()}
    function paint(){
      if(!cards.length){body.replaceChildren(h('h2',null,'召唤记录'),summary(),h('p',null,'本次卡画已收起。'));return}
      if(all){
        const highlight=cards.reduce((best,c)=>strength.indexOf(c.edition)>strength.indexOf(best.edition)?c:best,cards[0])
        body.replaceChildren(h('div',{class:'hs-ledger-head'},h('div',null,h('h2',null,'本次获得 '+cards.length+' 张'),summary()),
          tier(h,highlight.edition,'最高 · '+highlight.edition_name)),
          h('div',{class:'hs-result-grid'},cards.map((c,i)=>h('button',{type:'button',class:'hs-result-mini',title:c.title,
            'aria-label':'第 '+(i+1)+' 张 '+c.name+' '+c.title+' '+c.edition_name,onclick:()=>{index=i;all=false;sealed=false;paint()}},
            dossier(h,c,true),title(c)&&h('small',{class:'hs-guarantee'},title(c))))));return
      }
      const c=cards[index]
      const header=h('div',{class:'hs-ledger-head'},h('span',null,'第 '+(index+1)+' / '+cards.length+' 张'),tier(h,c.edition,c.edition_name))
      if(sealed){
        const deck=h('div',{class:'hs-sealed'},cardBack(h))
        body.replaceChildren(h('h2',null,'星印已开启'),summary(),deck,h('div',{class:'hs-reveal-acts'},
          button('揭开第 1 张',()=>{sealed=false;paint()},'hh-primary'),button('查看全部',()=>{all=true;paint()})))
        // A single pull opens automatically, while still offering immediate manual reveal.
        if(cards.length===1)setTimeout(()=>{if(d.open&&sealed){sealed=false;paint()}},420)
        return
      }
      const outcome=h('div',{class:'hs-revealed','data-tier':c.edition},dossier(h,c))
      const acts=h('div',{class:'hs-reveal-acts'},button('阅读故事',()=>openDetail(c.id)))
      if(index>0)acts.append(button('上一张',previous))
      if(index+1<cards.length)acts.append(button('揭开下一张',next,'hh-primary'))
      if(cards.length>1)acts.append(button('查看全部',()=>{all=true;paint()}))
      body.replaceChildren(header,outcome,h('div',{class:'hs-outcome-note',role:'status'},
        h('span',{title:c.name},c.name),title(c)&&h('b',{class:'hs-guarantee'},title(c))),acts,summary())
    }
    paint()
    const roomReward=reward();if(roomReward)d.append(roomReward)
    return d
  }
  render()
}
