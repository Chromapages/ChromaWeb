const bookingUrl = "https://calendly.com/chromapages/new-meeting";
export const inquiriesMailbox = "support@chromapages.com";

function emailFor(row) {
  if (row.kind === "internal") {
    return [inquiriesMailbox, null, `New inquiry ${row.reference}`, [
      `Reference: ${row.reference}`, `Received: ${row.created_at}`,
      `Request type: ${row.request_type}`, `Name: ${row.name}`, `Email: ${row.email}`,
      `Company: ${row.company || "Not provided"}`, `Project type: ${row.project_type || "Not provided"}`,
      `Budget range: ${row.budget_range || "Not provided"}`, "", "Message:", row.message,
    ].join("\n")];
  }
  const link = row.booking_token ? `${bookingUrl}?${new URLSearchParams({ utm_content: row.booking_token })}` : bookingUrl;
  return [row.email, inquiriesMailbox, `We received your inquiry ${row.reference}`, [
    "Thanks for contacting Chromapages. We saved your inquiry.",
    `Reference: ${row.reference}`, "", `Book a call: ${link}`,
  ].join("\n")];
}

export function captureDueEmails(sqlite, now = Date.now()) {
  const due = sqlite.prepare(`SELECT n.request_id, n.kind, n.attempts, r.*
    FROM intake_notifications n JOIN intake_requests r ON r.id = n.request_id
    LEFT JOIN captured_emails c ON c.request_id = n.request_id AND c.kind = n.kind
    WHERE n.retry_at <= ? AND c.request_id IS NULL ORDER BY n.retry_at, r.seq, n.kind LIMIT 25`).all(now);
  const insert = sqlite.prepare(`INSERT INTO captured_emails
    (request_id, kind, captured_at, recipient, reply_to, subject, body) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (request_id, kind) DO NOTHING`);
  const retry = sqlite.prepare(`UPDATE intake_notifications SET attempts = attempts + 1, retry_at = ?
    WHERE request_id = ? AND kind = ?`);
  const at = new Date(now).toISOString();
  for (const row of due) {
    try {
      // A single insert is both local delivery and its durable completion record.
      insert.run(row.request_id, row.kind, at, ...emailFor(row));
    } catch {
      retry.run(now + Math.min(60_000, 1000 * 2 ** row.attempts), row.request_id, row.kind);
    }
  }
}
