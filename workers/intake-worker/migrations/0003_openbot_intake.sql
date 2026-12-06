CREATE TABLE intake_openbot_events (
  request_id TEXT PRIMARY KEY REFERENCES intake_requests(id) ON DELETE CASCADE,
  delivered_at TEXT
);

CREATE INDEX intake_openbot_pending_idx
  ON intake_openbot_events (request_id) WHERE delivered_at IS NULL;
