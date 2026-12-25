-- Persist the site origin so background retries can build the same media URLs.
ALTER TABLE chat_bot_events ADD COLUMN media_origin TEXT;
