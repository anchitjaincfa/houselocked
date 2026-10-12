CREATE TABLE IF NOT EXISTS houselocked.pending_uploads (
  pathname text PRIMARY KEY, game_id text NOT NULL REFERENCES houselocked.games(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE houselocked.photos ADD COLUMN IF NOT EXISTS analysis_attempts integer NOT NULL DEFAULT 0;
ALTER TABLE houselocked.photos ADD COLUMN IF NOT EXISTS analysis_started_at timestamptz;
CREATE TABLE IF NOT EXISTS houselocked.join_limits (
  ip_hash text PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS photos_game_idx ON houselocked.photos(game_id);
CREATE INDEX IF NOT EXISTS photos_purge_idx ON houselocked.photos(purge_after);
CREATE INDEX IF NOT EXISTS facts_photo_idx ON houselocked.facts(photo_id);
CREATE INDEX IF NOT EXISTS compiled_game_idx ON houselocked.compiled(game_id);
CREATE INDEX IF NOT EXISTS sessions_game_idx ON houselocked.sessions(game_id);
CREATE INDEX IF NOT EXISTS games_delete_idx ON houselocked.games(delete_after);
REVOKE ALL ON houselocked.pending_uploads,houselocked.join_limits FROM PUBLIC;
