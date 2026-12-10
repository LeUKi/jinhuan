import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const now=()=>Math.floor(Date.now()/1000)

export async function testRouletteNicknames({db,fixture,qualify,api,post,address,tickets,group,duel,open,move,beatKeeper,watcher}) {
  const alice=1021,bob=1022
  const run=(sql,...args)=>db.prepare(sql).run(...args)
  const one=(sql,...args)=>db.prepare(sql).get(...args)
  const get=async(path,uid,status=200)=>(await api(path,uid,status)).body
  const send=async(path,uid,body={},status=200)=>(await post(path,uid,status,body)).body
  const state=()=>one('SELECT * FROM abyss_roulette_nicknames WHERE user_id=?',alice)
  const profile=()=>get('/api/users/abyss-fixture-'+alice,watcher)
  for(const uid of [alice,bob]) {
    fixture(uid)
    for(const gid of [1,8]) run('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(?,?,?)',gid,uid,now()-30*86400)
    qualify(uid,252)
    await send('/api/chat/groups/'+group+'/join-req',uid,{adult_content_ack:true})
  }
  await api('/api/me/profile',alice,200,{method:'PATCH',body:{nick:'52D'}})
  const lost=await duel(group,bob,alice)
  assert.deepEqual([state().wins,state().suffix,state().expires_at-state().last_result_at],[0,'输掉了唧唧',300])
  const first={...state()}
  run("UPDATE abyss_roulette_matches SET status='finished' WHERE id=?",lost.split('/').at(-1))
  assert.deepEqual({...state()},first,'replayed settlement must not refresh nickname or streak')
  run('UPDATE abyss_roulette_nicknames SET expires_at=unixepoch()+30 WHERE user_id=?',alice)
  await duel(group,bob,alice)
  assert.equal(state().expires_at,state().last_result_at+300,'repeated loss refreshes rather than extends')
  assert.deepEqual((await profile()).user.roulette_nickname,{suffix:'输掉了唧唧',expires_at:state().expires_at})
  assert.equal((await get('/api/me',alice)).user.nick,'52D')
  for(const [n,suffix] of [[1,'重振雄风'],[2,'长枪依在']]) {
    await duel(group,alice,bob,n%2===0)
    assert.deepEqual([state().wins,state().suffix],[n,suffix])
  }
  const pc=await beatKeeper(await open(group,alice,'pc'),alice)
  assert.deepEqual([state().wins,state().suffix],[3,'屹立不倒'])
  assert.equal((await get(pc,alice)).nicknames[0].suffix,'屹立不倒')
  await beatKeeper(await open(group,alice,'pc'),alice)
  assert.deepEqual([state().wins,state().suffix],[3,'屹立不倒'])
  await move(await open(group,alice,'pc'),alice,'resign')
  assert.deepEqual([state().wins,state().suffix],[0,'输掉了唧唧'])
  await beatKeeper(await open(group,alice,'pc'),alice)
  assert.deepEqual([state().wins,state().suffix],[1,'重振雄风'])
  const invitation=await open(group,alice,'pvp')
  await send(invitation+'/cancel',alice)
  assert.equal(state().wins,1)
  const abandoned=await open(group,alice,'pc')
  run('UPDATE abyss_roulette_matches SET expires_at=unixepoch() WHERE id=?',abandoned.split('/').at(-1))
  assert.equal((await get(abandoned,alice)).status,'closed')
  assert.equal(state().suffix,'重振雄风')
  await duel(group,alice,bob)
  assert.equal(state().wins,1)

  const message=(await send('/api/chat/groups/8/messages',alice,{body:'昵称恢复与自动更新验收'})).message.id
  const endpoint='/api/chat/groups/8/roulette/nicknames?messages='+message
  assert.deepEqual((await get(endpoint,watcher)).items,[{id:message,roulette_nickname:{suffix:'重振雄风',expires_at:state().expires_at}}])
  await get(endpoint,1012,403)
  await get('/api/chat/groups/8/roulette/nicknames?messages=1,-2',watcher,400)
  await get('/api/chat/groups/8/roulette/nicknames?messages='+Array(101).fill(message).join(','),watcher,400)
  const foreign=(await send('/api/chat/groups/1/messages',alice,{body:'其他群的消息'})).message.id
  assert.deepEqual((await get('/api/chat/groups/8/roulette/nicknames?messages='+foreign,watcher)).items,[])
  const old=(await send('/api/chat/groups/8/messages',bob,{body:'已超出阅读边界的消息'})).message.id
  run('UPDATE chat_messages SET created_at=1 WHERE id=?',old)
  assert.deepEqual((await get('/api/chat/groups/8/roulette/nicknames?messages='+old,watcher)).items,[])
  const ordinary=(await get('/api/chat/groups/8/messages/'+message,watcher)).message
  assert.deepEqual(ordinary.user.roulette_nickname,{suffix:'重振雄风',expires_at:state().expires_at})
  assert.equal(ordinary.user.name,'52D')
  const reply=(await send('/api/chat/groups/8/messages',bob,{body:'引用昵称状态',reply_to:message})).message.id
  assert.equal((await get('/api/chat/groups/8/messages/'+reply,watcher)).message.reply_to.roulette_nickname.suffix,'重振雄风')
  assert.deepEqual({...one('SELECT name,nick,username FROM users WHERE id=?',alice)},{name:'52D',nick:'52D',username:'abyss-fixture-'+alice})
  await api('/api/me/profile',alice,200,{method:'PATCH',body:{nick:'52D改名'}})
  assert.equal((await profile()).user.name,'52D改名')
  assert.equal((await profile()).user.roulette_nickname.suffix,'重振雄风')

  // A named anonymous character keeps the suffix, without adding any real user identifier.
  await api('/api/chat/groups/1/anon',alice,200,{method:'PUT',body:{enabled:true}})
  const faceless=(await send('/api/chat/groups/1/messages',alice,{body:'尚未选择匿名角色'})).message.id
  const facelessUser=(await get('/api/chat/groups/1/messages/'+faceless,watcher)).message.user
  assert.ok(facelessUser.anon.generic)
  assert.equal(facelessUser.roulette_nickname,undefined)
  assert.deepEqual((await get('/api/chat/groups/1/roulette/nicknames?messages='+faceless,watcher)).items,[])
  await send('/api/chat/groups/1/anon/draw',alice)
  await send('/api/chat/groups/1/anon/claim',alice,{action:'take'})
  await api('/api/chat/groups/1/anon',alice,200,{method:'PUT',body:{enabled:true}})
  const secret=(await send('/api/chat/groups/1/messages',alice,{body:'匿名昵称验收'})).message.id
  const hidden=(await get('/api/chat/groups/1/messages/'+secret,watcher)).message
  assert.ok(hidden.user.id<0)
  assert.ok(hidden.user.anon&&!hidden.user.anon.generic)
  assert.equal(hidden.user.roulette_nickname.suffix,'重振雄风')
  assert.ok(!JSON.stringify(hidden).includes('abyss-fixture-'+alice))
  assert.ok(!JSON.stringify(hidden).includes('52D'))
  assert.deepEqual(Object.keys(hidden.user.roulette_nickname).sort(),['expires_at','suffix'])
  const refreshed=(await get('/api/chat/groups/1/roulette/nicknames?messages='+secret,watcher)).items[0]
  assert.deepEqual(refreshed,{id:secret,roulette_nickname:hidden.user.roulette_nickname})

  if(process.env.ROULETTE_BROWSER==='1') {
    await nicknameBrowser({db,address,tickets,alice,bob,watcher,message,secret,alias:hidden.user.name,
      win:()=>duel(group,alice,bob),lose:()=>duel(group,bob,alice)})
    const {rouletteWindowBrowser}=await import('./test-abyss-roulette-window-browser.mjs')
    await rouletteWindowBrowser({db,address,tickets,alice,bob})
  }
  run('UPDATE abyss_roulette_nicknames SET expires_at=unixepoch() WHERE user_id=?',alice)
  assert.equal((await profile()).user.roulette_nickname,null)
  assert.equal((await get('/api/chat/groups/8/messages/'+message,watcher)).message.user.roulette_nickname,null)
  assert.equal((await get(endpoint,watcher)).items[0].roulette_nickname,null)
  assert.deepEqual({...one('SELECT name,nick FROM users WHERE id=?',alice)},{name:'52D改名',nick:'52D改名'})
  testNicknameClock(db,group,alice,bob)
  console.log('Passed roulette nicknames: PvP/keeper results, single settlement, loss refresh, recovery, capped consecutive wins, interruption, original-name edits, expiry, and anonymous/history access boundaries.')
}

function testNicknameClock(db,group,alice,bob) {
  let clock=now()+86400
  const state=()=>db.prepare('SELECT * FROM abyss_roulette_nicknames WHERE user_id=?').get(alice)
  db.exec('SAVEPOINT nickname_clock')
  db.function('unixepoch',()=>BigInt(clock))
  const open=()=>{
    db.prepare('UPDATE abyss_chat SET day=(unixepoch()+28800)/86400 WHERE day<(unixepoch()+28800)/86400').run()
    const id=randomUUID().replaceAll('-','')
    db.prepare(`INSERT INTO abyss_roulette_matches(id,group_id,day,mode,status,host,guest,host_name,guest_name,expires_at)
      VALUES(?,?,(unixepoch()+28800)/86400,'pvp','waiting',?,?,'alice','bob',unixepoch()+600)`).run(id,group,alice,bob)
    db.prepare("UPDATE abyss_roulette_matches SET status='playing' WHERE id=?").run(id)
    return id
  }
  const win=()=>{
    const id=open()
    db.prepare("UPDATE abyss_roulette_matches SET status='finished',winner=0,finished_at=unixepoch() WHERE id=?").run(id)
  }
  try {
    db.prepare('DELETE FROM abyss_roulette_nicknames WHERE user_id=?').run(alice)
    win()
    const first=clock
    assert.equal(state().suffix,'重振雄风')
    clock=first+299
    assert.equal(db.prepare('SELECT count(*) AS n FROM abyss_roulette_nicknames WHERE user_id=? AND expires_at>unixepoch()').get(alice).n,1)
    clock=first+300
    assert.equal(db.prepare('SELECT count(*) AS n FROM abyss_roulette_nicknames WHERE user_id=? AND expires_at>unixepoch()').get(alice).n,0)
    clock=first+7199
    win()
    assert.equal(state().suffix,'长枪依在','expiry of display does not itself lose the consecutive wins')
    clock+=7200
    win()
    assert.equal(state().suffix,'重振雄风','exactly two hours starts a new run')
    const midnight=Math.floor((clock+28800)/86400+2)*86400-28800
    clock=midnight-2
    win()
    const before={...state()}
    clock=midnight
    db.prepare('UPDATE abyss_chat SET day=(unixepoch()+28800)/86400').run()
    assert.deepEqual({...state()},before,'daily cleanup preserves a live five-minute nickname')
    clock++
    win()
    assert.equal(state().suffix,'长枪依在')
    const pending=open()
    db.prepare('DELETE FROM abyss_roulette_matches WHERE id=?').run(pending)
    assert.equal(state().wins,0,'deleting an unfinished old-day game breaks the streak')
    assert.equal(state().suffix,'长枪依在','abandonment preserves the previous display until expiry')
  } finally {
    db.exec('ROLLBACK TO nickname_clock; RELEASE nickname_clock')
    db.function('unixepoch',()=>BigInt(now()))
  }
}

async function nicknameBrowser({db,address,tickets,alice,watcher,message,secret,alias,win,lose}) {
  db.prepare('UPDATE chat_members SET last_read=(SELECT max(id) FROM chat_messages WHERE group_id=chat_members.group_id) WHERE user_id=? AND group_id IN (1,8)').run(watcher)
  const {chromium}=await import(process.env.ROULETTE_PLAYWRIGHT||'playwright-core')
  const browser=await chromium.launch({executablePath:process.env.ROULETTE_CHROMIUM||undefined})
  const errors=[]
  let page
  const text=(locator,value)=>locator.filter({hasText:new RegExp('^'+value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}).waitFor()
  try {
    const context=await browser.newContext({serviceWorkers:'block'})
    await context.route('**/*',route=>new URL(route.request().url()).origin===address?route.continue():route.abort())
    await context.addCookies([{name:'sid',value:tickets.get(watcher).slice(4),url:address}])
    await context.addInitScript(()=>localStorage.setItem('guideDone','1'))
    page=await context.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(25000)
    await page.goto(address+'/chat/8')
    const name=page.locator(`.cm-name[data-roulette-message="${message}"]`).first()
    await text(name,'52D改名(重振雄风)')
    await win()
    await text(name,'52D改名(长枪依在)')
    // Shorten only the fixture's expiry, then observe a real loaded page restore itself.
    db.prepare('UPDATE abyss_roulette_nicknames SET expires_at=unixepoch()+4 WHERE user_id=?').run(alice)
    await page.reload()
    await text(name,'52D改名(长枪依在)')
    await text(name,'52D改名')
    await lose()
    await text(name,'52D改名(输掉了唧唧)')
    await page.setViewportSize({width:390,height:844})
    await page.goto(address+'/chat/1')
    const anonymous=page.locator(`.cm-name[data-roulette-message="${secret}"]`).first()
    await text(anonymous,alias+'(输掉了唧唧)')
    assert.equal(await anonymous.getAttribute('data-roulette-group'),'1')
    assert.deepEqual(errors,[])
    console.log('Passed nickname Chromium: existing chat updates after results, automatic restoration without reload, new loss, mobile anonymous character and no page errors.')
  } catch(error) {
    console.error('Nickname browser diagnostic',page?.url(),await page?.locator('body').innerText(),await page?.locator('.cm-name').evaluateAll(els=>els.map(el=>({text:el.textContent,mid:el.dataset.rouletteMessage}))),errors)
    throw error
  } finally {await browser.close()}
}
