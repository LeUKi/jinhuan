-- Store the actual integer charge on every new receipt and retain all historic prices.
CREATE TABLE hero_cost_0258_guard(ok INTEGER NOT NULL CHECK(ok=1));
INSERT INTO hero_cost_0258_guard SELECT NOT EXISTS (
  SELECT 1 FROM sqlite_schema s JOIN pragma_foreign_key_list(s.name) f
  WHERE s.type='table' AND f."table" IN ('heroes_actions','heroes_card_sources','heroes_spent_cards')
    AND NOT (s.name IN ('heroes_card_sources','heroes_spent_cards') AND f."table"='heroes_actions')
);
INSERT INTO hero_cost_0258_guard SELECT NOT EXISTS (
  SELECT 1 FROM sqlite_schema
  WHERE tbl_name IN ('heroes_actions','heroes_card_sources','heroes_spent_cards')
    AND ((type='trigger' AND name NOT IN ('hero_room_credit_draw','hero_room_protect_framed'))
      OR (type='index' AND sql IS NOT NULL AND name NOT IN ('idx_heroes_card_sources_action','idx_heroes_spent_action')))
);

CREATE TABLE hero_cost_0258_actions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('draw','recycle','forge')),
  result_ids TEXT NOT NULL CHECK(json_valid(result_ids)),
  consumed_ids TEXT NOT NULL CHECK(json_valid(consumed_ids)),
  draw_meta TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(draw_meta)),
  cost INTEGER NOT NULL DEFAULT 0 CHECK(typeof(cost)='integer' AND cost>=0),
  balance_after INTEGER,
  created_at INTEGER NOT NULL,
  ready INTEGER NOT NULL DEFAULT 0 CHECK(ready IN (0,1)),
  UNIQUE(user_id,request_id)
);
CREATE TABLE hero_cost_0258_sources (
  card_id TEXT PRIMARY KEY REFERENCES heroes_cards(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES hero_cost_0258_actions(id) ON DELETE CASCADE
);
CREATE TABLE hero_cost_0258_spent (
  card_id TEXT PRIMARY KEY REFERENCES heroes_cards(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL REFERENCES hero_cost_0258_actions(id) ON DELETE CASCADE
);
INSERT INTO hero_cost_0258_actions SELECT * FROM heroes_actions;
INSERT INTO hero_cost_0258_sources SELECT * FROM heroes_card_sources;
INSERT INTO hero_cost_0258_spent SELECT * FROM heroes_spent_cards;
INSERT INTO hero_cost_0258_guard SELECT NOT EXISTS(SELECT * FROM heroes_actions EXCEPT SELECT * FROM hero_cost_0258_actions)
  AND NOT EXISTS(SELECT * FROM heroes_card_sources EXCEPT SELECT * FROM hero_cost_0258_sources)
  AND NOT EXISTS(SELECT * FROM heroes_spent_cards EXCEPT SELECT * FROM hero_cost_0258_spent);

DROP TRIGGER hero_room_credit_draw;
DROP TRIGGER hero_room_protect_framed;
DROP TRIGGER hero_room_check_display;
DROP TRIGGER hero_room_check_display_update;
DROP TABLE heroes_card_sources;
DROP TABLE heroes_spent_cards;
DROP TABLE heroes_actions;
ALTER TABLE hero_cost_0258_actions RENAME TO heroes_actions;
ALTER TABLE hero_cost_0258_sources RENAME TO heroes_card_sources;
ALTER TABLE hero_cost_0258_spent RENAME TO heroes_spent_cards;
CREATE INDEX idx_heroes_card_sources_action ON heroes_card_sources(action_id);
CREATE INDEX idx_heroes_spent_action ON heroes_spent_cards(action_id);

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

INSERT INTO hero_cost_0258_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('heroes_actions'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('heroes_card_sources'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('heroes_spent_cards'));
DROP TABLE hero_cost_0258_guard;
