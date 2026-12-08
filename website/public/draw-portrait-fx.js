const editions = ['n', 'r', 'sr', 'ssr', 'ur', 'special']

// Only the edition determines the frame. New portrait series can use it without an animation preset.
export function portraitFrame(edition) {
  if (!editions.includes(edition)) return null
  if (!document.getElementById('draw-portrait-fx-styles')) {
    const link = document.createElement('link')
    link.id = 'draw-portrait-fx-styles'
    link.rel = 'stylesheet'
    link.href = '/draw-portrait-fx.css?v=rivet1'
    document.head.append(link)
  }
  const frame = document.createElement('span')
  frame.className = 'dr-edition-frame'
  frame.dataset.edition = edition
  frame.setAttribute('aria-hidden', 'true')
  for (const corner of ['tl', 'tr', 'bl', 'br']) {
    const engraving = document.createElement('i')
    engraving.className = 'dr-frame-corner corner-' + corner
    frame.append(engraving)
  }
  return frame
}

// Motifs appear in story order. A higher edition keeps the earlier motifs.
const scenes = {
  tide: ['ripple', 'current', 'pennant', 'moon', 'prism', 'crown'],
  atlas: ['compass', 'bubble', 'route', 'tide', 'portals', 'pole'],
  wheat: ['dial', 'needle', 'soap', 'meters', 'spectrum', 'grain'],
  wing: ['fold', 'drizzle', 'feather', 'gust', 'mica', 'flock'],
  drops: ['footlight', 'chime', 'drop', 'curtain', 'stageglass', 'canopy'],
  'frog-tailor': ['tailor-spark', 'tailor-rain', 'tailor-stitch', 'tailor-gauge', 'tailor-seam', 'tailor-lamps'],
  'rivet-workshop': ['bench-led', 'bench-washer', 'bench-chalk', 'bench-lamp', 'bench-focus', 'bench-shutter'],
}

export function mountPortraitFx(host, card) {
  const portrait = card.portrait
  if (!portrait) return
  const frame = portraitFrame(portrait.edition)
  if (!frame) return
  host.append(frame)
  const tier = editions.indexOf(portrait.edition)
  const scene = scenes[portrait.set_key]
  if (!Array.isArray(scene)) return

  const surface = document.createElement('div')
  surface.className = 'dp-motion'
  surface.setAttribute('aria-hidden', 'true')
  surface.style.setProperty('--dp-color', portrait.color)
  for (const motif of scene.slice(0, tier + 1)) {
    const layer = document.createElement('i')
    layer.className = 'dp-motif dp-' + motif
    surface.append(layer)
  }
  host.append(surface)
  host.addEventListener('portrait-resonate', () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    surface.animate?.(
      [{opacity: 0.55}, {opacity: 1, offset: 0.4}, {opacity: 0.8}],
      {duration: 850, easing: 'ease-out'},
    )
    for (const layer of surface.children) {
      for (const animation of layer.getAnimations()) {
        animation.currentTime = 0
        animation.play()
      }
    }
  })
}
