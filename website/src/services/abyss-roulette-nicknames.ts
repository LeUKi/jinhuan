import { now } from '../lib/time'

type Db = { prepare(sql:string):any }
type Person = Record<string,any>
export type RouletteNickname = { suffix:string; expires_at:number }

export async function rouletteNicknames(db:Db,ids:Iterable<number>) {
  const unique=[...new Set(ids)].filter(id=>Number.isSafeInteger(id)&&id>0)
  if (!unique.length) return new Map<number,RouletteNickname>()
  const {results}=await db.prepare(`SELECT user_id,suffix,expires_at FROM abyss_roulette_nicknames
    WHERE user_id IN (SELECT value FROM json_each(?)) AND expires_at>?`)
    .bind(JSON.stringify(unique),now()).all()
  return new Map<number,RouletteNickname>(results.map((r:any)=>[r.user_id,{suffix:r.suffix,expires_at:r.expires_at}]))
}

// 只附展示状态，保留原名供资料编辑、@、链接和账号身份使用。
// 消息的 _uid 在匿名处理之前使用，绝不写入展示状态。
export async function decorateRouletteNicknames<T>(db:Db,data:T):Promise<T> {
  const people:Person[]=[]
  const walk=(value:any,depth=0)=>{
    if (!value||typeof value!=='object'||depth>14) return
    if (Array.isArray(value)) { value.forEach(x=>walk(x,depth+1)); return }
    if (typeof value.username==='string' && !value.ai && !value.anon?.generic) people.push(value)
    Object.values(value).forEach(x=>walk(x,depth+1))
  }
  walk(data)
  // 引用摘要的 id 是消息编号，只有内部 _uid 才能用于作者状态查询。
  const uid=(p:Person)=>Number(p._uid??p.user_id??(('text' in p||'body' in p)?0:p.id))
  const states=await rouletteNicknames(db,people.map(uid))
  for (const p of people) if (uid(p)>0) p.roulette_nickname=states.get(uid(p))??null
  return data
}
