const editions = ['n', 'r', 'sr', 'ssr', 'ur', 'special']

// Motifs appear in story order. A higher edition keeps the earlier motifs.
const scenes = {
  tide: ['ripple', 'current', 'pennant', 'moon', 'prism', 'crown'],
  atlas: ['compass', 'bubble', 'route', 'tide', 'portals', 'pole'],
  wheat: ['dial', 'needle', 'soap', 'meters', 'spectrum', 'grain'],
  wing: ['fold', 'drizzle', 'feather', 'gust', 'mica', 'flock'],
  drops: ['footlight', 'chime', 'drop', 'curtain', 'stageglass', 'canopy'],
}

export function mountPortraitFx(host, card) {
  const portrait = card.portrait
  if (!portrait) return
  const tier = editions.indexOf(portrait.edition)
  const scene = scenes[portrait.set_key]
  if (!Array.isArray(scene) || tier < 0) return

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
