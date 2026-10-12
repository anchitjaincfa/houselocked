CREATE TABLE IF NOT EXISTS houselocked.rate_limits (
  key_hash text PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0
);
ALTER TABLE houselocked.sessions ADD COLUMN IF NOT EXISTS cooldowns jsonb NOT NULL DEFAULT '{}'::jsonb;
REVOKE ALL ON houselocked.rate_limits FROM PUBLIC;
