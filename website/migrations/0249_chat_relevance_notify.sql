-- 群聊通知改造：「和我有关」、通知等级、私信静音、事件驱动推送。

-- 「和我有关」：@我（含匿名群点名）、回复我。发消息时按完整用户名写入，每条单独记看过和推过的时间；
-- 已读游标跳过不算看过。是否属于 BOT 空间、偏好开关在读取时判断，这里不落标记。
CREATE TABLE chat_relevance (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id INTEGER NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('at','reply')),
  created_at INTEGER NOT NULL,
  seen_at INTEGER,
  pushed_at INTEGER,
  PRIMARY KEY (user_id, message_id)
) WITHOUT ROWID;
CREATE INDEX idx_chat_relevance_unseen ON chat_relevance(user_id, group_id, message_id) WHERE seen_at IS NULL;
CREATE INDEX idx_chat_relevance_message ON chat_relevance(message_id);
CREATE INDEX idx_chat_relevance_recent ON chat_relevance(user_id, created_at);
CREATE INDEX idx_chat_relevance_push ON chat_relevance(created_at) WHERE seen_at IS NULL AND pushed_at IS NULL;

-- 最近 30 天按消息解析点名，再按用户名索引找成员，避免逐条消息遍历整个群。
-- 匿名群角色可能已经换人，只使用当时记录的 anon_mentions 和同群回复关系。
WITH RECURSIVE
recent AS MATERIALIZED (
  SELECT id, group_id, user_id, body, reply_to, created_at FROM chat_messages
  WHERE created_at >= unixepoch() - 2592000 AND deleted = 0
    AND (reply_to IS NOT NULL OR instr(body, '@') > 0 OR instr(body, '＠') > 0)
),
-- 跳过 [quote...]...[/quote]，有残缺的引用时保守地忽略引用内剩余的正文。
unquoted(id, plain, tail, inside) AS (
  SELECT id, '', body, 0 FROM recent WHERE group_id <> 1 AND instr(body,'@') > 0
  UNION ALL
  SELECT id, plain || CASE
      WHEN inside THEN ''
      WHEN instr(tail,'[quote') > 0 THEN substr(tail,1,instr(tail,'[quote')-1)
      ELSE tail END,
    CASE
      WHEN inside AND instr(tail,'[/quote]') > 0 THEN substr(tail,instr(tail,'[/quote]')+8)
      WHEN NOT inside AND instr(tail,'[quote') > 0 THEN substr(tail,instr(tail,'[quote')+6)
      ELSE '' END,
    NOT inside
  FROM unquoted WHERE tail <> ''
),
mentions(id, body, pos) AS (
  SELECT id, substr(plain,1,4000), instr(substr(plain,1,4000),'@') FROM unquoted WHERE tail = ''
  UNION ALL
  SELECT id, body, pos + instr(substr(body,pos+1),'@') FROM mentions
  WHERE pos > 0 AND instr(substr(body,pos+1),'@') > 0
),
-- 读完整用户名后再比对，@Ann 不会匹配 @Anna，邮件地址和引用不产生提醒。
words(id, pos, tail, n) AS (
  SELECT id, pos, substr(body,pos+1), 1 FROM mentions
  WHERE pos > 0 AND substr(body,pos-1,1) NOT GLOB '[a-zA-Z0-9_@.]'
    AND substr(body,pos+1,1) GLOB '[a-zA-Z0-9_]'
  UNION ALL
  SELECT id, pos, tail, n+1 FROM words WHERE substr(tail,n+1,1) GLOB '[a-zA-Z0-9_.-]'
),
names AS (
  SELECT id, lower(rtrim(substr(tail,1,n),'.-')) AS name, min(pos) AS first_pos
  FROM words WHERE substr(tail,n+1,1) NOT GLOB '[a-zA-Z0-9_.-]'
  GROUP BY id, lower(rtrim(substr(tail,1,n),'.-'))
),
ranked AS (
  SELECT id, name, row_number() OVER (PARTITION BY id ORDER BY first_pos) AS ord
  FROM names WHERE length(name) BETWEEN 2 AND 32
),
targets(id, uid, kind) AS (
  SELECT n.id, u.id, 'at' FROM ranked n JOIN users u ON u.username = n.name COLLATE NOCASE WHERE n.ord <= 20
  UNION ALL
  SELECT m.id, am.user_id, 'at' FROM recent m JOIN anon_mentions am ON am.message_id=m.id WHERE m.group_id=1
  UNION ALL
  SELECT m.id, p.user_id, 'reply' FROM recent m JOIN chat_messages p ON p.id=m.reply_to AND p.group_id=m.group_id
)
INSERT INTO chat_relevance(user_id, message_id, group_id, kind, created_at, seen_at, pushed_at)
SELECT cm.user_id, m.id, m.group_id, min(t.kind), m.created_at,
  CASE WHEN m.id <= cm.last_read OR m.created_at <= u.notif_read
    OR EXISTS (SELECT 1 FROM notif_reads nr WHERE nr.user_id=cm.user_id
      AND nr.kind IN ('chat_at','chat_reply') AND nr.meme_id=m.id AND nr.actor_id=m.user_id AND nr.at=m.created_at)
    THEN m.created_at END, m.created_at
FROM targets t JOIN recent m ON m.id=t.id
JOIN chat_members cm ON cm.group_id=m.group_id AND cm.user_id=t.uid
JOIN users u ON u.id=t.uid AND u.kind='user'
WHERE t.uid<>m.user_id AND m.created_at>=cm.joined_at
  AND NOT EXISTS (SELECT 1 FROM chat_bans b WHERE b.group_id=cm.group_id AND b.user_id=cm.user_id)
  AND m.id>=COALESCE(
    (SELECT max(j.id) FROM chat_messages j INDEXED BY idx_chat_msg_user WHERE j.user_id=cm.user_id AND j.created_at=cm.joined_at AND j.group_id=cm.group_id AND j.system_kind='join'),
    (SELECT max(j.id)+1 FROM chat_messages j INDEXED BY idx_chat_msg_at WHERE j.created_at=cm.joined_at AND j.group_id=cm.group_id), 0)
GROUP BY m.id, cm.user_id;

-- 变化走现有的账号级实时通道：群列表 @ 数、铃铛、@ 已读回执在其他设备上随之刷新。
CREATE TRIGGER chat_relevance_event_insert AFTER INSERT ON chat_relevance BEGIN
  INSERT INTO chat_realtime_user_events(user_id, group_id, kind) VALUES(NEW.user_id, NEW.group_id, 'read');
END;
CREATE TRIGGER chat_relevance_event_seen AFTER UPDATE OF seen_at ON chat_relevance
WHEN OLD.seen_at IS NOT NEW.seen_at
BEGIN
  INSERT INTO chat_realtime_user_events(user_id, group_id, kind) VALUES(NEW.user_id, NEW.group_id, 'read');
END;
-- 删掉看过的记录不影响计数（定期清理），不发事件。
CREATE TRIGGER chat_relevance_event_delete AFTER DELETE ON chat_relevance WHEN OLD.seen_at IS NULL BEGIN
  INSERT INTO chat_realtime_user_events(user_id, group_id, kind) VALUES(OLD.user_id, OLD.group_id, 'read');
END;
-- 撤回（含群管删除、批量清理）后不再算「和我有关」。
CREATE TRIGGER chat_relevance_message_deleted AFTER UPDATE OF deleted ON chat_messages
WHEN OLD.deleted = 0 AND NEW.deleted <> 0
BEGIN
  DELETE FROM chat_relevance WHERE message_id = NEW.id;
END;
-- 退群后不再保留该群的「和我有关」。
CREATE TRIGGER chat_relevance_member_leave AFTER DELETE ON chat_members BEGIN
  DELETE FROM chat_relevance WHERE user_id = OLD.user_id AND group_id = OLD.group_id;
END;

-- 通知等级：0 所有消息，1 仅和我有关（原免打扰），2 完全静音。muted 保留给旧版页面，与等级同步。
ALTER TABLE chat_members ADD COLUMN notify_level INTEGER NOT NULL DEFAULT 0 CHECK(notify_level IN (0, 1, 2));
UPDATE chat_members SET notify_level = 1 WHERE muted <> 0;
DROP TRIGGER IF EXISTS chat_realtime_user_read;
CREATE TRIGGER chat_realtime_user_read AFTER UPDATE OF last_read, muted, notify_level ON chat_members
WHEN OLD.last_read IS NOT NEW.last_read OR OLD.muted IS NOT NEW.muted OR OLD.notify_level IS NOT NEW.notify_level
BEGIN
  INSERT INTO chat_realtime_user_events(user_id, group_id, kind) VALUES(NEW.user_id, NEW.group_id, 'read');
END;

-- 私信：双方各自的静音，以及各自已推送到的消息编号（上线时视为都已推过）。
ALTER TABLE dm_threads ADD COLUMN mute_low INTEGER NOT NULL DEFAULT 0;
ALTER TABLE dm_threads ADD COLUMN mute_high INTEGER NOT NULL DEFAULT 0;
ALTER TABLE dm_threads ADD COLUMN push_low INTEGER NOT NULL DEFAULT 0;
ALTER TABLE dm_threads ADD COLUMN push_high INTEGER NOT NULL DEFAULT 0;
UPDATE dm_threads SET push_low = last_message_id, push_high = last_message_id;
CREATE INDEX idx_dm_threads_last_at ON dm_threads(last_at);
DROP TRIGGER IF EXISTS chat_realtime_user_dm;
CREATE TRIGGER chat_realtime_user_dm AFTER UPDATE OF last_message_id, read_low, read_high, mute_low, mute_high ON dm_threads
WHEN OLD.last_message_id IS NOT NEW.last_message_id OR OLD.read_low IS NOT NEW.read_low OR OLD.read_high IS NOT NEW.read_high
  OR OLD.mute_low IS NOT NEW.mute_low OR OLD.mute_high IS NOT NEW.mute_high
BEGIN
  INSERT INTO chat_realtime_user_events(user_id, group_id, kind) VALUES(NEW.user_low, 0, 'dm'), (NEW.user_high, 0, 'dm');
END;

-- 设备推送：scope 0 全部、1 只推和我有关的；pushed_at 上次推普通消息的时间，pending_at 冷却期内有没推的普通消息。
-- next_check_at 改为失败重试时间：连续失败停用的设备到点会再试一次。
ALTER TABLE web_push_subscriptions ADD COLUMN scope INTEGER NOT NULL DEFAULT 0 CHECK(scope IN (0, 1));
ALTER TABLE web_push_subscriptions ADD COLUMN pushed_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE web_push_subscriptions ADD COLUMN pending_at INTEGER;
CREATE INDEX idx_web_push_pending ON web_push_subscriptions(pending_at) WHERE pending_at IS NOT NULL;
UPDATE web_push_subscriptions SET next_check_at = CAST(strftime('%s','now') AS INTEGER) + 21600 WHERE enabled = 0;
