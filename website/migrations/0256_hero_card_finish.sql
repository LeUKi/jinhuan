CREATE TABLE IF NOT EXISTS hero_card_finish (
  set_key TEXT NOT NULL,
  edition TEXT NOT NULL,
  motif TEXT CHECK(motif IN ('rivercraft')),
  points TEXT NOT NULL DEFAULT '[]' CHECK(
    json_valid(points) AND json_type(points) = 'array' AND json_array_length(points) <= 4
  ),
  PRIMARY KEY(set_key, edition),
  FOREIGN KEY(set_key, edition) REFERENCES draw_portrait_cards(set_key, edition) ON DELETE CASCADE
);
