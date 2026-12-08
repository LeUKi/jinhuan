const THEMES=[['cyber','赛博朋克'],['pastoral','田园']]
const LABELS={'wall-left':'墙面偏左','wall-center':'墙面中央','wall-right':'墙面偏右',
  'back-left':'后排左','back-center':'后排中','back-right':'后排右','front-left':'前排左','front-center':'前排中','front-right':'前排右'}
// Percentages are measured against the complete 16:9 room plate at its neutral camera angle.
const ANCHORS={
  'wall-left':[45,51,.91], 'wall-center':[57,52,.96], 'wall-right':[69,52,.93],
  'back-left':[31,72,.81], 'back-center':[52,73,.83], 'back-right':[71,73,.84],
  'front-left':[23,87,1.03], 'front-center':[48,90,1.10], 'front-right':[75,87,1.06],
}
const WIDTH={frame:10.6,armchair:17,bookcase:20,fern:11,lamp:7.2,'tea-table':15,globe:8}
const source=(theme,key)=>'/hero-art/room/'+theme+'/'+key+'.webp'
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))

export async function mountHeroRoom(host,{api,h,toast,onLeave}) {
  if(!document.getElementById('hero-room-style')) document.head.append(h('link',{id:'hero-room-style',rel:'stylesheet',href:'/hero-room.css?v=home1'}))
  const scope=new AbortController()
  let state, busy=false, editing=false, selected='frame', angle=0, picker=null, generation=0
  let focusKey='',refreshTimer
  const root=h('section',{class:'hrm', 'aria-label':'我的小屋'})
  host.replaceChildren(root)
  const btn=(label,fn,attrs={})=>h('button',{type:'button',onclick:fn,...attrs},label)
  const status=h('p',{class:'hrm-status',role:'status','aria-live':'polite'})
  const alive=()=>!scope.signal.aborted && root.isConnected
  function announce(message){status.textContent=message}
  function reflect(){
    if(!alive())return
    paint()
    if(focusKey){root.querySelector('[data-focus="'+focusKey+'"]')?.focus({preventScroll:true});focusKey=''}
  }
  async function refresh() {
    if(busy || !alive())return
    const seq=++generation
    try {
      const next=await api('/heroes/room',{signal:scope.signal})
      if(!alive()||seq!==generation)return
      if(!state || JSON.stringify(state)!==JSON.stringify(next)){state=next;reflect()}
    } catch(e) {
      if(!alive()||seq!==generation)return
      if(state){announce('房间状态暂时无法刷新。');return}
      root.replaceChildren(h('p',{role:'alert'},e.message||'房间加载失败'),btn('重新打开',refresh))
    }
  }
  async function change(path,body,message,key) {
    if(busy || !state || !alive())return false
    busy=true;generation++
    root.setAttribute('aria-busy','true')
    try {
      const next=await api('/heroes/room/'+path,{method:'PUT',body:{theme:state.theme,scene:state.scene,...body},signal:scope.signal})
      if(!alive())return false
      state=next;focusKey=key||'';reflect();announce(message)
      return true
    }catch(e){
      if(alive()){const msg=e.message||'保存失败，请重试。';announce(msg);toast?.(msg,'err')}
      return false
    }finally{busy=false;root.removeAttribute('aria-busy')}
  }
  const themeName=id=>THEMES.find(t=>t[0]===id)?.[1]||''
  const sceneName=id=>state.scenes.find(s=>s.id===id)?.name||''
  const furnitureName=id=>state.furniture.find(f=>f.id===id)?.name||''
  const current=id=>state.placements.find(o=>o.furniture===id)
  const frameable=id=>id==='frame'||id==='bookcase'
  function cardImage(card,cls) {
    return h('img',{class:cls,src:card.art,alt:card.title,draggable:'false',
      onerror:e=>{const img=e.currentTarget;img.hidden=true;img.parentElement.classList.add('hrm-art-unavailable')}})
  }
  async function chooseCard(slot){
    if(picker || !alive())return
    const dialog=h('dialog',{class:'hrm-picker','aria-label':'装裱藏画'})
    picker=dialog
    let page=0, ticket=0
    const content=h('div',{}), label=h('p',{class:'hrm-selected-title',role:'status'},'选择藏画后可查看完整卡名，再确认装裱。')
    dialog.append(h('header',{},h('h3',{},'装裱藏画'),btn('关闭',()=>dialog.close(),{'aria-label':'关闭藏画选择'})),label,content)
    document.body.append(dialog)
    dialog.addEventListener('close',()=>{picker=null;dialog.remove()},{once:true})
    dialog.showModal()
    async function load() {
      const seq=++ticket
      content.replaceChildren(h('p',{role:'status'},'正在取出藏画…'))
      try{
        const data=await api('/heroes/room/cards?offset='+page*24,{signal:scope.signal})
        if(!alive()||picker!==dialog||seq!==ticket)return
        const list=h('div',{class:'hrm-picker-grid'})
        for(const c of data.cards) {
          const mounted=c.mounted
          const loc=mounted?themeName(mounted.theme)+' · '+sceneName(mounted.scene)+' · '+furnitureName(mounted.slot):''
          const full=c.edition_name+' · '+c.title
          const button=btn([cardImage(c,'hrm-thumb'),h('span',{class:'hrm-ellipsis'},c.title),h('small',{},mounted?'已装裱':c.edition_name)],()=>{
            for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(button===b))
            label.replaceChildren(h('strong',{},full),mounted?h('span',{},'展出位置：'+loc):btn('装裱到'+furnitureName(slot),async()=>{
              if(await change('display',{slot,card_id:c.id},'已装裱《'+c.title+'》。','display-card'))dialog.close()
            },{class:'hrm-primary'}))
          },{title:full,'aria-label':full+(loc?'，已在'+loc:''),'aria-pressed':'false'})
          list.append(button)
        }
        const pages=Math.ceil(data.total/data.limit)
        content.replaceChildren(data.total?list:h('p',{},'暂无可装裱的藏画。去召唤或收藏中看看。'))
        if(pages>1)content.append(h('nav',{'aria-label':'翻页'},btn('上一页',()=>{page--;load()},{disabled:page===0}),h('span',{},(page+1)+' / '+pages),btn('下一页',()=>{page++;load()},{disabled:page+1>=pages})))
      }catch(e){if(picker===dialog&&alive())content.replaceChildren(h('p',{role:'alert'},e.message),btn('重试',load))}
    }
    await load()
  }

  function camera(stage,world,readout) {
    let start=null,suppress=false
    const move=value=>{
      angle=clamp(value,-1,1)
      world.style.setProperty('--yaw',(angle*6).toFixed(2)+'deg')
      world.style.setProperty('--camera-shift',(angle*1.5).toFixed(2)+'%')
      world.style.setProperty('--pan',angle.toFixed(3))
      readout.textContent= Math.abs(angle)<.08?'正面视角':(angle<0?'向左':'向右')+' '+Math.abs(Math.round(angle*6))+'°'
    }
    move(angle)
    stage.addEventListener('pointerdown',e=>{
      if(e.isPrimary && e.button===0){start={x:e.clientX,y:e.clientY,angle,id:e.pointerId,drag:false};suppress=false}
    })
    stage.addEventListener('pointermove',e=>{
      if(!start||start.id!==e.pointerId)return
      const dx=e.clientX-start.x,dy=e.clientY-start.y
      if(!start.drag){
        if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){start=null;return}
        if(Math.abs(dx)<8 || Math.abs(dx)<Math.abs(dy))return
        start.drag=true
        stage.setPointerCapture(e.pointerId);stage.classList.add('hrm-drag')
      }
      move(start.angle+dx/Math.max(90,stage.clientWidth*.35))
    })
    const done=e=>{if(start?.id===e.pointerId){suppress=Boolean(start.drag);start=null;stage.classList.remove('hrm-drag')}}
    stage.addEventListener('pointerup',done);stage.addEventListener('pointercancel',done)
    stage.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();suppress=false}},true)
    stage.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
      e.preventDefault();move(e.key==='Home'?0:angle+(e.key==='ArrowLeft'?-.33:.33))
    })
    return move
  }
  function prop(o){
    const [x,y,scale]=ANCHORS[o.position], item=o.furniture, wall=item==='frame', card=o.card
    const display=frameable(item)?h('span',{class:'hrm-mount '+(wall?'hrm-wall-mount':'hrm-shelf-mount')},
      card?cardImage(card,'hrm-mounted-img'):h('span',{class:'hrm-mat'},o.framed?'收起':'✧')):null
    return btn([!wall?h('img',{class:'hrm-cutout',src:source(state.theme,item),alt:'',draggable:'false'}):null,display],()=>{
      if(!editing&&card){location.assign('/heroes/collection?card='+encodeURIComponent(card.id));return}
      selected=item;editing=true;focusKey='item-'+item;reflect()
      root.querySelector('.hrm-editor')?.scrollIntoView({block:'nearest',behavior:'instant'})
    },{class:'hrm-prop '+(wall?'hrm-wall':'hrm-floor')+(editing&&selected===item?' hrm-chosen':''),
      title:card?card.title:furnitureName(item),'aria-label':furnitureName(item)+(card?'，'+card.title:'，布置'),
      style:{left:x+'%',top:y+'%',width:WIDTH[item]*scale+'%',zIndex:wall?'2':String(Math.round(y)),
        '--depth':wall?'1px':(scale*8)+'px','--persp':(wall?-1.8:0)+'deg'}})
  }
  function editor(){
    const item=state.furniture.find(f=>f.id===selected)
    const placed=current(item.id), locked=state.earned<item.at
    const furniture=h('div',{class:'hrm-items'})
    for(const f of state.furniture) furniture.append(btn([
      f.id==='frame'?h('span',{class:'hrm-frame-swatch','aria-hidden':'true'},'✧'):h('img',{src:source(state.theme,f.id),alt:'',loading:'lazy'}),
      h('span',{},f.name),h('small',{},state.earned<f.at?f.at+' 张解锁':current(f.id)?'已布置':'可布置')],()=>{
      selected=f.id;focusKey='item-'+f.id;reflect()
    },{'data-focus':'item-'+f.id,'aria-pressed':String(selected===f.id)}))
    const actions=h('div',{class:'hrm-edit-actions'})
    if(locked)actions.append(h('p',{},'再获得 '+(item.at-state.earned)+' 张藏卡即可解锁。'))
    else {
      let pos=placed?.position
      const valid=Object.keys(ANCHORS).filter(p=>p.startsWith('wall-')===(item.id==='frame'))
      if(!pos)pos=valid.find(p=>!state.placements.some(v=>v.position===p))
      const select=h('select',{'aria-label':'摆放位置','data-focus':'placement'},valid.map(p=>{
        const other=state.placements.find(v=>v.position===p && v.furniture!==item.id)
        return h('option',{value:p,disabled:!!other},LABELS[p]+(other?' · '+furnitureName(other.furniture):''))
      }))
      if(pos)select.value=pos
      actions.append(h('label',{},'摆放位置 ',select),btn(placed?'移动家具':'摆入小屋',()=>change('placement',{furniture:item.id,position:select.value},'已将'+item.name+'放在'+LABELS[select.value]+'。','placement'),{class:'hrm-primary',disabled:!pos}))
      if(placed){
        if(frameable(item.id))actions.append(btn(placed.framed?'更换藏画':'装裱藏画',()=>chooseCard(item.id),{'data-focus':'display-card'}))
        if(placed.framed)actions.append(btn('取下藏画',()=>change('display',{slot:item.id,card_id:null},'藏画已取下。','display-card')))
        actions.append(btn('收起家具',()=>change('placement',{furniture:item.id,position:null},'家具已收起。','item-'+item.id),{disabled:placed.framed,title:placed.framed?'请先取下藏画':undefined}))
        if(placed.framed)actions.append(h('p',{class:'hrm-displayed-name'},placed.card?'展出中 · '+placed.card.title:'这张藏画目前无法展示，仍可取下。'))
      }
    }
    return h('section',{class:'hrm-editor','aria-label':'布置家具'},furniture,actions)
  }
  function paint(){
    const s=state
    root.dataset.theme=s.theme
    const themes=h('div',{class:'hrm-theme','aria-label':'小屋风格'},THEMES.map(([id,name])=>btn(name,()=>change('view',{theme:id},'已切换至'+name+'小屋。','theme-'+id),{'aria-pressed':String(id===s.theme),'data-focus':'theme-'+id})))
    const sceneNav=h('div',{class:'hrm-rooms','aria-label':'房间'},s.scenes.map(r=>btn(r.name+(s.earned<r.at?' · '+r.at+' 张':''),()=>change('view',{scene:r.id},'已进入'+r.name+'。','scene-'+r.id),
      {disabled:s.earned<r.at,'aria-pressed':String(s.scene===r.id),'data-focus':'scene-'+r.id,title:s.earned<r.at?'累计获得 '+r.at+' 张藏卡解锁':r.name})))
    const world=h('div',{class:'hrm-world'},h('img',{class:'hrm-backdrop',src:source(s.theme,s.scene),alt:themeName(s.theme)+'风格的'+sceneName(s.scene),draggable:'false'}),
      s.placements.filter(o=>ANCHORS[o.position]&&WIDTH[o.furniture]).map(prop))
    const stage=h('div',{class:'hrm-stage',tabindex:0,'aria-label':'房间视角，左右滑动或使用方向键，Home 键回正'},world)
    const readout=h('span',{class:'hrm-view-label'}),move=camera(stage,world,readout)
    const nextRoom=s.scenes.find(r=>r.at>s.earned)
    const bar=h('div',{class:'hrm-under'},h('div',{class:'hrm-camera'},btn('‹',()=>move(angle-.33),{'aria-label':'向左查看'}),btn(readout,()=>move(0),{'aria-label':'视角回正'}),btn('›',()=>move(angle+.33),{'aria-label':'向右查看'})),
      btn(editing?'结束布置':'布置家具',()=>{editing=!editing;focusKey='edit';reflect()},{class:'hrm-primary','data-focus':'edit','aria-expanded':String(editing)}))
    root.replaceChildren(h('header',{class:'hrm-head'},h('h2',{},'我的小屋'),themes),sceneNav,stage,bar,
      h('p',{class:'hrm-progress'},h('strong',{},'小屋 Lv.'+s.level),' · 累计获得 '+s.earned+' 张藏卡 · '+
        (nextRoom?'再获 '+(nextRoom.at-s.earned)+' 张扩建'+nextRoom.name:'已开放三处空间')),status)
    if(editing)root.append(editor())
  }
  function onVisible(){if(!document.hidden)refresh()}
  document.addEventListener('visibilitychange',onVisible,{signal:scope.signal})
  window.addEventListener('focus',onVisible,{signal:scope.signal})
  refreshTimer=window.setInterval(()=>{if(!document.hidden)refresh()},45000)
  onLeave(()=>{scope.abort();clearInterval(refreshTimer);picker?.close()})
  root.append(h('p',{role:'status'},'正在打开小屋…'))
  await refresh()
}
