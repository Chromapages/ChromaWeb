CREATE TABLE intake_notifications (
  request_id TEXT NOT NULL REFERENCES intake_requests(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('internal', 'acknowledgment')),
  attempts INTEGER NOT NULL DEFAULT 0,
  retry_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (request_id, kind)
);

CREATE INDEX intake_notifications_due_idx ON intake_notifications (retry_at);

CREATE TABLE captured_emails (
  request_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  captured_at TEXT NOT NULL,
  recipient TEXT NOT NULL,
  reply_to TEXT,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (request_id, kind),
  FOREIGN KEY (request_id, kind) REFERENCES intake_notifications(request_id, kind) ON DELETE CASCADE
);
