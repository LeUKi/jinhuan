-- One person may appear in several independently eligible six-edition sets.
-- Copy the complete FK tree before dropping its leaves. Foreign keys stay enabled.
CREATE TABLE portrait_0257_guard (ok INTEGER NOT NULL CHECK(ok=1));
INSERT INTO portrait_0257_guard SELECT NOT EXISTS (
  SELECT 1 FROM sqlite_schema WHERE tbl_name IN ('draw_portrait_sets','draw_portrait_cards','draw_portrait_art','hero_card_finish')
  AND (type='trigger' OR (type='index' AND sql IS NOT NULL AND name<>'idx_draw_portrait_sets_user'))
);
INSERT INTO portrait_0257_guard SELECT NOT EXISTS (
  SELECT 1 FROM sqlite_schema s JOIN pragma_foreign_key_list(s.name) f
  WHERE s.type='table' AND f."table" IN ('draw_portrait_sets','draw_portrait_cards','draw_portrait_art','hero_card_finish')
    AND NOT ((s.name='draw_portrait_cards' AND f."table"='draw_portrait_sets')
      OR (s.name IN ('draw_portrait_art','hero_card_finish') AND f."table"='draw_portrait_cards'))
);

CREATE TABLE portrait_0257_sets (
  set_key TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL CHECK(group_id IN (1,8)),
  label TEXT NOT NULL
);
CREATE TABLE portrait_0257_cards (
  set_key TEXT NOT NULL REFERENCES portrait_0257_sets(set_key) ON DELETE CASCADE,
  edition TEXT NOT NULL CHECK(edition IN ('n','r','sr','ssr','ur','special')),
  title TEXT NOT NULL, story TEXT NOT NULL, art TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('tap','trace','hold','swipe','align','pulse')),
  action_label TEXT NOT NULL, action_result TEXT NOT NULL, color TEXT NOT NULL,
  PRIMARY KEY(set_key,edition)
);
CREATE TABLE portrait_0257_art (
  set_key TEXT NOT NULL, edition TEXT NOT NULL, webp BLOB NOT NULL,
  PRIMARY KEY(set_key,edition),
  FOREIGN KEY(set_key,edition) REFERENCES portrait_0257_cards(set_key,edition) ON DELETE CASCADE
);
CREATE TABLE portrait_0257_finish (
  set_key TEXT NOT NULL, edition TEXT NOT NULL,
  motif TEXT CHECK(motif IN ('rivercraft','windline','lakeseal')),
  points TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(points) AND json_type(points)='array' AND json_array_length(points)<=4),
  PRIMARY KEY(set_key,edition),
  FOREIGN KEY(set_key,edition) REFERENCES portrait_0257_cards(set_key,edition) ON DELETE CASCADE
);
-- SELECT * intentionally rejects unexpected extra source columns before any old table is removed.
INSERT INTO portrait_0257_sets SELECT * FROM draw_portrait_sets;
INSERT INTO portrait_0257_cards SELECT * FROM draw_portrait_cards;
INSERT INTO portrait_0257_art SELECT * FROM draw_portrait_art;
INSERT INTO portrait_0257_finish SELECT * FROM hero_card_finish;
INSERT INTO portrait_0257_guard SELECT NOT EXISTS(SELECT * FROM draw_portrait_sets EXCEPT SELECT * FROM portrait_0257_sets);
INSERT INTO portrait_0257_guard SELECT NOT EXISTS(SELECT * FROM draw_portrait_cards EXCEPT SELECT * FROM portrait_0257_cards);
INSERT INTO portrait_0257_guard SELECT NOT EXISTS(SELECT * FROM hero_card_finish EXCEPT SELECT * FROM portrait_0257_finish);
INSERT INTO portrait_0257_guard SELECT (SELECT count(*) FROM draw_portrait_art)=(SELECT count(*) FROM portrait_0257_art)
  AND NOT EXISTS (SELECT 1 FROM draw_portrait_art old LEFT JOIN portrait_0257_art fresh USING(set_key,edition) WHERE old.webp IS NOT fresh.webp);

DROP TABLE hero_card_finish;
DROP TABLE draw_portrait_art;
DROP TABLE draw_portrait_cards;
DROP TABLE draw_portrait_sets;
ALTER TABLE portrait_0257_sets RENAME TO draw_portrait_sets;
ALTER TABLE portrait_0257_cards RENAME TO draw_portrait_cards;
ALTER TABLE portrait_0257_art RENAME TO draw_portrait_art;
ALTER TABLE portrait_0257_finish RENAME TO hero_card_finish;
CREATE INDEX idx_draw_portrait_sets_user ON draw_portrait_sets(user_id);
INSERT INTO portrait_0257_guard SELECT NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('draw_portrait_sets'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('draw_portrait_cards'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('draw_portrait_art'))
  AND NOT EXISTS(SELECT 1 FROM pragma_foreign_key_check('hero_card_finish'));
DROP TABLE portrait_0257_guard;
