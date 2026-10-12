CREATE SCHEMA IF NOT EXISTS houselocked;
CREATE TABLE IF NOT EXISTS houselocked.games (
  id text PRIMARY KEY, title text NOT NULL, host_hash text NOT NULL, status text NOT NULL DEFAULT 'draft',
  join_code text UNIQUE, consent_at timestamptz, compiled_id text, created_at timestamptz NOT NULL DEFAULT now(),
  delete_after timestamptz NOT NULL DEFAULT now() + interval '30 days'
);
CREATE TABLE IF NOT EXISTS houselocked.photos (
  id text PRIMARY KEY, game_id text NOT NULL REFERENCES houselocked.games(id) ON DELETE CASCADE,
  blob_url text NOT NULL, status text NOT NULL DEFAULT 'uploaded',
  created_at timestamptz NOT NULL DEFAULT now(), purge_after timestamptz NOT NULL DEFAULT now() + interval '2 days'
);
CREATE TABLE IF NOT EXISTS houselocked.facts (
  id text PRIMARY KEY, game_id text NOT NULL REFERENCES houselocked.games(id) ON DELETE CASCADE,
  room_id text NOT NULL, room_name text NOT NULL, kind text NOT NULL, label text NOT NULL,
  value text NOT NULL DEFAULT '', locator text NOT NULL DEFAULT '', confirmed boolean NOT NULL DEFAULT false,
  sensitive boolean NOT NULL DEFAULT false, off_limits boolean NOT NULL DEFAULT false,
  hazard boolean NOT NULL DEFAULT false, fixed boolean NOT NULL DEFAULT true,
  source text NOT NULL, photo_id text REFERENCES houselocked.photos(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS facts_game_idx ON houselocked.facts(game_id);
CREATE TABLE IF NOT EXISTS houselocked.compiled (
  id text PRIMARY KEY, game_id text NOT NULL REFERENCES houselocked.games(id) ON DELETE CASCADE,
  input_hash text NOT NULL, seed integer NOT NULL, puzzles jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS houselocked.sessions (
  token_hash text PRIMARY KEY, game_id text NOT NULL REFERENCES houselocked.games(id) ON DELETE CASCADE,
  compiled_id text NOT NULL REFERENCES houselocked.compiled(id) ON DELETE CASCADE,
  nickname text NOT NULL DEFAULT 'Player', solved jsonb NOT NULL DEFAULT '[]'::jsonb,
  attempts jsonb NOT NULL DEFAULT '{}'::jsonb,
  hints jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now() + interval '1 day'
);
REVOKE ALL ON SCHEMA houselocked FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA houselocked FROM PUBLIC;
