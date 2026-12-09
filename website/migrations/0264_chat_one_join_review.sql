ALTER TABLE chat_join_reqs ADD COLUMN reason TEXT;
ALTER TABLE chat_join_reqs ADD COLUMN review_key TEXT;
CREATE UNIQUE INDEX chat_one_join_review_key ON chat_join_reqs(review_key) WHERE review_key IS NOT NULL;
