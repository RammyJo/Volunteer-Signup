CREATE TABLE IF NOT EXISTS signup_sheet_queue (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  signup_id TEXT NOT NULL UNIQUE REFERENCES signups(id) ON DELETE CASCADE
) STRICT;

CREATE TRIGGER IF NOT EXISTS queue_signup_for_sheet
AFTER INSERT ON signups
BEGIN
  INSERT INTO signup_sheet_queue (signup_id) VALUES (NEW.id);
END;

INSERT INTO signup_sheet_queue (signup_id)
SELECT id FROM signups WHERE id NOT IN (SELECT signup_id FROM signup_sheet_queue)
ORDER BY created_at, id
ON CONFLICT (signup_id) DO NOTHING;
