import { Hono } from 'hono'
import type { Ctx } from '../types'
import { needUser } from '../services/auth'
import { visiblePortrait } from '../services/draw-portraits'

export const heroStories = new Hono<Ctx>()

heroStories.get('/api/heroes/stories', async c => {
  needUser(c)
  c.header('Cache-Control', 'private, no-store')
  // A change in any contributor's eligibility or binding withdraws the whole crossover.
  const visible = `WITH eligible AS (
    SELECT ps.set_key,ps.user_id FROM draw_portrait_sets ps
    JOIN users u ON u.id=ps.user_id WHERE ${visiblePortrait}
  ), published AS (
    SELECT a.* FROM hero_story_cycles a
    WHERE EXISTS (SELECT 1 FROM hero_story_cast k WHERE k.cycle_id=a.id)
    AND NOT EXISTS (SELECT 1 FROM hero_story_cast k WHERE k.cycle_id=a.id AND
      NOT EXISTS (SELECT 1 FROM eligible e WHERE e.set_key=k.set_key AND e.user_id=k.subject_id))
  )`
  const [scenes, cast] = await c.env.DB.batch([
    c.env.DB.prepare(visible + ` SELECT p.id,p.title AS cycle_title,p.lead,p.motif,
      s.step,s.setting,s.title,s.body,s.witness,s.counterpoint FROM published p
      JOIN hero_story_scenes s ON s.cycle_id=p.id ORDER BY p.position,p.id,s.step`),
    c.env.DB.prepare(visible + ` SELECT k.cycle_id,k.set_key FROM published p
      JOIN hero_story_cast k ON k.cycle_id=p.id ORDER BY k.cycle_id,k.set_key`)
  ])
  type Scene = {step:number;setting:string;title:string;body:string;witness:string;counterpoint:string}
  type Cycle = {id:string;title:string;lead:string;motif:string;cast:string[];scenes:Scene[]}
  const cycles = new Map<string,Cycle>()
  for (const row of scenes.results as (Scene & {id:string;cycle_title:string;lead:string;motif:string})[]) {
    const {id,cycle_title,lead,motif,...scene} = row
    const cycle = cycles.get(id) ?? {id,title:cycle_title,lead,motif,cast:[],scenes:[]}
    cycle.scenes.push(scene)
    cycles.set(id,cycle)
  }
  for (const member of cast.results as {cycle_id:string;set_key:string}[]) {
    cycles.get(member.cycle_id)?.cast.push(member.set_key)
  }
  return c.json({cycles:[...cycles.values()]})
})
