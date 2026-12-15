ALTER TABLE jobs DROP CONSTRAINT jobs_status_check, 
ADD CONSTRAINT jobs_status_check 
CHECK (status IN ('applied','interview','rejected','offer','withdrawn'));