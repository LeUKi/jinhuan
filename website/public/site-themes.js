// 尽欢 · 站点主题框架（Nord 极地冬日 / 圣诞暖夜）
// - 顶栏挂饰：圣诞采用 CodePen / Discourse 经典玻璃光晕彩灯串，冬日采用极地霜晶微吊饰（0px 占位）
// - 社区头像帽：由 site-themes.css 自动给帖子作者 / 顶栏个人 / 群聊头像戴上节日小帽
// - 3D 节日摆件：采用微软 MIT 开源 FluentUI Emoji 3D 本地 WebP，绝不手绘生硬简笔画
// - 顶部可折叠节日氛围横幅 + 左下角 3D 互动小摆件 + 粒子飘雪/星光爆发引擎
// - 伪装模式（data-skin）或老板键（.bossing）激活时全部静默卸载，绝不露馅。

export const SITE_THEMES = [
  {
    id: '',
    name: '默认尽欢',
    sub: '温白松绿',
    swatch: 'default',
    metaColor: { light: '#F7F6F0', dark: '#14261F' },
    ambient: null,
    topbarDeco: null,
    banner: null,
  },
  {
    id: 'winter',
    name: '冬日初雪',
    sub: '极地霜蓝',
    swatch: 'winter',
    metaColor: { light: '#EEF4FA', dark: '#1B2230' },
    ambient: 'winter',
    topbarDeco: 'winter',
    banner: 'winter',
  },
  {
    id: 'christmas',
    name: '圣诞暖夜',
    sub: '彩灯圣诞帽',
    swatch: 'christmas',
    metaColor: { light: '#FAF5EE', dark: '#121E18' },
    ambient: 'christmas',
    topbarDeco: 'christmas',
    banner: 'christmas',
  },
  {
    id: 'greenhat',
    name: '原谅护眼',
    sub: '豆沙绿帽',
    swatch: 'greenhat',
    metaColor: { light: '#E4F2E6', dark: '#0F1C15' },
    ambient: 'greenhat',
    topbarDeco: 'greenhat',
    banner: 'greenhat',
  },
]

const THEME_MAP = new Map(SITE_THEMES.map((t) => [t.id, t]))
const STORAGE_KEY = 'siteTheme'
const FX_KEY = 'siteThemeFx'
const BANNER_HIDE_PREFIX = 'siteThemeBannerHidden:'
const REDUCED_MOTION = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null

const WINTER_LINES = [
  '窗外雪落无声，群里热茶刚好',
  '把键盘暖热一点，摸鱼也要有冬日仪式感',
  '冷空气已上线，头像已经自动戴上冬日绒帽啦',
  '点点右边的小雪花，给图廊抖落一场初雪',
]
const CHRISTMAS_LINES = [
  '全站彩灯已点亮，群友头像已自动戴上圣诞帽',
  '松枝与炉火已备好，点右边摇一摇圣诞树试试',
  '愿今年冬天的每一张好图，都能拆出好心情',
  '叮叮当！点左下角小圣诞树随时可以放一场金星雪',
]
const GREENHAT_LINES = [
  '要想生活过得去，头上总得带点绿（实为专业豆沙绿护眼）',
  '爱是一道光，如此美妙，照亮你的视网膜',
  '全站群友已统一佩戴护眼绿帽，视疲劳 -99%',
  '当然是选择原谅她啦——顺便把屏幕蓝光也过滤了',
  '放眼望去一片呼伦贝尔大草原，看图三小时不费眼',
  '喝口热绿茶消消气，顺便做套眼保健操',
]
const GREENHAT_TOASTS = [
  '原谅值 +1，视力清晰度 +10% 🍀',
  '爱是一道光，绿到你发慌 ✨',
  '已为全站群友续费护眼绿帽 🧢',
  '呼伦贝尔草原面积 +100㎡，眼睛舒服多了 🌱',
  '当然是选择原谅她啦（蓝光已过滤）🍵',
]

export function getSiteThemeId() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || ''
    return THEME_MAP.has(raw) ? raw : ''
  } catch {
    return ''
  }
}

export function setSiteThemeId(id) {
  const clean = THEME_MAP.has(id) ? id : ''
  try {
    if (clean) localStorage.setItem(STORAGE_KEY, clean)
    else localStorage.removeItem(STORAGE_KEY)
  } catch { /* ignore */ }
  return clean
}

export function getThemeFxEnabled() {
  try {
    return localStorage.getItem(FX_KEY) !== '0'
  } catch {
    return true
  }
}

export function setThemeFxEnabled(on) {
  try {
    if (on) localStorage.removeItem(FX_KEY)
    else localStorage.setItem(FX_KEY, '0')
  } catch { /* ignore */ }
  return !!on
}

function isBannerHidden(kind) {
  try {
    return localStorage.getItem(BANNER_HIDE_PREFIX + kind) === '1'
  } catch {
    return false
  }
}

function setBannerHidden(kind, hidden) {
  try {
    if (hidden) localStorage.setItem(BANNER_HIDE_PREFIX + kind, '1')
    else localStorage.removeItem(BANNER_HIDE_PREFIX + kind)
  } catch { /* ignore */ }
}

export function getSiteThemeDef(id = getSiteThemeId()) {
  return THEME_MAP.get(id) || SITE_THEMES[0]
}

export function getThemeMetaColor(effectiveMode, id = getSiteThemeId(), skin = '') {
  if (skin) return effectiveMode === 'dark' ? '#14261F' : '#F7F6F0'
  const def = getSiteThemeDef(id)
  return def.metaColor[effectiveMode === 'dark' ? 'dark' : 'light']
}

function showThemeToast(msg) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(showThemeToast._t)
  showThemeToast._t = setTimeout(() => el.classList.remove('show'), 2200)
}

function getChristmasBadgeText() {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() // 0-indexed (11 = Dec)
  const d = now.getDate()
  if (m === 11 && d === 24) return '平安夜快乐'
  if (m === 11 && d === 25) return 'Merry Christmas!'
  if (m === 11 && d > 25) return '圣诞跨年季'
  const target = new Date(y, 11, 25)
  const diff = Math.ceil((target.getTime() - new Date(y, m, d).getTime()) / 86400000)
  if (diff > 0 && diff <= 45) return `距圣诞还有 ${diff} 天`
  return '圣诞暖夜限定'
}

// ============================================================================
// 1. 顶栏挂饰（0px 占位，保持顶栏 60px 高度完全不变）
// ============================================================================
function buildLightropeMarkup() {
  const count = Math.max(12, Math.min(34, Math.floor((window.innerWidth || 1280) / 52)))
  return `<ul class="st-lightrope">${'<li></li>'.repeat(count)}</ul>`
}

function buildFrostTrimMarkup() {
  const count = Math.max(10, Math.min(26, Math.floor((window.innerWidth || 1280) / 72)))
  const heights = [9, 14, 10, 16, 8, 13, 11]
  const items = Array.from({ length: count }, (_, i) => {
    const h = heights[i % heights.length]
    const delay = ((i * 0.55) % 4).toFixed(2)
    return `<li style="--drop-h:${h}px;--drop-d:${delay}s"></li>`
  }).join('')
  return `<div class="st-frost-line"></div><ul class="st-frost-drops">${items}</ul>`
}

function buildVineTrimMarkup() {
  const count = Math.max(10, Math.min(26, Math.floor((window.innerWidth || 1280) / 68)))
  const heights = [9, 14, 10, 15, 8, 13, 11]
  const items = Array.from({ length: count }, (_, i) => {
    const h = heights[i % heights.length]
    const delay = ((i * 0.48) % 4).toFixed(2)
    return `<li style="--drop-h:${h}px;--drop-d:${delay}s"></li>`
  }).join('')
  return `<div class="st-vine-line"></div><ul class="st-vine-drops">${items}</ul>`
}

function buildTopbarMarkup(kind) {
  if (kind === 'christmas') return buildLightropeMarkup()
  if (kind === 'greenhat') return buildVineTrimMarkup()
  return buildFrostTrimMarkup()
}

let activeTopbarKind = null
function syncTopbarDeco(kind) {
  const topbar = document.querySelector('header.topbar')
  if (!topbar) return
  const existing = topbar.querySelector('.st-topbar-deco')
  activeTopbarKind = kind || null
  if (!kind) {
    if (existing) existing.remove()
    return
  }
  if (existing && existing.dataset.kind === kind) return
  if (existing) existing.remove()
  const wrap = document.createElement('div')
  wrap.className = `st-topbar-deco st-topbar-${kind}`
  wrap.dataset.kind = kind
  wrap.setAttribute('aria-hidden', 'true')
  wrap.innerHTML = buildTopbarMarkup(kind)
  topbar.appendChild(wrap)
}

// ============================================================================
// 2. 底部柔和雪坡地平线 + 左右双侧 3D 节日场景（图廊 & 群聊页两侧底部皆完整展示）
// ============================================================================
function buildAuroraMarkup() {
  // 电影级极光光学结构：
  // 1) 斜向大幅扫过夜空且带自然折返褶皱的双层丝绸光幕（非平直横带）
  // 2) 在 3 个亮褶皱区密集聚束的上尖下宽“锥形磁力光柱”（分两组错峰呼吸闪烁）
  // 3) 局部折返热点电离高亮翡翠边 + 顶部柔紫高空尾焰 + 四周柔和遮罩零截断线
  const ribbonY = (x) => {
    const t = x / 1440
    // 左翼低垂(285) -> 中偏左抬升(168) -> 中偏右优雅低折(232) -> 右翼再次舒展上扬(146)
    return 216
      + Math.sin(t * Math.PI * 2.15 + 1.05) * 62
      + Math.cos(t * Math.PI * 4.2 - 0.6) * 20
  }

  // 3 个聚束光幕区（左翼折返、中上空主幕、右翼折返），每束内随机感密排锥形光柱
  const clusters = [
    { start: 65, end: 370, count: 22, group: 'a', boost: 1.08 },
    { start: 470, end: 940, count: 26, group: 'b', boost: 0.92 },
    { start: 1020, end: 1385, count: 24, group: 'a', boost: 1.12 },
  ]
  const raysA = []
  const raysB = []
  let seed = 17
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (const c of clusters) {
    for (let i = 0; i < c.count; i++) {
      const frac = (i + 0.15 + rand() * 0.7) / c.count
      const x = c.start + (c.end - c.start) * frac
      const bell = Math.sin(frac * Math.PI) // 簇中心最亮最高，两端渐隐
      const by = ribbonY(x) + (rand() - 0.5) * 14
      const h = (78 + rand() * 125) * (0.55 + 0.65 * bell)
      const baseHalfW = 2.0 + rand() * 5.2
      const tilt = ((x / 1440) - 0.48) * 34 + 12 // 顺地磁倾角微向外放射
      const tx = x + tilt * (h / 140)
      const ty = Math.max(8, by - h)
      const op = Math.min(0.68, (0.12 + 0.42 * bell * (0.5 + rand() * 0.6)) * c.boost).toFixed(2)
      const poly = `<polygon points="${(x - baseHalfW).toFixed(1)},${by.toFixed(1)} ${(x + baseHalfW).toFixed(1)},${by.toFixed(1)} ${(tx + 0.6).toFixed(1)},${ty.toFixed(1)} ${(tx - 0.6).toFixed(1)},${ty.toFixed(1)}" fill="url(#st-au-ray)" opacity="${op}"/>`
      if (c.group === 'a' || i % 3 === 0) raysA.push(poly)
      else raysB.push(poly)
    }
  }

  return `
    <div class="st-aurora-wrap">
      <div class="st-polar-stars"></div>
      <svg class="st-aurora-svg" viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <!-- 主光幕光谱：底边高亮电离翡翠青 -> 中段极光青 -> 高空淡紫红 -> 顶部消散 -->
          <linearGradient id="st-au-main" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#36f5bd" stop-opacity="0"/>
            <stop offset="10%" stop-color="#48f7c4" stop-opacity=".62"/>
            <stop offset="28%" stop-color="#38d8e6" stop-opacity=".40"/>
            <stop offset="56%" stop-color="#6b8af5" stop-opacity=".20"/>
            <stop offset="80%" stop-color="#b46cf4" stop-opacity=".12"/>
            <stop offset="100%" stop-color="#b46cf4" stop-opacity="0"/>
          </linearGradient>
          <!-- 高空次光纱：偏紫青的深空回旋幕 -->
          <linearGradient id="st-au-sec" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#4ce8c8" stop-opacity="0"/>
            <stop offset="18%" stop-color="#4ee6c8" stop-opacity=".34"/>
            <stop offset="48%" stop-color="#6ca2f6" stop-opacity=".22"/>
            <stop offset="78%" stop-color="#c074f6" stop-opacity=".14"/>
            <stop offset="100%" stop-color="#c074f6" stop-opacity="0"/>
          </linearGradient>
          <!-- 锥形磁力光柱光谱 -->
          <linearGradient id="st-au-ray" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#86ffe0" stop-opacity=".95"/>
            <stop offset="22%" stop-color="#45f0c8" stop-opacity=".70"/>
            <stop offset="55%" stop-color="#58b8f2" stop-opacity=".30"/>
            <stop offset="84%" stop-color="#b578f8" stop-opacity=".14"/>
            <stop offset="100%" stop-color="#b578f8" stop-opacity="0"/>
          </linearGradient>
          <!-- 底部电离亮边（明暗起伏，而非一条死板匀亮线） -->
          <linearGradient id="st-au-rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#48f7c4" stop-opacity="0"/>
            <stop offset="12%" stop-color="#7effde" stop-opacity=".86"/>
            <stop offset="28%" stop-color="#42ecc6" stop-opacity=".35"/>
            <stop offset="48%" stop-color="#76ffd9" stop-opacity=".72"/>
            <stop offset="68%" stop-color="#42ecc6" stop-opacity=".28"/>
            <stop offset="84%" stop-color="#7effde" stop-opacity=".88"/>
            <stop offset="100%" stop-color="#48f7c4" stop-opacity="0"/>
          </linearGradient>
          <!-- 四周柔和羽化遮罩（左右 + 底部彻底无硬截断） -->
          <linearGradient id="st-au-hfade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
            <stop offset="8%" stop-color="#fff" stop-opacity="1"/>
            <stop offset="92%" stop-color="#fff" stop-opacity="1"/>
            <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="st-au-vfade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff" stop-opacity=".85"/>
            <stop offset="72%" stop-color="#fff" stop-opacity="1"/>
            <stop offset="90%" stop-color="#fff" stop-opacity=".28"/>
            <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
          </linearGradient>
          <mask id="st-au-mask">
            <rect width="1440" height="420" fill="url(#st-au-hfade)"/>
          </mask>
          <mask id="st-au-vmask">
            <rect width="1440" height="420" fill="url(#st-au-vfade)"/>
          </mask>
          <filter id="st-au-veil" x="-10%" y="-20%" width="120%" height="145%">
            <feGaussianBlur stdDeviation="16"/>
          </filter>
          <filter id="st-au-rayblur" x="-8%" y="-18%" width="116%" height="136%">
            <feGaussianBlur stdDeviation="3.4"/>
          </filter>
          <filter id="st-au-rimblur" x="-8%" y="-25%" width="116%" height="150%">
            <feGaussianBlur stdDeviation="2.8"/>
          </filter>
        </defs>

        <g mask="url(#st-au-mask)">
          <g mask="url(#st-au-vmask)">
            <!-- 远景层：高空斜掠的极光紫青光纱 -->
            <g class="st-aurora-curtain-b" filter="url(#st-au-veil)">
              <path d="M-40,185 C190,260 390,104 680,156 C940,204 1140,86 1480,176 L1480,14 C1160,-10 920,44 650,18 C380,-6 180,58 -40,18 Z" fill="url(#st-au-sec)"/>
            </g>

            <!-- 中景层：大幅度起伏折返的主丝绸光幕 -->
            <g class="st-aurora-curtain-a">
              <path filter="url(#st-au-veil)" d="M-30,278 C135,302 275,248 430,178 C585,108 745,212 920,234 C1095,256 1250,142 1470,154 L1470,18 C1260,12 1100,66 910,54 C730,42 580,-10 420,24 C250,60 120,74 -30,46 Z" fill="url(#st-au-main)"/>

              <!-- 前景聚束锥形光柱（两组错峰明暗呼吸，模拟真实极光跳动） -->
              <g class="st-aurora-rays-a" filter="url(#st-au-rayblur)">${raysA.join('')}</g>
              <g class="st-aurora-rays-b" filter="url(#st-au-rayblur)">${raysB.join('')}</g>

              <!-- 底部电离亮翡翠曲线边缘（随褶皱强弱呼吸） -->
              <path filter="url(#st-au-rimblur)" d="M10,276 C155,296 285,244 435,176 C590,106 745,208 920,230 C1095,252 1252,140 1435,152" fill="none" stroke="url(#st-au-rim)" stroke-width="3.6" stroke-linecap="round"/>
            </g>
          </g>
        </g>
      </svg>
    </div>`
}

function buildWinterHorizonSvg() {
  return `
    ${buildAuroraMarkup()}
    <div class="st-horizon">
      <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="st-snow-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-snow-top)"/>
            <stop offset="100%" stop-color="var(--st-snow-bot)"/>
          </linearGradient>
          <linearGradient id="st-mtn-far-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-mtn-far)" stop-opacity=".78"/>
            <stop offset="100%" stop-color="var(--st-mtn-far)" stop-opacity=".18"/>
          </linearGradient>
          <linearGradient id="st-mtn-lit-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-mtn-snow)" stop-opacity=".92"/>
            <stop offset="48%" stop-color="var(--st-mtn-lit)" stop-opacity=".92"/>
            <stop offset="100%" stop-color="var(--st-mtn-lit)" stop-opacity=".42"/>
          </linearGradient>
          <linearGradient id="st-mtn-shd-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-mtn-shd)" stop-opacity=".78"/>
            <stop offset="100%" stop-color="var(--st-mtn-shd)" stop-opacity=".22"/>
          </linearGradient>
          <linearGradient id="st-mtn-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-mist)" stop-opacity="0"/>
            <stop offset="100%" stop-color="var(--st-mist)" stop-opacity=".92"/>
          </linearGradient>
        </defs>

        <!-- 极远雾蓝连绵山脉（低矮平缓全景轮廓） -->
        <path d="M-20,148 L56,104 L118,122 L208,74 L286,112 L364,92 L448,124 L544,68 L628,108 L718,88 L810,122 L912,72 L996,108 L1086,86 L1168,118 L1264,66 L1348,106 L1460,92 L1460,200 L-20,200 Z" fill="url(#st-mtn-far-g)"/>

        <!-- 中远景滑雪大冒险风低矮连绵雪峰（左侧受光雪坡 + 右侧冰蓝山脊阴面，自然融雪无生硬贴纸） -->
        <!-- 连绵山体阳面基座 -->
        <path d="M-20,162 L78,106 L142,126 L228,82 L318,130 L402,102 L486,136 L588,88 L674,132 L768,108 L852,138 L948,84 L1038,130 L1128,102 L1208,128 L1296,78 L1388,124 L1460,108 L1460,200 L-20,200 Z" fill="url(#st-mtn-lit-g)"/>

        <!-- 各主峰右侧阴面分面（顺着山脊线自然切出立体感） -->
        <path d="M78,106 L104,138 L142,126 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M228,82 L264,136 L318,130 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M402,102 L434,142 L486,136 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M588,88 L626,142 L674,132 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M768,108 L804,144 L852,138 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M948,84 L986,138 L1038,130 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M1128,102 L1162,136 L1208,128 Z" fill="url(#st-mtn-shd-g)"/>
        <path d="M1296,78 L1336,134 L1388,124 Z" fill="url(#st-mtn-shd-g)"/>

        <!-- 山脚云雾薄纱过渡 -->
        <rect x="0" y="102" width="1440" height="62" fill="url(#st-mtn-mist)"/>

        <!-- 前景低矮柔和三层雪坡 -->
        <path d="M0,144 C240,122 480,154 760,138 C1040,122 1260,124 1440,140 L1440,200 L0,200 Z" fill="var(--st-hill-far)" opacity=".82"/>
        <path d="M0,158 C280,138 560,166 860,152 C1120,140 1300,146 1440,156 L1440,200 L0,200 Z" fill="var(--st-hill-mid)" opacity=".92"/>
        <path d="M0,170 C240,152 500,178 780,168 C1050,158 1250,150 1440,166 L1440,200 L0,200 Z" fill="url(#st-snow-fill)"/>
        <path d="M0,170 C240,152 500,178 780,168 C1050,158 1250,150 1440,166" fill="none" stroke="var(--st-snow-rim)" stroke-width="1.8"/>
      </svg>
    </div>`
}

function buildChristmasHorizonSvg() {
  return `
    <div class="st-horizon">
      <svg viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="st-snow-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-snow-top)"/>
            <stop offset="100%" stop-color="var(--st-snow-bot)"/>
          </linearGradient>
        </defs>
        <path d="M0,96 C220,56 460,110 740,86 C1020,62 1240,58 1440,88 L1440,170 L0,170 Z" fill="var(--st-hill-far)" opacity=".78"/>
        <path d="M0,118 C280,82 540,126 840,104 C1120,84 1290,94 1440,110 L1440,170 L0,170 Z" fill="var(--st-hill-mid)" opacity=".88"/>
        <path d="M0,134 C240,104 490,144 770,132 C1040,120 1240,102 1440,126 L1440,170 L0,170 Z" fill="url(#st-snow-fill)"/>
        <path d="M0,134 C240,104 490,144 770,132 C1040,120 1240,102 1440,126" fill="none" stroke="var(--st-snow-rim)" stroke-width="2"/>
      </svg>
    </div>`
}

function buildGreenhatHorizonSvg() {
  return `
    <div class="st-greenlight-wrap">
      <svg class="st-greenlight-svg" viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="st-gl-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#58e692" stop-opacity=".46"/>
            <stop offset="48%" stop-color="#7ef2ab" stop-opacity=".18"/>
            <stop offset="100%" stop-color="#7ef2ab" stop-opacity="0"/>
          </linearGradient>
          <filter id="st-gl-blur" x="-12%" y="-12%" width="124%" height="124%">
            <feGaussianBlur stdDeviation="20"/>
          </filter>
        </defs>
        <g class="st-greenlight-beam-a" filter="url(#st-gl-blur)">
          <polygon points="120,0 320,0 160,310 -30,310" fill="url(#st-gl-beam)"/>
          <polygon points="1040,0 1280,0 1440,320 1190,320" fill="url(#st-gl-beam)"/>
        </g>
        <g class="st-greenlight-beam-b" filter="url(#st-gl-blur)" opacity=".75">
          <polygon points="560,0 820,0 940,280 680,280" fill="url(#st-gl-beam)"/>
        </g>
      </svg>
    </div>
    <div class="st-horizon">
      <svg viewBox="0 0 1440 175" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="st-meadow-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--st-snow-top)"/>
            <stop offset="100%" stop-color="var(--st-snow-bot)"/>
          </linearGradient>
        </defs>
        <!-- 呼伦贝尔护眼大草原：三层柔和起伏绿坡 + 零星小白花点缀 -->
        <path d="M0,104 C240,68 490,116 770,92 C1040,68 1250,70 1440,98 L1440,175 L0,175 Z" fill="var(--st-hill-far)" opacity=".82"/>
        <path d="M0,122 C280,92 560,132 850,110 C1120,90 1290,102 1440,116 L1440,175 L0,175 Z" fill="var(--st-hill-mid)" opacity=".90"/>
        <path d="M0,138 C250,112 510,148 790,136 C1050,124 1250,110 1440,132 L1440,175 L0,175 Z" fill="url(#st-meadow-fill)"/>
        <path d="M0,138 C250,112 510,148 790,136 C1050,124 1250,110 1440,132" fill="none" stroke="var(--st-snow-rim)" stroke-width="2"/>
        <!-- 草原零星护眼小白花 -->
        <g fill="rgba(255,255,255,.78)">
          <circle cx="236" cy="144" r="2.2"/><circle cx="312" cy="150" r="1.8"/><circle cx="528" cy="152" r="2"/>
          <circle cx="718" cy="146" r="2.2"/><circle cx="964" cy="144" r="1.9"/><circle cx="1186" cy="140" r="2.2"/>
        </g>
        <g fill="rgba(252,226,120,.88)">
          <circle cx="236" cy="144" r=".9"/><circle cx="528" cy="152" r=".8"/><circle cx="718" cy="146" r=".9"/><circle cx="1186" cy="140" r=".9"/>
        </g>
      </svg>
    </div>`
}

function buildBottomSceneMarkup(kind) {
  if (kind === 'christmas') {
    return `
      ${buildChristmasHorizonSvg()}
      <div class="st-stage st-stage-left">
        <span class="st-fig st-fig-air st-fig-float" style="--sz:30px;--fx:86px;--fy:106px"><img src="/theme-assets/bell.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-glow-gold" style="--sz:108px;--mb:4px;--z:2"><img src="/theme-assets/xmas-tree.webp" alt="" loading="lazy"/></span>
        <span class="st-fig" style="--sz:48px;--ml:-26px;--mb:2px;--z:3"><img src="/theme-assets/gift.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-fig-sway" style="--sz:74px;--ml:-8px;--mb:4px;--z:2"><img src="/theme-assets/snowman.webp" alt="" loading="lazy"/></span>
      </div>
      <div class="st-stage st-stage-right">
        <span class="st-fig st-fig-air st-fig-float" style="--sz:32px;--fx:112px;--fy:96px"><img src="/theme-assets/sparkles.webp" alt="" loading="lazy"/></span>
        <span class="st-fig" style="--sz:82px;--mb:6px;--z:2"><img src="/theme-assets/deer.webp" alt="" loading="lazy"/></span>
        <span class="st-fig" style="--sz:46px;--ml:-18px;--mb:2px;--z:3"><img src="/theme-assets/gift.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-fig-bob" style="--sz:88px;--ml:-14px;--mb:4px;--z:2"><img src="/theme-assets/santa.webp" alt="" loading="lazy"/></span>
      </div>`
  }
  if (kind === 'greenhat') {
    return `
      ${buildGreenhatHorizonSvg()}
      <div class="st-stage st-stage-left">
        <span class="st-fig st-fig-air st-fig-float" style="--sz:28px;--fx:74px;--fy:98px"><img src="/theme-assets/sprout.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-glow-mint st-fig-sway" style="--sz:96px;--mb:4px;--z:2"><img src="/theme-assets/green-cap.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-fig-bob" style="--sz:72px;--ml:-14px;--mb:2px;--z:3"><img src="/theme-assets/turtle.webp" alt="" loading="lazy"/></span>
        <span class="st-fig" style="--sz:44px;--ml:-10px;--mb:4px;--z:2"><img src="/theme-assets/clover.webp" alt="" loading="lazy"/></span>
      </div>
      <div class="st-stage st-stage-right">
        <span class="st-fig st-fig-air st-fig-float" style="--sz:28px;--fx:106px;--fy:102px"><img src="/theme-assets/clover.webp" alt="" loading="lazy"/></span>
        <span class="st-fig" style="--sz:56px;--mb:4px;--z:3"><img src="/theme-assets/greentea.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-fig-bob" style="--sz:62px;--ml:-10px;--mb:2px;--z:2"><img src="/theme-assets/frog.webp" alt="" loading="lazy"/></span>
        <span class="st-fig st-fig-sway" style="--sz:102px;--ml:-18px;--mb:4px;--z:1"><img src="/theme-assets/meadow-tree.webp" alt="" loading="lazy"/></span>
      </div>`
  }
  return `
    ${buildWinterHorizonSvg()}
    <div class="st-stage st-stage-left">
      <span class="st-fig st-fig-air st-fig-float" style="--sz:28px;--fx:102px;--fy:100px"><img src="/theme-assets/snowflake.webp" alt="" loading="lazy"/></span>
      <span class="st-fig" style="--sz:102px;--mb:4px;--z:1"><img src="/theme-assets/pine.webp" alt="" loading="lazy"/></span>
      <span class="st-fig st-fig-sway" style="--sz:80px;--ml:-24px;--mb:4px;--z:2"><img src="/theme-assets/snowman.webp" alt="" loading="lazy"/></span>
      <span class="st-fig st-fig-bob" style="--sz:56px;--ml:-10px;--mb:2px;--z:3"><img src="/theme-assets/penguin.webp" alt="" loading="lazy"/></span>
    </div>
    <div class="st-stage st-stage-right">
      <span class="st-fig st-fig-air st-fig-float" style="--sz:30px;--fx:82px;--fy:96px"><img src="/theme-assets/snowflake.webp" alt="" loading="lazy"/></span>
      <span class="st-fig" style="--sz:52px;--mb:4px;--z:3"><img src="/theme-assets/cocoa.webp" alt="" loading="lazy"/></span>
      <span class="st-fig" style="--sz:68px;--ml:-10px;--mb:2px;--z:2"><img src="/theme-assets/sled.webp" alt="" loading="lazy"/></span>
      <span class="st-fig st-flip" style="--sz:96px;--ml:-20px;--mb:4px;--z:1"><img src="/theme-assets/pine.webp" alt="" loading="lazy"/></span>
    </div>`
}

function syncSceneLayer(kind) {
  const existing = document.getElementById('site-theme-scene')
  if (!kind) {
    if (existing) existing.remove()
    return
  }
  if (existing && existing.dataset.kind === kind) return
  if (existing) existing.remove()
  const layer = document.createElement('div')
  layer.id = 'site-theme-scene'
  layer.className = `st-scene-layer st-scene-${kind}`
  layer.dataset.kind = kind
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = buildBottomSceneMarkup(kind)
  document.body.appendChild(layer)
}

// ============================================================================
// 3. 首页可折叠「节日氛围横幅」+ 横幅收起后的轻量唤回按钮
// ============================================================================
let activeBannerKind = null
let mainObserver = null
let lineCursor = 0

function createHeroBanner(kind) {
  const isXmas = kind === 'christmas'
  const isGreen = kind === 'greenhat'
  const el = document.createElement('section')
  el.id = 'site-theme-banner'
  el.className = `st-hero-banner st-hero-${kind}`
  el.dataset.kind = kind
  el.setAttribute('aria-label', isXmas ? '圣诞暖夜主题横幅' : isGreen ? '原谅护眼主题横幅' : '冬日初雪主题横幅')

  const artHtml = isXmas
    ? `
      <img class="st-art-sub" src="/theme-assets/deer.webp" alt="" loading="lazy" />
      <img class="st-art-main" src="/theme-assets/xmas-tree.webp" alt="" loading="lazy" />
      <img class="st-art-sub" src="/theme-assets/santa.webp" alt="" loading="lazy" />
      <img class="st-art-mini" src="/theme-assets/gift.webp" alt="" loading="lazy" />`
    : isGreen
      ? `
      <img class="st-art-sub" src="/theme-assets/clover.webp" alt="" loading="lazy" />
      <img class="st-art-main" src="/theme-assets/green-cap.webp" alt="" loading="lazy" />
      <img class="st-art-sub" src="/theme-assets/turtle.webp" alt="" loading="lazy" />
      <img class="st-art-mini" src="/theme-assets/greentea.webp" alt="" loading="lazy" />`
      : `
      <img class="st-art-sub" src="/theme-assets/snowflake.webp" alt="" loading="lazy" />
      <img class="st-art-main" src="/theme-assets/snowman.webp" alt="" loading="lazy" />
      <img class="st-art-sub" src="/theme-assets/penguin.webp" alt="" loading="lazy" />
      <img class="st-art-mini" src="/theme-assets/cocoa.webp" alt="" loading="lazy" />`

  const title = isXmas ? '圣诞暖夜 · 彩灯已点亮' : isGreen ? '原谅护眼 · 呼伦贝尔大草原' : '冬日初雪 · 极地霜蓝'
  const pill = isXmas ? getChristmasBadgeText() : isGreen ? 'RGB(199,237,204) 眼科认证' : 'Nord 冬日限定'
  const lines = isXmas ? CHRISTMAS_LINES : isGreen ? GREENHAT_LINES : WINTER_LINES
  const sub = lines[lineCursor % lines.length]
  const btnIcon = isXmas ? '/theme-assets/sparkles.webp' : isGreen ? '/theme-assets/clover.webp' : '/theme-assets/snowflake.webp'
  const btnLabel = isXmas ? '摇一摇圣诞树' : isGreen ? '原谅一下' : '抖落一场初雪'

  el.innerHTML = `
    <div class="st-hero-art" title="点我互动一下" role="button" tabindex="0" aria-label="${btnLabel}">${artHtml}</div>
    <div class="st-hero-copy">
      <div class="st-hero-top">
        <h2 class="st-hero-title">${title}</h2>
        <span class="st-hero-pill">${pill}</span>
      </div>
      <p class="st-hero-sub">${sub}</p>
    </div>
    <div class="st-hero-actions">
      <button type="button" class="st-hero-btn" data-st-action="burst">
        <img src="${btnIcon}" alt="" />
        <span class="st-btn-lbl">${btnLabel}</span>
      </button>
      <button type="button" class="st-hero-close" data-st-action="close" title="收起横幅（可点左下角小摆件重新展开）" aria-label="收起节日横幅">×</button>
    </div>`

  const playJingle = (anchorEl) => {
    el.classList.remove('is-jingle')
    void el.offsetWidth
    el.classList.add('is-jingle')
    const r = (anchorEl || el).getBoundingClientRect()
    triggerThemeBurst(r.left + r.width / 2, r.top + r.height / 2, kind)
    lineCursor = (lineCursor + 1) % lines.length
    const subEl = el.querySelector('.st-hero-sub')
    if (subEl) subEl.textContent = lines[lineCursor]
    if (isGreen) showThemeToast(GREENHAT_TOASTS[lineCursor % GREENHAT_TOASTS.length])
  }

  el.querySelector('[data-st-action="burst"]')?.addEventListener('click', (e) => playJingle(e.currentTarget))
  el.querySelector('.st-hero-art')?.addEventListener('click', (e) => playJingle(e.currentTarget))
  el.querySelector('.st-hero-art')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playJingle(e.currentTarget) }
  })
  el.querySelector('[data-st-action="close"]')?.addEventListener('click', () => {
    setBannerHidden(kind, true)
    el.remove()
    syncCornerBuddy(activeBannerKind)
    showThemeToast('已收起节日横幅，点左下角小摆件可随时唤回')
  })

  return el
}

function mountBannerIntoWall() {
  const existing = document.getElementById('site-theme-banner')
  if (!activeBannerKind || isBannerHidden(activeBannerKind)) {
    if (existing) existing.remove()
    return
  }
  const wall = document.querySelector('#main .wall:not(.hz)')
  if (!wall) {
    if (existing) existing.remove()
    return
  }
  if (existing && existing.parentElement === wall && existing.dataset.kind === activeBannerKind) return
  if (existing) existing.remove()
  const banner = createHeroBanner(activeBannerKind)
  wall.prepend(banner)
}

function ensureMainObserver() {
  if (mainObserver) return
  const main = document.getElementById('main')
  if (!main) return
  mainObserver = new MutationObserver(() => {
    if (activeBannerKind) mountBannerIntoWall()
  })
  mainObserver.observe(main, { childList: true, subtree: false })
}

function syncCornerBuddy(kind) {
  const existing = document.getElementById('site-theme-buddy')
  if (!kind || !isBannerHidden(kind)) {
    if (existing) existing.remove()
    return
  }
  const isXmas = kind === 'christmas'
  const isGreen = kind === 'greenhat'
  const label = isXmas ? '展开圣诞横幅' : isGreen ? '展开护眼横幅' : '展开冬日横幅'
  const iconSrc = isXmas ? '/theme-assets/xmas-tree.webp' : isGreen ? '/theme-assets/green-cap.webp' : '/theme-assets/snowman.webp'

  if (existing && existing.dataset.kind === kind) return
  if (existing) existing.remove()

  const btn = document.createElement('button')
  btn.id = 'site-theme-buddy'
  btn.type = 'button'
  btn.className = 'st-buddy-btn'
  btn.dataset.kind = kind
  btn.title = `点击重新展开${isXmas ? '圣诞' : isGreen ? '原谅护眼' : '冬日'}横幅`
  btn.innerHTML = `<img src="${iconSrc}" alt="" /><span>${label}</span>`
  btn.addEventListener('click', () => {
    const r = btn.getBoundingClientRect()
    triggerThemeBurst(r.left + r.width / 2, r.top, kind)
    setBannerHidden(kind, false)
    mountBannerIntoWall()
    syncCornerBuddy(kind)
    showThemeToast(isXmas ? '圣诞暖夜横幅已展开 🎄' : isGreen ? '原谅护眼横幅已展开，请放心护眼 🍀' : '冬日初雪横幅已展开 ⛄')
  })
  document.body.appendChild(btn)
}

function syncBannerAndBuddy(kind) {
  activeBannerKind = kind || null
  if (kind) ensureMainObserver()
  mountBannerIntoWall()
  syncCornerBuddy(kind)
}

// ============================================================================
// 3. 分层粒子引擎（雪绒 + 六角霜晶 + 节日柔光散景 + 点击互动爆发粒子）
// ============================================================================
const snowState = {
  canvas: null,
  ctx: null,
  raf: 0,
  mode: null,
  lastTs: 0,
  width: 0,
  height: 0,
  dpr: 1,
  flakes: [],
  bursts: [],
  bound: false,
}

function makeFlake(w, h, mode, randomY) {
  const roll = Math.random()
  let kind = 'puff'
  if (mode === 'christmas') {
    if (roll < 0.20) kind = 'spark'
    else if (roll < 0.30) kind = 'bokeh'
    else if (roll < 0.48) kind = 'crystal'
  } else if (mode === 'greenhat') {
    if (roll < 0.38) kind = 'leaf'
    else if (roll < 0.62) kind = 'clover'
    else if (roll < 0.84) kind = 'bokeh'
  } else {
    if (roll < 0.32) kind = 'crystal'
    else if (roll < 0.42) kind = 'bokeh'
  }
  const r = kind === 'bokeh'
    ? 4.2 + Math.random() * 4.5
    : kind === 'leaf'
      ? 3.8 + Math.random() * 3.8
      : kind === 'clover'
        ? 3.2 + Math.random() * 2.6
        : kind === 'crystal'
          ? 2.8 + Math.random() * 3.2
          : kind === 'spark'
            ? 1.5 + Math.random() * 1.8
            : 1.3 + Math.random() * 2.5
  const bokehPalette = mode === 'christmas'
    ? ['255, 224, 138', '242, 118, 126', '92, 206, 148']
    : mode === 'greenhat'
      ? ['74, 214, 128', '132, 232, 158', '52, 184, 108']
      : ['136, 192, 208', '143, 188, 187', '216, 238, 252']
  return {
    x: Math.random() * w,
    y: randomY ? Math.random() * h : -14 - Math.random() * 32,
    r,
    vy: (15 + Math.random() * 26) * (kind === 'bokeh' ? 0.52 : kind === 'leaf' || kind === 'clover' ? 0.64 : 0.72 + r * 0.14),
    vx: (Math.random() - 0.35) * (mode === 'greenhat' ? 18 : 14),
    phase: Math.random() * Math.PI * 2,
    sway: mode === 'greenhat' ? 12 + Math.random() * 18 : 6 + Math.random() * 14,
    swayFreq: 0.45 + Math.random() * 0.85,
    alpha: kind === 'bokeh' ? 0.16 + Math.random() * 0.16 : kind === 'spark' ? 0.48 + Math.random() * 0.36 : 0.34 + Math.random() * 0.42,
    kind,
    tint: bokehPalette[Math.floor(Math.random() * bokehPalette.length)],
    rot: Math.random() * Math.PI,
    rotV: (Math.random() - 0.5) * (mode === 'greenhat' ? 1.25 : 0.85),
  }
}

export function triggerThemeBurst(originX, originY, mode = snowState.mode) {
  if (!snowState.mode || REDUCED_MOTION?.matches) return
  const count = 26
  const x0 = Number.isFinite(originX) ? originX : window.innerWidth / 2
  const y0 = Number.isFinite(originY) ? originY : 120
  const palette = mode === 'christmas'
    ? ['255, 214, 102', '242, 92, 104', '82, 214, 146', '255, 248, 232']
    : mode === 'greenhat'
      ? ['46, 198, 108', '96, 232, 144', '26, 152, 82', '166, 246, 186']
      : ['255, 255, 255', '136, 192, 208', '176, 224, 248', '143, 188, 187']
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8
    const speed = 90 + Math.random() * 190
    const bKind = mode === 'greenhat'
      ? (i % 3 === 0 ? 'clover' : i % 2 === 0 ? 'leaf' : 'puff')
      : (i % 3 === 0 ? 'crystal' : (mode === 'christmas' && i % 2 === 0 ? 'spark' : 'puff'))
    snowState.bursts.push({
      x: x0 + (Math.random() - 0.5) * 24,
      y: y0 + (Math.random() - 0.5) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      r: 2.6 + Math.random() * 3.8,
      rot: Math.random() * Math.PI,
      rotV: (Math.random() - 0.5) * 3.6,
      life: 1,
      decay: 0.55 + Math.random() * 0.45,
      kind: bKind,
      tint: palette[i % palette.length],
    })
  }
  if (snowState.bursts.length > 90) snowState.bursts.splice(0, snowState.bursts.length - 90)
}

function resizeSnowCanvas() {
  if (!snowState.canvas) return
  const w = window.innerWidth
  const h = window.innerHeight
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  snowState.width = w
  snowState.height = h
  snowState.dpr = dpr
  snowState.canvas.width = Math.round(w * dpr)
  snowState.canvas.height = Math.round(h * dpr)
  const targetCount = w <= 640 ? 28 : w <= 1100 ? 48 : 64
  while (snowState.flakes.length < targetCount) {
    snowState.flakes.push(makeFlake(w, h, snowState.mode, true))
  }
  if (snowState.flakes.length > targetCount) {
    snowState.flakes.length = targetCount
  }
}

function drawCrystal(ctx, x, y, r, rot) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.lineWidth = Math.max(0.85, r * 0.2)
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const ca = Math.cos(a), sa = Math.sin(a)
    ctx.moveTo(0, 0)
    ctx.lineTo(ca * r, sa * r)
    if (r >= 3.2) {
      const bx = ca * r * 0.62, by = sa * r * 0.62
      const br = r * 0.32
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.cos(a + 0.58) * br, by + Math.sin(a + 0.58) * br)
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.cos(a - 0.58) * br, by + Math.sin(a - 0.58) * br)
    }
  }
  ctx.stroke()
  ctx.restore()
}

function drawLeaf(ctx, x, y, r, rot, color, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(r * 0.95, 0, 0, r)
  ctx.quadraticCurveTo(-r * 0.95, 0, 0, -r)
  ctx.fill()
  ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.35).toFixed(3)})`
  ctx.lineWidth = 0.7
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.78)
  ctx.lineTo(0, r * 0.78)
  ctx.stroke()
  ctx.restore()
}

function drawClover(ctx, x, y, r, rot, color, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`
  const pr = r * 0.48
  const d = r * 0.44
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    ctx.beginPath()
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, pr, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawSpark(ctx, x, y, r, color, alpha) {
  ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = `rgba(${color}, ${(alpha * 0.65).toFixed(3)})`
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.moveTo(x - r * 2.4, y)
  ctx.lineTo(x + r * 2.4, y)
  ctx.moveTo(x, y - r * 2.4)
  ctx.lineTo(x, y + r * 2.4)
  ctx.stroke()
}

function stepSnow(ts) {
  snowState.raf = 0
  if (!snowState.mode || !snowState.ctx || document.hidden) return
  const dt = snowState.lastTs ? Math.min(0.05, (ts - snowState.lastTs) / 1000) : 0.016
  snowState.lastTs = ts

  const { ctx, width: w, height: h, dpr, flakes, bursts, mode } = snowState
  const isDark = document.documentElement.dataset.theme === 'dark'

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)

  const snowColor = mode === 'winter'
    ? (isDark ? '224, 240, 252' : '94, 152, 200')
    : mode === 'greenhat'
      ? (isDark ? '110, 232, 154' : '46, 162, 92')
      : (isDark ? '255, 248, 238' : '206, 148, 114')
  const sparkColor = isDark ? '255, 224, 138' : '212, 146, 40'

  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i]
    f.phase += dt * f.swayFreq
    f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt
    f.y += f.vy * dt
    f.rot += f.rotV * dt

    if (f.y > h + 18) {
      flakes[i] = makeFlake(w, h, mode, false)
      continue
    }
    if (f.x < -20) f.x = w + 14
    else if (f.x > w + 20) f.x = -14

    const a = isDark ? f.alpha : f.alpha * (f.kind === 'spark' ? 0.78 : f.kind === 'bokeh' ? 0.85 : 0.68)
    if (f.kind === 'bokeh') {
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r)
      grad.addColorStop(0, `rgba(${f.tint}, ${a.toFixed(3)})`)
      grad.addColorStop(1, `rgba(${f.tint}, 0)`)
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    } else if (f.kind === 'leaf') {
      drawLeaf(ctx, f.x, f.y, f.r, f.rot, f.tint, a * 0.9)
    } else if (f.kind === 'clover') {
      drawClover(ctx, f.x, f.y, f.r, f.rot, f.tint, a * 0.88)
    } else if (f.kind === 'spark') {
      const pulse = 0.62 + 0.38 * Math.sin(f.phase * 2.4)
      drawSpark(ctx, f.x, f.y, f.r, sparkColor, a * pulse)
    } else if (f.kind === 'crystal') {
      ctx.strokeStyle = `rgba(${snowColor}, ${(a * 0.92).toFixed(3)})`
      drawCrystal(ctx, f.x, f.y, f.r, f.rot)
    } else {
      ctx.fillStyle = `rgba(${snowColor}, ${a.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i]
    b.vy += 260 * dt
    b.vx *= Math.pow(0.96, dt * 60)
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.rot += b.rotV * dt
    b.life -= b.decay * dt
    if (b.life <= 0) {
      bursts.splice(i, 1)
      continue
    }
    const a = Math.min(1, b.life) * (isDark ? 0.95 : 0.88)
    if (b.kind === 'leaf') {
      drawLeaf(ctx, b.x, b.y, b.r * 1.25, b.rot, b.tint, a)
    } else if (b.kind === 'clover') {
      drawClover(ctx, b.x, b.y, b.r * 1.2, b.rot, b.tint, a)
    } else if (b.kind === 'crystal') {
      ctx.strokeStyle = `rgba(${b.tint}, ${a.toFixed(3)})`
      drawCrystal(ctx, b.x, b.y, b.r * 1.15, b.rot)
    } else if (b.kind === 'spark') {
      drawSpark(ctx, b.x, b.y, b.r * 0.65, b.tint, a)
    } else {
      ctx.fillStyle = `rgba(${b.tint}, ${a.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  snowState.raf = requestAnimationFrame(stepSnow)
}

function stopSnow() {
  if (snowState.raf) {
    cancelAnimationFrame(snowState.raf)
    snowState.raf = 0
  }
  snowState.mode = null
  snowState.lastTs = 0
  snowState.flakes = []
  snowState.bursts = []
  if (snowState.canvas) {
    snowState.canvas.remove()
    snowState.canvas = null
    snowState.ctx = null
  }
}

let resizeTimer = 0
function ensureSnowListeners() {
  if (snowState.bound) return
  snowState.bound = true
  window.addEventListener('resize', () => {
    if (snowState.canvas) resizeSnowCanvas()
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      if (activeTopbarKind) {
        const existing = document.querySelector('header.topbar .st-topbar-deco')
        if (existing) existing.innerHTML = buildTopbarMarkup(activeTopbarKind)
      }
    }, 180)
  }, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (!snowState.mode) return
    if (document.hidden) {
      if (snowState.raf) { cancelAnimationFrame(snowState.raf); snowState.raf = 0 }
    } else if (!snowState.raf) {
      snowState.lastTs = 0
      snowState.raf = requestAnimationFrame(stepSnow)
    }
  })
  REDUCED_MOTION?.addEventListener?.('change', () => {
    if (REDUCED_MOTION.matches && snowState.mode) stopSnow()
  })
}

function startSnow(mode) {
  if (!mode || REDUCED_MOTION?.matches) {
    stopSnow()
    return
  }
  ensureSnowListeners()
  if (snowState.mode === mode && snowState.canvas?.isConnected) {
    if (!document.hidden && !snowState.raf) {
      snowState.lastTs = 0
      snowState.raf = requestAnimationFrame(stepSnow)
    }
    return
  }
  snowState.mode = mode
  if (!snowState.canvas || !snowState.canvas.isConnected) {
    const cv = document.createElement('canvas')
    cv.id = 'site-theme-fx'
    cv.className = 'st-snow-canvas'
    cv.setAttribute('aria-hidden', 'true')
    document.body.appendChild(cv)
    snowState.canvas = cv
    snowState.ctx = cv.getContext('2d')
  }
  snowState.flakes = []
  resizeSnowCanvas()
  if (!document.hidden && !snowState.raf) {
    snowState.lastTs = 0
    snowState.raf = requestAnimationFrame(stepSnow)
  }
}

/**
 * 同步当前站点主题到 <html>、所有弹出小窗（PiP）、顶栏挂饰、节日氛围横幅、3D 互动摆件与飘雪画布。
 * 伪装模式（skin）或老板键（boss）激活时自动静默隐藏，绝不露馅。
 */
export function syncSiteTheme({ skin = '', boss = false, pips = null } = {}) {
  const root = document.documentElement
  const id = getSiteThemeId()
  const fx = getThemeFxEnabled()
  const def = getSiteThemeDef(id)
  const suppressed = Boolean(skin || boss || root.dataset.skin || root.classList.contains('bossing'))

  if (id) root.dataset.siteTheme = id
  else delete root.dataset.siteTheme

  if (fx) delete root.dataset.siteThemeFx
  else root.dataset.siteThemeFx = '0'

  if (pips) {
    for (const w of pips) {
      try {
        if (w.closed) continue
        const wr = w.document.documentElement
        if (id) wr.dataset.siteTheme = id
        else delete wr.dataset.siteTheme
        if (fx) delete wr.dataset.siteThemeFx
        else wr.dataset.siteThemeFx = '0'
      } catch { /* ignore */ }
    }
  }

  const effective = root.dataset.theme === 'dark' ? 'dark' : 'light'
  const metaColor = getThemeMetaColor(effective, id, suppressed ? 'suppressed' : '')
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = metaColor })

  syncTopbarDeco(!suppressed && fx ? def.topbarDeco : null)
  syncSceneLayer(!suppressed && fx ? def.banner : null)
  syncBannerAndBuddy(!suppressed && fx ? def.banner : null)
  if (!suppressed && fx && def.ambient) startSnow(def.ambient)
  else stopSnow()
}
