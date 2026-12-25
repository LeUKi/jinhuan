-- 群聊牌局：桌面快照用来在服务器重启后接着打，战绩每局每人一行。
CREATE TABLE chat_duel_tables (
  id TEXT PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  data TEXT NOT NULL, updated_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE chat_duel_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id TEXT NOT NULL, group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL, hero TEXT NOT NULL, identity TEXT NOT NULL, players INTEGER NOT NULL, humans INTEGER NOT NULL,
  won INTEGER NOT NULL CHECK(won IN (0,1)), finished_at INTEGER NOT NULL,
  UNIQUE(match_id,user_id)
);
CREATE INDEX chat_duel_results_group ON chat_duel_results(group_id,user_id);
