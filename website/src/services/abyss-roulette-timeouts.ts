// 与普通胜负共用结算触发器，道具不会刷新本回合期限。
export async function settleRouletteTimeouts(db:D1Database) {
  const due="status='playing' AND turn_deadline>0 AND turn_deadline<=unixepoch() AND board IS NOT NULL"
  if(!await db.prepare(`SELECT 1 FROM abyss_roulette_matches WHERE ${due} AND id IN (SELECT id FROM abyss_roulette_live) LIMIT 1`).first()) return
  await db.prepare(`UPDATE abyss_roulette_matches SET status='finished',
    winner=1-json_extract(board,'$.turn'),finished_at=turn_deadline,expires_at=unixepoch()+600,version=version+1,
    board=json_set(board,'$.winner',1-json_extract(board,'$.turn'),'$.log[#]',
      json_object('seat',json_extract(board,'$.turn'),'text','出牌超时（60 秒），按认输结算。'))
    WHERE ${due} AND id IN (SELECT id FROM abyss_roulette_live)
      AND json_extract(board,'$.turn') IN (0,1)`).run()
}
