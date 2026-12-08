// 先运行 npm run build:server。GitHub 数据及登录会话都来自本地 fixture。
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { setImmediate } from 'node:timers/promises'
import test from 'node:test'
import app from '../server/dist/app.mjs'
import { D1Database } from '../server/d1.mjs'
import { createSkinStatusAlerts } from '../public/skin-status-alerts.js'
import { initializeChatRealtimeTestDb } from './chat-realtime-test-db.mjs'

const issue = (number, title, extra) => ({
  number, title: '[装扮自动化] ' + title, state: 'open', created_at: '2025-11-10T08:00:00Z',
  updated_at: '2026-02-10T08:00:00Z', user: { login: 'github-actions[bot]' }, ...extra,
})
const feed = (data, storage = null) => createSkinStatusAlerts({ storage, cacheMs: 0, fetcher: async () => Response.json(data) })

test('编辑不会重报同一 Issue，旧浏览器的回执仅在账号写入成功后清理', async () => {
  const data = [
    issue(21,'检查异常 #7',{ body: '运行编号：98765' }), issue(22,'检查异常 #98766',{ body: '运行编号：98766' }),
    issue(23,'合并等待 #8'), issue(24,'上线等待 #9'), issue(25,'检查异常 #10'),
    issue(26,'检查异常 #11',{ state: 'closed' }), issue(27,'检查异常 #12',{ user: {login:'someone'} }),
  ]
  const store = new Map([['skinAutomationSeen',JSON.stringify(['21:old','21:older'])]])
  const alerts = feed(data, {getItem:key=>store.get(key),removeItem:key=>store.delete(key)})
  const rows = await alerts.list()
  assert.deepEqual(rows.map(row=>row.val), ['PR #7 检查异常（运行 #98765）','工作流运行 #98766 检查异常','PR #8 等待合并','PR #9 等待网站上线确认','检查异常（告警 Issue #25）'])
  const before = alerts.withReads(rows,{},async () => {throw Error('offline')})
  assert.deepEqual(before.map(row=>row.unread),[false,true,true,true,true])
  await setImmediate()
  assert.ok(store.has('skinAutomationSeen'))
  const saved = []
  alerts.withReads(rows,{},async ids=>saved.push(...ids))
  await setImmediate()
  assert.deepEqual(saved,[21])
  assert.equal(store.has('skinAutomationSeen'),false)
  data[0].updated_at = '2026-06-01T09:00:00Z'
  const otherDevice = feed(data)
  const after = otherDevice.withReads(await otherDevice.list(),{skin_alert_reads:saved})
  assert.equal(after[0].unread,false)
  assert.equal(after[0].at,before[0].at)
})

test('站长的两台设备共享单条和全部已读，普通用户及关闭系统提醒的列表不读取回执', async t => {
  const DB = new D1Database(':memory:')
  t.after(()=>DB.close())
  const db = DB.sqlite
  initializeChatRealtimeTestDb(db)
  const env = { DB, ADMIN_USER_IDS: '77001', RATE_LIMIT: 'off' }
  for (const [id,username] of [[77001,'owner'],[77002,'member']]) {
    db.prepare("INSERT INTO users(id,username,kind,created_at,updated_at) VALUES(?,?,'user',1,1)").run(id,username)
  }
  for (const [sid,id] of [['desktop',77001],['phone',77001],['visitor',77002]]) {
    db.prepare('INSERT INTO sessions(id,user_id,expires_at) VALUES(?,?,unixepoch()+600)').run(createHash('sha256').update(sid).digest('hex'),id)
  }
  // 保留发布公告的真实触发器，将公告同步到默认群。
  db.exec("INSERT OR IGNORE INTO users(id,username,kind,created_at,updated_at) VALUES(999999999,'jinhuan_ai','bot',1,1); INSERT INTO chat_groups(id,name,is_default,created_at) VALUES(1,'fixture',1,1)")
  const insert = db.prepare("INSERT INTO site_release_notices(release_key,worker_version,title,body,created_at) VALUES(?,'v1','发布','更新',unixepoch()-1)")
  for (let id=0;id<60;id++) insert.run('test-'+id)
  const api = async (sid, path, body, status = 200) => {
    const url = 'http://localhost' + path
    const request = new Request(url, { method:body ? 'POST' : 'GET', headers:{cookie:'sid='+sid,origin:'http://localhost','content-type':'application/json'}, body:body && JSON.stringify(body) })
    const response = await app.fetch(request,env,{waitUntil(){}})
    assert.equal(response.status,status)
    return response.json()
  }
  const read = ids => ({item:{kind:'skin_alert',ids}})
  const inbox = '/api/notifs?system=1'
  const normal = await api('visitor',inbox)
  assert.equal(normal.skin_alert_reads,undefined)
  assert.equal(normal.items.filter(n=>n.kind==='release').length,60)
  await api('visitor','/api/notifs/read',read([31]),403)
  await api('desktop','/api/notifs/read',read([0]),400)
  await api('desktop','/api/notifs/read',read([31,31]))
  await api('desktop','/api/notifs/read',read([31]))
  assert.deepEqual((await api('phone',inbox)).skin_alert_reads,[31])
  // 60 条较新的站内通知挤走较早的装扮告警，全部已读仍须覆盖后者。
  const before = await api('desktop',inbox)
  assert.equal(before.items.length,60)
  const data = [issue(32,'合并等待 #4')]
  const alerts = feed(data)
  assert.equal(alerts.withReads(await alerts.list(),before)[0].unread,true)
  await api('desktop','/api/notifs/read',{})
  const after = await api('phone',inbox)
  data.push(issue(33,'上线等待 #4',{created_at:new Date((after.read_at+1)*1000).toISOString()}))
  assert.deepEqual(alerts.withReads(await alerts.list(),after).map(n=>n.unread),[false,true])
  db.prepare("UPDATE users SET notif_prefs=? WHERE id=77001").run('{"release":false}')
  assert.equal((await api('phone',inbox+'&prefcheck=1')).skin_alert_reads,undefined)
})
