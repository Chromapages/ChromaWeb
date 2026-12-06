import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { connectHostingerMail, isMailTestRecipient } from "./hostinger-mail.mjs";
import { inquiriesMailbox } from "./notifications.mjs";
import { ensureMailAttempts } from "./notification-evidence.mjs";

const previewDb = new URL("../.wrangler/item4.sqlite", import.meta.url);

export function startPreviewDelivery(sqlite, recipient, send, { hostinger = false } = {}) {
  if (!isMailTestRecipient(recipient) || recipient.toLowerCase() === inquiriesMailbox) {
    throw new Error("Set one approved prospect inbox distinct from the support mailbox.");
  }
  ensureMailAttempts(sqlite);
  // Capture time is not the cutoff: an older intent might only capture after activation.
  const cutoff = sqlite.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'intake_requests'").get()?.seq ?? 0;
  const eligible = sqlite.prepare(`SELECT r.id, r.reference, c.kind, c.subject, c.body
    FROM intake_requests r JOIN captured_emails c ON c.request_id = r.id
    LEFT JOIN preview_mail_attempts a ON a.request_id = c.request_id AND a.kind = c.kind
    WHERE r.seq > ? AND r.request_type = 'prospect' AND r.email = ? COLLATE NOCASE
      AND a.request_id IS NULL AND ((c.kind = 'internal' AND c.recipient = ?)
        OR (c.kind = 'acknowledgment' AND c.recipient = r.email))
    ORDER BY r.seq, c.kind LIMIT 10`);
  const claim = sqlite.prepare(`INSERT INTO preview_mail_attempts (request_id, kind, attempted_at, hostinger) VALUES (?, ?, ?, ?)
    ON CONFLICT (request_id, kind) DO NOTHING`);
  const finish = sqlite.prepare(`UPDATE preview_mail_attempts SET outcome = ?, http_status = ?, finished_at = ?
    WHERE request_id = ? AND kind = ?`);

  return async () => {
    const results = await Promise.allSettled(eligible.all(cutoff, recipient, inquiriesMailbox).map(async (row) => {
      const attemptedAt = new Date().toISOString();
      // A durable claim before the provider call also prevents retries after interruption.
      if (claim.run(row.id, row.kind, attemptedAt, Number(hostinger)).changes !== 1) return;
      const to = row.kind === "internal" ? inquiriesMailbox : recipient;
      const { outcome, status } = await send({ to, subject: row.subject, body: row.body });
      const finishedAt = new Date().toISOString();
      finish.run(outcome, status, finishedAt, row.id, row.kind);
      return { reference: row.reference, kind: row.kind, subject: row.subject, outcome, status, attemptedAt, finishedAt };
    }));
    if (results.some((result) => result.status === "rejected")) {
      throw new Error("A local delivery attempt could not be finalized. Check the attempt record; do not resend.");
    }
    return results.flatMap((result) => result.value ? [result.value] : []);
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.HOSTINGER_MAIL_API_TOKEN;
  const recipient = process.env.HOSTINGER_MAIL_TEST_RECIPIENT?.trim();
  delete process.env.HOSTINGER_MAIL_API_TOKEN;
  delete process.env.HOSTINGER_MAIL_TEST_RECIPIENT;
  try {
    if (process.argv.length !== 2) throw new Error("Usage: node mail-preview.mjs");
    if (!isMailTestRecipient(recipient) || recipient.toLowerCase() === inquiriesMailbox) {
      throw new Error("Set one approved prospect inbox distinct from the support mailbox.");
    }
    if (!existsSync(previewDb)) throw new Error("Start the local intake preview before activating delivery.");
    const sqlite = new DatabaseSync(previewDb, { timeout: 1_000 });
    try {
      sqlite.exec("PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;");
      const send = await connectHostingerMail({ token });
      const poll = startPreviewDelivery(sqlite, recipient, send, { hostinger: true });
      console.log("Preview delivery ready. Submit a fresh synthetic inquiry now; Ctrl+C stops delivery.");
      for (;;) {
        for (const result of await poll()) console.log(JSON.stringify(result));
        await delay(1_000);
      }
    } finally {
      sqlite.close();
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
