import { fail } from '../lib/http'
import { EDITIONS, EDITION_LABEL, visiblePortrait, type Edition } from './draw-portraits'

// 先按英雄殿公布的概率确定版位。新增套卡不会改变各版位的出现概率。
export const HERO_RATES: Record<Edition,number> = {n:50,r:27,sr:14,ssr:6,ur:2.25,special:0.75}
export function heroEdition(random = Math.random): Edition {
  const roll = random() * 100
  let threshold = 0
  for (const edition of EDITIONS) {
    threshold += HERO_RATES[edition]
    if (roll < threshold) return edition
  }
  return 'special'
}

const content = `draw_portrait_cards pc
  JOIN draw_portrait_sets ps ON ps.set_key=pc.set_key
  JOIN users u ON u.id=ps.user_id
  JOIN draw_portrait_art art ON art.set_key=pc.set_key AND art.edition=pc.edition`
const instances = `${content} JOIN heroes_cards h ON h.set_key=pc.set_key
  AND h.edition=pc.edition AND h.subject_id=ps.user_id`
const displayName = "COALESCE(NULLIF(u.nick,''),NULLIF(u.name,''),u.username)"
const cardFields = `h.id,h.user_id,h.favorite,h.created_at,pc.set_key,pc.edition,pc.title,pc.story,
  pc.kind,pc.action_label,pc.action_result,pc.color,ps.label,${displayName} AS name`
type Row = {
  id:string; user_id:number; favorite:number; created_at:number; set_key:string; edition:Edition
  title:string; story:string; kind:string; action_label:string; action_result:string; color:string; label:string; name:string
}
function cardView(row: Row, uid: number) {
  const mine = row.user_id === uid
  const art = '/api/heroes/cards/' + row.id + '/art'
  const interaction = {kind:row.kind, label:row.action_label, result:row.action_result, color:row.color}
  const portrait = {set_key:row.set_key, edition:row.edition, edition_name:EDITION_LABEL[row.edition], title:row.title, art, interaction}
  return {id:row.id, name:row.name, label:row.label, ...portrait, story:row.story, mine,
    favorite:mine && Boolean(row.favorite), created_at:row.created_at,
    rarity:row.edition === 'special' ? 'UR' : row.edition.toUpperCase(), portrait}
}

export async function heroCardVisible(db: D1Database, id: string): Promise<boolean> {
  return Boolean(await db.prepare(`SELECT 1 FROM ${instances} WHERE h.id=? AND ${visiblePortrait}`).bind(id).first())
}

export async function heroCard(db: D1Database, uid: number, id: string) {
  const row = await db.prepare(`SELECT ${cardFields} FROM ${instances} WHERE h.id=? AND ${visiblePortrait}`).bind(id).first<Row>()
  return row ? cardView(row,uid) : null
}

export async function heroArt(db: D1Database, id: string) {
  return db.prepare(`SELECT art.webp FROM ${instances} WHERE h.id=? AND ${visiblePortrait}`).bind(id).first<ArrayBuffer>('webp')
}

export async function heroesHome(db: D1Database, uid: number) {
  const counts = await db.prepare(`WITH visible AS (
    SELECT pc.set_key,pc.edition,ps.user_id FROM ${content} WHERE ${visiblePortrait}
  ), owned AS (
    SELECT h.favorite FROM heroes_cards h JOIN visible v ON v.set_key=h.set_key
      AND v.edition=h.edition AND v.user_id=h.subject_id WHERE h.user_id=?
  )
  SELECT (SELECT COUNT(*) FROM owned) AS owned_count,
    (SELECT COUNT(*) FROM owned WHERE favorite=1) AS favorite_count,
    COUNT(DISTINCT set_key) AS set_count,COUNT(*) AS edition_count FROM visible`).bind(uid).first()
  return {...counts,rates:HERO_RATES}
}

export async function heroCollection(db: D1Database, uid: number, favorites: boolean, offset:number, limit:number, set:string|null, edition:string|null) {
  const clauses = ['h.user_id=?', visiblePortrait]
  const bindings: (string|number)[] = [uid]
  if (favorites) clauses.push('h.favorite=1')
  if (set) { clauses.push('h.set_key=?'); bindings.push(set) }
  if (edition) { clauses.push('h.edition=?'); bindings.push(edition) }
  const filter = `FROM ${instances} WHERE ${clauses.join(' AND ')}`
  const [counts, page] = await db.batch([
    db.prepare(`SELECT COUNT(*) AS total ${filter}`).bind(...bindings),
    db.prepare(`SELECT ${cardFields} ${filter} ORDER BY h.created_at DESC,h.id DESC LIMIT ? OFFSET ?`).bind(...bindings,limit,offset),
  ])
  const {total} = counts.results[0] as {total:number}
  return {cards:(page.results as Row[]).map(row=>cardView(row,uid)),total,offset,limit}
}

export async function heroCatalog(db: D1Database, uid: number) {
  const {results} = await db.prepare(`SELECT pc.set_key,ps.label,${displayName} AS name,pc.edition,pc.title,
    COUNT(h.id) AS copies,MIN(h.id) AS best_card_id FROM ${content}
    LEFT JOIN heroes_cards h ON h.set_key=pc.set_key AND h.edition=pc.edition AND h.subject_id=ps.user_id AND h.user_id=?
    WHERE ${visiblePortrait} GROUP BY pc.set_key,pc.edition
    ORDER BY ps.label,pc.set_key,instr('|n|r|sr|ssr|ur|special|','|'||pc.edition||'|')`).bind(uid)
    .all<{set_key:string;label:string;name:string;edition:Edition;title:string;copies:number;best_card_id:string|null}>()
  type Slot = {edition:Edition;edition_name:string;title:string;owned:boolean;copies:number;best_card_id:string|null}
  const sets = new Map<string,{set_key:string;name:string;label:string;editions:Slot[]}>()
  for (const {set_key,name,label,edition,title,copies,best_card_id} of results) {
    const set = sets.get(set_key) ?? {set_key,name,label,editions:[]}
    set.editions.push({edition,edition_name:EDITION_LABEL[edition],title,owned:copies>0,copies,best_card_id})
    sets.set(set_key,set)
  }
  return {sets:Array.from(sets.values())}
}

export async function drawHero(db: D1Database, uid: number, requestId:string, time:number, requestSet:string|null, random=Math.random) {
  // 同一事务完成选卡、登记与资格回读。同账号同一请求可重复提交，不能额外发卡。
  const [insert, lookup] = await db.batch([
    db.prepare(`INSERT INTO heroes_cards(id,user_id,subject_id,set_key,edition,created_at,request_id,request_set)
      SELECT lower(hex(randomblob(8))),?1,ps.user_id,pc.set_key,pc.edition,?2,?3,?4 FROM ${content}
      WHERE pc.edition=?5 AND (?4 IS NULL OR ps.set_key=?4) AND ${visiblePortrait}
        AND NOT EXISTS(SELECT 1 FROM heroes_cards WHERE user_id=?1 AND request_id=?3)
      ORDER BY EXISTS(SELECT 1 FROM heroes_cards owned WHERE owned.user_id=?1 AND owned.subject_id=ps.user_id
        AND owned.set_key=pc.set_key AND owned.edition=pc.edition), random()
      LIMIT 1 ON CONFLICT(user_id,request_id) DO NOTHING`)
      .bind(uid,time,requestId,requestSet,heroEdition(random)),
    db.prepare(`SELECT ${cardFields},h.request_set FROM ${instances} WHERE h.user_id=? AND h.request_id=? AND ${visiblePortrait}`)
      .bind(uid,requestId),
  ])
  const row = lookup.results[0] as (Row & {request_set:string|null}) | undefined
  if (!row) return fail(409,'当前没有可展示的英雄卡，请刷新图鉴')
  if (row.request_set !== requestSet) return fail(409,'这个请求编号已用于不同的召唤')
  return {card:cardView(row,uid),replayed:insert.meta.changes === 0}
}

export async function favoriteHero(db: D1Database, uid: number, id: string, on: boolean) {
  const row = await db.prepare(`UPDATE heroes_cards SET favorite=? WHERE user_id=? AND id=?
    AND EXISTS(SELECT 1 FROM ${instances} WHERE h.id=heroes_cards.id AND ${visiblePortrait})
    RETURNING favorite`).bind(on ? 1 : 0,uid,id).first()
  if (!row) return fail(404,'英雄卡不存在或不可收藏')
  return {favorite:on}
}
