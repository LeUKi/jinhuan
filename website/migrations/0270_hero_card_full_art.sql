CREATE TABLE hero_card_full_art (
  set_key TEXT NOT NULL,
  edition TEXT NOT NULL,
  webp BLOB NOT NULL,
  PRIMARY KEY(set_key,edition),
  FOREIGN KEY(set_key,edition) REFERENCES draw_portrait_cards(set_key,edition) ON DELETE CASCADE
) WITHOUT ROWID;
