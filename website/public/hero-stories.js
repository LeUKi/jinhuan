const themes = {tide:'hs-tide',signal:'hs-signal',rain:'hs-rain'}

export async function mountHeroStories(main, {api,h,sets}) {
  if (!document.getElementById('hero-stories-styles')) {
    document.head.append(h('link',{id:'hero-stories-styles',rel:'stylesheet',href:'/hero-stories.css?v=1'}))
  }
  const host = h('section',{class:'hs','aria-label':'交织故事'})
  main.replaceChildren(host)
  const status = h('p',{class:'hh-note',role:'status'},'正在翻开故事册…')
  host.append(status)
  const {cycles} = await api('/heroes/stories')
  if (!host.isConnected) return
  const params = new URLSearchParams(location.search)
  const names = new Map((sets || []).map(s=>[s.set_key,s.name+' · '+s.label]))
  let filter = params.get('set') || ''
  let active = params.get('arc')
  let step = 0
  function render(focusPage=false) {
    const available = cycles.filter(c=>!filter||c.cast.includes(filter))
    const book = available.find(c=>c.id===active) || available[0]
    const top = h('header',{class:'hs-top'},h('h2',null,'交织故事'),
      filter && h('a',{class:'hh-secondary',href:'/heroes/stories','data-link':''},'显示全部故事'))
    if (!book) {
      host.replaceChildren(top,h('p',{class:'hh-note'},filter?(names.get(filter)||'这套卡')+'的交织故事尚未刊出。':'故事册正等着第一篇来稿。'))
      if(names.has(filter))host.append(h('a',{class:'hh-link',href:'/heroes/catalog?set='+encodeURIComponent(filter),'data-link':''},'查看这套卡的六阶章节'))
      return
    }
    if(names.has(filter))top.append(h('a',{class:'hh-link',href:'/heroes/catalog?set='+encodeURIComponent(filter),'data-link':''},names.get(filter)+' · 六阶章节'))
    const switcher=h('nav',{class:'hs-switch','aria-label':'选择故事'},available.map(c=>
      h('button',{type:'button',class:themes[c.motif]||'', 'aria-pressed':String(c.id===book.id),
        onclick:()=>{active=c.id;step=0;render(true)}},h('strong',null,c.title),h('small',null,c.scenes.length+' 章'))))
    const page=book.scenes[step] || book.scenes[0]
    const heading=h('h3',{tabindex:'-1'},page.title)
    const turn=i=>{step=i;render(true)}
    const flip=(label,i)=>h('button',{type:'button',class:'hh-secondary',disabled:i<0||i>=book.scenes.length,onclick:()=>turn(i)},label)
    const sheet=h('article',{class:'hs-page '+(themes[book.motif]||'')},
      h('header',null,h('h2',null,book.title),h('p',null,book.lead)),
      h('ol',{class:'hs-index','aria-label':'章节'},book.scenes.map((s,i)=>
        h('li',null,h('button',{type:'button','aria-current':i===step?'step':null,onclick:()=>turn(i),title:s.title},
          h('small',null,String(i+1).padStart(2,'0')),h('span',null,s.title))))),
      h('div',{class:'hs-reading'},
        h('p',{class:'hs-setting'},page.setting),heading,h('p',{class:'hs-text'},page.body),
        h('details',{class:'hs-other'},h('summary',null,page.witness),h('p',{class:'hs-text'},page.counterpoint)),
        h('nav',{class:'hs-turn','aria-label':'翻页'},flip('上一章',step-1),h('span',null,(step+1)+' / '+book.scenes.length),flip('下一章',step+1))),
      h('footer',null,h('span',null,'人物卡池'),book.cast.filter(key=>names.has(key)).map(key=>
        h('a',{href:'/heroes/summon?set='+encodeURIComponent(key),'data-link':'',title:names.get(key)},names.get(key)))))
    host.replaceChildren(top,switcher,sheet)
    if(focusPage) heading.focus({preventScroll:true})
  }
  render()
}
