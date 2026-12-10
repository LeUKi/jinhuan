ALTER TABLE abyss_roulette_matches ADD COLUMN turn_deadline INTEGER NOT NULL DEFAULT 0;
CREATE INDEX abyss_roulette_turn_timeout ON abyss_roulette_matches(turn_deadline) WHERE status='playing';
UPDATE abyss_roulette_matches SET turn_deadline=unixepoch()+60 WHERE status='playing';
CREATE TRIGGER abyss_roulette_turn_clock AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='waiting' AND NEW.status='playing' BEGIN
  UPDATE abyss_roulette_matches SET turn_deadline=unixepoch()+60 WHERE id=NEW.id;
END;
