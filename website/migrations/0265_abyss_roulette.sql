CREATE TABLE abyss_roulette_rooms (
  group_id INTEGER PRIMARY KEY REFERENCES chat_groups(id) ON DELETE CASCADE
);

CREATE TABLE abyss_roulette_matches (
  id TEXT PRIMARY KEY NOT NULL,
  group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('pc','pvp')),
  status TEXT NOT NULL CHECK(status IN ('waiting','playing','finished','closed')),
  host INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  guest INTEGER REFERENCES users(id) ON DELETE CASCADE CHECK(guest IS NULL OR guest<>host),
  host_name TEXT NOT NULL, guest_name TEXT,
  host_origin INTEGER, guest_origin INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  expires_at INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  board TEXT,
  winner INTEGER CHECK(winner IN (0,1)),
  winner_id INTEGER GENERATED ALWAYS AS (CASE winner WHEN 0 THEN host WHEN 1 THEN guest END) VIRTUAL,
  loser_id INTEGER GENERATED ALWAYS AS (CASE winner WHEN 0 THEN guest WHEN 1 THEN host END) VIRTUAL,
  finished_at INTEGER
) WITHOUT ROWID;
CREATE INDEX abyss_roulette_host ON abyss_roulette_matches(host,day,status,expires_at);
CREATE INDEX abyss_roulette_guest ON abyss_roulette_matches(guest,day,status,expires_at);
CREATE INDEX abyss_roulette_lobby ON abyss_roulette_matches(group_id,day,status,created_at DESC);
CREATE INDEX abyss_roulette_cleanup ON abyss_roulette_matches(day);

CREATE TABLE abyss_roulette_chat (
  id INTEGER PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES abyss_roulette_matches(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nonce TEXT NOT NULL, label TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('text','emoji')),
  body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(match_id,user_id,nonce)
);
CREATE INDEX abyss_roulette_chat_page ON abyss_roulette_chat(match_id,id);
CREATE INDEX abyss_roulette_chat_author ON abyss_roulette_chat(user_id);

-- 每个群的累计榜保留，地狱的牌局和观战留言仍每天清空。
CREATE TABLE abyss_roulette_scores (
  group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL, wins INTEGER NOT NULL, losses INTEGER NOT NULL,
  PRIMARY KEY(group_id,user_id)
) WITHOUT ROWID;
CREATE INDEX abyss_roulette_wins ON abyss_roulette_scores(group_id,wins DESC,user_id);
CREATE INDEX abyss_roulette_losses ON abyss_roulette_scores(group_id,losses DESC,user_id);
CREATE INDEX abyss_roulette_player_scores ON abyss_roulette_scores(user_id);

CREATE TABLE abyss_roulette_rewards (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL, match_group INTEGER NOT NULL, day INTEGER NOT NULL, protected_until INTEGER NOT NULL,
  active_match TEXT, streak INTEGER NOT NULL DEFAULT 0, streak_until INTEGER NOT NULL DEFAULT 0,
  departure_tier INTEGER NOT NULL DEFAULT 0, departure_label TEXT,
  origin INTEGER, in_hell INTEGER NOT NULL, choice TEXT CHECK(choice IN ('stay','leave'))
);

-- 一段连胜中的不同对手；守门人有唯一的固定身份，与真人 ID 分开。
CREATE TABLE abyss_roulette_opponents (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opponent TEXT NOT NULL, credited_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,opponent)
) WITHOUT ROWID;

CREATE TABLE abyss_roulette_grants (
  group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL, expires_at INTEGER NOT NULL,
  PRIMARY KEY(group_id,user_id)
) WITHOUT ROWID;
CREATE TABLE abyss_roulette_exiles (
  id TEXT PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE CHECK(actor_id<>target_id),
  message_id INTEGER, member_ref INTEGER, target_label TEXT NOT NULL, created_at INTEGER NOT NULL,
  CHECK ((message_id IS NULL) <> (member_ref IS NULL))
) WITHOUT ROWID;
CREATE INDEX abyss_roulette_exile_cleanup ON abyss_roulette_exiles(created_at);

CREATE TABLE abyss_roulette_crowns (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id INTEGER NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id,message_id)
) WITHOUT ROWID;
CREATE INDEX abyss_roulette_crowns_message ON abyss_roulette_crowns(message_id);

-- 放逐只授予进入赌桌的资格，不授予地狱聊天记录的读取权限。
CREATE VIEW abyss_roulette_entries AS
SELECT g.id AS group_id,u.id AS user_id,COALESCE(x.group_id,w.origin) AS origin,x.until_at AS exiled_until
FROM chat_groups g JOIN users u ON 1=1
LEFT JOIN abyss_chat r ON r.group_id=g.id
LEFT JOIN chat_members cm ON cm.group_id=g.id AND cm.user_id=u.id
LEFT JOIN chat_bans b ON b.group_id=g.id AND b.user_id=u.id
LEFT JOIN abyss_roulette_rewards w ON r.group_id IS NOT NULL AND w.user_id=u.id
  AND w.in_hell=1 AND w.choice IS NOT 'leave'
  AND (r.day=w.day OR w.streak_until>unixepoch() OR EXISTS(
    SELECT 1 FROM abyss_roulette_matches m WHERE m.id=w.active_match AND m.day=r.day
      AND m.status='playing' AND m.expires_at>unixepoch()))
LEFT JOIN chat_exile_mutes x ON r.group_id IS NOT NULL AND x.user_id=u.id
  AND EXISTS(SELECT 1 FROM chat_members src WHERE src.group_id=x.group_id AND src.user_id=x.user_id)
  AND NOT EXISTS(SELECT 1 FROM chat_bans ban WHERE ban.group_id=x.group_id AND ban.user_id=x.user_id)
  AND (x.until_at>unixepoch() OR EXISTS(
    SELECT 1 FROM abyss_roulette_matches m WHERE m.host=x.user_id AND m.host_origin=x.group_id AND m.group_id=g.id
      AND m.day=r.day AND m.status='playing' AND m.expires_at>unixepoch()
    UNION ALL
    SELECT 1 FROM abyss_roulette_matches m WHERE m.guest=x.user_id AND m.guest_origin=x.group_id AND m.group_id=g.id
      AND m.day=r.day AND m.status='playing' AND m.expires_at>unixepoch()))
WHERE u.kind='user' AND u.disabled=0 AND u.silenced=0
  AND (r.group_id IS NULL OR r.day=(unixepoch()+28800)/86400)
  AND (b.user_id IS NULL OR r.group_id IS NOT NULL AND b.kind='left')
  AND (x.user_id IS NOT NULL OR w.user_id IS NOT NULL OR (
    cm.user_id IS NOT NULL AND b.user_id IS NULL AND (r.group_id IS NULL OR (cm.joined_at+28800)/86400=r.day)
    AND NOT EXISTS(SELECT 1 FROM chat_exile_mutes mute WHERE mute.group_id=g.id AND mute.user_id=u.id AND mute.until_at>unixepoch())));

CREATE VIEW abyss_roulette_live AS
SELECT m.* FROM abyss_roulette_matches m WHERE m.day=(unixepoch()+28800)/86400
  AND m.status IN ('waiting','playing') AND m.expires_at>unixepoch()
  AND EXISTS(SELECT 1 FROM abyss_roulette_entries e WHERE e.group_id=m.group_id AND e.user_id=m.host)
  AND (m.guest IS NULL OR EXISTS(SELECT 1 FROM abyss_roulette_entries e WHERE e.group_id=m.group_id AND e.user_id=m.guest));

CREATE VIEW abyss_roulette_seats AS
SELECT host AS user_id,id,group_id FROM abyss_roulette_live
UNION ALL SELECT guest AS user_id,id,group_id FROM abyss_roulette_live WHERE guest IS NOT NULL;

-- 地狱里只有服务器为本群当日已登记的牌局生成的三种牌桌播报可以使用这条例外。
DROP TRIGGER abyss_chat_message_gate;
CREATE TRIGGER abyss_chat_message_gate BEFORE INSERT ON chat_messages
WHEN EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
BEGIN
  SELECT CASE WHEN NOT EXISTS(
    SELECT 1 FROM abyss_chat r WHERE r.group_id=NEW.group_id AND r.day=(unixepoch()+28800)/86400
      AND (NEW.created_at+28800)/86400=r.day AND NEW.redpack_id IS NULL AND NEW.meme_id IS NULL
      AND (((NEW.system_kind IS NULL OR NEW.system_kind='join') AND EXISTS(
        SELECT 1 FROM chat_members m WHERE m.group_id=r.group_id AND m.user_id=NEW.user_id AND (m.joined_at+28800)/86400=r.day))
      OR (NEW.system_kind IN ('roulette_open','roulette_join','roulette_result') AND EXISTS(
        SELECT 1 FROM abyss_roulette_matches m WHERE m.group_id=r.group_id AND m.id=NEW.system_ref AND m.day=r.day AND m.host=NEW.user_id))))
    THEN RAISE(ABORT,'abyss_membership_expired') END;
END;
CREATE UNIQUE INDEX abyss_roulette_announcement ON chat_messages(system_ref,system_kind)
  WHERE system_kind IN ('roulette_open','roulette_join','roulette_result');

CREATE TRIGGER abyss_roulette_open AFTER INSERT ON abyss_roulette_matches BEGIN
  -- 取得新座位后，过期或失去资格的旧桌不能因重新入群而复活。
  UPDATE abyss_roulette_matches SET status='closed',version=version+1
    WHERE day=NEW.day AND status IN ('waiting','playing') AND id<>NEW.id AND (host=NEW.host OR guest=NEW.host);
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
  VALUES(NEW.group_id,NEW.host,NEW.host_name||' 摆下了恶魔轮盘赌桌：有胆应战，没胆围观，今晚谁来当乌鸡？',
    unixepoch(),unixepoch(),'roulette_open',NEW.id);
END;
CREATE TRIGGER abyss_roulette_accept AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='waiting' AND NEW.status='playing' BEGIN
  UPDATE abyss_roulette_matches SET status='closed',version=version+1
    WHERE day=NEW.day AND status IN ('waiting','playing') AND id<>NEW.id AND (host=NEW.guest OR guest=NEW.guest);
  -- 新开一场时，上一场未结算（超时离桌）、转去普通群、或两小时断档，都要重开连胜。
  DELETE FROM abyss_roulette_opponents WHERE user_id IN (
    SELECT user_id FROM abyss_roulette_rewards WHERE user_id IN (NEW.host,NEW.guest)
      AND (active_match IS NOT NULL OR streak_until<=unixepoch() OR NOT EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)));
  UPDATE abyss_roulette_rewards SET active_match=NEW.id,
    streak=(SELECT count(*) FROM abyss_roulette_opponents WHERE user_id=abyss_roulette_rewards.user_id),
    streak_until=COALESCE((SELECT max(credited_at)+7200 FROM abyss_roulette_opponents WHERE user_id=abyss_roulette_rewards.user_id),0),
    choice=CASE WHEN in_hell=1 AND choice IS NULL THEN 'stay' ELSE choice END
    WHERE user_id IN (NEW.host,NEW.guest);
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
  VALUES(NEW.group_id,NEW.host,NEW.guest_name||' 接下了 '||NEW.host_name||' 的赌局，围观席的瓜子可以端上来了！',
    unixepoch(),unixepoch(),'roulette_join',NEW.id);
END;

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

  INSERT INTO chat_exile_mutes(group_id,user_id,until_at)
    SELECT NEW.group_id,NEW.loser_id,NEW.finished_at+600 WHERE NEW.loser_id IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
      AND NOT EXISTS(SELECT 1 FROM abyss_roulette_rewards WHERE user_id=NEW.loser_id AND protected_until>NEW.finished_at)
    ON CONFLICT(group_id,user_id) DO UPDATE SET until_at=max(until_at,excluded.until_at);
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    SELECT NEW.group_id,NEW.host,l||' 在与 '||w||' 的恶魔轮盘对赌中失败了，失去了自己的唧唧，让我们用欢笑声庆祝又一个乌鸡的诞生！同时，让我们为 '||w||' 喝彩，他赢得了 '||l||' 的唧唧！',
      NEW.finished_at,NEW.finished_at,'roulette_result',NEW.id FROM (
      SELECT CASE NEW.winner WHEN 0 THEN NEW.host_name ELSE NEW.guest_name END AS w,
             CASE NEW.winner WHEN 0 THEN NEW.guest_name ELSE NEW.host_name END AS l);
END;

CREATE TRIGGER chat_exile_protected_proposal BEFORE INSERT ON chat_exile_proposals
WHEN EXISTS(SELECT 1 FROM abyss_roulette_rewards WHERE user_id=NEW.target_id AND protected_until>unixepoch()) BEGIN
  SELECT RAISE(IGNORE);
END;
CREATE TRIGGER chat_exile_protected_approval BEFORE UPDATE OF state ON chat_exile_proposals
WHEN NEW.state='approved' AND EXISTS(SELECT 1 FROM abyss_roulette_rewards WHERE user_id=NEW.target_id AND protected_until>unixepoch()) BEGIN
  SELECT RAISE(IGNORE);
END;

CREATE UNIQUE INDEX abyss_roulette_departure ON chat_messages(system_ref)
  WHERE system_kind IN ('roulette_leave_3','roulette_leave_5','roulette_leave_10');

CREATE TRIGGER abyss_roulette_leave AFTER UPDATE OF choice ON abyss_roulette_rewards
WHEN NEW.choice='leave' AND OLD.choice IS NULL BEGIN
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    SELECT NEW.origin,NEW.user_id,CASE NEW.departure_tier
      WHEN 10 THEN '十殿易主｜十殿阎罗交出印玺！'||NEW.departure_label||' 携十连胜踏碎狱门，执掌本群放逐权十分钟。众席起立，迎新王还朝！'
      WHEN 5 THEN '五关斩将｜'||NEW.departure_label||' 连破五关，将守狱的锁链掷于阶下。擂鼓，开城门！'
      ELSE '三响归钟｜冥河响过三声钟。'||NEW.departure_label||' 连胜三阵，提灯归来！' END,
      unixepoch(),unixepoch(),'roulette_leave_'||NEW.departure_tier,NEW.match_id
    WHERE NEW.departure_tier>0;
  INSERT INTO abyss_roulette_grants(group_id,user_id,match_id,expires_at)
    SELECT NEW.origin,NEW.user_id,NEW.match_id,unixepoch()+600 WHERE NEW.departure_tier=10
    ON CONFLICT(group_id,user_id) DO UPDATE SET match_id=excluded.match_id,expires_at=excluded.expires_at;
  DELETE FROM abyss_roulette_opponents WHERE user_id=NEW.user_id;
  UPDATE abyss_roulette_rewards SET in_hell=0,streak=0,streak_until=0 WHERE user_id=NEW.user_id;
  DELETE FROM chat_members WHERE user_id=NEW.user_id AND group_id IN (SELECT group_id FROM abyss_chat);
  INSERT OR IGNORE INTO chat_bans(group_id,user_id,created_at,kind)
    SELECT group_id,NEW.user_id,unixepoch(),'left' FROM abyss_chat;
  DELETE FROM chat_join_reqs WHERE user_id=NEW.user_id AND group_id IN (SELECT group_id FROM abyss_chat);
END;

-- 手动退群、被移出或再次被放逐都会结束之前的出狱资格。每日清场不会写入退群标记。
CREATE TRIGGER abyss_roulette_departed AFTER INSERT ON chat_bans
WHEN EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id) BEGIN
  DELETE FROM abyss_roulette_opponents WHERE user_id=NEW.user_id;
  UPDATE abyss_roulette_rewards SET in_hell=0,streak=0,streak_until=0,active_match=NULL WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER abyss_roulette_exiled AFTER UPDATE OF until_at ON chat_exile_mutes
WHEN NEW.until_at>unixepoch() AND NEW.until_at>OLD.until_at BEGIN
  DELETE FROM abyss_roulette_opponents WHERE user_id=NEW.user_id;
  UPDATE abyss_roulette_rewards SET in_hell=0,streak=0,streak_until=0,active_match=NULL WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER abyss_roulette_new_exile AFTER INSERT ON chat_exile_mutes
WHEN NEW.until_at>unixepoch() BEGIN
  DELETE FROM abyss_roulette_opponents WHERE user_id=NEW.user_id;
  UPDATE abyss_roulette_rewards SET in_hell=0,streak=0,streak_until=0,active_match=NULL WHERE user_id=NEW.user_id;
END;

CREATE TRIGGER abyss_roulette_direct_exile AFTER INSERT ON abyss_roulette_exiles BEGIN
  INSERT INTO chat_exile_mutes(group_id,user_id,until_at) VALUES(NEW.group_id,NEW.target_id,NEW.created_at+600)
    ON CONFLICT(group_id,user_id) DO UPDATE SET until_at=max(until_at,excluded.until_at);
  UPDATE chat_messages SET updated_at=NEW.created_at WHERE system_kind='chat_exile' AND deleted=0
    AND system_ref IN (SELECT id FROM chat_exile_proposals WHERE group_id=NEW.group_id AND target_id=NEW.target_id AND state='open');
  INSERT INTO chat_realtime_events(group_id,message_id,kind)
    SELECT group_id,id,'update' FROM chat_messages WHERE system_kind='chat_exile' AND deleted=0
      AND system_ref IN (SELECT id FROM chat_exile_proposals WHERE group_id=NEW.group_id AND target_id=NEW.target_id AND state='open');
  UPDATE chat_exile_proposals SET state='expired' WHERE group_id=NEW.group_id AND target_id=NEW.target_id AND state='open';
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    VALUES(NEW.group_id,NEW.actor_id,'狱印落下！'||NEW.target_label||' 被直接放逐，本群禁言十分钟。',NEW.created_at,NEW.created_at,'roulette_exile',NEW.id);
END;

-- 与群列表使用同一套在线口径。只为公告发出时在线的原群成员保留全屏通知。
CREATE TRIGGER abyss_roulette_crown_delivery AFTER INSERT ON chat_messages WHEN NEW.system_kind='roulette_leave_10' BEGIN
  INSERT INTO abyss_roulette_crowns(user_id,message_id)
    SELECT cm.user_id,NEW.id FROM chat_members cm JOIN users u ON u.id=cm.user_id
    WHERE cm.group_id=NEW.group_id AND u.kind='user' AND u.disabled=0 AND u.last_seen>NEW.created_at-300
      AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=cm.group_id AND b.user_id=cm.user_id);
END;

CREATE TRIGGER abyss_roulette_daily_cleanup AFTER UPDATE OF day ON abyss_chat WHEN NEW.day>OLD.day BEGIN
  DELETE FROM abyss_roulette_matches WHERE day<NEW.day;
  DELETE FROM abyss_roulette_opponents WHERE user_id IN (
    SELECT user_id FROM abyss_roulette_rewards WHERE day<NEW.day AND streak_until<=unixepoch());
  DELETE FROM abyss_roulette_rewards WHERE day<NEW.day AND protected_until<=unixepoch() AND streak_until<=unixepoch();
  DELETE FROM abyss_roulette_grants WHERE expires_at<=unixepoch();
  DELETE FROM abyss_roulette_exiles WHERE created_at<=unixepoch()-86400;
  DELETE FROM abyss_roulette_crowns WHERE message_id IN (
    SELECT message_id FROM abyss_roulette_crowns c JOIN chat_messages m ON m.id=c.message_id WHERE m.created_at<unixepoch()-600);
END;
