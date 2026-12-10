import { Hono } from 'hono'
import type { Ctx } from '../types'
import { boundedJson, fail, sameOrigin } from '../lib/http'
import { now } from '../lib/time'
import { needUser } from '../services/auth'
import { consumeHeroes, drawHero, favoriteHero, heroArt, heroCard, heroCatalog, heroCollection, heroMaterials, heroesHome } from '../services/heroes'

export const heroes = new Hono<Ctx>()
const storyKey = /^[a-z0-9][a-z0-9_-]{0,63}$/

heroes.use('/api/heroes/*', async (c,next) => {
  c.header('cache-control','private, no-store')
  needUser(c)
  await next()
})
heroes.get('/api/heroes/home', async c => c.json(await heroesHome(c.env.DB,needUser(c).id)))
heroes.get('/api/heroes/catalog', async c => c.json(await heroCatalog(c.env.DB,needUser(c).id)))

function pageNumber(input:string|undefined, fallback:number, min:number, max:number) {
  if (input === undefined) return fallback
  const n = Number(input)
  if (!/^\d+$/.test(input) || !Number.isSafeInteger(n) || n<min || n>max) return fail(400,'分页参数无效')
  return n
}
heroes.get('/api/heroes/collection', async c => {
  const offset = pageNumber(c.req.query('offset'),0,0,Number.MAX_SAFE_INTEGER)
  const limit = pageNumber(c.req.query('limit'),60,1,100)
  return c.json(await heroCollection(c.env.DB,needUser(c).id,c.req.query('favorite')==='1',offset,limit,
    c.req.query('set_key') || null,c.req.query('edition') || null))
})
heroes.get('/api/heroes/cards/:id', async c => {
  const card = await heroCard(c.env.DB,needUser(c).id,c.req.param('id')) ?? fail(404,'英雄卡不存在或已收起')
  return c.json({card})
})
heroes.get('/api/heroes/cards/:id/art', async c => {
  const bytes = await heroArt(c.env.DB,c.req.param('id'),c.req.query('resolution')==='full') ?? fail(404,'英雄原画不存在或已收起')
  return c.body(new Uint8Array(bytes),200,{'content-type':'image/webp','cache-control':'private, no-store'})
})
heroes.post('/api/heroes/draw', async c => {
  sameOrigin(c)
  const user = needUser(c)
  if (user.silenced) return fail(403,'当前账号已禁言，暂不能召唤')
  const body = await boundedJson(c,512)
  if (typeof body.request_id !== 'string' || !/^[A-Za-z0-9_-]{8,80}$/.test(body.request_id)) return fail(400,'请求编号无效')
  const set = body.set_key ?? null
  if (set !== null && (typeof set !== 'string' || !storyKey.test(set))) return fail(400,'故事线编号无效')
  const count=body.count??1
  if(count!==1 && count!==10) return fail(400,'可选择单抽或十连')
  return c.json(await drawHero(c.env.DB,user.id,body.request_id,now(),set,count,body.confirmed_cost))
})
heroes.put('/api/heroes/cards/:id/favorite', async c => {
  sameOrigin(c)
  const body = await boundedJson(c,256)
  if (typeof body.on !== 'boolean') return fail(400,'请指定收藏状态')
  return c.json(await favoriteHero(c.env.DB,needUser(c).id,c.req.param('id'),body.on))
})
heroes.get('/api/heroes/materials',async c=>c.json(await heroMaterials(c.env.DB,needUser(c).id,c.req.query('edition')||null,
  pageNumber(c.req.query('offset'),0,0,Number.MAX_SAFE_INTEGER),pageNumber(c.req.query('limit'),60,1,100))))
for(const kind of ['recycle','forge'] as const) {
  heroes.post('/api/heroes/'+kind,async c=>{
    sameOrigin(c)
    const user=needUser(c)
    if(user.silenced) return fail(403,'当前账号已禁言，暂不能处理藏卡')
    const body=await boundedJson(c,2048),ids=body.card_ids
    if(typeof body.request_id!=='string'||!/^[A-Za-z0-9_-]{8,80}$/.test(body.request_id)) return fail(400,'请求编号无效')
    if(!Array.isArray(ids)||ids.length<1||ids.length>30||new Set(ids).size!==ids.length ||
      ids.some(id=>typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id))) return fail(400,'请选择不同的有效卡号')
    const set=body.set_key??null
    if(kind==='forge' && (ids.length!==3 || typeof set!=='string' || !storyKey.test(set))) return fail(400,'熔炼需要三张材料与目标故事')
    if(kind==='recycle' && set!==null) return fail(400,'销毁无需目标故事')
    return c.json(await consumeHeroes(c.env.DB,user.id,body.request_id,kind,ids,set as string|null,now()))
  })
}
