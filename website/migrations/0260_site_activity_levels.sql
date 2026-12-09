CREATE TABLE site_activity_login_days (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  PRIMARY KEY(user_id,day)
) WITHOUT ROWID;

CREATE TABLE site_activity_chat_totals (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  messages INTEGER NOT NULL CHECK(messages>0)
);

-- Backfill dates with evidence of authenticated site use. Missing history stays uncounted.
INSERT OR IGNORE INTO site_activity_login_days
SELECT d.user_id,(unixepoch(d.day)+28800)/86400 FROM view_days d JOIN users u ON u.id=d.user_id
WHERE d.n>0 AND u.kind='user' AND unixepoch(d.day)>0;
INSERT OR IGNORE INTO site_activity_login_days
SELECT s.user_id,(s.created_at+28800)/86400 FROM sessions s JOIN users u ON u.id=s.user_id
WHERE s.created_at>0 AND u.kind='user';
INSERT OR IGNORE INTO site_activity_login_days
SELECT s.user_id,(s.seen_at+28800)/86400 FROM sessions s JOIN users u ON u.id=s.user_id
WHERE s.seen_at>0 AND u.kind='user';
INSERT OR IGNORE INTO site_activity_login_days
SELECT id,(last_seen+28800)/86400 FROM users WHERE last_seen>0 AND kind='user';
INSERT OR IGNORE INTO site_activity_login_days
SELECT m.author_id,(m.created_at+28800)/86400 FROM memes m JOIN users u ON u.id=m.author_id
WHERE m.ld_post_id IS NULL AND m.created_at>0 AND u.kind='user';
INSERT OR IGNORE INTO site_activity_login_days
SELECT c.user_id,(c.created_at+28800)/86400 FROM comments c JOIN users u ON u.id=c.user_id
WHERE c.ai_job_id IS NULL AND c.created_at>0 AND u.kind='user';
INSERT OR IGNORE INTO site_activity_login_days
SELECT m.user_id,(m.created_at+28800)/86400 FROM chat_messages m JOIN users u ON u.id=m.user_id
WHERE m.system_kind IS NULL AND m.created_at>0 AND u.kind='user'
GROUP BY m.user_id,(m.created_at+28800)/86400;
INSERT INTO site_activity_chat_totals
SELECT m.user_id,count(*) FROM chat_messages m JOIN users u ON u.id=m.user_id
WHERE m.system_kind IS NULL AND m.deleted=0 AND u.kind='user'
GROUP BY m.user_id;

CREATE TRIGGER site_activity_session_day AFTER INSERT ON sessions
WHEN NEW.created_at>0 AND EXISTS(SELECT 1 FROM users WHERE id=NEW.user_id AND kind='user' AND disabled=0)
BEGIN
  INSERT OR IGNORE INTO site_activity_login_days VALUES(NEW.user_id,(NEW.created_at+28800)/86400);
END;

CREATE TRIGGER site_activity_presence_day AFTER UPDATE OF last_seen ON users
WHEN NEW.last_seen>0 AND NEW.kind='user' AND NEW.disabled=0
  AND (OLD.last_seen=0 OR (OLD.last_seen+28800)/86400<>(NEW.last_seen+28800)/86400)
BEGIN
  INSERT OR IGNORE INTO site_activity_login_days VALUES(NEW.id,(NEW.last_seen+28800)/86400);
END;

CREATE TRIGGER site_activity_chat_count AFTER INSERT ON chat_messages
WHEN NEW.system_kind IS NULL AND NEW.deleted=0
  AND EXISTS(SELECT 1 FROM users WHERE id=NEW.user_id AND kind='user' AND disabled=0)
BEGIN
  INSERT INTO site_activity_chat_totals VALUES(NEW.user_id,1)
    ON CONFLICT(user_id) DO UPDATE SET messages=messages+1;
END;

CREATE INDEX idx_activity_short_replies_user ON short_replies(user_id,meme_id);
CREATE INDEX idx_activity_road_contributions ON road_items(user_id,status)
  WHERE hidden=0 AND source_hidden=0;
