ALTER TABLE signups ADD COLUMN sub_role TEXT
  CHECK (sub_role IS NULL OR length(sub_role) BETWEEN 1 AND 80);
