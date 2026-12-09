-- A fictional character has a name and no user or group binding. A NULL
-- subject on a card instance matches only that fictional set.
CREATE TABLE hero_character_0259_guard (ok INTEGER NOT NULL CHECK(ok=1));
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS (
  SELECT 1 FROM sqlite_schema s JOIN pragma_foreign_key_list(s.name) f
  WHERE s.type='table' AND f."table" IN (
    'draw_portrait_sets','draw_portrait_cards','draw_portrait_art','hero_card_finish',
    'heroes_cards','heroes_card_sources','heroes_spent_cards','hero_room_displays')
  AND NOT (
    (s.name='draw_portrait_cards' AND f."table"='draw_portrait_sets')
    OR (s.name IN ('draw_portrait_art','hero_card_finish') AND f."table"='draw_portrait_cards')
    OR (s.name IN ('heroes_card_sources','heroes_spent_cards','hero_room_displays') AND f."table"='heroes_cards'))
);
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS (
  SELECT 1 FROM sqlite_schema WHERE tbl_name IN (
    'draw_portrait_sets','draw_portrait_cards','draw_portrait_art','hero_card_finish',
    'heroes_cards','heroes_card_sources','heroes_spent_cards','hero_room_displays')
  AND ((type='index' AND sql IS NOT NULL AND name NOT IN (
    'idx_draw_portrait_sets_user','idx_heroes_cards_owner','idx_heroes_cards_editions',
    'idx_heroes_card_sources_action','idx_heroes_spent_action'))
  OR (type='trigger' AND name NOT IN (
    'hero_room_credit_legacy','hero_room_credit_draw','hero_room_protect_framed',
    'hero_room_check_display','hero_room_check_display_update')))
);

CREATE TABLE hero_character_0259_sets (
  set_key TEXT PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  group_id INTEGER,
  label TEXT NOT NULL,
  character_name TEXT,
  CHECK((user_id IS NOT NULL AND group_id IS NOT NULL AND group_id IN (1,8) AND character_name IS NULL)
    OR (user_id IS NULL AND group_id IS NULL AND character_name IS NOT NULL AND length(trim(character_name))>0))
);
CREATE TABLE hero_character_0259_cards (
  set_key TEXT NOT NULL REFERENCES hero_character_0259_sets(set_key) ON DELETE CASCADE,
  edition TEXT NOT NULL CHECK(edition IN ('n','r','sr','ssr','ur','special')),
  title TEXT NOT NULL, story TEXT NOT NULL, art TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('tap','trace','hold','swipe','align','pulse')),
  action_label TEXT NOT NULL, action_result TEXT NOT NULL, color TEXT NOT NULL,
  PRIMARY KEY(set_key,edition)
);
CREATE TABLE hero_character_0259_art (
  set_key TEXT NOT NULL, edition TEXT NOT NULL, webp BLOB NOT NULL,
  PRIMARY KEY(set_key,edition),
  FOREIGN KEY(set_key,edition) REFERENCES hero_character_0259_cards(set_key,edition) ON DELETE CASCADE
);
CREATE TABLE hero_character_0259_finish (
  set_key TEXT NOT NULL, edition TEXT NOT NULL,
  motif TEXT CHECK(motif IN ('rivercraft','windline','lakeseal')),
  points TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(points) AND json_type(points)='array' AND json_array_length(points)<=4),
  PRIMARY KEY(set_key,edition),
  FOREIGN KEY(set_key,edition) REFERENCES hero_character_0259_cards(set_key,edition) ON DELETE CASCADE
);
INSERT INTO hero_character_0259_sets SELECT set_key,user_id,group_id,label,NULL FROM draw_portrait_sets;
INSERT INTO hero_character_0259_cards SELECT * FROM draw_portrait_cards;
INSERT INTO hero_character_0259_art SELECT * FROM draw_portrait_art;
INSERT INTO hero_character_0259_finish SELECT * FROM hero_card_finish;
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT *,NULL FROM draw_portrait_sets EXCEPT SELECT * FROM hero_character_0259_sets);
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT * FROM draw_portrait_cards EXCEPT SELECT * FROM hero_character_0259_cards);
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT * FROM hero_card_finish EXCEPT SELECT * FROM hero_character_0259_finish);
INSERT INTO hero_character_0259_guard SELECT (SELECT count(*) FROM draw_portrait_art)=(SELECT count(*) FROM hero_character_0259_art)
  AND NOT EXISTS (SELECT 1 FROM draw_portrait_art old LEFT JOIN hero_character_0259_art fresh USING(set_key,edition) WHERE old.webp IS NOT fresh.webp);

DROP TABLE hero_card_finish;
DROP TABLE draw_portrait_art;
DROP TABLE draw_portrait_cards;
DROP TABLE draw_portrait_sets;
ALTER TABLE hero_character_0259_sets RENAME TO draw_portrait_sets;
ALTER TABLE hero_character_0259_cards RENAME TO draw_portrait_cards;
ALTER TABLE hero_character_0259_art RENAME TO draw_portrait_art;
ALTER TABLE hero_character_0259_finish RENAME TO hero_card_finish;
CREATE INDEX idx_draw_portrait_sets_user ON draw_portrait_sets(user_id);
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('draw_portrait_sets'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('draw_portrait_cards'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('draw_portrait_art'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('hero_card_finish'));

CREATE TABLE hero_character_0259_heroes_cards (
  id TEXT PRIMARY KEY NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  set_key TEXT NOT NULL,
  edition TEXT NOT NULL CHECK(edition IN ('n','r','sr','ssr','ur','special')),
  favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)),
  created_at INTEGER NOT NULL,
  request_id TEXT,
  request_set TEXT,
  UNIQUE(user_id, request_id)
);
CREATE TABLE hero_character_0259_heroes_card_sources (
  card_id TEXT PRIMARY KEY REFERENCES hero_character_0259_heroes_cards(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES heroes_actions(id) ON DELETE CASCADE
);
CREATE TABLE hero_character_0259_heroes_spent_cards (
  card_id TEXT PRIMARY KEY REFERENCES hero_character_0259_heroes_cards(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES heroes_actions(id) ON DELETE CASCADE
);
CREATE TABLE hero_character_0259_hero_room_displays (
  user_id INTEGER NOT NULL,
  theme TEXT NOT NULL DEFAULT 'cyber' CHECK(theme IN ('cyber','pastoral')),
  scene TEXT NOT NULL,
  slot TEXT NOT NULL CHECK(slot IN ('frame','bookcase')),
  card_id TEXT NOT NULL UNIQUE REFERENCES hero_character_0259_heroes_cards(id) ON DELETE RESTRICT,
  PRIMARY KEY(user_id,theme,scene,slot),
  FOREIGN KEY(user_id,theme,scene,slot) REFERENCES hero_room_placements(user_id,theme,scene,furniture) ON DELETE CASCADE
);
INSERT INTO hero_character_0259_heroes_cards SELECT * FROM heroes_cards;
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT * FROM heroes_cards EXCEPT SELECT * FROM hero_character_0259_heroes_cards);
INSERT INTO hero_character_0259_heroes_card_sources SELECT * FROM heroes_card_sources;
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT * FROM heroes_card_sources EXCEPT SELECT * FROM hero_character_0259_heroes_card_sources);
INSERT INTO hero_character_0259_heroes_spent_cards SELECT * FROM heroes_spent_cards;
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT * FROM heroes_spent_cards EXCEPT SELECT * FROM hero_character_0259_heroes_spent_cards);
INSERT INTO hero_character_0259_hero_room_displays SELECT * FROM hero_room_displays;
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT * FROM hero_room_displays EXCEPT SELECT * FROM hero_character_0259_hero_room_displays);

DROP TRIGGER hero_room_credit_legacy;
DROP TRIGGER hero_room_credit_draw;
DROP TRIGGER hero_room_protect_framed;
DROP TRIGGER hero_room_check_display;
DROP TRIGGER hero_room_check_display_update;
DROP TABLE hero_room_displays;
DROP TABLE heroes_spent_cards;
DROP TABLE heroes_card_sources;
DROP TABLE heroes_cards;
ALTER TABLE hero_character_0259_heroes_cards RENAME TO heroes_cards;
ALTER TABLE hero_character_0259_heroes_card_sources RENAME TO heroes_card_sources;
ALTER TABLE hero_character_0259_heroes_spent_cards RENAME TO heroes_spent_cards;
ALTER TABLE hero_character_0259_hero_room_displays RENAME TO hero_room_displays;
CREATE INDEX idx_heroes_cards_owner ON heroes_cards(user_id,created_at DESC,id DESC);
CREATE INDEX idx_heroes_cards_editions ON heroes_cards(user_id,set_key,edition,subject_id);

CREATE INDEX idx_heroes_card_sources_action ON heroes_card_sources(action_id);
CREATE INDEX idx_heroes_spent_action ON heroes_spent_cards(action_id);

CREATE TRIGGER hero_room_credit_legacy AFTER INSERT ON heroes_cards
WHEN COALESCE(NEW.request_id,'') NOT GLOB '@hero:*'
BEGIN
  INSERT OR IGNORE INTO hero_room_acquisitions(card_id,user_id) VALUES(NEW.id,NEW.user_id);
END;
CREATE TRIGGER hero_room_credit_draw AFTER INSERT ON heroes_card_sources
BEGIN
  INSERT OR IGNORE INTO hero_room_acquisitions(card_id,user_id)
  SELECT h.id,h.user_id FROM heroes_cards h JOIN heroes_actions a ON a.id=NEW.action_id
  WHERE h.id=NEW.card_id AND a.kind='draw' AND a.user_id=h.user_id;
END;
CREATE TRIGGER hero_room_protect_framed BEFORE INSERT ON heroes_spent_cards
WHEN EXISTS(SELECT 1 FROM hero_room_displays WHERE card_id=NEW.card_id)
BEGIN SELECT RAISE(ABORT,'hero_card_framed'); END;
CREATE TRIGGER hero_room_check_display BEFORE INSERT ON hero_room_displays
WHEN NOT EXISTS(SELECT 1 FROM heroes_cards h WHERE h.id=NEW.card_id AND h.user_id=NEW.user_id)
  OR EXISTS(SELECT 1 FROM heroes_spent_cards WHERE card_id=NEW.card_id)
BEGIN SELECT RAISE(ABORT,'hero_unavailable'); END;
CREATE TRIGGER hero_room_check_display_update BEFORE UPDATE OF user_id,card_id ON hero_room_displays
WHEN NOT EXISTS(SELECT 1 FROM heroes_cards h WHERE h.id=NEW.card_id AND h.user_id=NEW.user_id)
  OR EXISTS(SELECT 1 FROM heroes_spent_cards WHERE card_id=NEW.card_id)
BEGIN SELECT RAISE(ABORT,'hero_unavailable'); END;

INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('heroes_cards'));
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('heroes_card_sources'));
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('heroes_spent_cards'));
INSERT INTO hero_character_0259_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('hero_room_displays'));
DROP TABLE hero_character_0259_guard;
