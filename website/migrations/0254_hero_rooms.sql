-- 一张首次获得的旧卡或付费召唤卡记一次。进度不依赖卡片之后的展示或消耗状态。
CREATE TABLE IF NOT EXISTS hero_room_acquisitions (
  card_id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_hero_room_acquisitions_owner ON hero_room_acquisitions(user_id);
INSERT OR IGNORE INTO hero_room_acquisitions(card_id,user_id)
SELECT h.id,h.user_id FROM heroes_cards h
LEFT JOIN heroes_card_sources s ON s.card_id=h.id LEFT JOIN heroes_actions a ON a.id=s.action_id
WHERE a.kind='draw' OR (s.card_id IS NULL AND COALESCE(h.request_id,'') NOT GLOB '@hero:*');
CREATE TRIGGER IF NOT EXISTS hero_room_credit_legacy AFTER INSERT ON heroes_cards
WHEN COALESCE(NEW.request_id,'') NOT GLOB '@hero:*'
BEGIN
  INSERT OR IGNORE INTO hero_room_acquisitions(card_id,user_id) VALUES(NEW.id,NEW.user_id);
END;
CREATE TRIGGER IF NOT EXISTS hero_room_credit_draw AFTER INSERT ON heroes_card_sources
BEGIN
  INSERT OR IGNORE INTO hero_room_acquisitions(card_id,user_id)
  SELECT h.id,h.user_id FROM heroes_cards h JOIN heroes_actions a ON a.id=NEW.action_id
  WHERE h.id=NEW.card_id AND a.kind='draw' AND a.user_id=h.user_id;
END;

CREATE TABLE IF NOT EXISTS hero_rooms (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'cyber' CHECK(theme IN ('cyber','pastoral')),
  scene TEXT NOT NULL DEFAULT 'parlor' CHECK(scene IN ('parlor','glasshouse','loft'))
);
CREATE TABLE IF NOT EXISTS hero_room_placements (
  user_id INTEGER NOT NULL REFERENCES hero_rooms(user_id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'cyber' CHECK(theme IN ('cyber','pastoral')),
  scene TEXT NOT NULL CHECK(scene IN ('parlor','glasshouse','loft')),
  furniture TEXT NOT NULL,
  position TEXT NOT NULL,
  PRIMARY KEY(user_id,theme,scene,furniture),
  UNIQUE(user_id,theme,scene,position)
);
CREATE TRIGGER IF NOT EXISTS hero_room_starter AFTER INSERT ON hero_rooms
BEGIN
  INSERT INTO hero_room_placements(user_id,theme,scene,furniture,position)
  SELECT NEW.user_id,t.value,s.value,'frame','wall-center'
  FROM json_each('["cyber","pastoral"]') t CROSS JOIN json_each('["parlor","glasshouse","loft"]') s;
END;
CREATE TABLE IF NOT EXISTS hero_room_displays (
  user_id INTEGER NOT NULL,
  theme TEXT NOT NULL DEFAULT 'cyber' CHECK(theme IN ('cyber','pastoral')),
  scene TEXT NOT NULL,
  slot TEXT NOT NULL CHECK(slot IN ('frame','bookcase')),
  card_id TEXT NOT NULL UNIQUE REFERENCES heroes_cards(id) ON DELETE RESTRICT,
  PRIMARY KEY(user_id,theme,scene,slot),
  FOREIGN KEY(user_id,theme,scene,slot) REFERENCES hero_room_placements(user_id,theme,scene,furniture) ON DELETE CASCADE
);
CREATE TRIGGER IF NOT EXISTS hero_room_protect_framed BEFORE INSERT ON heroes_spent_cards
WHEN EXISTS(SELECT 1 FROM hero_room_displays WHERE card_id=NEW.card_id)
BEGIN SELECT RAISE(ABORT,'hero_card_framed'); END;
CREATE TRIGGER IF NOT EXISTS hero_room_check_display BEFORE INSERT ON hero_room_displays
WHEN NOT EXISTS(SELECT 1 FROM heroes_cards h WHERE h.id=NEW.card_id AND h.user_id=NEW.user_id)
  OR EXISTS(SELECT 1 FROM heroes_spent_cards WHERE card_id=NEW.card_id)
BEGIN SELECT RAISE(ABORT,'hero_unavailable'); END;
CREATE TRIGGER IF NOT EXISTS hero_room_check_display_update BEFORE UPDATE OF user_id,card_id ON hero_room_displays
WHEN NOT EXISTS(SELECT 1 FROM heroes_cards h WHERE h.id=NEW.card_id AND h.user_id=NEW.user_id)
  OR EXISTS(SELECT 1 FROM heroes_spent_cards WHERE card_id=NEW.card_id)
BEGIN SELECT RAISE(ABORT,'hero_unavailable'); END;
