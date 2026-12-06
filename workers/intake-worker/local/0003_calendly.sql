ALTER TABLE intake_requests ADD COLUMN booking_token TEXT;
CREATE UNIQUE INDEX intake_booking_token_idx ON intake_requests (booking_token) WHERE booking_token IS NOT NULL;

CREATE TABLE calendly_invitees (
  uri TEXT PRIMARY KEY,
  request_id TEXT REFERENCES intake_requests(id) ON DELETE CASCADE,
  old_uri TEXT,
  new_uri TEXT,
  state INTEGER NOT NULL CHECK (state IN (1, 2, 3))
);
CREATE INDEX calendly_request_idx ON calendly_invitees (request_id);
CREATE INDEX calendly_old_uri_idx ON calendly_invitees (old_uri);
CREATE INDEX calendly_new_uri_idx ON calendly_invitees (new_uri);

CREATE VIEW intake_booking_status AS
SELECT i.request_id,
  CASE MAX(CASE WHEN EXISTS (
    SELECT 1 FROM calendly_invitees replacement
    WHERE replacement.request_id = i.request_id AND (replacement.old_uri = i.uri OR replacement.uri = i.new_uri)
  ) THEN 0 WHEN i.state = 1 THEN 3 WHEN i.state = 2 THEN 2 ELSE 1 END)
    WHEN 3 THEN 'booked' WHEN 2 THEN 'rescheduling' WHEN 1 THEN 'canceled' ELSE 'rescheduling'
  END AS status
FROM calendly_invitees i WHERE i.request_id IS NOT NULL GROUP BY i.request_id;
