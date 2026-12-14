CREATE TABLE IF NOT EXISTS jobs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company    TEXT NOT NULL,
  role       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('applied','interview','rejected','offer')),
  applied_on DATE NOT NULL
);
INSERT INTO jobs (company, role, status, applied_on) VALUES
  ('Nike','Software Engineer III','interview','2026-11-24'),
  ('Neutrinos','Senior Software Engineer','interview','2026-11-26'),
  ('Certinia','Senior Software Engineer (Fullstack)','rejected','2026-11-16');