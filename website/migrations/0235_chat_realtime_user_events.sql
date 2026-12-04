-- 群聊实时：账号级变化。WebSocket 据此推送群列表（未读、最新一条、已读、免打扰、私信数）和 @ 已读回执，
-- 客户端连着时不再定时请求 /api/chat/groups 和 /reads。user_id=0 表示该群全体成员（群名、头像、公告）。
CREATE TABLE chat_realtime_user_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  group_id INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL CHECK(kind IN ('read','member','group','dm'))
);

-- 只保留最近 20000 个位置；服务端游标落后更多时整体重推一次。
CREATE TRIGGER chat_realtime_user_event_trim AFTER INSERT ON chat_realtime_user_events
WHEN NEW.seq>20000
BEGIN
  DELETE FROM chat_realtime_user_events WHERE seq IN (
    SELECT seq FROM chat_realtime_user_events WHERE seq<=NEW.seq-20000 ORDER BY seq LIMIT 128
  );
END;

CREATE TRIGGER chat_realtime_user_read AFTER UPDATE OF last_read,muted ON chat_members
WHEN OLD.last_read IS NOT NEW.last_read OR OLD.muted IS NOT NEW.muted
BEGIN
  INSERT INTO chat_realtime_user_events(user_id,group_id,kind) VALUES(NEW.user_id,NEW.group_id,'read');
END;

CREATE TRIGGER chat_realtime_user_join AFTER INSERT ON chat_members BEGIN
  INSERT INTO chat_realtime_user_events(user_id,group_id,kind) VALUES(NEW.user_id,NEW.group_id,'member');
END;

CREATE TRIGGER chat_realtime_user_leave AFTER DELETE ON chat_members BEGIN
  INSERT INTO chat_realtime_user_events(user_id,group_id,kind) VALUES(OLD.user_id,OLD.group_id,'member');
END;

CREATE TRIGGER chat_realtime_user_group AFTER UPDATE OF name,avatar,notice,notice_at ON chat_groups
WHEN OLD.name IS NOT NEW.name OR OLD.avatar IS NOT NEW.avatar OR OLD.notice IS NOT NEW.notice OR OLD.notice_at IS NOT NEW.notice_at
BEGIN
  INSERT INTO chat_realtime_user_events(user_id,group_id,kind) VALUES(0,NEW.id,'group');
END;

CREATE TRIGGER chat_realtime_user_dm AFTER UPDATE OF last_message_id,read_low,read_high ON dm_threads
WHEN OLD.last_message_id IS NOT NEW.last_message_id OR OLD.read_low IS NOT NEW.read_low OR OLD.read_high IS NOT NEW.read_high
BEGIN
  INSERT INTO chat_realtime_user_events(user_id,group_id,kind) VALUES(NEW.user_low,0,'dm'),(NEW.user_high,0,'dm');
END;
