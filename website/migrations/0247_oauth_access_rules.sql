-- 「用尽欢账号登录」应用的使用条件（2026-12-03）：申请时设置，站长可修改；授权、换令牌、刷新、读用户信息时实时检查
-- access_groups：只允许这些群聊的成员（JSON 数组，空 = 不限）
-- access_admin：none 不限；site 只限尽欢管理员；site_or_group 管理员或所选群的群管理员（群创建者 / role=gadmin 的群成员）
ALTER TABLE oauth_clients ADD COLUMN access_groups TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(access_groups) AND json_type(access_groups)='array' AND json_array_length(access_groups)<=10);
ALTER TABLE oauth_clients ADD COLUMN access_admin TEXT NOT NULL DEFAULT 'none' CHECK(access_admin IN('none','site','site_or_group'));
ALTER TABLE oauth_clients ADD COLUMN access_min_days INTEGER NOT NULL DEFAULT 0 CHECK(access_min_days BETWEEN 0 AND 3650);
ALTER TABLE oauth_clients ADD COLUMN access_min_trust INTEGER NOT NULL DEFAULT 0 CHECK(access_min_trust BETWEEN 0 AND 4);
ALTER TABLE oauth_clients ADD COLUMN access_block_silenced INTEGER NOT NULL DEFAULT 0 CHECK(access_block_silenced IN(0,1));
