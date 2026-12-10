-- 临时展示昵称独立保存，永不改写 users.name/nick/username。
CREATE TABLE abyss_roulette_nicknames (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  wins INTEGER NOT NULL CHECK(wins BETWEEN 0 AND 3),
  suffix TEXT NOT NULL CHECK(suffix IN ('输掉了唧唧','重振雄风','长枪依在','屹立不倒')),
  last_result_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TRIGGER abyss_roulette_nickname_finish AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='playing' AND NEW.status='finished' AND NEW.winner IS NOT NULL BEGIN
  INSERT INTO abyss_roulette_nicknames(user_id,wins,suffix,last_result_at,expires_at)
    SELECT NEW.loser_id,0,'输掉了唧唧',NEW.finished_at,NEW.finished_at+300 WHERE NEW.loser_id IS NOT NULL
    ON CONFLICT(user_id) DO UPDATE SET wins=0,suffix=excluded.suffix,
      last_result_at=excluded.last_result_at,expires_at=excluded.expires_at;

  INSERT INTO abyss_roulette_nicknames(user_id,wins,suffix,last_result_at,expires_at)
    SELECT NEW.winner_id,1,'重振雄风',NEW.finished_at,NEW.finished_at+300 WHERE NEW.winner_id IS NOT NULL
    ON CONFLICT(user_id) DO UPDATE SET
      wins=CASE WHEN last_result_at>NEW.finished_at-7200 THEN min(3,wins+1) ELSE 1 END,
      suffix=CASE WHEN last_result_at<=NEW.finished_at-7200 OR wins=0 THEN '重振雄风'
        WHEN wins=1 THEN '长枪依在' ELSE '屹立不倒' END,
      last_result_at=excluded.last_result_at,expires_at=excluded.expires_at;
END;

-- 中断已开始的对局会断连胜；未接受的邀请不影响。保留上次昵称直到其原定到期。
CREATE TRIGGER abyss_roulette_nickname_abandoned AFTER UPDATE OF status ON abyss_roulette_matches
WHEN OLD.status='playing' AND NEW.status='closed' BEGIN
  UPDATE abyss_roulette_nicknames SET wins=0 WHERE user_id IN (NEW.host,NEW.guest);
END;

CREATE TRIGGER abyss_roulette_nickname_cleanup BEFORE DELETE ON abyss_roulette_matches
WHEN OLD.status='playing' BEGIN
  UPDATE abyss_roulette_nicknames SET wins=0 WHERE user_id IN (OLD.host,OLD.guest);
END;
