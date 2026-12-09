import { fail } from '../lib/http'
import { now } from '../lib/time'
import { farmWallet } from '../farm/wallet'
import { EDITIONS, EDITION_LABEL, visiblePortrait, type Edition } from './draw-portraits'

// 先按英雄殿公布的概率确定版位。新增套卡不会改变各版位的出现概率。
export const HERO_RATES: Record<Edition,number> = {n:43,r:28,sr:16,ssr:8,ur:4,special:1}
const UNIT_COST=1000
const THRESHOLDS={sr:10,ur:20,special:50}
const unspent = "NOT EXISTS(SELECT 1 FROM heroes_spent_cards spent WHERE spent.card_id=h.id)"
const uniformRoll=()=>crypto.getRandomValues(new Uint32Array(1))[0]/0x1_0000_0000
export function heroEdition(random = uniformRoll): Edition {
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
  AND h.edition=pc.edition AND h.subject_id=ps.user_id AND ${unspent}`
const displayName = "COALESCE(NULLIF(u.nick,''),NULLIF(u.name,''),u.username)"
const cardFields = `h.id,h.user_id,h.favorite,h.created_at,pc.set_key,pc.edition,pc.title,pc.story,
  pc.kind,pc.action_label,pc.action_result,pc.color,ps.label,${displayName} AS name,
  finish.motif,finish.points`
const decoratedInstances = `${instances}
  LEFT JOIN hero_card_finish finish ON finish.set_key=pc.set_key AND finish.edition=pc.edition`
const finishMaterials = ['light','water','metal','glass','fabric','paper']
type Row = {
  id:string; user_id:number; favorite:number; created_at:number; set_key:string; edition:Edition
  title:string; story:string; kind:string; action_label:string; action_result:string; color:string; label:string; name:string
  motif:string|null; points:string|null
}
function cardFinish(row: Row) {
  if (row.points === null) return undefined
  const points = (JSON.parse(row.points) as unknown[]).filter(point =>
    Array.isArray(point) && point.length === 4 && finishMaterials.includes(point[0]) &&
    point.slice(1).every(v => typeof v === 'number' && v >= 0 && v <= 100) &&
    point[3] > 0 && point[3] <= 20)
  return {motif:row.motif,points}
}
function cardView(row: Row, uid: number) {
  const mine = row.user_id === uid
  const art = '/api/heroes/cards/' + row.id + '/art'
  const interaction = {kind:row.kind, label:row.action_label, result:row.action_result, color:row.color}
  const portrait = {set_key:row.set_key, edition:row.edition, edition_name:EDITION_LABEL[row.edition], title:row.title, art, interaction,
    finish:cardFinish(row)}
  return {id:row.id, name:row.name, label:row.label, ...portrait, story:row.story, mine,
    favorite:mine && Boolean(row.favorite), created_at:row.created_at,
    rarity:row.edition === 'special' ? 'UR' : row.edition.toUpperCase(), portrait}
}

export async function heroCardVisible(db: D1Database, id: string): Promise<boolean> {
  return Boolean(await db.prepare(`SELECT 1 FROM ${instances} WHERE h.id=? AND ${visiblePortrait}`).bind(id).first())
}

export async function heroCard(db: D1Database, uid: number, id: string) {
  const row = await db.prepare(`SELECT ${cardFields} FROM ${decoratedInstances} WHERE h.id=? AND ${visiblePortrait}`).bind(id).first<Row>()
  return row ? cardView(row,uid) : null
}

export async function heroArt(db: D1Database, id: string) {
  return db.prepare(`SELECT art.webp FROM ${instances} WHERE h.id=? AND ${visiblePortrait}`).bind(id).first<ArrayBuffer>('webp')
}

export async function heroesHome(db: D1Database, uid: number) {
  await farmWallet(db,uid,now())
  const counts = await db.prepare(`WITH visible AS (
    SELECT pc.set_key,pc.edition,ps.user_id FROM ${content} WHERE ${visiblePortrait}
  ), owned AS (
    SELECT h.favorite FROM heroes_cards h JOIN visible v ON v.set_key=h.set_key
      AND v.edition=h.edition AND v.user_id=h.subject_id WHERE h.user_id=? AND ${unspent}
  )
  SELECT (SELECT COUNT(*) FROM owned) AS owned_count,
    (SELECT COUNT(*) FROM owned WHERE favorite=1) AS favorite_count,
    COUNT(DISTINCT set_key) AS set_count,COUNT(*) AS edition_count FROM visible`).bind(uid).first()
  return {...counts,rates:HERO_RATES,economy:await heroEconomy(db,uid)}
}

export async function heroCollection(db: D1Database, uid: number, favorites: boolean, offset:number, limit:number, set:string|null, edition:string|null) {
  const clauses = ['h.user_id=?', visiblePortrait]
  const bindings: (string|number)[] = [uid]
  if (favorites) clauses.push('h.favorite=1')
  if (set) { clauses.push('h.set_key=?'); bindings.push(set) }
  if (edition) { clauses.push('h.edition=?'); bindings.push(edition) }
  const filter = `FROM ${decoratedInstances} WHERE ${clauses.join(' AND ')}`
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
    LEFT JOIN heroes_cards h ON h.set_key=pc.set_key AND h.edition=pc.edition AND h.subject_id=ps.user_id AND h.user_id=? AND ${unspent}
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

type Pity={sr:number;ur:number;special:number}
type DrawMeta={pity_floor:Edition|null;pity_upgraded:boolean}
type Receipt={fingerprint:string;result_ids:string;consumed_ids:string;draw_meta:string;cost:number;balance_after:number|null}
const receiptFields='fingerprint,result_ids,consumed_ids,draw_meta,cost,balance_after'
const instanceId=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('')

export async function heroEconomy(db:D1Database,uid:number) {
  const row=await db.prepare(`SELECT COALESCE(w.balance,0) AS balance,COALESCE(p.total_draws,0) AS total_draws,
    COALESCE(p.sr,0) sr,COALESCE(p.ur,0) ur,COALESCE(p.special,0) special
    FROM (SELECT ? AS uid) me LEFT JOIN coin52_wallets w ON w.user_id=me.uid LEFT JOIN heroes_pity p ON p.user_id=me.uid`)
    .bind(uid).first<{balance:number;total_draws:number}&Pity>()
  const {balance,total_draws,sr,ur,special}=row!
  return {unit_cost:UNIT_COST,balance,total_draws,pity:{sr,ur,special},thresholds:THRESHOLDS}
}
export function heroRolls(start:Pity,count:number,random:()=>number) {
  const pity={...start}, editions:Edition[]=[], meta:DrawMeta[]=[]
  for(let i=0;i<count;i++) {
    const floor=pity.special+1>=THRESHOLDS.special?'special':pity.ur+1>=THRESHOLDS.ur?'ur':pity.sr+1>=THRESHOLDS.sr?'sr':'n'
    const natural=EDITIONS.indexOf(heroEdition(random))
    const rank=Math.max(EDITIONS.indexOf(floor),natural)
    meta.push({pity_floor:floor==='n'?null:floor,pity_upgraded:rank>natural})
    editions.push(EDITIONS[rank])
    for(const tier of ['sr','ur','special'] as const) pity[tier]=rank>=EDITIONS.indexOf(tier)?0:pity[tier]+1
  }
  return {pity,editions,meta}
}
async function receipt(db:D1Database,uid:number,requestId:string):Promise<Receipt|null> {
  const stored=await db.prepare(`SELECT ${receiptFields} FROM heroes_actions WHERE user_id=? AND request_id=?`)
    .bind(uid,requestId).first<Receipt>()
  if(stored) return stored
  const legacy=await db.prepare('SELECT id,request_set FROM heroes_cards WHERE user_id=? AND request_id=?')
    .bind(uid,requestId).first<{id:string;request_set:string|null}>()
  return legacy?{fingerprint:JSON.stringify(['draw',1,legacy.request_set]),result_ids:JSON.stringify([legacy.id]),consumed_ids:'[]',draw_meta:'[]',cost:0,balance_after:null}:null
}
async function presentReceipt(db:D1Database,uid:number,row:Receipt,fingerprint:string,replayed:boolean) {
  if(row.fingerprint!==fingerprint) return fail(409,'这个请求编号已用于其他操作','hero_request_conflict')
  const found=await db.prepare(`SELECT ${cardFields},ids.key AS slot FROM ${decoratedInstances} JOIN json_each(?) ids ON ids.value=h.id
    WHERE h.user_id=? AND ${visiblePortrait} ORDER BY ids.key`).bind(row.result_ids,uid).all<Row & {slot:number}>()
  const meta=JSON.parse(row.draw_meta) as DrawMeta[]
  const cards=found.results.map(r=>({...cardView(r,uid),...(meta[r.slot]??{pity_floor:null,pity_upgraded:false})}))
  const economy=await heroEconomy(db,uid)
  return {card:cards[0]??null,cards,unavailable_count:JSON.parse(row.result_ids).length-cards.length,
    consumed_ids:JSON.parse(row.consumed_ids) as string[],replayed,cost:row.cost,balance_after:row.balance_after,balance:economy.balance,pity:economy.pity}
}
function award(db:D1Database,uid:number,action:string,id:string,edition:Edition,set:string|null,time:number) {
  return [
    db.prepare(`INSERT INTO heroes_cards(id,user_id,subject_id,set_key,edition,created_at,request_id,request_set)
      SELECT ?1,?2,ps.user_id,pc.set_key,pc.edition,?3,'@hero:'||?1,?4 FROM ${content}
      WHERE pc.edition=?5 AND (?4 IS NULL OR pc.set_key=?4) AND ${visiblePortrait}
      AND EXISTS(SELECT 1 FROM heroes_actions WHERE id=?6)
      ORDER BY EXISTS(SELECT 1 FROM heroes_cards h WHERE h.user_id=?2 AND h.subject_id=ps.user_id
        AND h.set_key=pc.set_key AND h.edition=pc.edition AND ${unspent}), random() LIMIT 1`)
      .bind(id,uid,time,set,edition,action),
    db.prepare('INSERT INTO heroes_card_sources(card_id,action_id) SELECT id,? FROM heroes_cards WHERE id=? AND request_id=? AND EXISTS(SELECT 1 FROM heroes_actions WHERE id=?)')
      .bind(action,id,'@hero:'+id,action),
  ]
}
function finish(db:D1Database,id:string) {
  // 若实际发卡或扣材料数不符，CHECK 令整批（含钱包/保底）回滚。
  return db.prepare(`UPDATE heroes_actions SET ready=CASE WHEN
    json_array_length(result_ids)=(SELECT COUNT(*) FROM heroes_card_sources WHERE action_id=?1)
    AND json_array_length(consumed_ids)=(SELECT COUNT(*) FROM heroes_spent_cards WHERE action_id=?1)
    THEN 1 ELSE 2 END WHERE id=?1`).bind(id)
}
async function transact(db:D1Database,statements:D1PreparedStatement[]) {
  try { await db.batch(statements) }
  catch(e) {
    const message=String(e)+' '+String(e instanceof Error?e.cause:'')
    if(/CHECK constraint failed: ready|hero_material_unavailable|hero_card_framed/i.test(message))
      return fail(409,'卡片状态或故事线资格有变化，请刷新','hero_unavailable')
    throw e
  }
}
export async function drawHero(db:D1Database,uid:number,requestId:string,time:number,set:string|null,count:1|10,shownCost:unknown,random=uniformRoll) {
  const fingerprint=JSON.stringify(['draw',count,set]),cost=UNIT_COST*count
  const prior=await receipt(db,uid,requestId)
  if(prior) return presentReceipt(db,uid,prior,fingerprint,true)
  if(shownCost!==cost) return fail(409,`当前召唤价格为 ${cost} D币，请按页面新价格重新召唤`,'hero_price_confirmation')
  await farmWallet(db,uid,time)
  for(let retry=0;retry<12;retry++) {
    const state=await heroEconomy(db,uid),action=crypto.randomUUID()
    const {editions,pity,meta}=heroRolls(state.pity,count,random), ids=editions.map(instanceId)
    const gate='EXISTS(SELECT 1 FROM heroes_actions WHERE id=?)'
    const stmts=[
      db.prepare(`INSERT INTO heroes_actions(id,user_id,request_id,fingerprint,kind,result_ids,consumed_ids,cost,balance_after,created_at,draw_meta)
        SELECT ?1,?2,?3,?4,'draw',?5,'[]',?6,balance-?6,?7,?9 FROM coin52_wallets WHERE user_id=?2 AND balance>=?6
        AND COALESCE((SELECT total_draws FROM heroes_pity WHERE user_id=?2),0)=?8
        ON CONFLICT(user_id,request_id) DO NOTHING`).bind(action,uid,requestId,fingerprint,JSON.stringify(ids),cost,time,state.total_draws,JSON.stringify(meta)),
      db.prepare(`INSERT INTO coin52_ledger(user_id,kind,ref,attempt,delta,balance_after,created_at)
        SELECT user_id,'heroes-summon',id,'heroes-summon:'||id,-cost,balance_after,created_at FROM heroes_actions WHERE id=?`).bind(action),
      db.prepare(`UPDATE coin52_wallets SET balance=balance-?,revision=revision+1,updated_at=? WHERE user_id=? AND ${gate}`).bind(cost,time,uid,action),
      db.prepare(`INSERT INTO heroes_pity(user_id,total_draws,sr,ur,special) SELECT ?,?,?,?,? WHERE ${gate}
        ON CONFLICT(user_id) DO UPDATE SET total_draws=excluded.total_draws,sr=excluded.sr,ur=excluded.ur,special=excluded.special`)
        .bind(uid,state.total_draws+count,pity.sr,pity.ur,pity.special,action),
      ...editions.flatMap((ed,i)=>award(db,uid,action,ids[i],ed,set,time)),finish(db,action),
    ]
    await transact(db,stmts)
    const stored=await receipt(db,uid,requestId)
    if(stored) return presentReceipt(db,uid,stored,fingerprint,stored.result_ids!==JSON.stringify(ids))
    if((await heroEconomy(db,uid)).balance<cost) return fail(409,`D币不足，本次需要 ${cost} D币`,'balance_insufficient')
  }
  return fail(409,'召唤进度正在更新，请使用原请求重试','hero_retry')
}

export async function favoriteHero(db: D1Database, uid: number, id: string, on: boolean) {
  const row = await db.prepare(`UPDATE heroes_cards SET favorite=? WHERE user_id=? AND id=?
    AND EXISTS(SELECT 1 FROM ${instances} WHERE h.id=heroes_cards.id AND ${visiblePortrait})
    RETURNING favorite`).bind(on ? 1 : 0,uid,id).first()
  if (!row) return fail(404,'英雄卡不存在或不可收藏')
  return {favorite:on}
}

const removable = `h.favorite=0 AND NOT EXISTS(SELECT 1 FROM hero_room_displays d WHERE d.card_id=h.id)`
function remainingCopy(excluded:string) {
  return `EXISTS(SELECT 1 FROM heroes_cards keep WHERE keep.user_id=h.user_id AND keep.set_key=h.set_key
    AND keep.subject_id=h.subject_id AND keep.edition=h.edition AND ${excluded}
    AND NOT EXISTS(SELECT 1 FROM heroes_spent_cards used WHERE used.card_id=keep.id))`
}
export async function heroMaterials(db:D1Database,uid:number,edition:string|null,offset:number,limit:number) {
  const where=`FROM ${decoratedInstances} WHERE h.user_id=?1 AND (?2 IS NULL OR h.edition=?2) AND ${visiblePortrait}
    AND ${removable} AND ${remainingCopy('keep.id<>h.id')}`
  const [counts,rows]=await db.batch([
    db.prepare(`SELECT COUNT(*) AS total ${where}`).bind(uid,edition),
    db.prepare(`SELECT ${cardFields} ${where} ORDER BY h.created_at DESC,h.id DESC LIMIT ?3 OFFSET ?4`).bind(uid,edition,limit,offset),
  ])
  return {total:(counts.results[0] as {total:number}).total,offset,limit,cards:(rows.results as Row[]).map(r=>cardView(r,uid))}
}
export async function consumeHeroes(db:D1Database,uid:number,requestId:string,kind:'forge'|'recycle',ids:string[],set:string|null,time:number) {
  const sorted=[...ids].sort(),materialIds=JSON.stringify(sorted),fingerprint=JSON.stringify([kind,sorted,set])
  const prior=await receipt(db,uid,requestId)
  if(prior) return presentReceipt(db,uid,prior,fingerprint,true)
  const action=crypto.randomUUID(), awards=kind==='forge'?[instanceId()]:[]
  const selected=await db.prepare('SELECT edition FROM heroes_cards WHERE user_id=? AND id=?').bind(uid,sorted[0]).first<Edition>('edition')
  const next=selected?EDITIONS[EDITIONS.indexOf(selected)+1]:undefined
  if(kind==='forge' && !next) return fail(409,'请选择可升阶的同阶重卡','hero_material_unavailable')
  const eligible=`FROM ${instances} JOIN json_each(?6) picked ON picked.value=h.id WHERE h.user_id=?2
    AND ${visiblePortrait} AND ${removable} AND (?10 IS NULL OR h.edition=?10)
    AND ${remainingCopy('keep.id NOT IN (SELECT value FROM json_each(?6))')}`
  const stmts=[
    db.prepare(`INSERT INTO heroes_actions(id,user_id,request_id,fingerprint,kind,consumed_ids,result_ids,created_at)
      SELECT ?1,?2,?3,?4,?5,?6,?7,?8 WHERE (SELECT COUNT(*) ${eligible})=?9
      ON CONFLICT(user_id,request_id) DO NOTHING`)
      .bind(action,uid,requestId,fingerprint,kind,materialIds,JSON.stringify(awards),time,ids.length,kind==='forge'?selected:null),
    db.prepare(`INSERT INTO heroes_spent_cards(card_id,action_id)
      SELECT m.value,a.id FROM heroes_actions a,json_each(a.consumed_ids) m WHERE a.id=?`).bind(action),
    ...(next && kind==='forge'?award(db,uid,action,awards[0],next,set,time):[]),finish(db,action),
  ]
  await transact(db,stmts)
  const stored=await db.prepare(`SELECT id,${receiptFields} FROM heroes_actions WHERE user_id=? AND request_id=?`)
    .bind(uid,requestId).first<Receipt & {id:string}>()
  if(!stored) return fail(409,'请保留每款至少一张，并检查星标、装裱和材料阶位','hero_material_unavailable')
  return presentReceipt(db,uid,stored,fingerprint,stored.id!==action)
}
