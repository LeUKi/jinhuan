import {fail} from '../lib/http'
import {EDITION_LABEL,visiblePortrait,type Edition} from './draw-portraits'

const SCENES = [{id:'parlor',name:'起居室',at:0},{id:'glasshouse',name:'温室',at:4},{id:'loft',name:'阁楼',at:9}]
const FURNITURE = [
  {id:'frame',name:'挂画框',at:0}, {id:'armchair',name:'扶手椅',at:1},
  {id:'bookcase',name:'藏画书柜',at:2}, {id:'fern',name:'盆栽蕨',at:3},
  {id:'lamp',name:'落地灯',at:5}, {id:'tea-table',name:'茶几',at:8}, {id:'globe',name:'星球仪',at:12},
]
const WALL = ['wall-left','wall-center','wall-right']
const FLOOR = ['back-left','back-center','back-right','front-left','front-center','front-right']
const CREDITS = '(SELECT COUNT(*) FROM hero_room_acquisitions WHERE user_id=?1)'
const VISIBLE = `heroes_cards h JOIN draw_portrait_sets ps ON ps.set_key=h.set_key AND ps.user_id=h.subject_id
  JOIN users u ON u.id=ps.user_id JOIN draw_portrait_cards pc ON pc.set_key=h.set_key AND pc.edition=h.edition
  JOIN draw_portrait_art a ON a.set_key=pc.set_key AND a.edition=pc.edition`
const AVAILABLE = `${visiblePortrait} AND NOT EXISTS(SELECT 1 FROM heroes_spent_cards spent WHERE spent.card_id=h.id)`
type CardRow={id:string;title:string;edition:Edition; mounted_theme?:string|null; mounted_scene?:string|null; mounted_slot?:string|null}
function cardView(c:CardRow) {
  return {id:c.id,title:c.title,edition:c.edition,edition_name:EDITION_LABEL[c.edition],art:'/api/heroes/cards/'+c.id+'/art',
    mounted:c.mounted_slot?{theme:c.mounted_theme,scene:c.mounted_scene,slot:c.mounted_slot}:null}
}
function place(theme:unknown,scene:unknown) {
  if(theme!=='cyber' && theme!=='pastoral') return fail(400,'请选择小屋风格')
  const room=SCENES.find(r=>r.id===scene) ?? fail(400,'请选择房间')
  return {theme,room}
}
const init=(db:D1Database,uid:number)=>db.prepare('INSERT OR IGNORE INTO hero_rooms(user_id) VALUES(?)').bind(uid)
export async function roomState(db:D1Database,uid:number) {
  if(!await db.prepare('SELECT 1 FROM hero_rooms WHERE user_id=?').bind(uid).first()) await init(db,uid).run()
  const [config,progress,objects,displays]=await db.batch([
    db.prepare('SELECT theme,scene FROM hero_rooms WHERE user_id=?').bind(uid),
    db.prepare(`SELECT ${CREDITS} AS earned`).bind(uid),
    db.prepare(`SELECT p.furniture,p.position,d.card_id IS NOT NULL AS framed
      FROM hero_rooms r JOIN hero_room_placements p USING(user_id,theme,scene)
      LEFT JOIN hero_room_displays d ON d.user_id=r.user_id AND d.theme=r.theme AND d.scene=r.scene AND d.slot=p.furniture
      WHERE r.user_id=?`).bind(uid),
    db.prepare(`SELECT h.id,pc.title,h.edition,d.slot FROM ${VISIBLE}
      JOIN hero_room_displays d ON d.card_id=h.id AND d.user_id=h.user_id
      JOIN hero_rooms r ON r.user_id=d.user_id AND r.theme=d.theme AND r.scene=d.scene
      WHERE r.user_id=? AND ${AVAILABLE}`).bind(uid),
  ])
  const shown=new Map((displays.results as (CardRow & {slot:string})[]).map(c=>[c.slot,cardView(c)]))
  const earned=(progress.results[0] as {earned:number}).earned
  return {...config.results[0] as {theme:string;scene:string},earned,level:SCENES.filter(s=>s.at<=earned).length,
    scenes:SCENES,furniture:FURNITURE,placements:(objects.results as {furniture:string;position:string;framed:number}[]).map(o=>({
      furniture:o.furniture,position:o.position,framed:!!o.framed,card:shown.get(o.furniture)??null}))}
}
export async function roomCards(db:D1Database,uid:number,offset:number) {
  const filter=`FROM ${VISIBLE} WHERE h.user_id=? AND ${AVAILABLE}`
  const [total,cards]=await db.batch([
    db.prepare(`SELECT COUNT(*) AS n ${filter}`).bind(uid),
    db.prepare(`SELECT h.id,h.edition,pc.title,d.theme AS mounted_theme,d.scene AS mounted_scene,d.slot AS mounted_slot FROM ${VISIBLE}
      LEFT JOIN hero_room_displays d ON d.card_id=h.id WHERE h.user_id=? AND ${AVAILABLE}
      ORDER BY h.created_at DESC,h.id DESC LIMIT 24 OFFSET ?`).bind(uid,offset),
  ])
  return {total:(total.results[0] as {n:number}).n,cards:(cards.results as CardRow[]).map(cardView),offset,limit:24}
}
export async function setRoomView(db:D1Database,uid:number,b:Record<string,unknown>) {
  const {theme,room}=place(b.theme,b.scene)
  const [,update]=await db.batch([init(db,uid),db.prepare(`UPDATE hero_rooms SET theme=?2,scene=?3 WHERE user_id=?1 AND ${CREDITS}>=?4`)
    .bind(uid,theme,room.id,room.at)])
  if(!update.meta.changes) return fail(409,'房间尚未解锁')
  return roomState(db,uid)
}
export async function setRoomFurniture(db:D1Database,uid:number,b:Record<string,unknown>) {
  const {theme,room}=place(b.theme,b.scene)
  const item=FURNITURE.find(x=>x.id===b.furniture) ?? fail(400,'家具不存在')
  const position=b.position
  if(position!==null && (typeof position!=='string' || !(item.id==='frame'?WALL:FLOOR).includes(position))) return fail(400,'这件家具无法放在该位置')
  const bound=[uid,theme,room.id,item.id] as const
  const allowed=`EXISTS(SELECT 1 FROM hero_rooms r WHERE r.user_id=?1 AND r.theme=?2 AND r.scene=?3) AND ${CREDITS}>=?5`
  const mutation=position===null
    ? db.prepare(`DELETE FROM hero_room_placements WHERE user_id=?1 AND theme=?2 AND scene=?3 AND furniture=?4 AND ${allowed}
        AND NOT EXISTS(SELECT 1 FROM hero_room_displays WHERE user_id=?1 AND theme=?2 AND scene=?3 AND slot=?4)`).bind(...bound,Math.max(item.at,room.at))
    : db.prepare(`INSERT INTO hero_room_placements(user_id,theme,scene,furniture,position) SELECT ?1,?2,?3,?4,?6 WHERE ${allowed}
        AND NOT EXISTS(SELECT 1 FROM hero_room_placements WHERE user_id=?1 AND theme=?2 AND scene=?3 AND position=?6 AND furniture<>?4)
        ON CONFLICT(user_id,theme,scene,furniture) DO UPDATE SET position=excluded.position`).bind(...bound,Math.max(item.at,room.at),position)
  const [,changed]=await db.batch([init(db,uid),mutation])
  if(!changed.meta.changes) return fail(409,'请核对当前房间、家具和空位。收起家具前请先取下藏画。')
  return roomState(db,uid)
}
export async function setRoomDisplay(db:D1Database,uid:number,b:Record<string,unknown>) {
  const {theme,room}=place(b.theme,b.scene), slot=b.slot, id=b.card_id
  if(slot!=='frame' && slot!=='bookcase') return fail(400,'请选择画框或书柜')
  if(id!==null && (typeof id!=='string' || !/^[a-f0-9]{16}$/.test(id))) return fail(400,'藏品编号无效')
  const bound=[uid,theme,room.id,slot] as const
  const active='EXISTS(SELECT 1 FROM hero_rooms r WHERE user_id=?1 AND theme=?2 AND scene=?3)'
  const mutation=id===null
    ? db.prepare(`DELETE FROM hero_room_displays WHERE user_id=?1 AND theme=?2 AND scene=?3 AND slot=?4 AND ${active}`).bind(...bound)
    : db.prepare(`INSERT INTO hero_room_displays(user_id,theme,scene,slot,card_id)
        SELECT ?1,?2,?3,?4,h.id FROM ${VISIBLE} WHERE h.user_id=?1 AND h.id=?5 AND ${AVAILABLE} AND ${active}
        AND ${CREDITS}>=?6 AND EXISTS(SELECT 1 FROM hero_room_placements WHERE user_id=?1 AND theme=?2 AND scene=?3 AND furniture=?4)
        AND NOT EXISTS(SELECT 1 FROM hero_room_displays d WHERE d.card_id=h.id AND (d.theme<>?2 OR d.scene<>?3 OR d.slot<>?4 OR d.user_id<>?1))
        ON CONFLICT(user_id,theme,scene,slot) DO UPDATE SET card_id=excluded.card_id`).bind(...bound,id,Math.max(room.at,slot==='bookcase'?2:0))
  const [,changed]=await db.batch([init(db,uid),mutation])
  if(!changed.meta.changes) return fail(409,'藏画或展位不可用，请先检查藏品与已有装裱。')
  return roomState(db,uid)
}
