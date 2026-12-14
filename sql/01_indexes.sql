-- =========================================================
-- Job Tracker — schema, seed, joins/aggregates, indexes
-- Run: docker compose exec -T db psql -U jt -d jobtracker < sql/01_schema_and_indexes.sql
-- =========================================================

-- ---------- Schema ----------
CREATE TABLE IF NOT EXISTS companies (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  tier TEXT
);

CREATE TABLE IF NOT EXISTS applications (
  id         SERIAL PRIMARY KEY,
  company_id INT REFERENCES companies(id),
  role       TEXT NOT NULL,
  status     TEXT NOT NULL,          -- applied / interview / rejected / offer
  applied_at DATE NOT NULL
);

-- ---------- Seed ----------
INSERT INTO companies (name, tier) VALUES
  ('Postman','C'), ('Scopely','B'), ('Okta','C'), ('Freshworks','B'), ('Zluri','D');

INSERT INTO applications (company_id, role, status, applied_at) VALUES
  (1, 'Senior SWE',  'applied',   '2026-12-13'),
  (2, 'Senior SWE',  'applied',   '2026-12-12'),
  (3, 'Senior SWE',  'rejected',  '2026-11-21'),
  (3, 'SWE II',      'interview', '2026-11-25'),
  (1, 'Backend SWE', 'rejected',  '2026-11-20');

-- ---------- Joins ----------
-- 1. Every application with its company name (INNER JOIN) → 5 rows
SELECT c.name, a.*
FROM companies c
INNER JOIN applications a ON c.id = a.company_id;

-- 2. Every company, with applications or NULL (LEFT JOIN) → 7 rows
SELECT c.name, a.*
FROM companies c
LEFT JOIN applications a ON c.id = a.company_id;

-- 3a. Companies with no applications (LEFT JOIN … IS NULL) → Freshworks, Zluri
--     The IS NULL filter goes in WHERE: it runs AFTER the join, keeping only unmatched rows.
SELECT c.name
FROM companies c
LEFT JOIN applications a ON c.id = a.company_id
WHERE a.id IS NULL;

-- 3b. Same with NOT EXISTS
SELECT c.name
FROM companies c
WHERE NOT EXISTS (SELECT 1 FROM applications a WHERE a.company_id = c.id);

-- ---------- Aggregates ----------
-- 4. Applications per company, including 0
--    COUNT(a.id) not COUNT(*): COUNT(*) would count the NULL row and give Zluri 1.
--    GROUP BY the key (c.id) so two companies with the same name don't merge.
SELECT c.id, c.name, COUNT(a.id) AS app_count
FROM companies c
LEFT JOIN applications a ON a.company_id = c.id
GROUP BY c.id, c.name;

-- 5. Companies with 2 or more applications
--    HAVING runs before SELECT, so repeat the expression (alias not allowed in Postgres).
SELECT c.id, c.name, COUNT(a.id) AS app_count
FROM companies c
LEFT JOIN applications a ON a.company_id = c.id
GROUP BY c.id, c.name
HAVING COUNT(a.id) >= 2;

-- ---------- Indexes: break it → see it → fix it ----------
-- Load 200k fake applications
INSERT INTO applications (company_id, role, status, applied_at)
SELECT (random()*4 + 1)::int,
       'SWE',
       (ARRAY['applied','interview','rejected','offer'])[floor(random()*4 + 1)],
       DATE '2025-01-01' + (random()*700)::int
FROM generate_series(1, 200000);

ANALYZE applications;

-- Experiment 1: non-selective (~6% of rows)
-- Before: Seq Scan, 187,751 rows removed, ~24.7 ms
EXPLAIN ANALYZE SELECT * FROM applications WHERE company_id = 3 AND status = 'offer';

CREATE INDEX IF NOT EXISTS idx_applications_company_id_status
  ON applications (company_id, status);

-- After: Bitmap Index Scan, ~8.0 ms (~3x) — modest, query returns 6% of the table
EXPLAIN ANALYZE SELECT * FROM applications WHERE company_id = 3 AND status = 'offer';

-- Experiment 2: selective (~0.15% of rows)
-- Before: Seq Scan, 199,709 rows removed, ~22.9 ms
EXPLAIN ANALYZE SELECT * FROM applications WHERE applied_at = '2025-06-01';

CREATE INDEX IF NOT EXISTS idx_applications_applied_at
  ON applications (applied_at);

-- After: Bitmap Index Scan, ~3.0 ms (~8x)
EXPLAIN ANALYZE SELECT * FROM applications WHERE applied_at = '2025-06-01';

-- Finding: the more selective the query, the bigger the index gain.
-- Trade-off: every index slows INSERT/UPDATE/DELETE and costs storage.