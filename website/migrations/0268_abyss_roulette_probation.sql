-- 普通群轮盘败者三分钟缓刑。处罚仍落入原有 chat_exile_mutes，不改变投票和直接放逐。
CREATE TABLE abyss_roulette_probation (
  group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  deadline INTEGER NOT NULL,
  penalty_seconds INTEGER NOT NULL DEFAULT 600 CHECK(penalty_seconds>=600),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0),
  active_match TEXT,
  PRIMARY KEY(group_id,user_id)
) WITHOUT ROWID;
CREATE INDEX abyss_roulette_probation_user ON abyss_roulette_probation(user_id);
CREATE INDEX abyss_roulette_probation_deadline ON abyss_roulette_probation(deadline);
ALTER TABLE abyss_roulette_matches ADD COLUMN host_retry_ack INTEGER NOT NULL DEFAULT 0;
ALTER TABLE abyss_roulette_matches ADD COLUMN guest_retry_ack INTEGER NOT NULL DEFAULT 0;

-- 已在时限内开始的对局可以完成，超时离桌则以离桌期限开始服刑。
CREATE VIEW abyss_roulette_probation_due AS
SELECT p.*,CASE WHEN m.status='playing' THEN max(p.deadline,m.expires_at) ELSE p.deadline END AS due_at
FROM abyss_roulette_probation p LEFT JOIN abyss_roulette_matches m ON m.id=p.active_match
WHERE p.deadline<=unixepoch() AND NOT (COALESCE(m.status,'')='playing' AND m.expires_at>unixepoch());

CREATE UNIQUE INDEX abyss_roulette_probation_announcement ON chat_messages(system_ref)
  WHERE system_kind='roulette_exile_due';
CREATE TRIGGER abyss_roulette_probation_notice AFTER INSERT ON abyss_roulette_probation BEGIN
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    VALUES(NEW.group_id,NEW.user_id,NEW.label||' 输了赌局，获得三分钟翻盘机会！期限内可以挑战真人或地狱守门人，赢一局就不用下地狱；再输后继续挑战，每次增加五分钟禁言。',
      unixepoch(),unixepoch(),'roulette_probation',NEW.match_id);
END;

DROP TRIGGER abyss_roulette_finish;
CREATE TRIGGER abyss_roulette_finish AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='playing' AND NEW.status='finished' AND NEW.winner IS NOT NULL BEGIN
  INSERT INTO abyss_roulette_scores(group_id,user_id,label,wins,losses)
    SELECT NEW.group_id,NEW.host,NEW.host_name,NEW.winner=0,NEW.winner=1
    UNION ALL SELECT NEW.group_id,NEW.guest,NEW.guest_name,NEW.winner=1,NEW.winner=0 WHERE NEW.guest IS NOT NULL
    ON CONFLICT(group_id,user_id) DO UPDATE SET
      wins=wins+excluded.wins,losses=losses+excluded.losses,label=excluded.label;

  DELETE FROM abyss_roulette_opponents WHERE user_id=NEW.loser_id
    OR (user_id=NEW.winner_id AND NOT EXISTS(SELECT 1 FROM abyss_roulette_rewards
      WHERE user_id=NEW.winner_id AND streak_until>NEW.finished_at));
  UPDATE abyss_roulette_rewards SET active_match=NULL,streak=0,streak_until=0 WHERE user_id=NEW.loser_id;

  INSERT INTO abyss_roulette_opponents(user_id,opponent,credited_at)
    SELECT NEW.winner_id,CASE WHEN NEW.mode='pc' THEN 'keeper' ELSE 'player:'||NEW.loser_id END,NEW.finished_at
    WHERE NEW.winner_id IS NOT NULL AND EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
    ON CONFLICT(user_id,opponent) DO NOTHING;

  INSERT INTO abyss_roulette_rewards(user_id,match_id,match_group,day,protected_until,origin,in_hell,choice,streak,streak_until)
    SELECT NEW.winner_id,NEW.id,NEW.group_id,NEW.day,NEW.finished_at+300,
      COALESCE(CASE NEW.winner WHEN 0 THEN NEW.host_origin ELSE NEW.guest_origin END,
        (SELECT group_id FROM chat_exile_mutes WHERE user_id=NEW.winner_id AND until_at>NEW.finished_at ORDER BY until_at DESC,group_id LIMIT 1),
        (SELECT origin FROM abyss_roulette_rewards WHERE user_id=NEW.winner_id AND in_hell=1 AND choice IS NOT 'leave' AND (day=NEW.day OR streak_until>NEW.finished_at))),
      (EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id) OR EXISTS(
        SELECT 1 FROM abyss_roulette_entries e JOIN abyss_chat r USING(group_id) WHERE e.user_id=NEW.winner_id)),NULL,
      (SELECT count(*) FROM abyss_roulette_opponents WHERE user_id=NEW.winner_id),
      COALESCE((SELECT max(credited_at)+7200 FROM abyss_roulette_opponents WHERE user_id=NEW.winner_id),0)
    WHERE NEW.winner_id IS NOT NULL
    ON CONFLICT(user_id) DO UPDATE SET match_id=excluded.match_id,match_group=excluded.match_group,
      day=excluded.day,protected_until=excluded.protected_until,origin=excluded.origin,in_hell=excluded.in_hell,
      active_match=NULL,choice=NULL,departure_tier=0,departure_label=NULL,streak=excluded.streak,streak_until=excluded.streak_until;
  UPDATE chat_exile_mutes SET until_at=NEW.finished_at WHERE user_id=NEW.winner_id AND until_at>NEW.finished_at;
  UPDATE chat_messages SET updated_at=NEW.finished_at WHERE system_kind='chat_exile' AND deleted=0
    AND system_ref IN (SELECT id FROM chat_exile_proposals WHERE state='open' AND target_id=NEW.winner_id);
  INSERT INTO chat_realtime_events(group_id,message_id,kind)
    SELECT group_id,id,'update' FROM chat_messages WHERE system_kind='chat_exile' AND deleted=0
      AND system_ref IN (SELECT id FROM chat_exile_proposals WHERE state='open' AND target_id=NEW.winner_id);
  UPDATE chat_exile_proposals SET state='expired' WHERE state='open' AND target_id=NEW.winner_id;

  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    SELECT group_id,user_id,label||' 翻盘成功！已取消下地狱处罚，原群发言照常。',
      NEW.finished_at,NEW.finished_at,'roulette_probation_saved',NEW.id
    FROM abyss_roulette_probation WHERE user_id=NEW.winner_id;
  DELETE FROM abyss_roulette_probation WHERE user_id=NEW.winner_id;
  UPDATE abyss_roulette_probation SET active_match=NULL,deadline=max(deadline,NEW.finished_at)
    WHERE user_id=NEW.loser_id AND active_match=NEW.id;
  INSERT INTO abyss_roulette_probation(group_id,user_id,match_id,label,deadline,penalty_seconds,attempts)
    SELECT NEW.group_id,NEW.loser_id,NEW.id,
      CASE NEW.winner WHEN 0 THEN NEW.guest_name ELSE NEW.host_name END,
      NEW.finished_at+180,600,0 WHERE NEW.loser_id IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
      AND NOT EXISTS(SELECT 1 FROM abyss_roulette_rewards WHERE user_id=NEW.loser_id AND protected_until>NEW.finished_at)
    ON CONFLICT(group_id,user_id) DO UPDATE SET label=excluded.label;
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    SELECT NEW.group_id,NEW.host,l||' 在与 '||w||' 的恶魔轮盘对赌中失败了，失去了自己的唧唧，让我们用欢笑声庆祝又一个乌鸡的诞生！同时，让我们为 '||w||' 喝彩，他赢得了 '||l||' 的唧唧！',
      NEW.finished_at,NEW.finished_at,'roulette_result',NEW.id FROM (
      SELECT CASE NEW.winner WHEN 0 THEN NEW.host_name ELSE NEW.guest_name END AS w,
             CASE NEW.winner WHEN 0 THEN NEW.guest_name ELSE NEW.host_name END AS l);
END;

-- 重试确认写在赌桌上，只有赌局真正开始才收取加时，撤回邀请不收费。
CREATE TRIGGER abyss_roulette_probation_start BEFORE UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='waiting' AND NEW.status='playing' BEGIN
  SELECT CASE WHEN EXISTS(SELECT 1 FROM abyss_roulette_probation WHERE user_id IN (NEW.host,NEW.guest)
    AND deadline<=unixepoch()) THEN RAISE(ABORT,'roulette_probation_expired') END;
  SELECT CASE WHEN EXISTS(SELECT 1 FROM abyss_roulette_probation WHERE attempts>0 AND
    ((user_id=NEW.host AND NEW.host_retry_ack<>1) OR (user_id=NEW.guest AND NEW.guest_retry_ack<>1)))
    THEN RAISE(ABORT,'roulette_probation_retry_ack') END;
END;
CREATE TRIGGER abyss_roulette_probation_accepted AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='waiting' AND NEW.status='playing' BEGIN
  UPDATE abyss_roulette_probation SET penalty_seconds=penalty_seconds+CASE WHEN attempts>0 THEN 300 ELSE 0 END,
    attempts=attempts+1,active_match=NEW.id WHERE user_id IN (NEW.host,NEW.guest);
END;
CREATE TRIGGER abyss_roulette_probation_abandoned AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='playing' AND NEW.status='closed' BEGIN
  UPDATE abyss_roulette_probation SET active_match=NULL,deadline=max(deadline,unixepoch()) WHERE active_match=NEW.id;
END;
CREATE TRIGGER abyss_roulette_probation_cleanup BEFORE DELETE ON abyss_roulette_matches
WHEN OLD.status='playing' BEGIN
  UPDATE abyss_roulette_probation SET active_match=NULL,deadline=max(deadline,unixepoch()) WHERE active_match=OLD.id;
END;

-- 投票放逐与最高档放逐令即时生效，覆盖尚未执行的缓刑，避免随后再次处罚。
CREATE TRIGGER abyss_roulette_probation_muted AFTER INSERT ON chat_exile_mutes
WHEN NEW.until_at>unixepoch() BEGIN
  DELETE FROM abyss_roulette_probation WHERE group_id=NEW.group_id AND user_id=NEW.user_id;
END;
CREATE TRIGGER abyss_roulette_probation_remuted AFTER UPDATE OF until_at ON chat_exile_mutes
WHEN NEW.until_at>unixepoch() AND NEW.until_at>OLD.until_at BEGIN
  DELETE FROM abyss_roulette_probation WHERE group_id=NEW.group_id AND user_id=NEW.user_id;
END;

-- 最终写入守卫覆盖请求检查与期限恰好相交的情况。
CREATE TRIGGER abyss_roulette_probation_message_gate BEFORE INSERT ON chat_messages
WHEN (NEW.system_kind IS NULL OR NEW.system_kind IN ('chat_poll','chat_rollcall')) AND EXISTS(
  SELECT 1 FROM abyss_roulette_probation_due WHERE group_id=NEW.group_id AND user_id=NEW.user_id
    AND due_at+penalty_seconds>unixepoch()) BEGIN
  SELECT RAISE(ABORT,'chat_exile_muted');
END;
CREATE TRIGGER abyss_roulette_probation_edit_gate BEFORE UPDATE OF body,image_key,media ON chat_messages
WHEN NEW.deleted=0 AND NEW.system_kind IS NULL
  AND (NEW.body IS NOT OLD.body OR NEW.image_key IS NOT OLD.image_key OR NEW.media IS NOT OLD.media)
  AND EXISTS(SELECT 1 FROM abyss_roulette_probation_due WHERE group_id=NEW.group_id AND user_id=NEW.user_id
    AND due_at+penalty_seconds>unixepoch()) BEGIN
  SELECT RAISE(ABORT,'chat_exile_muted');
END;
