import assert from 'node:assert/strict'

export async function rouletteWindowBrowser({db,address,tickets,alice,bob}) {
  const {chromium}=await import(process.env.ROULETTE_PLAYWRIGHT||'playwright-core')
  const browser=await chromium.launch({executablePath:process.env.ROULETTE_CHROMIUM||undefined})
  const errors=[]
  const button=(scope,name)=>scope.getByRole('button',{name,exact:true})
  const modal=page=>page.getByRole('dialog',{name:'恶魔轮盘',exact:true})
  const mini=page=>page.getByRole('complementary',{name:'恶魔轮盘等待小窗'})
  let desktop,mobile
  async function login(uid,isMobile) {
    const context=await browser.newContext({viewport:isMobile?{width:390,height:844}:{width:1280,height:900},isMobile,hasTouch:isMobile,serviceWorkers:'block'})
    await context.route('**/*',r=>new URL(r.request().url()).origin===address?r.continue():r.abort())
    await context.addCookies([{name:'sid',value:tickets.get(uid).slice(4),url:address}])
    await context.addInitScript(()=>localStorage.setItem('guideDone','1'))
    const page=await context.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    page.setDefaultTimeout(15000)
    await page.goto(address+'/chat/8')
    return page
  }
  async function arena(page) {
    if(page.viewportSize().width<760) await page.locator('.cm-tools-btn:visible').first().click()
    await button(page,'恶魔轮盘').first().click()
    await modal(page).getByRole('heading',{name:'当前赌桌'}).waitFor()
    return modal(page)
  }
  async function start(page) {
    const table=await arena(page)
    await table.getByRole('checkbox').check()
    await button(table,'开桌等人应战').click()
    await button(table,'小窗等待').waitFor()
    return table
  }
  async function shrink(page) {
    await button(modal(page),'小窗等待').click()
    await mini(page).waitFor()
    assert.equal(await modal(page).count(),0)
    const box=await mini(page).boundingBox()
    assert.ok(box.x>=0&&box.x+box.width<=page.viewportSize().width+1)
  }
  async function accept(page) {
    const table=await arena(page)
    await button(table,'查看邀请').click()
    await table.getByRole('checkbox').check()
    await button(table,'接受赌局').click()
    await button(table,'认输').waitFor()
  }
  async function resign(page) {
    await button(modal(page),'认输').click()
    await button(page.getByRole('dialog',{name:'确认',exact:true}),'确定').click()
    await modal(page).getByText(/ 获胜$/).waitFor()
  }
  try {
    desktop=await login(alice,false)
    mobile=await login(bob,true)
    const before=db.prepare('SELECT count(*) AS n FROM abyss_roulette_matches WHERE host=?').get(alice).n
    await start(desktop)
    await shrink(desktop)
    await button(mini(desktop),'展开赌桌').click()
    await button(modal(desktop),'小窗等待').waitFor()
    await shrink(desktop)
    assert.equal(db.prepare('SELECT count(*) AS n FROM abyss_roulette_matches WHERE host=?').get(alice).n,before+1)
    await desktop.getByRole('link',{name:'图廊',exact:true}).first().click()
    await desktop.waitForURL('**/gallery*')
    await mini(desktop).waitFor()
    await accept(mobile)
    await button(modal(desktop),'认输').waitFor()
    await modal(desktop).getByRole('timer').waitFor()
    assert.equal(await mini(desktop).count(),0)
    assert.equal(await modal(desktop).count(),1)
    assert.ok(new URL(desktop.url()).pathname==='/gallery')
    // Exercise chained items through the real versioned browser controls.
    const match=db.prepare("SELECT id,board FROM abyss_roulette_matches WHERE host=? AND group_id=8 AND status='playing'").get(alice)
    const board=JSON.parse(match.board)
    Object.assign(board,{turn:0,hp:[3,3],hands:[['lens','double'],[]],traps:[null,null],reading:[null,null],
      distorted:[false,false],sealed:null,contract:0,doubleDamage:[false,false],skipTurns:[0,0],
      deck:[true,false,true,false,true,false]})
    db.prepare('UPDATE abyss_roulette_matches SET board=?,version=version+1 WHERE id=?').run(JSON.stringify(board),match.id)
    await button(modal(desktop),'窥镜').click()
    await button(modal(desktop),'狂咒').click()
    await modal(desktop).getByText('狂咒蓄力 · 下一发双倍伤害',{exact:true}).waitFor()
    await modal(desktop).getByText('狂咒反噬 · 待跳过 1 回合',{exact:true}).waitFor()
    await button(modal(desktop),'选对手').click()
    await modal(mobile).locator('.roulette-fighter').nth(1).getByText('生命 1 / 3 · 手牌 0',{exact:true}).waitFor()
    const extra=JSON.parse(db.prepare('SELECT board FROM abyss_roulette_matches WHERE id=?').get(match.id).board)
    Object.assign(extra,{turn:0,hp:[3,3],hands:[['swap','bet','pawn','break'],[]],deck:[true,false,true,false],
      traps:[null,{card:'ward',turns:2,preset:null}],contract:0,sealed:null,doubleDamage:[false,false],skipTurns:[0,0]})
    db.prepare('UPDATE abyss_roulette_matches SET board=?,version=version+1 WHERE id=?').run(JSON.stringify(extra),match.id)
    await modal(desktop).getByText('我的手牌：调包手套、赌命筹码、典当契约、拆咒锤',{exact:true}).waitFor()
    await button(modal(desktop),'调包手套').click()
    await button(modal(desktop),'赌命筹码 · 押空弹').click()
    await modal(desktop).getByText('公开押注 · 下一枪空弹',{exact:true}).waitFor()
    await button(modal(desktop),'拆咒锤').click()
    await button(modal(desktop),'典当契约').click()
    await button(modal(desktop),'选自己').click()
    await modal(desktop).getByText(/赌命筹码押中/).waitFor()
    await modal(mobile).getByText(/赌命筹码押中/).waitFor()
    const injured=JSON.parse(db.prepare('SELECT board FROM abyss_roulette_matches WHERE id=?').get(match.id).board)
    Object.assign(injured,{turn:0,round:1,hp:[1,3],hands:[[],[]],deck:[false]})
    db.prepare('UPDATE abyss_roulette_matches SET board=?,version=version+1 WHERE id=?').run(JSON.stringify(injured),match.id)
    await modal(desktop).getByText('咒印 0 · 空印 1',{exact:true}).waitFor()
    await button(modal(desktop),'选自己').click()
    await modal(desktop).locator('.roulette-fighter').nth(0).getByText(/生命 2 \/ 4/).waitFor()
    await modal(desktop).locator('.roulette-fighter').nth(1).getByText(/生命 4 \/ 4/).waitFor()
    await modal(mobile).getByText('第 2 轮',{exact:true}).waitFor()
    await resign(mobile)
    await button(modal(mobile),'关闭').click()
    await button(modal(desktop),'关闭').click()

    // Reverse host/guest so the floating and automatic restoration flow also runs on a phone.
    db.prepare('UPDATE chat_exile_mutes SET until_at=unixepoch() WHERE user_id IN (?,?)').run(alice,bob)
    await desktop.goto(address+'/chat/8')
    await start(mobile)
    await shrink(mobile)
    await accept(desktop)
    await button(modal(mobile),'认输').waitFor()
    assert.equal(await mini(mobile).count(),0)
    await resign(mobile)
    await button(modal(mobile),'关闭').click()
    await button(modal(desktop),'关闭').click()

    // Escape while waiting minimizes. Expiry wakes the dialog once, showing the closed table.
    await start(desktop)
    await desktop.keyboard.press('Escape')
    await mini(desktop).waitFor()
    db.prepare("UPDATE abyss_roulette_matches SET expires_at=unixepoch() WHERE host=? AND status='waiting'").run(alice)
    await modal(desktop).getByText('这张桌已关闭，本局不计战绩。',{exact:true}).waitFor()
    assert.equal(await mini(desktop).count(),0)
    await button(modal(desktop),'关闭').click()
    assert.equal(await desktop.locator('dialog.roulette-window').count(),0)
    assert.deepEqual(errors,[])
    console.log('Passed waiting-window Chromium: desktop/mobile minimize/restore, single table, SPA navigation, automatic acceptance popup, chained lens/boost and public double damage, Escape, expiry and cleanup.')
  } catch(error) {
    console.error('Waiting window browser diagnostic',await desktop?.locator('body').innerText(),await mobile?.locator('body').innerText(),errors)
    throw error
  } finally {await browser.close()}
}
