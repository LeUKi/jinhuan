import {Hono} from 'hono'
import type {Ctx} from '../types'
import {boundedJson,fail,sameOrigin} from '../lib/http'
import {needUser} from '../services/auth'
import {roomCards,roomState,setRoomDisplay,setRoomFurniture,setRoomView} from '../services/hero-room'

export const heroesRoom=new Hono<Ctx>()
heroesRoom.use('/api/heroes/room*',async(c,next)=>{
  needUser(c)
  c.header('cache-control','private, no-store')
  await next()
})
heroesRoom.get('/api/heroes/room',async c=>c.json(await roomState(c.env.DB,needUser(c).id)))
heroesRoom.get('/api/heroes/room/cards',async c=>{
  const offset=c.req.query('offset')??'0'
  if(!/^\d{1,9}$/.test(offset)) return fail(400,'页码无效')
  return c.json(await roomCards(c.env.DB,needUser(c).id,Number(offset)))
})
for(const [path,save] of [['view',setRoomView],['placement',setRoomFurniture],['display',setRoomDisplay]] as const) {
  heroesRoom.put('/api/heroes/room/'+path,async c=>{
    sameOrigin(c)
    const u=needUser(c), body=await boundedJson(c,512)
    if(u.silenced) return fail(403,'当前账号无法布置小屋')
    if('user_id' in body) return fail(400,'只能布置自己的小屋')
    return c.json(await save(c.env.DB,u.id,body))
  })
}
