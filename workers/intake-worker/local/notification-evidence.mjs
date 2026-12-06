export function ensureMailAttempts(sqlite) {
  sqlite.exec("BEGIN IMMEDIATE");
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS preview_mail_attempts (
      request_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      attempted_at TEXT NOT NULL,
      outcome TEXT NOT NULL DEFAULT 'unconfirmed' CHECK (outcome IN ('accepted', 'rejected', 'unconfirmed')),
      http_status INTEGER,
      finished_at TEXT,
      hostinger INTEGER NOT NULL DEFAULT 0 CHECK (hostinger IN (0, 1)),
      PRIMARY KEY (request_id, kind),
      FOREIGN KEY (request_id, kind) REFERENCES intake_notifications(request_id, kind) ON DELETE CASCADE
    )`);
    if (!sqlite.prepare("PRAGMA table_info(preview_mail_attempts)").all().some(({ name }) => name === "hostinger")) {
      sqlite.exec("ALTER TABLE preview_mail_attempts ADD COLUMN hostinger INTEGER NOT NULL DEFAULT 0 CHECK (hostinger IN (0, 1))");
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  }
}

export function attachNotificationEvidence(sqlite, requests) {
  if (!requests.length) return;
  const byId = new Map(requests.map((row) => [row.id, row]));
  for (const row of requests) row.notifications = {
    internal: { status: "unknown" }, acknowledgment: { status: "unknown" },
  };
  const rows = sqlite.prepare(`SELECT n.request_id, n.kind, n.attempts, c.captured_at,
      a.attempted_at, a.finished_at, a.hostinger, a.outcome, a.http_status
    FROM intake_notifications n
    LEFT JOIN captured_emails c USING (request_id, kind)
    LEFT JOIN preview_mail_attempts a USING (request_id, kind)
    WHERE n.request_id IN (${requests.map(() => "?").join(", ")})`).all(...byId.keys());
  for (const row of rows) {
    const evidence = row.attempted_at ? {
      status: !row.hostinger ? "unknown" : row.outcome === "accepted" && row.http_status === 204 && row.finished_at ? "accepted"
        : row.outcome === "rejected" && row.finished_at ? "failed" : "ambiguous",
      recordedAt: row.finished_at ?? row.attempted_at,
      ...(row.hostinger && row.http_status !== null ? { httpStatus: row.http_status } : {}),
    } : row.captured_at ? { status: "captured", recordedAt: row.captured_at }
      : { status: "pending", captureRetries: row.attempts };
    byId.get(row.request_id).notifications[row.kind] = evidence;
  }
}
