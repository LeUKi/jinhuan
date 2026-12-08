const instructions = {
  tap: '轻点印记',
  hold: '按住印记半秒，再松开',
  swipe: '向右划过印记，或按向右键',
  trace: '依次点亮三个刻点，也可以一笔连过',
  align: '拖动标尺，让指针对准刻度',
  pulse: '按下两次，两拍相隔约半秒',
}

export function portraitInteraction(card, h, onComplete) {
  const p = card.portrait
  const output = h('span', {class:'dr-edition-status', role:'status', 'aria-live':'polite'})
  const area = h('div', {class:'dr-edition-controls'})
  const tray = h('section', {class:'dr-edition', 'data-action':p.kind},
    h('strong', null, p.action_label), h('p', null, card.blurb),
    h('small', null, instructions[p.kind]), area, output)
  tray.style.setProperty('--edition-ink', p.color)
  const flash = () => {
    output.textContent = p.action_result
    onComplete?.()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frames = {
        tap: [{transform:'scale(.95)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],
        trace: [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
        hold: [{opacity:.2,filter:'blur(3px)'},{opacity:1,filter:'blur(0)'}],
        swipe: [{transform:'translateX(-12px)',opacity:0},{transform:'translateX(0)',opacity:1}],
        align: [{letterSpacing:'.3em'},{letterSpacing:'normal'}],
        pulse: [{opacity:.35},{opacity:1},{opacity:.45},{opacity:1}],
      }
      output.animate?.(frames[p.kind], {duration:600})
    }
  }
  const button = (text, fn) => h('button',{type:'button', onclick:fn},text)
  if (p.kind === 'trace') {
    let step = 0
    const dots = []
    const select = i => {
      if (i !== step) return
      dots[i].setAttribute('aria-pressed','true')
      if (++step === dots.length) {
        flash()
        step = 0
        dots.forEach(b => b.setAttribute('aria-pressed','false'))
      } else output.textContent = `${step} / 3`
    }
    for (let i=0; i<3; i++) {
      const b = button(String(i+1), () => select(i))
      b.dataset.point = String(i)
      b.setAttribute('aria-label',`刻点 ${i+1}`)
      b.setAttribute('aria-pressed','false')
      dots.push(b)
      area.append(b)
    }
    let drawing = false
    area.addEventListener('pointerdown', e => {
      if (!e.isPrimary || !dots.includes(e.target)) return
      drawing = true
      area.setPointerCapture(e.pointerId)
      select(dots.indexOf(e.target))
    })
    area.addEventListener('pointermove', e => {
      if (drawing && e.isPrimary) select(dots.indexOf(document.elementFromPoint(e.clientX,e.clientY)))
    })
    area.addEventListener('lostpointercapture', () => { drawing=false })
  } else if (p.kind === 'align') {
    const target = 2 + (Array.from(card.title).reduce((sum,ch) => sum+ch.codePointAt(0),0) % 7)
    const slider = h('input',{type:'range',min:0,max:10,step:1,value:0,'aria-label':`对准刻度 ${target}`})
    slider.addEventListener('input',() => {
      if (Number(slider.value) === target) flash()
      else output.textContent = `当前刻度 ${slider.value}`
    })
    area.append(h('span', null,`目标刻度 ${target}`),slider)
  } else if (p.kind === 'pulse') {
    let lastBeat = null
    let contact = null
    let lastPointerUp = -Infinity
    const beat = () => {
      const now = performance.now()
      if (lastBeat !== null && now-lastBeat >= 200 && now-lastBeat <= 1000) {
        lastBeat = null
        flash()
      } else {
        lastBeat = now
        output.textContent = '第一拍'
      }
    }
    const b = button(p.action_label, e => {
      // Keyboard and assistive technologies can activate a button without a pointer.
      if (e.detail === 0 || performance.now()-lastPointerUp > 750) beat()
    })
    b.addEventListener('pointerdown', e => {
      if (e.isPrimary && e.button === 0) contact = {id:e.pointerId, x:e.clientX, y:e.clientY}
    })
    b.addEventListener('pointerup', e => {
      if (!contact || contact.id !== e.pointerId) return
      lastPointerUp = performance.now()
      if (Math.hypot(e.clientX-contact.x, e.clientY-contact.y) <= 10) beat()
      contact = null
    })
    b.addEventListener('pointercancel', e => { if (contact?.id === e.pointerId) contact = null })
    area.append(b)
  } else {
    let start = null
    const b = button(p.action_label, () => {
      if (p.kind === 'tap') flash()
    })
    if (p.kind === 'hold' || p.kind === 'swipe') {
      b.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return
        b.setPointerCapture(e.pointerId)
        start = {x:e.clientX,t:performance.now()}
      })
      b.addEventListener('pointerup',e => {
        if (start && e.isPrimary && (p.kind === 'hold' ? performance.now()-start.t >= 480 : e.clientX-start.x >= 35)) flash()
        start=null
      })
      b.addEventListener('lostpointercapture',() => {start=null})
      b.addEventListener('keydown',e => {
        if (p.kind === 'swipe' && e.key === 'ArrowRight') {e.preventDefault();flash()}
        if (p.kind === 'hold' && (e.key === ' ' || e.key === 'Enter') && !e.repeat) {e.preventDefault();start={t:performance.now()}}
      })
      b.addEventListener('keyup',e => {
        if (p.kind === 'hold' && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault()
          if (start && performance.now()-start.t >= 480) flash()
          start=null
        }
      })
      b.addEventListener('blur',() => {start=null})
    }
    area.append(b)
  }
  return tray
}

export function portraitCollection(data,h,onOpen) {
  if (!data.cards.length) return null
  const sets = new Map()
  for (const card of data.cards) {
    if (!sets.has(card.set_key)) sets.set(card.set_key, [])
    sets.get(card.set_key).push(card)
  }
  const rate = Math.round(100*data.special_ur_rate)
  return h('details',{class:'dr-edition-book'},
    h('summary',null,'群像套卡 · '+sets.size+' 套'),
    h('p',null,`每套六张。抽中该人物的 UR 时，炫彩占 ${100-rate}%，神圣限定异画占 ${rate}%。两版分别计入图鉴。`),
    ...Array.from(sets.values(),cards => h('details',{},
      h('summary',null,`${cards[0].name} · ${cards[0].label}（${cards.filter(c=>c.copies).length}/${cards.length}）`),
      ...cards.map(c => h('button',{type:'button',disabled:!c.best_card_id,onclick:()=>onOpen(c.best_card_id)},
        `${c.edition_name} · ${c.title} · ${c.copies?'已获得 ×'+c.copies:'未获得'}`)))))
}
