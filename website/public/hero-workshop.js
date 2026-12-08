const PAGE_SIZE=18
const labels={forge:'熔炼',recycle:'销毁'}

export async function openHeroWorkshop({h,api,get,user,tiers,makeDialog,openDetail,button,onChange}) {
  if (!document.getElementById('hero-workshop-style')) {
    document.head.append(h('link',{id:'hero-workshop-style',rel:'stylesheet',href:'/hero-workshop.css?v=1'}))
  }
  const dialog=makeDialog('重复卡工坊','hw')
  const body=h('section',{class:'hw-body'})
  dialog.append(body)
  const storageKey='heroes.workshop.pending.'+user.id
  const tierName=new Map(tiers)
  let mode='forge',edition='n',target='',page=0,available=[],total=0,sets=[],status='',screen='choose'
  let revision=0,busy=false,pending=null,receipt=null
  const selected=new Map()
  try{
    const stored=JSON.parse(sessionStorage.getItem(storageKey))
    if(stored&&Object.hasOwn(labels,stored.kind)&&Array.isArray(stored.body?.card_ids)&&typeof stored.body?.request_id==='string'){
      pending=stored;mode=stored.kind;screen='retry'
    }
  }catch{}
  const remember=op=>{
    const old=pending
    pending=op
    try{
      if(op)sessionStorage.setItem(storageKey,JSON.stringify(op))
      else if(JSON.parse(sessionStorage.getItem(storageKey))?.body?.request_id===old?.body?.request_id)sessionStorage.removeItem(storageKey)
    }catch{}
  }
  function select(label,options,value,change) {
    const el=h('select',{'aria-label':label,onchange:e=>change(e.currentTarget.value)},options.map(([v,k])=>h('option',{value:v},k)))
    el.value=value
    return h('label',{class:'hw-field'},h('span',null,label),el)
  }
  const targetLabel=()=>sets.find(s=>s.set_key===target)?.label||''
  const nextTier=()=>tiers[tiers.findIndex(([k])=>k===edition)+1]?.[1]
  const selectedCopies=card=>[...selected.values()].filter(c=>c.set_key===card.set_key&&c.edition===card.edition).length
  function eligible(card) {
    const slot=sets.find(s=>s.set_key===card.set_key)?.editions.find(e=>e.edition===card.edition)
    return Boolean(slot && selectedCopies(card)<slot.copies-1 && selected.size<(mode==='forge'?3:30))
  }
  function switchMode(value){
    mode=value;page=0;selected.clear();status=''
    if(mode==='forge'&&edition==='special')edition='n'
    void refresh()
  }
  async function refresh(){
    const token=++revision
    body.replaceChildren(h('p',{role:'status'},'正在清点重复卡…'))
    try{
      const [catalog,items]=await Promise.all([get('/heroes/catalog'),get('/heroes/materials?edition='+encodeURIComponent(edition)+'&offset='+page*PAGE_SIZE+'&limit='+PAGE_SIZE)])
      if(!dialog.open||token!==revision)return
      sets=catalog.sets
      if(!sets.some(s=>s.set_key===target))target=sets[0]?.set_key||''
      if(page>0 && page*PAGE_SIZE>=items.total){page=Math.max(0,Math.ceil(items.total/PAGE_SIZE)-1);return refresh()}
      total=items.total;available=items.cards;paint()
    }catch(e){
      if(dialog.open&&token===revision)body.replaceChildren(h('p',{role:'alert'},e.message||'无法读取重复卡'),button('重试',refresh))
    }
  }
  function startReview(){
    if(!selected.size || (mode==='forge'&&(selected.size!==3||!target)))return
    status='';screen='confirm';paint()
  }
  async function submit() {
    if(busy)return
    if(!pending) {
      const request_id=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
      remember({kind:mode,body:{request_id,card_ids:[...selected.keys()],...(mode==='forge'?{set_key:target}:{})}})
    }
    busy=true;status='';paint()
    try{
      const op=pending
      receipt=await api('/heroes/'+op.kind,{method:'POST',body:op.body})
      remember(null);selected.clear();screen='done';page=0
      void onChange()
    }catch(e){
      status=e.message||'连接中断，请核对此次操作结果。'
      if(e.status>=400 && e.status<500 && e.status!==429){
        remember(null);selected.clear();screen='choose';page=0;busy=false
        if(dialog.open)await refresh()
        return
      }
      screen='retry'
    }finally{busy=false;if(dialog.open)paint()}
  }
  function chooseCard(c) {
    if(selected.has(c.id))selected.delete(c.id)
    else if(eligible(c))selected.set(c.id,c)
    paint()
    body.querySelector('[data-material="'+c.id+'"]')?.focus({preventScroll:true})
  }
  function paint() {
    const title=h('h2',null,'重复卡工坊')
    const note=status?h('p',{class:'hw-status',role:'status'},status):null
    if(screen==='retry'||screen==='confirm'){
      const count=pending?.body.card_ids.length||selected.size
      const text=screen==='retry'?'上次操作已提交。可使用原来的凭据查询或重试。':mode==='forge'?'将消耗 '+count+' 张'+tierName.get(edition)+'重复卡，获得《'+targetLabel()+'》的一张'+nextTier()+'卡。':'这 '+count+' 张重复卡将永久移出收藏。'
      const go=button(busy?'正在处理…':screen==='retry'?'核对此次结果':'确认'+labels[mode],submit,'hh-primary')
      go.disabled=busy
      body.replaceChildren(title,h('p',{class:'hw-lead'},text),h('ul',{class:'hw-review'},[...selected.values()].map(c=>h('li',null,c.title))),
        h('div',{class:'hw-actions'},go,screen==='confirm'&&!busy&&button('返回选择',()=>{screen='choose';paint()})),...(note?[note]:[]));return
    }
    if(screen==='done'){
      const c=receipt.card
      body.replaceChildren(title,h('p',{class:'hw-lead',role:'status'},c?'熔炼成功，获得'+c.edition_name+'《'+c.title+'》。':'已处理 '+receipt.consumed_ids.length+' 张重复卡。'),
        h('div',{class:'hw-actions'},c&&button('查看新卡',()=>{dialog.close();void openDetail(c.id)},'hh-primary'),
          button('返回工坊',()=>{screen='choose';status='';void refresh()})));return
    }
    const tabs=h('div',{class:'hw-tabs'},Object.entries(labels).map(([value,label])=>
      h('button',{type:'button','aria-pressed':String(value===mode),onclick:()=>switchMode(value)},label)))
    const filters=h('div',{class:'hw-filters'},select('材料阶级',tiers.filter(([k])=>mode!=='forge'||k!=='special'),edition,v=>{
      edition=v;page=0;selected.clear();status='';void refresh()
    }),mode==='forge'&&select('目标故事',sets.map(s=>[s.set_key,s.label]),target,v=>{target=v;paint()}))
    const cards=h('div',{class:'hw-materials'},available.map(c=>
      h('button',{type:'button',class:'hw-material','data-material':c.id,'aria-pressed':String(selected.has(c.id)),
        'aria-label':c.name+' · '+c.title+' · '+c.edition_name,disabled:!selected.has(c.id)&&!eligible(c),title:c.title,onclick:()=>chooseCard(c)},
        h('img',{src:c.art,alt:'',loading:'lazy'}),h('span',null,c.title),h('small',null,c.edition_name))))
    const confirm=button('核对'+labels[mode],startReview,'hh-primary')
    confirm.disabled=mode==='forge'?selected.size!==3||!target:!selected.size
    const pageBtn=(text,index)=>{const b=button(text,()=>{page=index;void refresh()});b.disabled=index<0||index*PAGE_SIZE>=total;return b}
    const need=mode==='forge'?'3 张同阶重复卡可熔炼为指定故事的高一阶卡。':'选择要永久移出的重复卡，每次最多 30 张。'
    body.replaceChildren(title,tabs,h('p',{class:'hw-lead'},need+' 每款保留一张，标星和装裱中的卡会保留。'),filters,
      ...(total?[cards]:[h('p',{class:'hw-empty'},'当前阶级没有可用的重复卡。')]),
      ...(total>PAGE_SIZE?[h('div',{class:'hw-actions'},pageBtn('上一页',page-1),(page+1)+' / '+Math.ceil(total/PAGE_SIZE),pageBtn('下一页',page+1))]:[]),
      h('div',{class:'hw-actions'},h('span',{role:'status'},'已选 '+selected.size+(mode==='forge'?' / 3':'')+' 张'),confirm),
      ...(note?[note]:[]))
  }
  if(screen==='retry')paint();else await refresh()
}
