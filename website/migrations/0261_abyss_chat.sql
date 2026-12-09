CREATE TABLE abyss_chat (
  group_id INTEGER PRIMARY KEY REFERENCES chat_groups(id) ON DELETE RESTRICT,
  singleton INTEGER NOT NULL DEFAULT 1 UNIQUE CHECK(singleton=1),
  day INTEGER NOT NULL
);
CREATE TABLE abyss_chat_visits (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  visits INTEGER NOT NULL CHECK(visits>0),
  last_day INTEGER NOT NULL
);
CREATE TABLE abyss_chat_invites (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  UNIQUE(user_id,day)
) WITHOUT ROWID;

-- Create a new dedicated group. Never adopt an existing group's messages.
CREATE TABLE abyss_creation_guard (ok INTEGER NOT NULL CHECK(ok=1));
INSERT INTO abyss_creation_guard SELECT NOT EXISTS(SELECT 1 FROM chat_groups WHERE name='地狱修罗');
-- Leave the fixed legacy identifiers available on an empty installation.
INSERT INTO chat_groups(id,name,is_default,created_at,avatar)
SELECT max(32,COALESCE(max(id),0))+1,'地狱修罗',0,unixepoch(),'/chat-abyss/badge.webp' FROM chat_groups;
INSERT INTO abyss_chat(group_id,day) VALUES(last_insert_rowid(),(unixepoch()+28800)/86400);
INSERT INTO chat_group_policy(group_id,kind,open_apply,updated_at)
SELECT group_id,'abyss',1,unixepoch() FROM abyss_chat;
DELETE FROM rank_settlement_jobs WHERE group_id IN(SELECT group_id FROM abyss_chat);
DROP TABLE abyss_creation_guard;

CREATE TRIGGER abyss_chat_member_gate BEFORE INSERT ON chat_members
WHEN EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
BEGIN
  SELECT CASE WHEN NOT EXISTS(
    SELECT 1 FROM abyss_chat r JOIN users u ON u.id=NEW.user_id
    JOIN chat_group_policy p ON p.group_id=r.group_id AND p.kind='abyss' AND p.open_apply=1
    WHERE r.group_id=NEW.group_id AND r.day=(unixepoch()+28800)/86400
      AND (NEW.joined_at+28800)/86400=r.day AND u.kind='user' AND u.disabled=0 AND u.silenced=0
      AND NOT EXISTS(SELECT 1 FROM chat_bans WHERE group_id=r.group_id AND user_id=u.id)
      AND (SELECT count(*) FROM site_activity_login_days WHERE user_id=u.id)>=15
      AND COALESCE((SELECT messages FROM site_activity_chat_totals WHERE user_id=u.id),0)>=252)
    THEN RAISE(ABORT,'abyss_membership_expired') END;
END;

CREATE TRIGGER abyss_chat_member_credit AFTER INSERT ON chat_members
WHEN EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
BEGIN
  INSERT INTO abyss_chat_visits(user_id,visits,last_day)
    VALUES(NEW.user_id,1,(NEW.joined_at+28800)/86400)
    ON CONFLICT(user_id) DO UPDATE SET visits=visits+1,last_day=excluded.last_day
    WHERE excluded.last_day>last_day;
END;

CREATE TRIGGER abyss_chat_message_gate BEFORE INSERT ON chat_messages
WHEN EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
BEGIN
  SELECT CASE WHEN NOT EXISTS(
    SELECT 1 FROM abyss_chat r JOIN chat_members m ON m.group_id=r.group_id AND m.user_id=NEW.user_id
    WHERE r.group_id=NEW.group_id AND r.day=(unixepoch()+28800)/86400
      AND (m.joined_at+28800)/86400=r.day AND (NEW.created_at+28800)/86400=r.day
      AND (NEW.system_kind IS NULL OR NEW.system_kind='join')
      AND NEW.redpack_id IS NULL AND NEW.meme_id IS NULL)
    THEN RAISE(ABORT,'abyss_membership_expired') END;
END;
