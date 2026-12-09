-- Existing single-role applications and their export queue entries stay intact.
ALTER TABLE signups ADD COLUMN sub_roles TEXT
  CHECK (sub_roles IS NULL OR (json_valid(sub_roles) AND json_type(sub_roles) = 'array'));
ALTER TABLE signups ADD COLUMN application_id TEXT;

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY NOT NULL,
  fingerprint TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE UNIQUE INDEX IF NOT EXISTS signups_application_team
  ON signups (application_id, team) WHERE application_id IS NOT NULL;
