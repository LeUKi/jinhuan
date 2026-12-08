-- 英雄殿独立拥有卡片；0251 的人物、原画与版位继续作为内容来源。
CREATE TABLE IF NOT EXISTS heroes_cards (
  id TEXT PRIMARY KEY NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  set_key TEXT NOT NULL,
  edition TEXT NOT NULL CHECK(edition IN ('n','r','sr','ssr','ur','special')),
  favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)),
  created_at INTEGER NOT NULL,
  request_id TEXT,
  request_set TEXT,
  UNIQUE(user_id, request_id)
);
CREATE INDEX IF NOT EXISTS idx_heroes_cards_owner ON heroes_cards(user_id,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS idx_heroes_cards_editions ON heroes_cards(user_id,set_key,edition,subject_id);

-- 沿用原卡号、星标与取得时间；旧卡仍保留原有序号、六维、分数与开包批次。
INSERT INTO heroes_cards(id,user_id,subject_id,set_key,edition,favorite,created_at)
SELECT c.id,c.user_id,ps.user_id,pc.set_key,pc.edition,c.favorite,c.created_at
FROM draw_cards c
JOIN draw_portrait_sets ps ON ps.user_id=c.target_user_id
JOIN draw_portrait_cards pc ON pc.set_key=ps.set_key AND c.char_key='portrait:'||pc.set_key||':'||pc.edition
WHERE c.theme='jinhuan' AND c.char_key GLOB 'portrait:*'
ON CONFLICT(id) DO NOTHING;

-- 仅修复正展示迁移卡的旧最佳卡指针。旧余额、抽数、经验与批次继续保留。
UPDATE draw_players AS p SET (best_card_id,best_score) = (
  SELECT top_card.id,COALESCE(top_card.score,0)
  FROM (SELECT 1) seed LEFT JOIN draw_cards top_card ON top_card.id=(
    SELECT c.id FROM draw_cards c
    WHERE c.user_id=p.user_id AND c.char_key NOT GLOB 'portrait:*'
    ORDER BY c.score DESC,c.created_at,c.batch_idx,c.id LIMIT 1
  )
)
WHERE p.best_card_id IN (SELECT id FROM heroes_cards WHERE request_id IS NULL);
