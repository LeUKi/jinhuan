// Positions are percentages of the uncropped illustration, in story order.
const treatments = {
  'tide': {
    ssr: ['fabric', [77, 65, 6], [87, 69, 6], [80, 75, 8]],
    ur: ['water', [81, 41, 9], [80, 49, 13], [79, 58, 11]],
    special: ['light', [80, 33, 10], [73, 64, 9], [85, 83, 11]],
  },
  'atlas': {
    ssr: ['water', [28, 60, 10], [49, 58, 9], [78, 78, 10]],
    ur: ['water', [16, 18, 10], [65, 11, 10], [7, 48, 7], [21, 72, 9]],
    special: ['light', [18, 13, 10], [69, 14, 9], [26, 63, 7], [88, 79, 6]],
  },
  'wheat': {
    ssr: ['glass', [34, 8, 8], [80, 9, 11], [89, 28, 8], [89, 40, 7]],
    ur: ['glass', [36, 17, 7], [82, 25, 13], [64, 60, 8]],
    special: ['light', [45, 9, 10], [57, 38, 10], [74, 77, 8]],
  },
  'wing': {
    ssr: ['fabric', [37, 65, 6], [42, 71, 6], [50, 82, 8]],
    ur: ['paper', [13, 12, 9], [84, 32, 9], [95, 43, 6], [9, 52, 7]],
    special: ['paper', [45, 18, 8], [65, 20, 9], [89, 10, 8], [93, 38, 6]],
  },
  'drops': {
    ssr: ['light', [46, 23, 6], [68, 22, 6], [62, 55, 7]],
    ur: ['metal', [32, 35, 7], [55, 34, 7], [83, 42, 6], [46, 80, 8]],
    special: ['glass', [50, 4, 6], [50, 26, 6], [85, 45, 6], [55, 77, 6]],
  },
  'frog-tailor': {
    ssr: ['water', [65.0, 25.2, 6], [55.0, 54.6, 5], [64.2, 89.7, 13], [86.4, 95.4, 10]],
    ur: ['fabric', [42.0, 47.3, 8], [62.5, 52.0, 9], [80.0, 56.5, 7]],
    special: ['fabric', [38.3, 20.6, 9], [53.8, 22.0, 10], [67.9, 25.0, 8], [24.0, 65.5, 8]],
  },
  'rivet-workshop': {
    ssr: ['light', [76.4, 45.1, 8], [68.8, 81.9, 12]],
    ur: ['metal', [88.2, 17.7, 14], [8.7, 27.1, 8], [36.5, 51.7, 8]],
    special: ['metal', [59.7, 19.1, 5], [79.8, 86.5, 5], [85.3, 90.0, 8], [78.7, 35.8, 7]],
  },
}

const highEditions = new Set(['ssr', 'ur', 'special'])

export function finishIllustration(image, portrait) {
  if (!highEditions.has(portrait?.edition)) return image

  const finish = document.createElement('span')
  finish.className = 'dr-art-finish'
  finish.dataset.edition = portrait.edition
  const treatment = treatments[portrait.set_key]?.[portrait.edition]
  const [material, ...legacyPoints] = treatment || ['light']
  const points = portrait.finish?.points ?? legacyPoints.map(point=>[material,...point])
  finish.dataset.material = material
  const light = document.createElement('span')
  light.className = 'dr-art-light'
  light.setAttribute('aria-hidden', 'true')
  const foil = document.createElement('i')
  foil.className = 'dr-art-foil'
  light.append(foil)

  const plane = document.createElement('span')
  plane.className = 'dr-art-plane'
  points.forEach(([surface,x,y,size], order) => {
    const gleam = document.createElement('i')
    gleam.className = 'dr-art-gleam'
    gleam.dataset.material = surface
    gleam.style.left = x + '%'
    gleam.style.top = y + '%'
    if (size) gleam.style.width = size + '%'
    gleam.style.setProperty('--order', order)
    if (portrait.edition === 'special' && order === points.length - 1) {
      const echo = document.createElement('b')
      echo.className = 'dr-art-echo'
      gleam.append(echo)
    }
    plane.append(gleam)
  })
  light.append(plane)
  finish.append(image, light)
  // Preserve object-fit: cover's centre crop as the card changes size.
  const setRatio = () => {
    if (image.naturalHeight) plane.style.setProperty('--art-ratio', image.naturalWidth / image.naturalHeight)
  }
  if (image.complete) setRatio()
  else image.addEventListener('load', setRatio, {once: true})
  return finish
}
