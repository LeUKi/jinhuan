import {finishIllustration} from '/draw-art-finish.js?v=solar1'
import {mountPortraitFx, portraitFrame} from '/draw-portrait-fx.js?v=solar1'
import {portraitInteraction} from '/draw-portrait.js?v=portrait6'

const TIERS = [['n','普通'],['r','稀有'],['sr','史诗'],['ssr','传说'],['ur','炫彩'],['special','神圣']]
const CHAPTERS = ['一','二','三','四','五','六']
const PAGE_SIZE = 24
const cardId = /^[a-f0-9]{16}$/
const endPoint = id => '/heroes/cards/' + encodeURIComponent(id)
const detailUrl = id => '/heroes/collection?card=' + encodeURIComponent(id)
const chapters = edition => '第' + CHAPTERS[TIERS.findIndex(([key]) => key === edition)] + '章'
const pendingKey = uid => 'heroes.summon.pending.' + uid

function savedWish(uid) {
  try {
    const p = JSON.parse(sessionStorage.getItem(pendingKey(uid)))
    return p && typeof p.id === 'string' && typeof p.set === 'string' ? p : null
  } catch { return null }
}

function saveWish(uid, p) {
  try {
    if (p) sessionStorage.setItem(pendingKey(uid), JSON.stringify(p))
    else sessionStorage.removeItem(pendingKey(uid))
  } catch { /* A blocked storage area still allows an in-page retry. */ }
}

function tier(h, edition, text) {
  return h('span',{class:'hh-tier','data-tier':edition},h('i',{'aria-hidden':'true'}),text || TIERS.find(([key])=>key===edition)?.[1])
}

function art(h, card, thumb=false) {
  const p = {...card.portrait, set_key:card.set_key, edition:card.edition, color:card.interaction.color}
  const image = h('img',{src:card.art, alt:card.title, loading:thumb?'lazy':'eager', decoding:'async', draggable:'false'})
  const illustration=h('div',{class:'hh-illustration'},finishIllustration(image,p))
  const plate = h('div',{class:'hh-plate '+(thumb?'hh-mini':'dr-edition-art'), 'data-edition':card.edition},illustration)
  if (thumb) plate.append(portraitFrame(card.edition))
  else mountPortraitFx(plate,{portrait:p})
  return plate
}

function cardBack(h) {
  return h('div',{class:'hh-verso','aria-hidden':'true'},h('i',{class:'hh-verso-rim'}))
}

function dossier(h,card,thumb=false) {
  return h('div',{class:'hh-dossier','data-edition':card.edition},
    art(h,card,thumb),
    h('div',{class:'hh-caption'},h('strong',null,card.title),tier(h,card.edition,card.edition_name)))
}

function selectField(h,label,values,selected,onChange) {
  const select=h('select',{'aria-label':label,onchange:e=>onChange(e.currentTarget.value)},values.map(([value,name])=>h('option',{value},name)))
  select.value=selected
  return h('label',{class:'hh-field'},h('span',null,label),select)
}

function panelTitle(h, title, sub) {
  return h('div',{class:'hh-section-title'},h('h2',null,title),sub && h('p',null,sub))
}

export async function mountHeroes(main,{api,h,toast,onLeave,user}) {
  const path=location.pathname.replace(/\/$/,'')
  const tab=path.endsWith('/catalog')?'catalog':path.endsWith('/collection')?'collection':'home'
  const root=h('section',{class:'hh','aria-label':'英雄殿'})
  const content=h('div',{class:'hh-content'})
  const overlays=new Set()
  const controller=new AbortController()
  let alive=true, version=0
  let home, sets=[], page=0, story='', edition='', favorites=false, status='all'
  let result=null, wish=savedWish(user.id), busy=false
  let chosen=wish?.set || ''
  let opening=0
  const get=path=>api(path,{signal:controller.signal})
  onLeave(()=>{alive=false;controller.abort();for(const d of overlays)d.close()})

  const nav=[['home','召唤','/heroes'],['collection','我的收藏','/heroes/collection'],['catalog','英雄图鉴','/heroes/catalog']]
  root.append(h('header',{class:'hh-header'},h('div',{class:'hh-brand'},h('span',{class:'hh-brand-glyph','aria-hidden':'true'},'✧'),h('h1',null,'英雄殿')),
    h('nav',{'aria-label':'英雄殿导航'},nav.map(([id,label,href])=>h('a',{href,'data-link':'','aria-current':id===tab?'page':null},label)))),content)
  main.replaceChildren(root)
  const button=(label,fn,cls='hh-secondary')=>h('button',{type:'button',class:cls,onclick:fn},label)
  const link=(label,href,cls='hh-link')=>h('a',{class:cls,href,'data-link':''},label)
  const note=(text,role='status')=>h('p',{class:'hh-note',role},text)
  const errText=e=>e?.message || '请稍后重试。'
  const fail=(host,e,retry)=>{
    if(alive)host.replaceChildren(h('div',{class:'hh-empty'},h('strong',null,'暂时无法加载'),note(errText(e),'alert'),button('重试',retry)))
  }
  const storyOptions=()=>[['','全部故事'],...sets.map(s=>[s.set_key,s.name+' · '+s.label])]
  const editionOptions=[['','全部阶级'],...TIERS]

  function makeDialog(label,cls) {
    const dialog=h('dialog',{class:'hh-dialog '+cls,'aria-label':label})
    const close=button('关闭',()=>dialog.close(),'hh-close')
    dialog.append(close)
    const focused=document.activeElement
    dialog.addEventListener('close',()=>{overlays.delete(dialog);dialog.remove();if(focused?.isConnected)focused.focus({preventScroll:true})},{once:true})
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}})
    overlays.add(dialog);document.body.append(dialog);dialog.showModal()
    return dialog
  }

  function fullArt(card) {
    const dialog=makeDialog('完整卡画 · '+card.title,'hh-full')
    dialog.append(h('figure',null,art(h,card),h('figcaption',null,card.title+' · '+card.edition_name)))
  }

  async function openDetail(id) {
    if(!cardId.test(id))return
    const serial=++opening
    const dialog=makeDialog('英雄故事','hh-reader')
    const storyPanel=h('div',{class:'hh-reader-body'},note('正在展开英雄故事…'))
    dialog.append(storyPanel)
    try {
      const {card}=await get(endPoint(id))
      if(!alive||serial!==opening||!dialog.open)return
      const mounted=dossier(h,card)
      const cast=sets.find(s=>s.set_key===card.set_key)
      const action=card.interaction
      const controls=portraitInteraction({title:card.title,blurb:card.story,
        portrait:{kind:action.kind,action_label:action.label,action_result:action.result,color:action.color}},h,
        ()=>mounted.querySelector('.hh-plate')?.dispatchEvent(new Event('portrait-resonate')))
      const favorite=button('',async()=>{
        favorite.disabled=true
        try {
          const saved=await api(endPoint(id)+'/favorite',{method:'PUT',body:{on:!card.favorite}})
          card.favorite=saved.favorite
          if(result?.id===card.id)result.favorite=saved.favorite
          if(!alive)return
          updateFavorite()
          if(tab==='collection')void showCollection()
        } catch(e){if(alive)toast(errText(e),'err')} finally {favorite.disabled=false}
      })
      function updateFavorite(){favorite.textContent=card.favorite?'已标星':'标星收藏';favorite.setAttribute('aria-pressed',String(card.favorite))}
      updateFavorite()
      const share=button('复制分享链接',async()=>{
        try{await navigator.clipboard.writeText(new URL(detailUrl(id),location.origin).href);if(alive)toast('英雄卡链接已复制','ok')}
        catch{if(alive){const text=h('input',{class:'hh-share-url',type:'text',readonly:true,'aria-label':'英雄卡分享链接',value:new URL(detailUrl(id),location.origin).href});share.replaceWith(text);text.select()}}
      })
      const storyDetails=h('details',{class:'hh-read-more'},h('summary',null,'故事与互动'),
        h('p',{class:'hh-story-name'},card.name+' · '+card.label+' · '+chapters(card.edition)),controls)
      const more=h('details',{class:'hh-reader-more'},h('summary',null,'更多'),
        h('div',{class:'hh-reader-actions'},button('查看完整卡画',()=>fullArt(card),'hh-secondary'),card.mine&&favorite,share))
      const side=h('div',{class:'hh-reader-copy'},storyDetails,more)
      if(cast) {
        const chapterList=h('div',{class:'hh-chapter-list'},cast.editions.map(e=>{
          const current=e.edition===card.edition
          const item=h('button',{type:'button','data-current':String(current),disabled:current||!e.best_card_id,
            'aria-label':chapters(e.edition)+' '+e.title+' '+(current?'正在阅读':e.owned?'已获得':'未获得'),
            onclick:()=>{dialog.close();void openDetail(e.best_card_id)}},h('span',null,chapters(e.edition)),h('strong',null,e.title))
          return item
        }))
        more.append(h('details',{class:'hh-chapters'},h('summary',null,'人物故事 · '+cast.editions.length+' 章'),chapterList))
      }
      storyPanel.replaceChildren(mounted,side)
    } catch(e) {if(alive&&dialog.open)storyPanel.replaceChildren(h('div',{class:'hh-empty'},h('h2',null,'暂时无法阅读这张卡'),note(errText(e),'alert'),button('重试',()=>{dialog.close();void openDetail(id)})))}
  }

  function homeView(message='') {
    const view=h('div',{class:'hh-home'})
    const stage=h('div',{class:'hh-summon-stage','data-open':String(Boolean(result)),'aria-busy':String(busy)})
    const orbits=h('div',{class:'hh-orbits','aria-hidden':'true'},h('i'),h('i'),h('i'),h('i'))
    stage.append(orbits)
    if(result){
      const visual=h('button',{type:'button',class:'hh-reveal-card','aria-label':'阅读 '+result.title,onclick:()=>openDetail(result.id)},dossier(h,result))
      stage.append(visual)
    }else stage.append(h('div',{class:'hh-deck'},cardBack(h)))
    const text=h('div',{class:'hh-summon-copy'},h('p',{class:'hh-overline'},result?result.name:'英雄殿 · 召唤'),
      h('h2',null,result?'召唤完成':'召唤英雄'),h('p',{class:'hh-intro'},result?result.label:'选一条故事线，召唤六个章节中的一张英雄卡。'))
    const selector=selectField(h,'召唤故事线',storyOptions(),chosen,value=>{chosen=value})
    selector.querySelector('select').disabled=busy||!!wish
    const summon=button(busy?'正在召唤…':wish?'重试本次召唤':result?'再次召唤':'召唤一张',draw,'hh-primary hh-summon-button')
    summon.disabled=busy||sets.length===0
    text.append(selector,h('div',{class:'hh-summon-actions'},summon,result&&button('阅读英雄故事',()=>openDetail(result.id))))
    if(message)text.append(note(message,'alert'))
    if(!sets.length)text.append(note('当前暂无开放的英雄故事。'))
    const info=h('details',{class:'hh-rules'},h('summary',null,'召唤规则与概率'),
      h('p',null,'每次召唤一张。选择全部故事时，同一阶级优先点亮你还没获得的故事线。'),
      h('dl',null,TIERS.filter(([key])=>Number.isFinite(home.rates?.[key])).map(([key,label])=>h('div',null,
        h('dt',null,tier(h,key,label)),h('dd',null,home.rates[key]+'%')))))
    text.append(info)
    view.append(stage,text)
    const stats=h('div',{class:'hh-home-stats'},
      h('div',null,h('b',null,String(home.owned_count)),h('span',null,'已获得卡牌')),
      h('div',null,h('b',null,String(home.set_count)),h('span',null,'人物故事')),
      h('div',null,h('b',null,String(home.edition_count)),h('span',null,'开放章节')))
    content.replaceChildren(view,stats)
  }

  async function draw(){
    if(busy)return
    busy=true
    if(!wish){
      wish={id:crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),set:chosen}
      saveWish(user.id,wish)
    }
    homeView()
    try{
      const {card}=await api('/heroes/draw',{method:'POST',body:{request_id:wish.id,...(wish.set?{set_key:wish.set}:{})}})
      if(!alive)return
      saveWish(user.id,null);wish=null;result=card;busy=false
      if(!home) return
      home.owned_count++
      homeView()
      Promise.all([get('/heroes/home'),get('/heroes/catalog')]).then(([fresh,catalog])=>{
        if(!alive)return
        home=fresh;sets=catalog.sets
        const value=content.querySelector('.hh-home-stats b');if(value)value.textContent=String(home.owned_count)
      }).catch(()=>{})
      const revealed=content.querySelector('.hh-reveal-card')
      revealed?.focus({preventScroll:true})
      void openDetail(card.id)
    }catch(e){
      if(!alive)return
      busy=false
      if(e.status>=400&&e.status<500&&e.status!==429){saveWish(user.id,null);wish=null}
      homeView(errText(e))
    }
  }

  function collectionFilters() {
    return h('div',{class:'hh-filters'},selectField(h,'人物 / 故事线',storyOptions(),story,value=>{story=value;page=0;void showCollection()}),
      selectField(h,'阶级',editionOptions,edition,value=>{edition=value;page=0;void showCollection()}),
      h('label',{class:'hh-check'},h('input',{type:'checkbox',checked:favorites,onchange:e=>{favorites=e.currentTarget.checked;page=0;void showCollection()}}),'只看标星'))
  }

  async function showCollection(){
    const token=++version
    const host=h('div',{class:'hh-collection-body'},note('正在读取藏卡…'))
    content.replaceChildren(panelTitle(h,'我的收藏'),collectionFilters(),host)
    const params=new URLSearchParams({offset:String(page*PAGE_SIZE),limit:String(PAGE_SIZE)})
    if(story)params.set('set_key',story)
    if(edition)params.set('edition',edition)
    if(favorites)params.set('favorite','1')
    try{
      const data=await get('/heroes/collection?'+params)
      if(!alive||version!==token)return
      const pages=Math.ceil(data.total/PAGE_SIZE)
      if(page>0&&page>=pages){page=Math.max(0,pages-1);return showCollection()}
      if(!data.cards.length){
        host.replaceChildren(h('div',{class:'hh-empty'},h('h3',null,story||edition||favorites?'没有符合条件的藏卡':'收藏中还没有卡牌'),
          story||edition||favorites?button('清除筛选',()=>{story='';edition='';favorites=false;page=0;void showCollection()}):link('前往召唤','/heroes','hh-primary')));return
      }
      const shelf=h('div',{class:'hh-shelf'},data.cards.map(c=>h('button',{type:'button',class:'hh-shelf-card',onclick:()=>openDetail(c.id),
        'aria-label':c.name+' · '+c.title+' · '+c.edition_name},dossier(h,c,true),
        h('span',{class:'hh-card-caption'},h('span',null,c.name),c.favorite&&h('span',{'aria-label':'已标星'},'★')))))
      const children=[h('p',{class:'hh-count'},'共 '+data.total+' 张'),shelf]
      if(pages>1){
        const prev=button('上一页',()=>{page--;void showCollection()})
        const next=button('下一页',()=>{page++;void showCollection()})
        prev.disabled=page===0;next.disabled=page+1>=pages
        children.push(h('nav',{class:'hh-pager','aria-label':'收藏翻页'},prev,h('span',null,(page+1)+' / '+pages),next))
      }
      host.replaceChildren(...children)
    }catch(e){if(token===version)fail(host,e,showCollection)}
  }

  function catalogView(){
    const list=h('div',{class:'hh-stories'})
    const filtered=sets.filter(s=>!story||story===s.set_key)
    for(const s of filtered){
      const rows=s.editions.filter(c=>status==='all'||(status==='owned'?c.owned:!c.owned))
      if(!rows.length)continue
      const earned=s.editions.filter(c=>c.owned).length
      list.append(h('section',{class:'hh-story'},
        h('header',null,h('div',null,h('p',{class:'hh-overline'},s.name),h('h3',null,s.label)),
          h('span',{class:'hh-story-count'},earned+' / '+s.editions.length+' 章')),
        h('div',{class:'hh-slots'},rows.map(c=>h('button',{type:'button',class:'hh-slot','data-owned':String(c.owned),
          disabled:!c.best_card_id,onclick:()=>openDetail(c.best_card_id)},
          tier(h,c.edition,c.edition_name),h('strong',null,c.title),h('small',null,c.owned?'已获得 ×'+c.copies:'未获得'))))))
    }
    if(!list.childElementCount)list.append(h('div',{class:'hh-empty'},h('h3',null,'没有符合条件的章节')))
    content.replaceChildren(panelTitle(h,'英雄图鉴','按人物阅读六阶故事，已获得的章节可以展开。'),
      h('div',{class:'hh-filters'},selectField(h,'人物 / 故事线',storyOptions(),story,v=>{story=v;catalogView()}),
        selectField(h,'获得状态',[['all','全部章节'],['owned','已获得'],['missing','未获得']],status,v=>{status=v;catalogView()})),list)
  }

  async function start(){
    content.replaceChildren(note('正在打开英雄殿…'))
    const shared=tab==='collection'?new URLSearchParams(location.search).get('card'):null
    try {
      const [catalog,summary]=await Promise.all([get('/heroes/catalog'),tab==='home'?get('/heroes/home'):null])
      if(!alive)return
      sets=catalog.sets;home=summary
      if(tab==='home')homeView()
      if(tab==='catalog')catalogView()
      if(tab==='collection'){
        void showCollection()
        if(shared&&cardId.test(shared))void openDetail(shared)
        else if(shared)toast('英雄卡号格式有误','err')
      }
    }catch(e){fail(content,e,start)}
  }
  await start()
}
