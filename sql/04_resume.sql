ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS resume_key          TEXT,
  ADD COLUMN IF NOT EXISTS resume_size         INTEGER CHECK (resume_size > 0 AND resume_size <= 5242880),
  ADD COLUMN IF NOT EXISTS resume_uploaded_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS pending_resume_key  TEXT;