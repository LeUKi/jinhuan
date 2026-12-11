// Run after npm run build:server. All member identities and card instances below are local fixtures.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash,randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath,pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { D1Database } from '../server/d1.mjs'
import { testHeroEconomy } from './test-heroes-economy.mjs'

const site=fileURLToPath(new URL('../',import.meta.url)), root=mkdtempSync(join(tmpdir(),'heroes-test-'))
mkdirSync(join(root,'data/db'),{recursive:true})
const dbPath=join(root,'data/db/meme-hall.sqlite'), db=new DatabaseSync(dbPath)
const migration=file=>readFileSync(join(site,'migrations',file),'utf8')
const upgrade=migration('0252_heroes.sql'), editions=['n','r','sr','ssr','ur','special']
const rates={n:43,r:28,sr:16,ssr:8,ur:4,special:1}
const image=readFileSync(join(site,'public/draw-bg/game.webp'))
const fullImage=readFileSync(join(site,'public/draw-bg/china.webp'))
const owner=77001,other=77002,newbie=77003,subject=77004,second=77005
const oldId='abcde00000000001',normalId='abcde00000000002',otherOld='abcde00000000003'
const tokens=new Map()
let child,d1,origin,logs=''
function seedUser(id) {
  const sid=randomUUID()
  tokens.set(id,'sid='+sid)
  db.prepare('INSERT INTO users(id,username,nick,created_at,updated_at) VALUES(?,?,?,unixepoch()-?,unixepoch())')
    .run(id,'fixture-'+id,'昵称'+id,id===newbie?0:40*86400)
  db.prepare('INSERT INTO sessions(id,user_id,expires_at,seen_at) VALUES(?,?,unixepoch()+300,unixepoch())')
    .run(createHash('sha256').update(sid).digest('hex'),id)
}
function seedSet(key,uid) {
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,unixepoch())').run(uid)
  db.prepare('INSERT INTO draw_portrait_sets VALUES(?,?,8,?)').run(key,uid,'故事'+key)
  for (const e of editions) {
    db.prepare("INSERT INTO draw_portrait_cards VALUES(?,?,?,?,?,'tap','点亮','灯亮','#228855')")
      .run(key,e,'标题'+e,'故事'+e,'fixture-'+key+'-'+e)
    db.prepare('INSERT INTO draw_portrait_art VALUES(?,?,?)').run(key,e,image)
  }
}
function seedOld(id,uid,key,score,favorite) {
  db.prepare(`INSERT INTO draw_cards(id,user_id,batch_id,pack_id,theme,char_key,target_user_id,rarity,
    serial,score,stats,talents,favorite,created_at) VALUES(?,?,'old-batch','old-pack','jinhuan',?,?,'UR',31,?,'[60]','[]',?,1234)`)
    .run(id,uid,key,subject,score,favorite)
}
function oldSnapshot() {
  const tables=db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name GLOB 'draw_*' ORDER BY name").all()
  const hash=createHash('sha256')
  for (const {name} of tables) {
    hash.update(name)
    // The unmodified art is checked separately through the real HTTP response.
    if (name!=='draw_portrait_art') hash.update(JSON.stringify(db.prepare('SELECT * FROM '+name).all()))
  }
  return hash.digest('hex')
}
async function api(path,uid,expected,{method='GET',body,from=origin}={}) {
  const headers={origin:from}
  if (uid) headers.cookie=tokens.get(uid)
  if (body) headers['content-type']='application/json'
  const res=await fetch(origin+'/api/heroes/'+path,{headers,method,body:body && JSON.stringify(body)})
  assert.equal(res.status,expected,method+' '+path+' returned '+res.status)
  if (res.headers.get('content-type')==='image/webp') {
    assert.match(res.headers.get('cache-control'),/no-store/)
    return Buffer.from(await res.arrayBuffer())
  }
  return res.json()
}
const unit=1000
const summon=(uid,request_id,set_key,expected=200)=>api('draw',uid,expected,{method:'POST',body:{request_id,set_key,count:1,confirmed_cost:unit}})

try {
  db.exec(readFileSync(join(site,'schema.sql'),'utf8'))
  for(const file of readdirSync(join(site,'migrations')).filter(f=>(f>='0180' && f<'0190') || (f>='0222' && f<'0252')).sort()) db.exec(migration(file))
  for(const id of [owner,other,newbie,subject,second]) seedUser(id)
  db.exec("INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(8,'测试群',unixepoch())")
  seedSet('river',subject); seedSet('stone',second)
  seedOld(oldId,owner,'portrait:river:special',98,1)
  seedOld(normalId,owner,'user:'+subject,37,0)
  seedOld(otherOld,other,'portrait:river:ur',97,0)
  for (const [uid,id,score] of [[owner,oldId,98],[other,otherOld,97]]) {
    db.prepare('INSERT INTO draw_players(user_id,free_refill_at,best_card_id,best_score,total_draws,created_at,updated_at) VALUES(?,0,?,?,13,0,0)').run(uid,id,score)
  }
  db.exec(upgrade)
  db.exec(upgrade)
  for(const uid of [owner,other,second]) db.prepare('INSERT INTO coin52_wallets(user_id,balance,updated_at) VALUES(?,?,0)').run(uid,50*unit)
  const oldHolders=db.prepare('SELECT * FROM heroes_cards ORDER BY id').all()
  const oldWallets=db.prepare('SELECT * FROM coin52_wallets ORDER BY user_id').all()
  for(const f of readdirSync(join(site,'migrations')).filter(f=>f>='0253').sort()) db.exec(migration(f))
  const finish={motif:'rivercraft',points:[['glass',35.5,48,6],['water',27,52,10]]}
  db.prepare("INSERT INTO hero_card_finish VALUES('river','special',?,?)").run(finish.motif,JSON.stringify(finish.points))
  db.prepare("INSERT INTO hero_card_full_art VALUES('river','special',?)").run(fullImage)
  db.exec(migration('0253_heroes_economy.sql'))
  assert.deepEqual(db.prepare('SELECT * FROM heroes_cards ORDER BY id').all(),oldHolders)
  assert.deepEqual(db.prepare('SELECT * FROM coin52_wallets ORDER BY user_id').all(),oldWallets)
  assert.equal(db.prepare('SELECT count(*) n FROM heroes_actions').get().n,0)
  assert.equal(db.prepare('SELECT count(*) n FROM heroes_pity').get().n,0)
  assert.deepEqual(db.prepare('SELECT id,user_id,subject_id,edition,favorite,created_at FROM heroes_cards ORDER BY id').all().map(Object.values),
    [[oldId,owner,subject,'special',1,1234],[otherOld,other,subject,'ur',0,1234]])
  assert.deepEqual(db.prepare('SELECT best_card_id,best_score,total_draws FROM draw_players ORDER BY user_id').all().map(Object.values),[[normalId,37,13],[null,0,13]])
  assert.deepEqual(Object.values(db.prepare('SELECT serial,score,stats,batch_id FROM draw_cards WHERE id=?').get(oldId)),[31,98,'[60]','old-batch'])
  const unchanged=oldSnapshot()
  const listener=createServer().listen(0,'127.0.0.1')
  await once(listener,'listening')
  const port=listener.address().port
  await new Promise(resolve=>listener.close(resolve))
  origin='http://127.0.0.1:'+port
  writeFileSync(join(root,'fixture.env'),'RATE_LIMIT=off\nMAIN_ACTIVATION=off\n')
  child=spawn(process.execPath,['server/main.mjs'],{cwd:site,stdio:['ignore','pipe','pipe'],env:{...process.env,
    PORT:String(port),HOST:'127.0.0.1',MEME_ROOT:root,ENV_FILE:join(root,'fixture.env'),CLIENT_DIR:join(site,'public'),DISABLE_CRON:'1'}})
  for(const stream of [child.stdout,child.stderr]) stream.on('data',part=>{logs=(logs+part).slice(-4000)})
  let ready=false,waitingFor=''
  for(let i=0;i<150 && child.exitCode===null;i++) {
    if(await fetch(origin+'/api/me').then(r=>{waitingFor=String(r.status);return r.status<500}).catch(err=>{waitingFor=err.cause?.code || err.message;return false})){ready=true;break}
    await delay(60)
  }
  assert.ok(ready,'local site failed to start: '+waitingFor)
  for(const path of ['home','catalog','collection','stories','cards/'+oldId,'cards/'+oldId+'/art','cards/'+oldId+'/art?resolution=full']) {
    await api(path,null,503); await api(path,newbie,403)
  }
  const home=await api('home',owner,200)
  db.exec("INSERT INTO hero_story_cycles VALUES('fixture','Test crossover','Opening','tide',1)")
  db.prepare("INSERT INTO hero_story_cast VALUES('fixture','river',?),('fixture','stone',?)").run(subject,second)
  db.exec("INSERT INTO hero_story_scenes VALUES('fixture',1,'Station','Signal','First view','Other view','Second view')")
  const [cycle]=(await api('stories',owner,200)).cycles
  assert.deepEqual(cycle.cast,['river','stone'])
  assert.equal(cycle.scenes[0].counterpoint,'Second view')
  assert.deepEqual(home,{owned_count:1,favorite_count:1,set_count:2,edition_count:12,rates,
    economy:{unit_cost:unit,balance:50*unit,total_draws:0,pity:{sr:0,ur:0,special:0},thresholds:{sr:10,ur:20,special:50}}})
  const catalog=(await api('catalog',owner,200)).sets
  assert.deepEqual(catalog[0].editions.map(e=>e.edition),editions)
  assert.equal(catalog[0].editions.at(-1).best_card_id,oldId)
  assert.ok(catalog.flatMap(s=>s.editions).every(slot=>!('art' in slot)&&!('story' in slot)))
  const shared=(await api('cards/'+oldId,other,200)).card
  assert.deepEqual(shared.portrait.finish,finish)
  assert.deepEqual([shared.mine,shared.favorite,shared.set_key,shared.edition,shared.name],[false,false,'river','special','昵称'+subject])
  assert.ok(!Object.hasOwn(shared,'user_id') && !Object.hasOwn(shared,'subject_id'))
  assert.deepEqual(await api('cards/'+oldId+'/art',other,200),image)
  assert.deepEqual(await api('cards/'+oldId+'/art?resolution=full',other,200),fullImage)
  assert.deepEqual(await api('cards/'+otherOld+'/art?resolution=full',other,200),image)
  await api('cards/'+oldId+'/favorite',other,404,{method:'PUT',body:{on:false}})
  await api('cards/'+oldId+'/favorite',owner,200,{method:'PUT',body:{on:false}})
  assert.equal((await api('collection?favorite=1',owner,200)).total,0)
  await api('cards/'+oldId+'/favorite',owner,200,{method:'PUT',body:{on:true}})
  const filtered=await api('collection?set_key=river&edition=special&favorite=1&limit=1',owner,200)
  assert.equal(filtered.total,1);assert.equal(filtered.cards[0].id,oldId)
  assert.deepEqual(filtered.cards[0].portrait.finish,finish)
  assert.equal((await api('collection?set_key=stone&edition=special&favorite=1',owner,200)).total,0)
  await api('collection?limit=0',owner,400)
  await api('draw',owner,403,{method:'POST',from:'https://wrong.invalid',body:{request_id:randomUUID()}})
  await summon(owner,'bad','stone',400)
  await summon(owner,randomUUID(),'not-published',409)
  const key=randomUUID()
  const concurrent=await Promise.all(Array.from({length:16},()=>summon(owner,key,'stone')))
  assert.ok(concurrent.every(r=>r.card.id===concurrent[0].card.id && r.card.set_key==='stone'))
  assert.equal(concurrent.filter(r=>!r.replayed).length,1)
  assert.equal((await summon(owner,key,'stone')).replayed,true)
  await summon(owner,key,'river',409)
  assert.notEqual((await summon(other,key,'stone')).card.id,concurrent[0].card.id)
  const results=await Promise.all(Array.from({length:8},()=>summon(owner,randomUUID())))
  assert.equal(new Set(results.map(r=>r.card.id)).size,8)
  assert.equal((await api('collection?limit=2&offset=2',owner,200)).cards.length,2)
  assert.equal((await api('collection',owner,200)).total,10)

  // 在同一服务代码中固定随机输入，验证六个概率边界与全殿优先补图鉴。
  const serviceFile=join(root,'heroes.mjs')
  await build({entryPoints:[join(site,'src/services/heroes.ts')],outfile:serviceFile,platform:'node',format:'esm',bundle:true})
  const svc=await import(pathToFileURL(serviceFile).href)
  assert.deepEqual([0,.429999,.43,.709999,.71,.869999,.87,.949999,.95,.989999,.99,.999999].map(r=>svc.heroEdition(()=>r)),
    ['n','n','r','r','sr','sr','ssr','ssr','ur','ur','special','special'])
  d1=new D1Database(dbPath)
  const reserve=await svc.drawHero(d1,second,randomUUID(),12345,'stone',1,unit,()=>0)
  const missing=await svc.drawHero(d1,second,randomUUID(),12345,null,1,unit,()=>0)
  assert.deepEqual([reserve.card.set_key,missing.card.set_key],['stone','river'])
  assert.ok(['river','stone'].includes((await svc.drawHero(d1,second,randomUUID(),12345,null,1,unit,()=>0)).card.set_key))
  assert.equal(oldSnapshot(),unchanged,'hero traffic changed previous game data')
  await testHeroEconomy({db,d1,api,svc,owner,other,subject,second,seedUser})

  async function hidden() {
    assert.deepEqual((await api('stories',other,200)).cycles,[])
    await api('cards/'+oldId,owner,404); await api('cards/'+oldId+'/art',other,404)
    await api('cards/'+oldId+'/art?resolution=full',other,404)
    await api('cards/'+oldId+'/favorite',owner,404,{method:'PUT',body:{on:false}})
    assert.ok((await api('collection',owner,200)).cards.every(c=>c.set_key!=='river'))
    assert.ok((await api('catalog',owner,200)).sets.every(s=>s.set_key!=='river'))
    await summon(owner,randomUUID(),'river',409)
  }
  for (const [hide,restore] of [
    ['INSERT INTO draw_opt_out VALUES(?,0)','DELETE FROM draw_opt_out WHERE user_id=?'],
    ['INSERT INTO chat_bans(group_id,user_id,created_at) VALUES(8,?,0)','DELETE FROM chat_bans WHERE group_id=8 AND user_id=?'],
    ['DELETE FROM chat_members WHERE group_id=8 AND user_id=?','INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,0)'],
    ['UPDATE users SET disabled=1 WHERE id=?','UPDATE users SET disabled=0 WHERE id=?'],
  ]) {
    db.prepare(hide).run(subject)
    await hidden()
    db.prepare(restore).run(subject)
    assert.equal((await api('cards/'+oldId,owner,200)).card.favorite,true)
  }
  db.prepare("UPDATE draw_portrait_sets SET user_id=? WHERE set_key='river'").run(newbie)
  assert.deepEqual((await api('stories',owner,200)).cycles,[])
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,0)').run(newbie)
  await api('cards/'+oldId,owner,404)
  db.prepare("UPDATE draw_portrait_sets SET user_id=? WHERE set_key='river'").run(subject)
  db.prepare('UPDATE users SET disabled=2 WHERE id=?').run(subject)
  db.prepare('INSERT INTO account_retirements VALUES(?,?,unixepoch())').run(subject,second)
  await hidden()

  // A fictional set has no site account, uses the usual wallet and appears in both pools.
  const fiction='fiction-test', collector=77006
  seedUser(collector)
  db.prepare('INSERT INTO coin52_wallets(user_id,balance,updated_at) VALUES(?,?,0)').run(collector,12*unit)
  db.prepare('INSERT INTO draw_portrait_sets(set_key,label,character_name) VALUES(?,?,?)').run(fiction,'虚构套卡','虚构角色')
  for (const ed of editions) {
    db.prepare("INSERT INTO draw_portrait_cards VALUES(?,?,?,'测试剧情','fixture','tap','触碰','回应','#318864')")
      .run(fiction,ed,'虚构卡 '+ed)
    db.prepare('INSERT INTO draw_portrait_art VALUES(?,?,?)').run(fiction,ed,image)
  }
  const fictionalCatalog=(await api('catalog',collector,200)).sets.find(s=>s.set_key===fiction)
  assert.equal(fictionalCatalog.name,'虚构角色')
  assert.deepEqual(fictionalCatalog.editions.map(e=>e.edition),editions)
  db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(second)
  const discovery=await svc.drawHero(d1,collector,randomUUID(),12345,null,1,unit,()=>0)
  assert.equal(discovery.card.set_key,fiction)
  const request_id=randomUUID(), body={request_id,set_key:fiction,count:10,confirmed_cost:10*unit}
  const ten=await api('draw',collector,200,{method:'POST',body})
  assert.equal(ten.cards.length,10)
  assert.equal(ten.balance,unit)
  assert.ok(ten.cards.every(card=>card.name==='虚构角色' && card.set_key===fiction))
  const replay=await api('draw',collector,200,{method:'POST',body})
  assert.ok(replay.replayed)
  assert.deepEqual(replay.cards.map(c=>c.id),ten.cards.map(c=>c.id))
  assert.equal((await api('collection?set_key='+fiction,collector,200)).total,11)
  assert.equal((await api('room/cards',collector,200)).total,11)
  const owned=discovery.card.id
  assert.deepEqual(await api('cards/'+owned+'/art',collector,200),image)
  const room=await api('room/display',collector,200,{method:'PUT',body:{theme:'cyber',scene:'parlor',slot:'frame',card_id:owned}})
  assert.equal(room.placements.find(p=>p.furniture==='frame').card.id,owned)
  assert.equal((await api('materials',collector,200)).cards.length>0,true)
  assert.equal(db.prepare('SELECT count(*) n FROM heroes_cards WHERE user_id=? AND subject_id IS NULL').get(collector).n,11)
  assert.deepEqual(db.prepare('SELECT delta FROM coin52_ledger WHERE user_id=? ORDER BY id').all(collector).map(r=>r.delta),[-unit,-10*unit])
  db.prepare('UPDATE users SET disabled=0 WHERE id=?').run(second)
  console.log('Fictional set: discovery, targeted ten, receipt replay, catalog, collection, art, duplicate materials and room display passed.')

  db.prepare('DELETE FROM sessions WHERE user_id=?').run(owner)
  await api('home',owner,503)
  console.log('Passed: idempotent migration, archived card metadata, old best card, session and newbie gates, six rate boundaries, catalog, shared and private artwork, favorites, pagination, targeted and discovery summons, 16 concurrent retries, independent concurrent writes, old game immutability, five withdrawal paths, identity rebound, logout.')
} catch(e) {
  if(logs) console.error(logs)
  throw e
} finally {
  if(child && child.exitCode===null && !child.signalCode){const stopped=once(child,'exit');child.kill();await stopped}
  d1?.close();db.close()
  rmSync(root,{recursive:true,force:true})
}
