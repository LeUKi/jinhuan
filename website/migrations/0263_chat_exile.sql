CREATE TABLE chat_exile_proposals (
  id TEXT PRIMARY KEY NOT NULL,
  group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  target_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','approved','expired'))
) WITHOUT ROWID;
CREATE UNIQUE INDEX chat_exile_open ON chat_exile_proposals(group_id,target_id) WHERE state='open';
CREATE INDEX chat_exile_group ON chat_exile_proposals(group_id);
CREATE INDEX chat_exile_target ON chat_exile_proposals(target_id);
CREATE INDEX chat_exile_creator ON chat_exile_proposals(creator_id);
CREATE UNIQUE INDEX chat_exile_message ON chat_messages(system_ref) WHERE system_kind='chat_exile';
CREATE TABLE chat_exile_votes (
  proposal_id TEXT NOT NULL REFERENCES chat_exile_proposals(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agree INTEGER NOT NULL CHECK(agree IN (0,1)),
  PRIMARY KEY(proposal_id,user_id)
) WITHOUT ROWID;
CREATE INDEX chat_exile_voter ON chat_exile_votes(user_id);
CREATE TABLE chat_exile_mutes (
  group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  until_at INTEGER NOT NULL,
  PRIMARY KEY(group_id,user_id)
) WITHOUT ROWID;
CREATE INDEX chat_exile_muted_user ON chat_exile_mutes(user_id);

CREATE TRIGGER chat_exile_announce AFTER INSERT ON chat_exile_proposals BEGIN
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
  VALUES(NEW.group_id,NEW.creator_id,'是否同意将'||NEW.target_label||'驱逐至地狱？',
    NEW.created_at,NEW.created_at,'chat_exile',NEW.id);
END;

CREATE TRIGGER chat_exile_check_threshold AFTER INSERT ON chat_exile_votes BEGIN
  UPDATE chat_exile_proposals SET state='approved'
  WHERE id=NEW.proposal_id AND state='open' AND expires_at>unixepoch() AND NEW.agree=1
    AND EXISTS(SELECT 1 FROM chat_members m WHERE m.group_id=chat_exile_proposals.group_id AND m.user_id=chat_exile_proposals.target_id)
    AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=chat_exile_proposals.group_id AND b.user_id=chat_exile_proposals.target_id)
    AND (SELECT count(*) FROM chat_exile_votes WHERE proposal_id=NEW.proposal_id AND agree=1)>=4;
  UPDATE chat_messages SET updated_at=unixepoch() WHERE system_kind='chat_exile' AND system_ref=NEW.proposal_id AND deleted=0;
  INSERT INTO chat_realtime_events(group_id,message_id,kind)
    SELECT group_id,id,'update' FROM chat_messages WHERE system_kind='chat_exile' AND system_ref=NEW.proposal_id AND deleted=0;
END;

CREATE TRIGGER chat_exile_target_departed AFTER DELETE ON chat_members
WHEN EXISTS(SELECT 1 FROM chat_exile_proposals WHERE group_id=OLD.group_id AND target_id=OLD.user_id AND state='open')
BEGIN
  UPDATE chat_messages SET updated_at=unixepoch()
    WHERE system_kind='chat_exile' AND deleted=0 AND system_ref IN (
      SELECT id FROM chat_exile_proposals WHERE group_id=OLD.group_id AND target_id=OLD.user_id AND state='open');
  INSERT INTO chat_realtime_events(group_id,message_id,kind)
    SELECT group_id,id,'update' FROM chat_messages WHERE system_kind='chat_exile' AND deleted=0 AND system_ref IN (
      SELECT id FROM chat_exile_proposals WHERE group_id=OLD.group_id AND target_id=OLD.user_id AND state='open');
  UPDATE chat_exile_proposals SET state='expired' WHERE group_id=OLD.group_id AND target_id=OLD.user_id AND state='open';
END;

CREATE TRIGGER chat_exile_approve AFTER UPDATE OF state ON chat_exile_proposals
WHEN OLD.state='open' AND NEW.state='approved'
BEGIN
  INSERT INTO chat_exile_mutes(group_id,user_id,until_at)
    VALUES(NEW.group_id,NEW.target_id,unixepoch()+600)
    ON CONFLICT(group_id,user_id) DO UPDATE SET until_at=max(until_at,excluded.until_at);
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    VALUES(NEW.group_id,NEW.creator_id,NEW.target_label||'已被驱逐进入地狱修罗，无法继续在本群发言',
      unixepoch(),unixepoch(),'chat_exile_result',NEW.id);
END;

CREATE TRIGGER chat_exile_message_gate BEFORE INSERT ON chat_messages
WHEN (NEW.system_kind IS NULL OR NEW.system_kind IN ('chat_poll','chat_rollcall'))
  AND EXISTS(SELECT 1 FROM chat_exile_mutes WHERE group_id=NEW.group_id AND user_id=NEW.user_id AND until_at>unixepoch())
BEGIN
  SELECT RAISE(ABORT,'chat_exile_muted');
END;

CREATE TRIGGER chat_exile_edit_gate BEFORE UPDATE OF body,image_key,media ON chat_messages
WHEN NEW.deleted=0 AND NEW.system_kind IS NULL
  AND (NEW.body IS NOT OLD.body OR NEW.image_key IS NOT OLD.image_key OR NEW.media IS NOT OLD.media)
  AND EXISTS(SELECT 1 FROM chat_exile_mutes WHERE group_id=NEW.group_id AND user_id=NEW.user_id AND until_at>unixepoch())
BEGIN
  SELECT RAISE(ABORT,'chat_exile_muted');
END;
