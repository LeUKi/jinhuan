import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { parseArgs } from 'node:util'

const {values:args} = parseArgs({options:{
  manifest:{type:'string'},assets:{type:'string'},db:{type:'string'},
  'dry-run':{type:'boolean'},'apply-migration':{type:'boolean'},
}})
if (!args.manifest || !args.assets || !args.db) {
  throw Error('Usage: node scripts/import-draw-portraits.mjs --manifest <json> --assets <private-directory> --db <existing-sqlite> [--dry-run] [--apply-migration]')
}
const editions = ['n','r','sr','ssr','ur','special']
const kinds = ['tap','trace','hold','swipe','align','pulse']
const migration = '0251_draw_portraits.sql'
const required = (s,max) => typeof s === 'string' && s.trim() === s && s.length>0 && s.length<=max
const manifest = JSON.parse(readFileSync(args.manifest,'utf8').replace(/^\uFEFF/,''))
if (manifest.version !== 1 || !Array.isArray(manifest.sets) || !manifest.sets.length) throw Error('Invalid portrait manifest')
const ids = new Set(), keys = new Set(), artHashes = new Set()
let bytes = 0
for (const set of manifest.sets) {
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(set.key) || !Number.isSafeInteger(set.user_id) || !set.user_id ||
      ![1,8].includes(set.group_id) || !required(set.label,100) || !Array.isArray(set.cards) || set.cards.length !== 6 ||
      keys.has(set.key) || ids.has(set.user_id)) throw Error('Invalid or duplicate set: '+set.key)
  keys.add(set.key); ids.add(set.user_id)
  const seen = new Set(), titles = new Set()
  for (const c of set.cards) {
    const loc = set.key+'/'+c.edition
    if (!editions.includes(c.edition) || seen.has(c.edition) || !required(c.title,100) || titles.has(c.title) ||
        !required(c.story,2400) || c.art !== '/draw-portraits/'+loc+'.webp' || !kinds.includes(c.interaction?.kind) ||
        !required(c.interaction.label,100) || !required(c.interaction.result,500) || !/^#[0-9a-f]{6}$/i.test(c.interaction.color))
      throw Error('Invalid card: '+loc)
    seen.add(c.edition); titles.add(c.title)
    const data = readFileSync(resolve(args.assets,'.'+c.art))
    if (data.length<24 || data.toString('ascii',0,4)!=='RIFF' || data.toString('ascii',8,12)!=='WEBP' ||
        data.readUInt32LE(4)+8!==data.length) throw Error('Invalid WebP: '+loc)
    let picture = false, offset = 12
    while (offset+8<=data.length) {
      const size = data.readUInt32LE(offset+4), tag = data.toString('ascii',offset,offset+4)
      if (offset+8+size>data.length) throw Error('Truncated WebP: '+loc)
      if (tag==='VP8 ' && size>=10 && data.readUIntLE(offset+11,3)===0x2a019d) picture=true
      if (tag==='VP8L' && size>=5 && data[offset+8]===0x2f) picture=true
      offset += 8+size+(size%2)
    }
    if (!picture || offset!==data.length) throw Error('Expected a complete, still WebP: '+loc)
    const digest = createHash('sha256').update(data).digest('hex')
    if (artHashes.has(digest)) throw Error('Repeated portrait art: '+loc)
    artHashes.add(digest)
    bytes += data.length
    c.bytes = data
  }
}
if (!statSync(args.db).isFile()) throw Error('Expected existing SQLite database')
const db = new DatabaseSync(args.db)
try {
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=8000; BEGIN IMMEDIATE')
  if (args['apply-migration'] && !db.prepare('SELECT 1 FROM d1_migrations WHERE name=?').get(migration)) {
    db.exec(readFileSync(new URL('../migrations/'+migration,import.meta.url),'utf8'))
    db.prepare('INSERT INTO d1_migrations(name) VALUES(?)').run(migration)
  }
  const setRow = db.prepare('SELECT set_key,user_id FROM draw_portrait_sets WHERE user_id=? OR set_key=?')
  const setSave = db.prepare(`INSERT INTO draw_portrait_sets(set_key,user_id,group_id,label) VALUES(?,?,?,?)
    ON CONFLICT(set_key) DO UPDATE SET label=excluded.label,group_id=excluded.group_id
    WHERE label<>excluded.label OR group_id<>excluded.group_id`)
  const cardSave = db.prepare(`INSERT INTO draw_portrait_cards(set_key,edition,title,story,art,kind,action_label,action_result,color)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(set_key,edition) DO UPDATE SET title=excluded.title,story=excluded.story,
    art=excluded.art,kind=excluded.kind,action_label=excluded.action_label,action_result=excluded.action_result,color=excluded.color
    WHERE (title,story,art,kind,action_label,action_result,color) IS NOT
      (excluded.title,excluded.story,excluded.art,excluded.kind,excluded.action_label,excluded.action_result,excluded.color)`)
  const artSave = db.prepare(`INSERT INTO draw_portrait_art(set_key,edition,webp) VALUES(?,?,?)
    ON CONFLICT(set_key,edition) DO UPDATE SET webp=excluded.webp WHERE webp<>excluded.webp`)
  let changed = 0
  for (const s of manifest.sets) {
    if (setRow.all(s.user_id,s.key).some(old=>old.user_id!==s.user_id || old.set_key!==s.key)) throw Error('Conflicting existing binding: '+s.key)
    changed += Number(setSave.run(s.key,s.user_id,s.group_id,s.label).changes)
    for (const c of s.cards) {
      const a = c.interaction
      changed += Number(cardSave.run(s.key,c.edition,c.title,c.story,c.art,a.kind,a.label,a.result,a.color).changes)
      changed += Number(artSave.run(s.key,c.edition,c.bytes).changes)
    }
  }
  db.exec(args['dry-run']?'ROLLBACK':'COMMIT')
  console.log(JSON.stringify({dry_run:!!args['dry-run'],sets:keys.size,cards:artHashes.size,art_bytes:bytes,changed_rows:changed}))
} catch(error) {
  if (db.isTransaction) db.exec('ROLLBACK')
  throw error
} finally { db.close() }
