-- 三档出狱公告降为三、四、五连胜。保留旧十胜消息的去重约束与待送公告。
DROP INDEX abyss_roulette_departure;
CREATE UNIQUE INDEX abyss_roulette_departure ON chat_messages(system_ref)
  WHERE system_kind IN ('roulette_leave_3','roulette_leave_4','roulette_leave_5','roulette_leave_10');

DROP TRIGGER abyss_roulette_leave;
CREATE TRIGGER abyss_roulette_leave AFTER UPDATE OF choice ON abyss_roulette_rewards
WHEN NEW.choice='leave' AND OLD.choice IS NULL BEGIN
  INSERT INTO chat_messages(group_id,user_id,body,created_at,updated_at,system_kind,system_ref)
    SELECT NEW.origin,NEW.user_id,CASE NEW.departure_tier
      WHEN 5 THEN '十殿易主｜十殿阎罗交出印玺！'||NEW.departure_label||' 携五连胜踏碎狱门，执掌本群放逐权十分钟。众席起立，迎新王还朝！'
      WHEN 4 THEN '四关破阵｜'||NEW.departure_label||' 连破四关，将守狱的锁链掷于阶下。擂鼓，开城门！'
      ELSE '三响归钟｜冥河响过三声钟。'||NEW.departure_label||' 连胜三阵，提灯归来！' END,
      unixepoch(),unixepoch(),'roulette_leave_'||NEW.departure_tier,NEW.match_id
    WHERE NEW.departure_tier>0;
  INSERT INTO abyss_roulette_grants(group_id,user_id,match_id,expires_at)
    SELECT NEW.origin,NEW.user_id,NEW.match_id,unixepoch()+600 WHERE NEW.departure_tier=5
    ON CONFLICT(group_id,user_id) DO UPDATE SET match_id=excluded.match_id,expires_at=excluded.expires_at;
  DELETE FROM abyss_roulette_opponents WHERE user_id=NEW.user_id;
  UPDATE abyss_roulette_rewards SET in_hell=0,streak=0,streak_until=0 WHERE user_id=NEW.user_id;
  DELETE FROM chat_members WHERE user_id=NEW.user_id AND group_id IN (SELECT group_id FROM abyss_chat);
  INSERT OR IGNORE INTO chat_bans(group_id,user_id,created_at,kind)
    SELECT group_id,NEW.user_id,unixepoch(),'left' FROM abyss_chat;
  DELETE FROM chat_join_reqs WHERE user_id=NEW.user_id AND group_id IN (SELECT group_id FROM abyss_chat);
END;


DROP TRIGGER abyss_roulette_crown_delivery;
CREATE TRIGGER abyss_roulette_crown_delivery AFTER INSERT ON chat_messages WHEN NEW.system_kind='roulette_leave_5' BEGIN
  INSERT INTO abyss_roulette_crowns(user_id,message_id)
    SELECT cm.user_id,NEW.id FROM chat_members cm JOIN users u ON u.id=cm.user_id
    WHERE cm.group_id=NEW.group_id AND u.kind='user' AND u.disabled=0 AND u.last_seen>NEW.created_at-300
      AND NOT EXISTS(SELECT 1 FROM chat_bans b WHERE b.group_id=cm.group_id AND b.user_id=cm.user_id);
END;
