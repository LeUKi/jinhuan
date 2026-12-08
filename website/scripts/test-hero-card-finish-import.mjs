import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'

const site=fileURLToPath(new URL('../',import.meta.url)), root=mkdtempSync(join(tmpdir(),'portrait-finish-import-'))
const file=join(root,'test.sqlite'), manifest=join(root,'manifest.json'), db=new DatabaseSync(file)
const editions=['n','r','sr','ssr','ur','special']
const folder=join(root,'draw-portraits','fixture')
mkdirSync(folder,{recursive:true})
function run(cards,valid,...flags) {
  writeFileSync(manifest,JSON.stringify({version:1,sets:[{key:'fixture',user_id:1,group_id:8,label:'Fixture',cards}]}))
  const p=spawnSync(process.execPath,[join(site,'scripts/import-draw-portraits.mjs'),'--db',file,'--manifest',manifest,'--assets',root,...flags],{encoding:'utf8'})
  if(!valid) {assert.notEqual(p.status,0);return}
  assert.equal(p.status,0,p.stderr)
  return JSON.parse(p.stdout.trim()).changed_rows
}
try {
  db.exec('CREATE TABLE users(id INTEGER PRIMARY KEY); INSERT INTO users VALUES(1); CREATE TABLE d1_migrations(name TEXT PRIMARY KEY);')
  const cards=editions.map((edition,i)=>{
    copyFileSync(join(site,'public/draw-bg',['game','china','anime','myth','tech','world'][i]+'.webp'),join(folder,edition+'.webp'))
    return {edition,title:'Edition '+i,story:'A fictional scene.',art:'/draw-portraits/fixture/'+edition+'.webp',
      interaction:{kind:'tap',label:'Tap',result:'Light',color:'#112233'}}
  })
  const table=()=>Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE name='hero_card_finish'").get())
  assert.equal(run(cards,true,'--apply-migration'),13)
  assert.ok(!table());assert.equal(run(cards,true),0)
  const finishes=cards.map((c,i)=>({...c,finish:{motif:i===2?null:'rivercraft',
    points:i<3?[]:[['water',0,100,0.5],['metal',42.75,12,20]]}}))
  assert.equal(run(finishes,true,'--apply-migration','--dry-run'),6)
  assert.ok(!table())
  run(finishes,false)
  for(const points of [[['glass',-1,0,5]],[['glass',10,10,20.1]],[['glass',10,10,0]],[['stone',1,2,3]],
    [['water','7',20,5]],Array(5).fill(['metal',1,1,5])]) {
    const invalid=structuredClone(finishes);invalid[3].finish.points=points
    run(invalid,false,'--apply-migration')
  }
  const lowPoints=structuredClone(finishes);lowPoints[0].finish.points=[['paper',30,10,4]]
  run(lowPoints,false,'--apply-migration');assert.ok(!table())
  assert.equal(run(finishes,true,'--apply-migration'),6);assert.equal(run(finishes,true),0)
  assert.equal(run(cards,true),0)
  for(const c of finishes) {
    const row=db.prepare("SELECT motif,points FROM hero_card_finish WHERE set_key='fixture' AND edition=?").get(c.edition)
    assert.equal(row.motif,c.finish.motif);assert.deepEqual(JSON.parse(row.points),c.finish.points)
  }
  const cleared=structuredClone(finishes);cleared[3].finish={motif:null,points:[]}
  assert.equal(run(cleared,true),1)
  assert.deepEqual(db.prepare("SELECT motif,points FROM hero_card_finish WHERE edition='ssr'").all().map(Object.values),[[null,'[]']])
  console.log('Passed: 0251-only import, six old assets unchanged, dry-run rollback, strict point validation, nullable motif, six persisted finishes, legacy reimport preserves finishes, explicit clearing, idempotent reimport.')
}finally{db.close();rmSync(root,{recursive:true,force:true})}
