-- 授权跟随当前群成员记录，退群后随成员记录一起删除。
ALTER TABLE chat_members ADD COLUMN full_history_read INTEGER NOT NULL DEFAULT 0
  CHECK (full_history_read IN (0,1));
