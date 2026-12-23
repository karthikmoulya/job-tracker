ALTER TABLE jobs ALTER COLUMN applied_on SET NOT NULL;

CREATE INDEX idx_jobs_applied_on_id ON jobs (applied_on, id DESC);