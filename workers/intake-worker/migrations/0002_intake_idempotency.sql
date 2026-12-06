ALTER TABLE intake_requests ADD COLUMN submission_key_hash TEXT;

CREATE UNIQUE INDEX intake_requests_submission_key_hash_idx
  ON intake_requests (submission_key_hash);
