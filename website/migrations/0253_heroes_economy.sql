CREATE TABLE IF NOT EXISTS heroes_pity (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  total_draws INTEGER NOT NULL CHECK(total_draws>=0),
  sr INTEGER NOT NULL CHECK(sr BETWEEN 0 AND 9),
  ur INTEGER NOT NULL CHECK(ur BETWEEN 0 AND 19),
  special INTEGER NOT NULL CHECK(special BETWEEN 0 AND 49)
);
CREATE TABLE IF NOT EXISTS heroes_actions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('draw','recycle','forge')),
  result_ids TEXT NOT NULL CHECK(json_valid(result_ids)),
  consumed_ids TEXT NOT NULL CHECK(json_valid(consumed_ids)),
  draw_meta TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(draw_meta)),
  cost INTEGER NOT NULL DEFAULT 0 CHECK(cost IN (0,2,20)),
  balance_after INTEGER,
  created_at INTEGER NOT NULL,
  ready INTEGER NOT NULL DEFAULT 0 CHECK(ready IN (0,1)),
  UNIQUE(user_id,request_id)
);
CREATE TABLE IF NOT EXISTS heroes_card_sources (
  card_id TEXT PRIMARY KEY REFERENCES heroes_cards(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES heroes_actions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_heroes_card_sources_action ON heroes_card_sources(action_id);
-- 保留实例及请求凭据供重试，所有游戏读接口均使用实时持有状态。
CREATE TABLE IF NOT EXISTS heroes_spent_cards (
  card_id TEXT PRIMARY KEY REFERENCES heroes_cards(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES heroes_actions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_heroes_spent_action ON heroes_spent_cards(action_id);
