# 0265 恶魔轮盘数据库升级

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

对于迁移记录完整、已到 0264 的库，本次发布应只列出 `0265_abyss_roulette.sql`。核对清单后执行升级，通过下面的数据库验收，再用项目的 `npm run deploy:go` 发布新版 Worker。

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

仓库另有使用临时数据库的接口验收，覆盖首次胜利解禁、对手去重、正好两小时、跨零点和十胜放逐权限。[轮盘验收用例](../scripts/test-abyss-roulette.mjs)

```bash
npm run build:server
node scripts/test-abyss-chat.mjs
```
