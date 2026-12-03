CREATE TABLE IF NOT EXISTS signups (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL CHECK (length(full_name) BETWEEN 1 AND 120),
  age INTEGER NOT NULL CHECK (age BETWEEN 1 AND 120),
  cell_group_leader TEXT NOT NULL CHECK (length(cell_group_leader) BETWEEN 1 AND 120),
  phone TEXT NOT NULL CHECK (length(phone) BETWEEN 1 AND 32),
  facebook TEXT NOT NULL CHECK (length(facebook) BETWEEN 1 AND 240),
  team TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE INDEX IF NOT EXISTS signups_team_created ON signups (team, created_at DESC);
