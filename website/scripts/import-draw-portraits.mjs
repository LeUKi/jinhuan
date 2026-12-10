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
const finishMigration = '0256_hero_card_finish.sql'
const multiSetMigration = '0257_hero_multiple_sets.sql'
const fullArtMigration = '0270_hero_card_full_art.sql'
const motifs = new Set(['rivercraft','windline','lakeseal'])
const materials = new Set(['light','water','metal','glass','fabric','paper'])
function validPoint(point) {
  if (!Array.isArray(point) || point.length !== 4) return false
  const [material,x,y,width] = point
  return materials.has(material) && [x,y,width].every(Number.isFinite) &&
    x >= 0 && x <= 100 && y >= 0 && y <= 100 && width > 0 && width <= 20
}
const required = (s,max) => typeof s === 'string' && s.trim() === s && s.length>0 && s.length<=max
function readArt(file) {
  const data = readFileSync(resolve(args.assets,'.'+file))
  if (data.length<24 || data.toString('ascii',0,4)!=='RIFF' || data.toString('ascii',8,12)!=='WEBP' ||
      data.readUInt32LE(4)+8!==data.length) throw Error('Invalid WebP: '+file)
  let width = 0, height = 0, offset = 12
  while (offset+8<=data.length) {
    const size = data.readUInt32LE(offset+4), tag = data.toString('ascii',offset,offset+4)
    if (offset+8+size>data.length) throw Error('Truncated WebP: '+file)
    if (tag==='VP8 ' && size>=10 && data.readUIntLE(offset+11,3)===0x2a019d) {
      width = data.readUInt16LE(offset+14)&0x3fff
      height = data.readUInt16LE(offset+16)&0x3fff
    }
    if (tag==='VP8L' && size>=5 && data[offset+8]===0x2f) {
      const packed = data.readUInt32LE(offset+9)
      width = (packed&0x3fff)+1
      height = ((packed>>>14)&0x3fff)+1
    }
    offset += 8+size+(size%2)
  }
  if (!width || !height || offset!==data.length) throw Error('Expected a complete, still WebP: '+file)
  return {data,width,height}
}
const manifest = JSON.parse(readFileSync(args.manifest,'utf8').replace(/^\uFEFF/,''))
if (manifest.version !== 1 || !Array.isArray(manifest.sets) || !manifest.sets.length) throw Error('Invalid portrait manifest')
const keys = new Set(), artHashes = new Set()
let bytes = 0, hasFinish = false, usesNewMotif = false, hasFullArt = false
for (const set of manifest.sets) {
  const subject = set.character_name == null
    ? Number.isSafeInteger(set.user_id) && set.user_id !== 0 && [1,8].includes(set.group_id)
    : required(set.character_name,100) && set.user_id == null && set.group_id == null
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(set.key) || !subject ||
      !required(set.label,100) || !Array.isArray(set.cards) || set.cards.length !== 6 ||
      keys.has(set.key)) throw Error('Invalid or duplicate set: '+set.key)
  keys.add(set.key)
  const seen = new Set(), titles = new Set()
  for (const c of set.cards) {
    const loc = set.key+'/'+c.edition
    if (!editions.includes(c.edition) || seen.has(c.edition) || !required(c.title,100) || titles.has(c.title) ||
        !required(c.story,2400) || c.art !== '/draw-portraits/'+loc+'.webp' || !kinds.includes(c.interaction?.kind) ||
        !required(c.interaction.label,100) || !required(c.interaction.result,500) || !/^#[0-9a-f]{6}$/i.test(c.interaction.color))
      throw Error('Invalid card: '+loc)
    seen.add(c.edition); titles.add(c.title)
    if (c.finish != null) {
      const {motif,points} = c.finish
      if (!(motif === null || motifs.has(motif)) || !Array.isArray(points) || points.length > 4 ||
          (['n','r','sr'].includes(c.edition) && points.length !== 0) || !points.every(validPoint))
        throw Error('Invalid surface finish: '+loc)
      hasFinish = true
      if (motif === 'windline' || motif === 'lakeseal') usesNewMotif = true
    }
    const standard = readArt(c.art)
    const {data} = standard
    if (c.art_hd != null) {
      if (c.art_hd !== '/draw-portraits/'+loc+'-4k.webp') throw Error('Invalid full-art path: '+loc)
      const full = readArt(c.art_hd)
      if (Math.max(full.width,full.height)<3840 || full.data.length>1_900_000 ||
          full.width*standard.height!==full.height*standard.width || data.equals(full.data)) {
        throw Error('Expected full artwork with matching aspect ratio, long edge at least 3840px and size at most 1.9 MB: '+loc)
      }
      c.fullBytes = full.data
      hasFullArt = true
      bytes += full.data.length
    }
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
  if (args['apply-migration']) {
    const apply = file => {
      if (db.prepare('SELECT 1 FROM d1_migrations WHERE name=?').get(file)) return
      db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'))
      db.prepare('INSERT INTO d1_migrations(name) VALUES(?)').run(file)
    }
    apply(migration)
    const otherSet = db.prepare('SELECT 1 FROM draw_portrait_sets WHERE user_id=? AND set_key<>? LIMIT 1')
    const people = manifest.sets.filter(s=>s.character_name == null)
    const samePerson = new Set(people.map(s=>s.user_id)).size !== people.length ||
      people.some(s=>otherSet.get(s.user_id,s.key))
    if (hasFinish || samePerson) apply(finishMigration)
    if (usesNewMotif || samePerson) apply(multiSetMigration)
    if (hasFullArt) apply(fullArtMigration)
  }
  const setRow = db.prepare('SELECT user_id FROM draw_portrait_sets WHERE set_key=?')
  const setSave = db.prepare(`INSERT INTO draw_portrait_sets(set_key,user_id,group_id,label) VALUES(?,?,?,?)
    ON CONFLICT(set_key) DO UPDATE SET label=excluded.label,group_id=excluded.group_id
    WHERE label<>excluded.label OR group_id<>excluded.group_id`)
  const fictionalSave = manifest.sets.some(s=>s.character_name != null) &&
    db.prepare(`INSERT INTO draw_portrait_sets(set_key,label,character_name) VALUES(?,?,?)
      ON CONFLICT(set_key) DO UPDATE SET label=excluded.label WHERE label<>excluded.label`)
  const fictionalRow = fictionalSave && db.prepare('SELECT character_name FROM draw_portrait_sets WHERE set_key=?')
  const cardSave = db.prepare(`INSERT INTO draw_portrait_cards(set_key,edition,title,story,art,kind,action_label,action_result,color)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(set_key,edition) DO UPDATE SET title=excluded.title,story=excluded.story,
    art=excluded.art,kind=excluded.kind,action_label=excluded.action_label,action_result=excluded.action_result,color=excluded.color
    WHERE (title,story,art,kind,action_label,action_result,color) IS NOT
      (excluded.title,excluded.story,excluded.art,excluded.kind,excluded.action_label,excluded.action_result,excluded.color)`)
  const artSave = db.prepare(`INSERT INTO draw_portrait_art(set_key,edition,webp) VALUES(?,?,?)
    ON CONFLICT(set_key,edition) DO UPDATE SET webp=excluded.webp WHERE webp<>excluded.webp`)
  const fullArtSave = hasFullArt && db.prepare(`INSERT INTO hero_card_full_art(set_key,edition,webp) VALUES(?,?,?)
    ON CONFLICT(set_key,edition) DO UPDATE SET webp=excluded.webp WHERE webp<>excluded.webp`)
  // Older manifests omit this field, and work on an original 0251-only database.
  const finishSave = hasFinish && db.prepare(`INSERT INTO hero_card_finish(set_key,edition,motif,points) VALUES(?,?,?,?)
    ON CONFLICT(set_key,edition) DO UPDATE SET motif=excluded.motif,points=excluded.points
    WHERE (motif,points) IS NOT (excluded.motif,excluded.points)`)
  let changed = 0
  for (const s of manifest.sets) {
    const existing = setRow.get(s.key)
    const fictional = s.character_name != null
    if (existing && (existing.user_id !== (s.user_id ?? null) ||
      (fictional && fictionalRow.get(s.key).character_name !== s.character_name)))
      throw Error('Conflicting existing binding: '+s.key)
    changed += Number((fictional
      ? fictionalSave.run(s.key,s.label,s.character_name)
      : setSave.run(s.key,s.user_id,s.group_id,s.label)).changes)
    for (const c of s.cards) {
      const a = c.interaction
      changed += Number(cardSave.run(s.key,c.edition,c.title,c.story,c.art,a.kind,a.label,a.result,a.color).changes)
      changed += Number(artSave.run(s.key,c.edition,c.bytes).changes)
      if (c.fullBytes) changed += Number(fullArtSave.run(s.key,c.edition,c.fullBytes).changes)
      if (c.finish != null) changed += Number(finishSave.run(s.key,c.edition,c.finish.motif,JSON.stringify(c.finish.points)).changes)
    }
  }
  db.exec(args['dry-run']?'ROLLBACK':'COMMIT')
  console.log(JSON.stringify({dry_run:!!args['dry-run'],sets:keys.size,cards:artHashes.size,art_bytes:bytes,changed_rows:changed}))
} catch(error) {
  if (db.isTransaction) db.exec('ROLLBACK')
  throw error
} finally { db.close() }
