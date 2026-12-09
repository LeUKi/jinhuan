// Run against the built local service. Only synthetic users, artwork and room layouts are used.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createHash,randomUUID} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as delay} from 'node:timers/promises'

const site=fileURLToPath(new URL('../',import.meta.url)),root=mkdtempSync(join(tmpdir(),'hero-room-test-'))
mkdirSync(join(root,'data/db'),{recursive:true})
const db=new DatabaseSync(join(root,'data/db/meme-hall.sqlite'))
const migrations=file=>readFileSync(join(site,'migrations',file),'utf8')
const uid=79101,other=79102,artist=79103,credentials=new Map()
const original='aa00000000000001',foreign='aa00000000000002'
let child,origin,logs=''
function addPlayer(id) {
  const sid=randomUUID()
  credentials.set(id,'sid='+sid)
  db.prepare("INSERT INTO users(id,username,created_at,updated_at) VALUES(?,?,unixepoch()-50*86400,unixepoch())").run(id,'room-fixture-'+id)
  db.prepare('INSERT INTO sessions(id,user_id,expires_at,seen_at) VALUES(?,?,unixepoch()+600,unixepoch())').run(createHash('sha256').update(sid).digest('hex'),id)
}
function seedCard(id,holder){
  db.prepare("INSERT INTO heroes_cards(id,user_id,subject_id,set_key,edition,created_at) VALUES(?,?,?,'room-test','n',10)").run(id,holder,artist)
}
async function api(path,expected,{user=uid,method='GET',body,from=origin}={}) {
  const res=await fetch(origin+'/api/heroes/'+path,{method,headers:{origin:from,cookie:credentials.get(user)||'','content-type':'application/json'},body:body&&JSON.stringify(body)})
  const data=await res.json()
  assert.equal(res.status,expected,path+' '+JSON.stringify(data).slice(0,160))
  return data
}
const save=(path,body,expected=200,options={})=>api('room/'+path,expected,{method:'PUT',body,...options})
const base={theme:'cyber',scene:'parlor'}
const frame=(id,expected=200,extras={})=>save('display',{...base,slot:'frame',card_id:id,...extras},expected)
const pick=s=>s.placements.find(x=>x.furniture==='frame')
const furniture=(f,p,expected=200,extras={})=>save('placement',{...base,furniture:f,position:p,...extras},expected)

try {
  db.exec(readFileSync(join(site,'schema.sql'),'utf8'))
  const files=readdirSync(join(site,'migrations')).filter(f=>(f>='0180'&&f<'0190')||f>='0222').sort()
  for(const f of files.filter(f=>f<'0254'))db.exec(migrations(f))
  for(const id of [uid,other,artist])addPlayer(id)
  db.exec("INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(8,'测试',0)")
  db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(8,?,0)').run(artist)
  db.prepare("INSERT INTO draw_portrait_sets VALUES('room-test',?,8,'测试故事')").run(artist)
  for(const e of ['n','r','sr','ssr','ur','special']){
    db.prepare("INSERT INTO draw_portrait_cards VALUES('room-test',?,?,'测试画面','fixture','tap','触碰','回应','#566688')").run(e,'同一件藏画'+e)
    db.prepare("INSERT INTO draw_portrait_art VALUES('room-test',?,?)").run(e,readFileSync(join(site,'public/draw-bg/game.webp')))
  }
  seedCard(original,uid);seedCard(foreign,other)
  for(const f of files.filter(f=>f>='0254'))db.exec(migrations(f))
  db.exec(migrations('0254_hero_rooms.sql'))
  db.prepare('INSERT INTO coin52_wallets(user_id,balance,updated_at) VALUES(?,10000,0)').run(uid)
  const listener=createServer().listen(0,'127.0.0.1')
  await once(listener,'listening');const port=listener.address().port;await new Promise(done=>listener.close(done))
  origin='http://127.0.0.1:'+port
  writeFileSync(join(root,'fixture.env'),'RATE_LIMIT=off\nMAIN_ACTIVATION=off\n')
  child=spawn(process.execPath,['server/main.mjs'],{cwd:site,stdio:['ignore','pipe','pipe'],env:{...process.env,
    PORT:String(port),HOST:'127.0.0.1',MEME_ROOT:root,ENV_FILE:join(root,'fixture.env'),CLIENT_DIR:join(site,'public'),DISABLE_CRON:'1'}})
  for(const s of [child.stdout,child.stderr]) s.on('data',d=>{logs=(logs+d).slice(-4000)})
  let ready=false
  for(let i=0;i<150&&!ready;i++){ready=await fetch(origin+'/api/me').then(r=>r.status<500).catch(()=>false);if(!ready)await delay(65)}
  assert.ok(ready,'Local HTTP service did not start')
  await api('room',401,{user:0})
  const initial=await api('room',200)
  assert.deepEqual([initial.theme,initial.scene,initial.earned,initial.level],['cyber','parlor',1,1])
  assert.equal(initial.placements.length,1);assert.equal(pick(initial).position,'wall-center')
  await save('view',{theme:'pastoral',scene:'loft'},409)
  await furniture('bookcase','back-left',409)
  await furniture('armchair','wall-center',400)
  await save('placement',{...base,furniture:'armchair',position:'front-left'},403,{from:'https://other.invalid'})
  await save('display',{...base,slot:'frame',card_id:original,user_id:other},400)
  await frame(foreign,409)
  for(let i=1;i<=8;i++){
    seedCard('cc'+i.toString(16).padStart(14,'0'),other)
    if([2,3,7,8].includes(i)) {
      const progress=await api('room',200,{user:other})
      assert.deepEqual([progress.earned,progress.level],[i+1,i>=8?3:i>=3?2:1])
    }
  }
  assert.equal(pick(await frame(original)).card.id,original)
  await furniture('frame',null,409)
  await api('recycle',409,{method:'POST',body:{request_id:randomUUID(),card_ids:[original]}})
  const drawReq={request_id:randomUUID(),count:10,confirmed_cost:10000}
  await api('draw',200,{method:'POST',body:drawReq})
  await api('draw',200,{method:'POST',body:drawReq})
  const upgraded=await api('room',200)
  assert.deepEqual([upgraded.earned,upgraded.level],[11,3])
  await furniture('bookcase','back-left')
  const chair=await furniture('armchair','front-left')
  assert.ok(chair.placements.some(x=>x.position==='front-left'&&x.furniture==='armchair'))
  await furniture('lamp','front-left',409)
  await save('view',{theme:'pastoral',scene:'glasshouse'})
  await frame(original,409,{theme:'pastoral',scene:'glasshouse'})
  assert.equal((await api('room',200)).placements.length,1)
  await furniture('lamp','front-left',200,{theme:'pastoral',scene:'glasshouse'})
  await save('view',{theme:'pastoral',scene:'loft'})
  assert.equal((await api('room',200)).placements.length,1)
  await save('view',base);assert.equal(pick(await api('room',200)).card.id,original)
  assert.deepEqual((await api('room/cards',200)).cards.find(c=>c.id===original).mounted,{...base,slot:'frame'})
  assert.equal((await api('room/cards',200,{user:other})).cards.length,9)
  db.prepare('INSERT INTO draw_opt_out(user_id,at) VALUES(?,0)').run(artist)
  const hidden=pick(await api('room',200));assert.equal(hidden.framed,true);assert.equal(hidden.card,null)
  assert.equal((await api('room/cards',200)).total,0)
  await frame(original,409);await frame(null)
  db.prepare('DELETE FROM draw_opt_out WHERE user_id=?').run(artist)
  const recycled=await api('recycle',200,{method:'POST',body:{request_id:randomUUID(),card_ids:[original]}})
  assert.ok(recycled)
  await frame(original,409)
  assert.equal((await api('room',200)).earned,11)
  db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(artist)
  assert.equal((await api('room/cards',200)).total,0)
  db.prepare('UPDATE users SET disabled=0 WHERE id=?').run(artist)
  await api('room/cards?offset=-1',400)
  // A forged reward is a usable object, but can never raise the permanent furniture score.
  const action=randomUUID(),forged='bb00000000000001'
  db.prepare(`INSERT INTO heroes_actions(id,user_id,request_id,fingerprint,kind,result_ids,consumed_ids,created_at,ready)
    VALUES(?,?,?,'test','forge',?,'[]',1,1)`).run(action,uid,randomUUID(),JSON.stringify([forged]))
  db.prepare("INSERT INTO heroes_cards(id,user_id,subject_id,set_key,edition,created_at,request_id) VALUES(?,?,?,'room-test','r',20,?)").run(forged,uid,artist,'@hero:'+forged)
  db.prepare('INSERT INTO heroes_card_sources VALUES(?,?)').run(forged,action)
  assert.equal((await api('room',200)).earned,11)
  const shown=await save('display',{...base,slot:'bookcase',card_id:forged})
  assert.equal(shown.placements.find(o=>o.furniture==='bookcase').card.id,forged)
  await save('display',{...base,slot:'bookcase',card_id:null})
  const eligible=(await api('room/cards',200)).cards.find(c=>c.id!==forged)
  const raced=await Promise.all([fetch(origin+'/api/heroes/room/display',{method:'PUT',headers:{cookie:credentials.get(uid),origin,'content-type':'application/json'},
    body:JSON.stringify({...base,slot:'frame',card_id:eligible.id})}),fetch(origin+'/api/heroes/recycle',{method:'POST',headers:{cookie:credentials.get(uid),origin,'content-type':'application/json'},
    body:JSON.stringify({request_id:randomUUID(),card_ids:[eligible.id]})})])
  assert.deepEqual(raced.map(r=>r.status).sort(),[200,409])
  assert.equal(db.prepare('SELECT count(*) n FROM hero_room_displays d JOIN heroes_spent_cards s ON s.card_id=d.card_id').get().n,0)
  assert.equal((await api('room',200)).earned,11)
  db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(uid)
  const blocked=await fetch(origin+'/api/heroes/room',{headers:{cookie:credentials.get(uid)}})
  assert.ok([401,403].includes(blocked.status))
  console.log('Passed: room ownership, six independent layouts, migration/replay credits, paid draw, unlocks, wall and shelf displays, occupied slots, protected cards, privacy withdrawal, spent/forged cards, and concurrent display/recycling.')
} catch(e){console.error(logs);throw e}
finally{if(child&&child.exitCode===null){const ended=once(child,'exit');child.kill();await ended}db.close();rmSync(root,{recursive:true,force:true})}
