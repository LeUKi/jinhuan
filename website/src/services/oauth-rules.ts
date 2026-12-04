// OAuth 规则：纯函数，不依赖数据库和运行时，便于单元测试（tests/unit/oauth-rules.test.mjs）。
export const SCOPES = ['openid', 'profile', 'email'] as const
export type Scope = typeof SCOPES[number]
export const SCOPE_LABELS: Record<Scope, string> = {
  openid: '确认你的尽欢账号身份（应用专属的匿名编号，不含站内用户 ID）',
  profile: '读取你的昵称和头像',
  email: '读取你的邮箱地址',
}
export const CODE_TTL = 120
export const REQUEST_TTL = 600
export const ACCESS_TTL = 3600
export const REFRESH_TTL = 30 * 86400
export const ID_TOKEN_TTL = 3600
export const MAX_REDIRECT_URIS = 5

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
// 回调地址：必须是绝对 URL，https（本机 localhost / 127.0.0.1 / [::1] 可以用 http），不能带 # 片段和账号密码
export function redirectUriProblem(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw || raw.length > 300) return '回调地址长度应在 1–300 个字符'
  if (/[\s\u0000-\u001f\u007f]/.test(raw)) return '回调地址不能包含空白或控制字符'
  let u: URL
  try { u = new URL(raw) } catch { return '回调地址不是合法的网址' }
  if (u.hash || raw.includes('#')) return '回调地址不能带 # 片段'
  if (u.username || u.password) return '回调地址不能带账号密码'
  if (u.protocol === 'https:') return null
  if (u.protocol === 'http:' && LOCAL_HOSTS.has(u.hostname)) return null
  return '回调地址只能是 https（本机调试可用 http://localhost）'
}
export function httpsUrlProblem(raw: unknown, label: string, optional = false): string | null {
  if ((raw === undefined || raw === null || raw === '') && optional) return null
  if (typeof raw !== 'string' || raw.length > 300) return label + '长度不能超过 300 个字符'
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' || u.username || u.password) return label + '必须是 https 网址'
  } catch { return label + '不是合法的网址' }
  return null
}

export type ClientInput = { name: string; icon_url: string | null; homepage: string; description: string; redirect_uris: string[]; client_type: 'confidential' | 'public' }
export function clientInput(body: Record<string, unknown>, partial = false): ClientInput | string {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name || [...name].length > 40) return '应用名称应为 1–40 个字'
  const homepage = typeof body.homepage === 'string' ? body.homepage.trim() : ''
  const hp = httpsUrlProblem(homepage, '主页')
  if (hp) return hp
  const icon = typeof body.icon_url === 'string' ? body.icon_url.trim() : ''
  const ip = httpsUrlProblem(icon, '图标地址', true)
  if (ip) return ip
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if ([...description].length > 200) return '应用简介不能超过 200 个字'
  const list = Array.isArray(body.redirect_uris) ? body.redirect_uris : typeof body.redirect_uris === 'string' ? body.redirect_uris.split(/\r?\n/) : []
  const redirect_uris = [...new Set(list.map((x) => (typeof x === 'string' ? x.trim() : x)).filter((x) => x !== ''))] as unknown[]
  if (!redirect_uris.length) return '至少填写一个回调地址'
  if (redirect_uris.length > MAX_REDIRECT_URIS) return `回调地址最多 ${MAX_REDIRECT_URIS} 个`
  for (const uri of redirect_uris) { const p = redirectUriProblem(uri); if (p) return p + '：' + String(uri).slice(0, 80) }
  const type = partial && body.client_type === undefined ? 'confidential' : body.client_type
  if (type !== 'confidential' && type !== 'public') return '应用类型只能是 confidential（有服务端）或 public（纯前端 / 移动端）'
  return { name, icon_url: icon || null, homepage, description, redirect_uris: redirect_uris as string[], client_type: type }
}

// 申请的权限：openid / profile 总是可用；email 需要站长打开总开关且批准了这个应用，否则悄悄去掉（令牌响应里的 scope 会如实返回）
export function grantScope(requested: unknown, emailAllowed: boolean): { scope: string } | { error: string } {
  const raw = typeof requested === 'string' ? requested.trim() : ''
  if (!raw) return { error: '缺少 scope' }
  if (raw.length > 200) return { error: 'scope 太长' }
  const parts = [...new Set(raw.split(/ +/))]
  const unknown = parts.filter((s) => !(SCOPES as readonly string[]).includes(s))
  if (unknown.length) return { error: '不支持的权限：' + unknown.join(' ').slice(0, 60) }
  const kept = SCOPES.filter((s) => parts.includes(s) && (s !== 'email' || emailAllowed))
  if (!kept.length) return { error: '没有可授予的权限' }
  return { scope: kept.join(' ') }
}
export const scopeList = (scope: string) => scope.split(' ').filter(Boolean) as Scope[]
export const scopeCovers = (granted: string, wanted: string) => { const g = new Set(scopeList(granted)); return scopeList(wanted).every((s) => g.has(s)) }
export const mergeScopes = (a: string, b: string) => SCOPES.filter((s) => scopeList(a).includes(s) || scopeList(b).includes(s)).join(' ')

// PKCE：code_verifier 43–128 位不保留字符；challenge 是 43 位 base64url
export const validVerifier = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9\-._~]{43,128}$/.test(v)
export const validChallenge = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v)
export const validState = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.length <= 500 && !/[\u0000-\u001f\u007f]/.test(v))
export const validNonce = validState

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
// 头像：站内相对路径换成绝对地址，只接受 http(s)
export function absolutePicture(avatar: unknown, issuer: string): string | undefined {
  if (typeof avatar !== 'string' || !avatar) return undefined
  try { const u = new URL(avatar, issuer); return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : undefined } catch { return undefined }
}
export const displayName = (u: { nick?: string | null; name?: string | null; username: string }) => (u.nick || u.name || u.username || '').slice(0, 60)

// ---------- 应用的使用条件（2026-12-03） ----------
// 申请 / 修改应用时设置，站长可改。授权、换令牌、刷新、读用户信息时都实时检查：退群、被禁言等立即生效。
export type AdminRule = 'none' | 'site' | 'site_or_group'
export type AccessRules = { groups: number[]; admin: AdminRule; min_days: number; min_trust: number; block_silenced: boolean }
export const NO_RULES: AccessRules = { groups: [], admin: 'none', min_days: 0, min_trust: 0, block_silenced: false }
export const MAX_ACCESS_GROUPS = 10
const ADMIN_RANK: Record<AdminRule, number> = { none: 0, site_or_group: 1, site: 2 }

export function accessInput(raw: unknown): AccessRules | string {
  if (raw === undefined || raw === null) return { ...NO_RULES }
  if (typeof raw !== 'object' || Array.isArray(raw)) return '使用条件格式不对'
  const r = raw as Record<string, unknown>
  const list = Array.isArray(r.groups) ? r.groups : typeof r.groups === 'string' ? r.groups.split(/[\s,，]+/).filter(Boolean) : r.groups === undefined ? [] : null
  if (!list) return '群聊列表格式不对'
  const groups = [...new Set(list.map((x) => Number(x)))]
  if (groups.some((g) => !Number.isSafeInteger(g) || g <= 0)) return '群聊编号必须是正整数'
  if (groups.length > MAX_ACCESS_GROUPS) return `最多指定 ${MAX_ACCESS_GROUPS} 个群聊`
  const admin = r.admin === undefined ? 'none' : r.admin
  if (admin !== 'none' && admin !== 'site' && admin !== 'site_or_group') return '管理员条件只能是 none、site 或 site_or_group'
  const min_days = r.min_days === undefined || r.min_days === '' ? 0 : Number(r.min_days)
  if (!Number.isInteger(min_days) || min_days < 0 || min_days > 3650) return '注册天数应为 0–3650 的整数'
  const min_trust = r.min_trust === undefined || r.min_trust === '' ? 0 : Number(r.min_trust)
  if (!Number.isInteger(min_trust) || min_trust < 0 || min_trust > 4) return '信任等级应为 0–4 的整数'
  return { groups: groups.sort((a, b) => a - b), admin, min_days, min_trust, block_silenced: !!r.block_silenced }
}

// 新条件比旧条件宽松（任何一项放开）时，已启用的应用要重新审核；只收紧不用
export function rulesLooser(old: AccessRules, next: AccessRules) {
  const groupsLooser = old.groups.length > 0 && (next.groups.length === 0 || next.groups.some((g) => !old.groups.includes(g)))
  return groupsLooser || ADMIN_RANK[next.admin] < ADMIN_RANK[old.admin] || next.min_days < old.min_days || next.min_trust < old.min_trust || (old.block_silenced && !next.block_silenced)
}

// 判断所需的事实：只查与这条规则相关的群
export type AccessFacts = { siteAdmin: boolean; groupAdminRole: boolean; memberOf: number[]; createdGroups: number[]; accountDays: number; trust: number; silenced: boolean }
export type AccessDenial = { code: 'groups' | 'admin' | 'min_days' | 'min_trust' | 'silenced'; message: string }
// 群管理员：role=gadmin 且是所选群的成员，或者所选群的创建者；没选群时任何 gadmin 都算
export function evaluateAccess(rules: AccessRules, f: AccessFacts): AccessDenial | null {
  const inGroup = !rules.groups.length || rules.groups.some((g) => f.memberOf.includes(g))
  // 不在指定群里：不说是哪个群，也不提示还差什么
  if (!inGroup) return { code: 'groups', message: '这个应用只对指定群聊的成员开放。' }
  if (rules.admin !== 'none' && !f.siteAdmin) {
    const groupAdmin = rules.admin === 'site_or_group' && (rules.groups.length
      ? rules.groups.some((g) => f.createdGroups.includes(g) || (f.groupAdminRole && f.memberOf.includes(g)))
      : f.groupAdminRole || f.createdGroups.length > 0)
    if (!groupAdmin) return { code: 'admin', message: rules.admin === 'site' ? '这个应用只对尽欢管理员开放。' : '这个应用只对管理员和群管理员开放。' }
  }
  if (f.accountDays < rules.min_days) return { code: 'min_days', message: `账号注册满 ${rules.min_days} 天后才能使用这个应用（还差 ${Math.max(1, Math.ceil(rules.min_days - f.accountDays))} 天）。` }
  if (f.trust < rules.min_trust) return { code: 'min_trust', message: `信任等级达到 ${rules.min_trust} 级才能使用这个应用。` }
  if (rules.block_silenced && f.silenced) return { code: 'silenced', message: '账号处于禁言状态，暂时不能使用这个应用。' }
  return null
}
