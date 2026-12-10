# 恶魔轮盘数据库升级（0265 / 0266）

这份说明适用于已升级到 `0264_chat_one_join_review.sql` 的尽欢站点。轮盘使用现有群聊主库 `meme-hall`。升级时只调整数据库结构，账号、群成员、聊天消息和已有禁言继续使用原表。轮盘战绩从玩家第一次完成对局开始记录。[0265 迁移 SQL](../migrations/0265_abyss_roulette.sql)

## 新增和复用的数据

| 新增表 | 用途 |
| --- | --- |
| `abyss_roulette_rooms`、`abyss_roulette_matches` | 普通群的开桌开关，以及每桌的对手、盘面和结算结果 |
| `abyss_roulette_chat` | 赌桌观众的发言和玩家的表情 |
| `abyss_roulette_scores` | 群内每名玩家的累计胜负，两张排行榜共用 |
| `abyss_roulette_rewards`、`abyss_roulette_opponents` | 胜者的原群、出狱选择、五分钟保护期限，以及当前连胜中已经击败的对手及计分时间 |
| `abyss_roulette_grants`、`abyss_roulette_exiles` | 十胜出狱者在哪个群、何时以前能直接放逐，以及每次放逐的执行记录 |
| `abyss_roulette_crowns` | 十胜出狱时，哪些在线原群成员还有一条全屏公告待接收 |

累计榜记录每次胜负。地狱连胜按不同对手计分，每名真人和守门人在同一段里各算一次。相邻两次计分以结算时间为准，相隔满两小时，后一胜从 1 开始。落败会断连胜，跨零点仍按同一时限结算。每日清场会清理旧牌局和观战发言，累计榜保留。

每次胜利都会立即解除尚未到期的放逐禁言，并将保护期刷新到本场结算后五分钟。重复击败同一对手也有这项奖励，两小时连胜时限仍从上一次计分时算。胜者可以留下继续打。如果选择出狱且仍是原群成员，系统会按达到的最高档次（三、五、十连胜）发布原群公告。十胜还会向在线原群成员发出全屏通知，并从出狱时起授予十分钟原群直接放逐权。

三个新视图用于判定入场资格、查找进行中的赌桌和玩家座位。迁移还更新了 `abyss_chat_message_gate`，允许地狱群为当天登记的赌桌发送开桌、应战和结算播报。对局结算时，公告写入原有的 `chat_messages`，解除或施加放逐禁言使用原有的 `chat_exile_mutes`。

## 已有站点如何上线

以下命令均从仓库的 `website/` 目录运行，按站点实际部署方式选择一节。待执行清单取决于库内的迁移记录。如果清单出现已手工执行过的旧文件，先核对 `d1_migrations` 与实际库结构，以免重复建表。

### 自托管服务器（Node + SQLite）

在发布机上配置 `MEME_HOST`。脚本默认使用 `~/.ssh/meme_server`，也可以通过 `MEME_SSH_KEY` 指定密钥路径。运行项目的发布脚本。

```bash
node deploy/release.mjs
```

脚本读取服务器上的 `/meme/data/db/meme-hall.sqlite`。有待执行项时，它会停服，将数据库备份到 `/meme/backups/pre-migrate-<发布号>.sqlite`，再逐个文件执行。每个文件的 SQL 和对应的迁移记录在同一事务里提交。首次成功会输出 `已执行 0265_abyss_roulette.sql`，随后切换应用版本、重启并检查 `/api/me`。[发布脚本](../deploy/release.mjs)

发布脚本的 `--rollback` 只切换应用版本。需要恢复数据库时，应核对备份时间与随后产生的写入。恢复整个备份会同时回退其后的聊天消息和对局记录。

### Cloudflare Workers + D1

确认当前 Wrangler 账号及 `wrangler.toml` 中 `DB` 的 `database_id` 指向站点的群聊主库。先查看远程主库的待执行清单。

```bash
npx wrangler d1 migrations list DB --remote
```

迁移记录完整、已到 0264 的库会列出 `0265_abyss_roulette.sql` 和 `0266_abyss_roulette_nicknames.sql`。已到 0265 的库只需执行 0266。核对清单后执行升级，通过下面的数据库验收，再用项目的 `npm run deploy:go` 发布新版 Worker。

```bash
npx wrangler d1 migrations apply DB --remote
```

## 如何确认升级成功

自托管站点在服务器上用 `sqlite3 -readonly /meme/data/db/meme-hall.sqlite` 打开主库。D1 站点可在 Cloudflare 的主库控制台执行相同的只读查询。

```sql
SELECT COUNT(*) AS applied FROM d1_migrations
WHERE name = '0265_abyss_roulette.sql';

SELECT type, COUNT(*) AS total FROM sqlite_schema
WHERE name GLOB 'abyss_roulette_*' AND type IN ('table', 'view')
GROUP BY type ORDER BY type;

PRAGMA foreign_key_check;
```

0265 版本的预期结果依次为 `applied = 1`、`table = 9` 和 `view = 3`，最后一条查询返回零行。新版应用启动后，在测试普通群打开「恶魔轮盘」，管理员应能看到「开启本群赌桌」。玩家可在桌内展开「玩法与道具」查看规则。

## 0266 五分钟昵称状态

[0266 迁移 SQL](../migrations/0266_abyss_roulette_nicknames.sql) 新增 `abyss_roulette_nicknames` 表和三个结算、中断清理触发器。与胜负结算在同一个数据库事务中更新，重试不会多算。普通群和地狱都适用，守门人败者为电脑时只更新真人一方。旧对局不追补昵称惩罚。

| 最新结果 | 展示后缀 |
| --- | --- |
| 失败 | `(输掉了唧唧)` |
| 连续第 1 胜 | `(重振雄风)` |
| 连续第 2 胜 | `(长枪依在)` |
| 连续第 3 胜及以上 | `(屹立不倒)` |

每次结算将到期时间设为本次结算时间加 300 秒。昵称连胜按每场实际胜负计算，重复真人对手与守门人均参与，与十胜出狱所需的不同对手计分分开保存。落败或中断已开始的对局会断连胜，未被接受的邀请不影响。距上一胜满两小时也重新起算。昵称五分钟到期本身不会断连胜。

账号的原始 `name`、`nick`、`username` 保留，接口附加 `roulette_nickname` 展示状态，前端从原名追加一次后缀。聊天、资料卡、成员名单和赌桌使用这项状态，编辑资料与 @ 链接继续使用原名。匿名角色仅显示角色名和后缀，状态中没有真实用户 ID。在线聊天每 15 秒刷新可见消息的状态，到期由页面计时器自动去除后缀，后台页面重新显示时立即校正。离线玩家下次读取时直接得到到期后的原名。跨零点保留仍有效的昵称，持续时间不会累加。

自托管发布仍使用上文 `node deploy/release.mjs`，会自动备份和执行待应用的 0266。D1 则先用上文的 `migrations list` 核对清单，再 `migrations apply`。应用代码需要 0266，发布应用前先完成结构升级。验收查询如下。

```sql
SELECT COUNT(*) AS applied FROM d1_migrations
WHERE name = '0266_abyss_roulette_nicknames.sql';
SELECT COUNT(*) AS triggers FROM sqlite_schema
WHERE type='trigger' AND name GLOB 'abyss_roulette_nickname_*';
PRAGMA foreign_key_check;
```

预期 `applied = 1`、`triggers = 3`，外键检查零行。升级到 0266 后，轮盘总计十张表和三个视图。没有修改原昵称，无需依赖定时任务恢复账号资料。

开桌后，桌主可点「小窗等待」，也可按 Esc 或点右上角缩窗。小窗保持赌桌监听，可手动展开，也可在站内切换页面。有人接受后会自动展开到同一张赌桌，过期或失去访问资格则展开显示结束或错误状态。应战者和观众关闭窗口时按原有关闭行为处理。小窗属于当前浏览器页面，整页刷新后可从大厅的进行中赌桌重新进入。

仓库另有使用临时数据库的接口验收，覆盖首次胜利解禁、对手去重、正好两小时、跨零点和十胜放逐权限。[轮盘验收用例](../scripts/test-abyss-roulette.mjs)

```bash
npm run build:server
node scripts/test-abyss-chat.mjs
```
