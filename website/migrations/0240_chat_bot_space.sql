-- BOT 空间：群里的机器人消息移到侧边栏，不再进入主消息流、未读、@ 通知和最新消息预览。
-- 归属在读取时计算（src/services/chat-bot-space.ts），所以标记 / 移回成员后，
-- 这个成员的历史消息也会一起移动；下面三张表只记录「谁是 BOT」和「哪些消息是在 BOT 空间里发的」。

-- 站长或群管把某个成员标记为 BOT（每个群单独标记）。移回群聊就是删掉这一行。
CREATE TABLE chat_bot_members (
 group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 marked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 marked_at INTEGER NOT NULL,
 PRIMARY KEY(group_id,user_id)
) WITHOUT ROWID;

-- 审计记录：谁在什么时候标记 / 移回了谁（不随移回删除）。
CREATE TABLE chat_bot_member_log (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 action TEXT NOT NULL CHECK(action IN('mark','unmark')),
 actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 at INTEGER NOT NULL
);
CREATE INDEX idx_chat_bot_member_log_group ON chat_bot_member_log(group_id,at);

-- 普通成员在 BOT 空间里发的消息（source='panel'），以及触发了群机器人指令的消息（source='command'），
-- 这些消息本身不是 BOT 发的，但属于和机器人的对话，也留在 BOT 空间。
CREATE TABLE chat_bot_space_messages (
 message_id INTEGER PRIMARY KEY REFERENCES chat_messages(id) ON DELETE CASCADE,
 group_id INTEGER NOT NULL,
 source TEXT NOT NULL CHECK(source IN('panel','command'))
);
CREATE INDEX idx_chat_bot_space_messages_group ON chat_bot_space_messages(group_id,message_id);

-- 机器人指令事件 7 天后会清理，所以在登记事件时就把来源消息记下来。
CREATE TRIGGER chat_bot_space_command AFTER INSERT ON chat_bot_events BEGIN
 INSERT OR IGNORE INTO chat_bot_space_messages(message_id,group_id,source)
 SELECT id,group_id,'command' FROM chat_messages WHERE id=NEW.message_id AND redpack_id IS NULL;
END;
