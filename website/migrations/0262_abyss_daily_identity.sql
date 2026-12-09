ALTER TABLE abyss_chat_visits ADD COLUMN identity_slot INTEGER NOT NULL DEFAULT 0 CHECK(identity_slot BETWEEN 0 AND 12);

UPDATE abyss_chat_visits SET identity_slot=1+abs(random()%12)
WHERE last_day=(unixepoch()+28800)/86400;

DROP TRIGGER abyss_chat_member_credit;
CREATE TRIGGER abyss_chat_member_credit AFTER INSERT ON chat_members
WHEN EXISTS(SELECT 1 FROM abyss_chat WHERE group_id=NEW.group_id)
BEGIN
  INSERT INTO abyss_chat_visits(user_id,visits,last_day,identity_slot)
    VALUES(NEW.user_id,1,(NEW.joined_at+28800)/86400,1+abs(random()%12))
    ON CONFLICT(user_id) DO UPDATE SET
      visits=visits+1,last_day=excluded.last_day,
      identity_slot=CASE WHEN identity_slot=0 THEN excluded.identity_slot
        ELSE 1+(identity_slot+abs(random()%11))%12 END
    WHERE excluded.last_day>last_day;
END;
