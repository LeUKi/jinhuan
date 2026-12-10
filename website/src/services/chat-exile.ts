import type { C } from '../types'
import { fail } from '../lib/http'
import { settleRouletteProbation } from './abyss-roulette-probation'

export const exileMutedText = '你已被驱逐至地狱修罗，禁言期间无法在本群发言'

export async function requireGroupSpeaking(c:C,gid:number,uid:number) {
  await settleRouletteProbation(c.env.DB,uid)
  const mute=await c.env.DB.prepare('SELECT 1 FROM chat_exile_mutes WHERE group_id=? AND user_id=? AND until_at>unixepoch()').bind(gid,uid).first()
  if(mute) fail(403,exileMutedText,'chat_exile_muted')
}

type ExileVoteView = { id:string; expires_at:number; state:'open'|'approved'|'expired'; yes:number; no:number; my_vote:0|1|null }
export async function chatExileViews(db:D1Database,uid:number,ids:string[]) {
  if(!ids.length) return new Map<string,Omit<ExileVoteView,'id'>>()
  const {results}=await db.prepare(`SELECT p.id,p.expires_at,
    CASE WHEN p.state='open' AND (p.expires_at<=unixepoch() OR NOT EXISTS(
      SELECT 1 FROM chat_members m WHERE m.group_id=p.group_id AND m.user_id=p.target_id
    )) THEN 'expired' ELSE p.state END AS state,
    count(CASE WHEN v.agree=1 THEN 1 END) AS yes,
    count(CASE WHEN v.agree=0 THEN 1 END) AS no,
    max(CASE WHEN v.user_id=?2 THEN v.agree END) AS my_vote
    FROM chat_exile_proposals p LEFT JOIN chat_exile_votes v ON v.proposal_id=p.id
    WHERE p.id IN (SELECT value FROM json_each(?1)) GROUP BY p.id`).bind(JSON.stringify(ids),uid).all<ExileVoteView>()
  return new Map(results.map(({id,...view})=>[id,view] as const))
}
