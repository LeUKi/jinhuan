import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url)),tmp=mkdtempSync(join(tmpdir(),'hero-multiset-'))
const file=join(tmp,'test.sqlite'),db=new DatabaseSync(file),manifest=join(tmp,'manifest.json')
const key='0257_hero_multiple_sets.sql', editions=['n','r','sr','ssr','ur','special']
function pack(set,user_id,group_id,motif,palette) {
  const dir=join(tmp,'draw-portraits',set);mkdirSync(dir,{recursive:true})
  const names=['parlor','armchair','bookcase','fern','lamp','loft']
  const cards=editions.map((edition,i)=>{
    copyFileSync(join(root,'public/hero-art/room',palette,names[i]+'.webp'),join(dir,edition+'.webp'))
    return {edition,title:set+i,story:'Synthetic edition '+i,art:'/draw-portraits/'+set+'/'+edition+'.webp',
      interaction:{kind:'tap',label:'Tap',result:'Glow',color:'#145511'},finish:{motif,points:i<3?[]:[['glass',17,62,9]]}}
  })
  return {key:set,user_id,group_id,label:'Set '+set,cards}
}
function importSets(sets,ok,...flags) {
  writeFileSync(manifest,JSON.stringify({version:1,sets}))
  const p=spawnSync(process.execPath,[join(root,'scripts/import-draw-portraits.mjs'),'--db',file,'--manifest',manifest,'--assets',tmp,...flags],{encoding:'utf8'})
  if(!ok) {assert.notEqual(p.status,0);return}
  assert.equal(p.status,0,p.stderr)
  return JSON.parse(p.stdout.trim()).changed_rows
}
function originalPack() {
  const art=db.prepare("SELECT edition,webp FROM draw_portrait_art WHERE set_key='old' ORDER BY edition").all()
  return JSON.stringify([
    ...['draw_portrait_sets','draw_portrait_cards','hero_card_finish'].map(t=>db.prepare("SELECT * FROM "+t+" WHERE set_key='old' ORDER BY rowid").all()),
    art.map(a=>[a.edition,createHash('sha256').update(a.webp).digest('hex')]),
  ])
}
const progress=()=>JSON.stringify(['heroes_cards','heroes_actions','heroes_pity','heroes_spent_cards','hero_rooms','hero_room_displays',
  'hero_room_acquisitions','hero_story_cycles','hero_story_cast','coin52_wallets','coin52_ledger'].map(t=>db.prepare('SELECT * FROM '+t).all()))
try {
  db.exec(readFileSync(join(root,'schema.sql'),'utf8'))
  for(const f of readdirSync(join(root,'migrations')).filter(f=>f>='0180'&&f<'0190'||f>='0222'&&f<'0257').sort()) {
    db.exec(readFileSync(join(root,'migrations',f),'utf8'))
    db.prepare('INSERT OR IGNORE INTO d1_migrations(name) VALUES(?)').run(f)
  }
  db.exec('PRAGMA foreign_keys=ON')
  for(const id of [101,102,103]) db.prepare('INSERT INTO users(id,username,created_at,updated_at) VALUES(?,?,0,0)').run(id,'fiction'+id)
  for(const gid of [1,8]) {
    db.prepare('INSERT OR IGNORE INTO chat_groups(id,name,created_at) VALUES(?,?,0)').run(gid,'Test'+gid)
    db.prepare('INSERT INTO chat_members(group_id,user_id,joined_at) VALUES(?,102,0)').run(gid)
  }
  const old=pack('old',101,1,'rivercraft','cyber'),one=pack('wind-test',102,1,'windline','cyber'),two=pack('lake-test',102,8,'lakeseal','pastoral')
  assert.equal(importSets([old],true),19)
  db.prepare("INSERT INTO heroes_cards(id,user_id,subject_id,set_key,edition,favorite,created_at) VALUES('abcdef0000000001',103,101,'old','sr',1,1)").run()
  db.exec("INSERT INTO hero_rooms(user_id) VALUES(103); INSERT INTO hero_room_displays(user_id,scene,slot,card_id) VALUES(103,'parlor','frame','abcdef0000000001')")
  db.exec("INSERT INTO coin52_wallets(user_id,balance,updated_at) VALUES(103,72,0); INSERT INTO heroes_pity VALUES(103,7,3,5,5)")
  db.exec("INSERT INTO hero_story_cycles VALUES('original','Title','Lead','motif',1); INSERT INTO hero_story_cast VALUES('original','old',101)")
  const original=originalPack(),held=progress()
  assert.throws(()=>db.exec("INSERT INTO draw_portrait_sets VALUES('old-duplicate',101,8,'Old duplicate')"),/UNIQUE/)
  db.exec('CREATE TABLE test_extension(source TEXT REFERENCES draw_portrait_sets(set_key))')
  importSets([one,two],false,'--apply-migration')
  assert.equal(db.prepare('SELECT 1 FROM d1_migrations WHERE name=?').get(key),undefined)
  assert.equal(originalPack(),original);assert.equal(progress(),held)
  db.exec('DROP TABLE test_extension')
  assert.equal(importSets([one,two],true,'--apply-migration','--dry-run'),38)
  assert.equal(db.prepare('SELECT 1 FROM d1_migrations WHERE name=?').get(key),undefined)
  assert.equal(originalPack(),original);assert.equal(progress(),held)
  assert.equal(importSets([one,two],true,'--apply-migration'),38)
  assert.equal(importSets([two,one],true,'--apply-migration'),0)
  assert.equal(db.prepare('SELECT count(*) n FROM draw_portrait_sets WHERE user_id=102').get().n,2)
  assert.equal(originalPack(),original);assert.equal(progress(),held)
  assert.equal(db.prepare("SELECT count(*) n FROM hero_card_finish WHERE motif IN ('windline','lakeseal')").get().n,12)
  const updated=structuredClone(one);updated.label='Would change'
  const rebound={...two,user_id:103}
  importSets([updated,rebound],false)
  assert.equal(db.prepare('SELECT label FROM draw_portrait_sets WHERE set_key=?').get(one.key).label,one.label)
  assert.ok(db.prepare("SELECT 1 FROM pragma_index_list('draw_portrait_sets') WHERE name='idx_draw_portrait_sets_user' AND \"unique\"=0").get())
  for(const t of ['draw_portrait_sets','draw_portrait_cards','draw_portrait_art','hero_card_finish'])
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check('+t+')').all(),[])
  db.exec("BEGIN; DELETE FROM draw_portrait_sets WHERE set_key='lake-test'")
  for(const t of ['draw_portrait_cards','draw_portrait_art','hero_card_finish']) {
    assert.equal(db.prepare('SELECT count(*) n FROM '+t+" WHERE set_key='lake-test'").get().n,0)
    assert.equal(db.prepare('SELECT count(*) n FROM '+t+" WHERE set_key='wind-test'").get().n,6)
  }
  db.exec('ROLLBACK')
  assert.deepEqual(db.prepare("SELECT set_key,group_id FROM draw_portrait_sets WHERE user_id=102 ORDER BY group_id").all().map(Object.values),[['wind-test',1],['lake-test',8]])
  console.log('Passed: real historical schema and live FK mode; existing blobs, finishes, holdings, stars, frame, storyline, wallet and pity unchanged; two sets/one person; unsupported dependent safely aborts, dry-run rollback, 38 changes then 0, forbidden rebinding, scoped cascade and non-unique owner index.')
}finally{db.close();rmSync(tmp,{recursive:true,force:true})}
