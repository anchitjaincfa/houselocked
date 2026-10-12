-- Durable tombstones keep deleted Blob prefixes under the retention sweep while
-- an upload or serverless function may still be in flight.
CREATE TABLE IF NOT EXISTS houselocked.deletion_jobs (
  game_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS deletion_jobs_created_idx ON houselocked.deletion_jobs(created_at);
REVOKE ALL ON houselocked.deletion_jobs FROM PUBLIC;
