import {finishIllustration} from '/draw-art-finish.js?v=surfaces1'
import {mountPortraitFx, portraitFrame} from '/draw-portrait-fx.js?v=violet-stage'
import {portraitInteraction} from '/draw-portrait.js?v=portrait6'

const TIERS = [['n','普通'],['r','稀有'],['sr','史诗'],['ssr','传说'],['ur','炫彩'],['special','神圣']]
const CHAPTERS = ['一','二','三','四','五','六']
const PAGE_SIZE = 24
const cardId = /^[a-f0-9]{16}$/
const endPoint = id => '/heroes/cards/' + encodeURIComponent(id)
const detailUrl = id => '/heroes/collection?card=' + encodeURIComponent(id)
const chapters = edition => '第' + CHAPTERS[TIERS.findIndex(([key]) => key === edition)] + '章'
function tier(h, edition, text) {
  return h('span',{class:'hh-tier','data-tier':edition},h('i',{'aria-hidden':'true'}),text || TIERS.find(([key])=>key===edition)?.[1])
}

function art(h, card, thumb=false) {
  const p = {...card.portrait, set_key:card.set_key, edition:card.edition, color:card.interaction.color}
  const image = h('img',{src:card.art, alt:card.title, loading:thumb?'lazy':'eager', decoding:'async', draggable:'false'})
  const illustration=h('div',{class:'hh-illustration'},finishIllustration(image,p))
  const plate = h('div',{class:'hh-plate '+(thumb?'hh-mini':'dr-edition-art'), 'data-edition':card.edition,
    'data-motif':p.finish?.motif??null, 'data-story-set':p.set_key},illustration)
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
    h('div',{class:'hh-caption'},h('strong',{title:card.title},card.title),tier(h,card.edition,card.edition_name)))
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
  const tab=path.split('/')[2] || 'home'
  const root=h('section',{class:'hh','aria-label':'英雄殿'})
  const content=h('div',{class:'hh-content'})
  const overlays=new Set()
  const controller=new AbortController()
  let alive=true, version=0
  let home, sets=[], page=0, story='', edition='', favorites=false, status='all'
  const sharedNames=new Set()
  let opening=0
  const get=path=>api(path,{signal:controller.signal})
  onLeave(()=>{alive=false;controller.abort();for(const d of overlays)d.close()})

  const nav=[['home','我的小屋','/heroes'],['summon','召唤','/heroes/summon'],['collection','我的收藏','/heroes/collection'],['catalog','英雄图鉴','/heroes/catalog'],['stories','故事','/heroes/stories']]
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
    dialog.append(h('figure',null,art(h,{...card,art:card.art+'?resolution=full'}),h('figcaption',null,card.title+' · '+card.edition_name)))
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
        h('p',{class:'hh-story-name'},card.name+' · '+card.label+' · '+chapters(card.edition)),controls,
        link('阅读关联故事','/heroes/stories?set='+encodeURIComponent(card.set_key),'hh-story-reference'))
      const more=h('details',{class:'hh-reader-more'},h('summary',null,'更多'),
        h('p',{class:'hh-full-name'},card.name+' · '+card.label+' · '+card.title),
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

  function collectionFilters() {
    return h('div',{class:'hh-filters'},selectField(h,'人物 / 故事线',storyOptions(),story,value=>{story=value;page=0;void showCollection()}),
      selectField(h,'阶级',editionOptions,edition,value=>{edition=value;page=0;void showCollection()}),
      h('label',{class:'hh-check'},h('input',{type:'checkbox',checked:favorites,onchange:e=>{favorites=e.currentTarget.checked;page=0;void showCollection()}}),'只看标星'))
  }

  async function showCollection(){
    const token=++version
    const host=h('div',{class:'hh-collection-body'},note('正在读取藏卡…'))
    const shop=button('重复卡工坊',async()=>{
      try{const {openHeroWorkshop}=await import('/hero-workshop.js?v=atelier1');if(alive)openHeroWorkshop({...ui(),onChange:showCollection})}
      catch(e){if(alive)toast(errText(e),'err')}
    })
    content.replaceChildren(h('div',{class:'hh-section-row'},panelTitle(h,'我的收藏'),shop),collectionFilters(),host)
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
          story||edition||favorites?button('清除筛选',()=>{story='';edition='';favorites=false;page=0;void showCollection()}):link('前往召唤','/heroes/summon','hh-primary')));return
      }
      const shelf=h('div',{class:'hh-shelf'},data.cards.map(c=>{
        const byline=sharedNames.has(c.name)?c.name+' · '+c.label:c.name
        return h('button',{type:'button',class:'hh-shelf-card',onclick:()=>openDetail(c.id),
          'aria-label':byline+' · '+c.title+' · '+c.edition_name},dossier(h,c,true),
          h('span',{class:'hh-card-caption'},h('span',{title:byline},byline),c.favorite&&h('span',{'aria-label':'已标星'},'★')))
      }))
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
        h('header',null,h('div',null,h('p',{class:'hh-overline',title:s.name},s.name),h('h3',{title:s.label},s.label)),
          h('div',{class:'hh-story-tools'},h('span',{class:'hh-story-count'},earned+' / '+s.editions.length+' 章'),button('查看全名',()=>{
            const full=makeDialog('完整名称','hh-names');full.append(h('h2',null,s.name),h('p',null,s.label),h('ol',null,s.editions.map(c=>h('li',null,tier(h,c.edition),h('span',null,c.title)))))
          }))),
        h('div',{class:'hh-slots'},rows.map(c=>h('button',{type:'button',class:'hh-slot','data-owned':String(c.owned),
          disabled:!c.best_card_id,onclick:()=>openDetail(c.best_card_id)},
          tier(h,c.edition,c.edition_name),h('strong',{title:c.title},c.title),h('small',null,c.owned?'已获得 ×'+c.copies:'未获得'))))))
    }
    if(!list.childElementCount)list.append(h('div',{class:'hh-empty'},h('h3',null,'没有符合条件的章节')))
    content.replaceChildren(panelTitle(h,'英雄图鉴','按人物阅读六阶故事，已获得的章节可以展开。'),
      h('div',{class:'hh-filters'},selectField(h,'人物 / 故事线',storyOptions(),story,v=>{story=v;catalogView()}),
        selectField(h,'获得状态',[['all','全部章节'],['owned','已获得'],['missing','未获得']],status,v=>{status=v;catalogView()})),list)
  }

  function ui(){return {h,api,get,toast,user,sets,content,button,selectField,makeDialog,openDetail,dossier,cardBack,tier,tiers:TIERS,alive:()=>alive}}

  async function start(){
    content.replaceChildren(note('正在打开英雄殿…'))
    const shared=tab==='collection'?new URLSearchParams(location.search).get('card'):null
    try {
      if(tab==='home'){
        const {mountHeroRoom}=await import('/hero-room.js?v=home1')
        if(alive)await mountHeroRoom(content,{api,h,toast,onLeave,user})
        return
      }
      const [catalog,summary]=await Promise.all([get('/heroes/catalog'),tab==='summon'?get('/heroes/home'):null])
      if(!alive)return
      sets=catalog.sets;home=summary
      const names=new Set()
      sharedNames.clear()
      for(const set of sets){
        if(names.has(set.name))sharedNames.add(set.name)
        names.add(set.name)
      }
      if(tab==='catalog'||tab==='collection'){
        const requested=new URLSearchParams(location.search).get('set')
        if(sets.some(s=>s.set_key===requested))story=requested
      }
      if(tab==='stories'){
        const {mountHeroStories}=await import('/hero-stories.js?v=stories2')
        if(alive)await mountHeroStories(content,{api,h,sets})
      }
      if(tab==='summon'){
        const {mountHeroSummon}=await import('/hero-summon.js?v=seals1')
        if(alive)mountHeroSummon({...ui(),home})
      }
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
