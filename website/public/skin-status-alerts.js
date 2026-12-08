const repo = 'https://github.com/kourou25/meme-hall-skins'
const endpoint = 'https://api.github.com/repos/kourou25/meme-hall-skins/issues?state=open&per_page=100&sort=updated&direction=desc'
const legacyKey = 'skinAutomationSeen'

function alertFromIssue(issue) {
  if (issue.pull_request || issue.state === 'closed' || issue.user?.login !== 'github-actions[bot]') return null
  const match = /^\[装扮自动化\] (检查异常|合并等待|上线等待) #(\d+)$/.exec(issue.title)
  const at = Math.floor(Date.parse(issue.created_at) / 1000)
  if (!match || !Number.isSafeInteger(issue.number) || issue.number <= 0 || !Number.isFinite(at)) return null
  const [, kind, target] = match
  let val
  if (kind === '检查异常') {
    const run = /^运行编号[：:]\s*(\d+)\s*$/m.exec(issue.body || '')?.[1]
    // 有关联 PR 时标题为 PR 编号，否则标题为工作流运行编号。
    val = run === target ? `工作流运行 #${run} 检查异常` : run ? `PR #${target} 检查异常（运行 #${run}）` : `检查异常（告警 Issue #${issue.number}）`
  } else {
    val = `PR #${target} ${kind === '合并等待' ? '等待合并' : '等待网站上线确认'}`
  }
  return { kind: 'skin_alert', meme_id: issue.number, user_id: 0, gid: -3, val, at, url: `${repo}/issues/${issue.number}` }
}

// 由站长的通知栏调用。GitHub 只接收公开仓库查询，已读状态由本站按账号保存。
export function createSkinStatusAlerts({ fetcher = (...args) => fetch(...args), storage, now = () => Date.now(), cacheMs = 300000, timeoutMs = 3000 } = {}) {
  if (storage === undefined) try { storage = globalThis.localStorage } catch { storage = null }
  let cached = null, last = 0, pending, migration

  function withReads(rows, { read_at = 0, skin_alert_reads = [] }, save) {
    const seen = new Set(skin_alert_reads)
    try {
      const old = storage?.getItem(legacyKey)
      if (old) {
        const ids = new Set()
        const entries = JSON.parse(old)
        for (const value of Array.isArray(entries) ? entries.slice(-100) : []) {
          const id = Number(/^(\d+):/.exec(value)?.[1])
          if (Number.isSafeInteger(id) && id > 0 && !seen.has(id)) ids.add(id)
        }
        for (const id of ids) seen.add(id)
        // 旧客户端最多存 100 项。在服务器确认前保留旧数据，下次刷新可重试。
        if (!migration) migration = Promise.resolve(ids.size ? save([...ids]) : undefined)
          .then(() => { if (storage.getItem(legacyKey) === old) storage.removeItem(legacyKey) })
          .catch(() => {}).finally(() => { migration = null })
      }
    } catch { /* 浏览器可以禁用存储。 */ }
    return rows.map(row => ({ ...row, unread: row.at > read_at && !seen.has(row.meme_id) }))
  }

  async function list() {
    if (cached && now() - last < cacheMs) return cached
    if (pending) return pending
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeoutMs)
    pending = (async () => {
      try {
        const response = await fetcher(endpoint, { headers: { Accept: 'application/vnd.github+json' }, signal: controller.signal, credentials: 'omit' })
        if (!response.ok) return []
        const data = await response.json()
        return Array.isArray(data) ? data.map(alertFromIssue).filter(Boolean).slice(0, 20) : []
      } catch { return [] }
    })()
    try {
      cached = await pending
      last = now()
      return cached
    } finally { clearTimeout(timer); pending = null }
  }
  return { list, withReads }
}
