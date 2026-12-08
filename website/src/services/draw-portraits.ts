import type {Rarity} from './draw-data'

export const EDITIONS = ['n','r','sr','ssr','ur','special'] as const
export type Edition = typeof EDITIONS[number]
export const EDITION_LABEL: Record<Edition,string> = {n:'普通',r:'稀有',sr:'史诗',ssr:'传说',ur:'炫彩',special:'神圣'}
export const SPECIAL_UR_RATE = 0.25
type EditionRow = {user_id:number;set_key:string;label:string;edition:Edition;title:string;story:string;art:string;kind:string;action_label:string;action_result:string;color:string}
export const portraitKey = (set: string, edition: Edition) => `portrait:${set}:${edition}`
export const rollPortraitEdition = (rarity: Rarity, random: () => number): Edition =>
  rarity === 'UR' && random() < SPECIAL_UR_RATE ? 'special' : rarity.toLowerCase() as Edition

// 来源群成员资格独立于聊天匿名设置。旧卡也需要重新核验。
export const qualifiedPortrait = `EXISTS (SELECT 1 FROM chat_members pcm WHERE pcm.group_id=ps.group_id AND pcm.user_id=ps.user_id)
  AND NOT EXISTS (SELECT 1 FROM chat_bans pcb WHERE pcb.group_id=ps.group_id AND pcb.user_id=ps.user_id)`
const visible = `u.kind='user' AND u.disabled=0 AND ${qualifiedPortrait}
  AND NOT EXISTS(SELECT 1 FROM draw_opt_out o WHERE o.user_id=u.id)
  AND NOT EXISTS(SELECT 1 FROM account_retirements r WHERE r.source_id=u.id)`
export const artUrl = (set: string, edition: Edition) => `/api/draw/portraits/${set}/${edition}/art`

export async function portraitSetsFor(db: D1Database, ids: number[]) {
  if (!ids.length) return new Map<number,string>()
  const rows = await db.prepare(`SELECT ps.user_id, ps.set_key FROM draw_portrait_sets ps
    WHERE ps.user_id IN (SELECT value FROM json_each(?)) AND ${qualifiedPortrait}`).bind(JSON.stringify(ids)).all<{user_id:number;set_key:string}>()
  return new Map(rows.results.map(x => [x.user_id,x.set_key]))
}

export async function portraitCardsFor(db: D1Database, keys: string[]) {
  if (!keys.length) return new Map<string,EditionRow>()
  const pairs = [...new Set(keys)].map(key => key.split(':').slice(1))
  const rows = await db.prepare(`SELECT ps.user_id,ps.label,c.* FROM draw_portrait_cards c
    JOIN draw_portrait_sets ps ON ps.set_key=c.set_key
    JOIN json_each(?) k ON c.set_key=json_extract(k.value,'$[0]') AND c.edition=json_extract(k.value,'$[1]')
    WHERE ${qualifiedPortrait}`).bind(JSON.stringify(pairs)).all<EditionRow>()
  return new Map(rows.results.map(c => [portraitKey(c.set_key,c.edition),{...c, art:artUrl(c.set_key,c.edition)}]))
}

export async function portraitBook(db: D1Database, uid: number) {
  const rows = await db.prepare(`SELECT ps.set_key,ps.label,COALESCE(NULLIF(u.nick,''),NULLIF(u.name,''),u.username) AS name,
      c.edition,c.title,dc.best_card_id,COALESCE(dc.count,0) AS copies
    FROM draw_portrait_sets ps JOIN users u ON u.id=ps.user_id JOIN draw_portrait_cards c ON c.set_key=ps.set_key
    LEFT JOIN draw_collection dc ON dc.user_id=? AND dc.theme='jinhuan'
      AND dc.char_key='portrait:'||c.set_key||':'||c.edition
      AND dc.rarity=CASE WHEN c.edition='special' THEN 'UR' ELSE upper(c.edition) END
    WHERE ${visible} ORDER BY ps.label,ps.set_key,instr('|n|r|sr|ssr|ur|special|','|'||c.edition||'|')`).bind(uid)
    .all<{set_key:string;name:string;label:string;edition:Edition;title:string;best_card_id:string|null;copies:number}>()
  return rows.results.map(c=>({...c, edition_name:EDITION_LABEL[c.edition]}))
}

export async function portraitArt(db: D1Database, set: string, edition: string) {
  return db.prepare(`SELECT a.webp FROM draw_portrait_art a JOIN draw_portrait_sets ps ON ps.set_key=a.set_key
    JOIN users u ON u.id=ps.user_id WHERE a.set_key=? AND a.edition=? AND ${visible}`).bind(set,edition).first<ArrayBuffer>('webp')
}
