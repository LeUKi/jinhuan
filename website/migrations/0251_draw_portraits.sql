CREATE TABLE IF NOT EXISTS draw_portrait_sets (
  set_key TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL CHECK(group_id IN (1,8)),
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS draw_portrait_cards (
  set_key TEXT NOT NULL REFERENCES draw_portrait_sets(set_key) ON DELETE CASCADE,
  edition TEXT NOT NULL CHECK(edition IN ('n','r','sr','ssr','ur','special')),
  title TEXT NOT NULL, story TEXT NOT NULL, art TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('tap','trace','hold','swipe','align','pulse')),
  action_label TEXT NOT NULL, action_result TEXT NOT NULL, color TEXT NOT NULL,
  PRIMARY KEY(set_key,edition)
);
CREATE TABLE IF NOT EXISTS draw_portrait_art (
  set_key TEXT NOT NULL, edition TEXT NOT NULL, webp BLOB NOT NULL,
  PRIMARY KEY(set_key,edition),
  FOREIGN KEY(set_key,edition) REFERENCES draw_portrait_cards(set_key,edition) ON DELETE CASCADE
);
