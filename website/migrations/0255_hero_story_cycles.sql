CREATE TABLE IF NOT EXISTS hero_story_cycles (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, lead TEXT NOT NULL,
  motif TEXT NOT NULL, position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS hero_story_cast (
  cycle_id TEXT NOT NULL REFERENCES hero_story_cycles(id) ON DELETE CASCADE,
  set_key TEXT NOT NULL, subject_id INTEGER NOT NULL REFERENCES users(id),
  PRIMARY KEY(cycle_id,set_key)
);
CREATE TABLE IF NOT EXISTS hero_story_scenes (
  cycle_id TEXT NOT NULL REFERENCES hero_story_cycles(id) ON DELETE CASCADE,
  step INTEGER NOT NULL, setting TEXT NOT NULL, title TEXT NOT NULL,
  body TEXT NOT NULL, witness TEXT NOT NULL, counterpoint TEXT NOT NULL,
  PRIMARY KEY(cycle_id,step)
);
