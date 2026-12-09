import {fail} from '../lib/http'

export const activityDay = (seconds:number) => Math.floor((seconds + 28800) / 86400)
export const activityDayStart = (day:number) => day * 86400 - 28800
export const activityNames = ['尚未评级','基础 1 级','基础 2 级','基础 3 级','特殊 4 级','特殊 5 级']

export const activityRequirements = [
  {level:1,login_days:3,messages:25},
  {level:2,login_days:7,messages:100},
  {level:3,login_days:15,messages:252},
  {level:4,login_days:15,messages:252,posts:5,participation:20,received:15,contribution:160},
  {level:5,login_days:15,messages:252,posts:12,participation:50,received:50,contribution:440},
] as const

type Counts = {login_days:number;messages:number;posts:number;comments:number;replies:number;reactions:number;received:number;adopted:number}
export function activityLevel(counts:Counts) {
  const participation=counts.comments+counts.replies
  const contribution=10*counts.posts+2*counts.comments+2*counts.replies+
    Math.min(30,counts.reactions)+2*counts.received+25*counts.adopted
  const totals={...counts,participation,contribution}
  const level=activityRequirements.reduce<number>((highest,row)=> {
    const {level,...criteria}=row
    return Object.entries(criteria).every(([key,minimum])=>totals[key as keyof typeof totals]>=minimum) ? level : highest
  },0)
  return {...totals,level,name:activityNames[level]}
}

const activityBase = `SELECT
  (SELECT count(*) FROM site_activity_login_days WHERE user_id=?1) AS login_days,
  COALESCE((SELECT messages FROM site_activity_chat_totals WHERE user_id=?1),0) AS messages`

export async function baseActivity(db:D1Database,uid:number) {
  return (await db.prepare(activityBase).bind(uid).first<Pick<Counts,'login_days'|'messages'>>())!
}

export async function siteActivity(db:D1Database,uid:number) {
  const counts=await db.prepare(activityBase+`,
    (SELECT count(*) FROM memes WHERE author_id=?1 AND hidden=0 AND ld_post_id IS NULL) AS posts,
    (SELECT count(*) FROM comments c JOIN memes m ON m.id=c.meme_id
      WHERE c.user_id=?1 AND c.deleted=0 AND c.ai_job_id IS NULL AND m.hidden=0 AND m.author_id IS NOT ?1) AS comments,
    (SELECT count(*) FROM short_replies r JOIN memes m ON m.id=r.meme_id
      WHERE r.user_id=?1 AND m.hidden=0 AND m.author_id IS NOT ?1) AS replies,
    (SELECT count(*) FROM (
      SELECT l.meme_id FROM likes l JOIN memes m ON m.id=l.meme_id
        WHERE l.user_id=?1 AND m.hidden=0 AND m.author_id IS NOT ?1
      UNION
      SELECT r.meme_id FROM reactions r JOIN memes m ON m.id=r.meme_id
        WHERE r.user_id=?1 AND m.hidden=0 AND m.author_id IS NOT ?1
    )) AS reactions,
    (SELECT count(*) FROM (
      SELECT m.id,l.user_id FROM memes m JOIN likes l ON l.meme_id=m.id JOIN users u ON u.id=l.user_id
        WHERE m.author_id=?1 AND m.hidden=0 AND m.ld_post_id IS NULL AND u.kind='user' AND u.disabled=0 AND l.user_id<>?1
      UNION
      SELECT m.id,r.user_id FROM memes m JOIN reactions r ON r.meme_id=m.id JOIN users u ON u.id=r.user_id
        WHERE m.author_id=?1 AND m.hidden=0 AND m.ld_post_id IS NULL AND u.kind='user' AND u.disabled=0 AND r.user_id<>?1
      UNION
      SELECT m.id,c.user_id FROM memes m JOIN comments c ON c.meme_id=m.id JOIN users u ON u.id=c.user_id
        WHERE m.author_id=?1 AND m.hidden=0 AND m.ld_post_id IS NULL AND u.kind='user' AND u.disabled=0 AND c.user_id<>?1 AND c.deleted=0 AND c.ai_job_id IS NULL
      UNION
      SELECT m.id,r.user_id FROM memes m JOIN short_replies r ON r.meme_id=m.id JOIN users u ON u.id=r.user_id
        WHERE m.author_id=?1 AND m.hidden=0 AND m.ld_post_id IS NULL AND u.kind='user' AND u.disabled=0 AND r.user_id<>?1
    )) AS received,
    (SELECT count(*) FROM road_items WHERE user_id=?1 AND hidden=0 AND source_hidden=0 AND status='done') AS adopted`)
    .bind(uid).first<Counts>()
  return activityLevel(counts!)
}

export async function markActivityToday(db:D1Database,uid:number,time:number) {
  await db.prepare('INSERT OR IGNORE INTO site_activity_login_days VALUES(?,?)').bind(uid,activityDay(time)).run()
}

export async function requireActivity(db:D1Database,uid:number,level:3|5) {
  const totals=level===3?await baseActivity(db,uid):await siteActivity(db,uid)
  if(level===5 && 'level' in totals && totals.level===5) return
  if(level===3 && totals.login_days>=activityRequirements[2].login_days && totals.messages>=activityRequirements[2].messages) return
  fail(403,level===3 ? '需要基础 3 级：累计登录 15 天、群聊发言 252 条' : '开放申请时，仅特殊 5 级可申请加入','chat_activity_required')
}
