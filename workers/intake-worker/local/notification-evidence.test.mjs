import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { attachNotificationEvidence, ensureMailAttempts } from "./notification-evidence.mjs";

const at = "2026-11-24T12:00:00.000Z";

test("projects independent states from durable records and does not promote legacy or fake outcomes", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("PRAGMA foreign_keys=ON");
  for (const path of ["../migrations/0001_create_requests.sql", "./0002_notifications.sql"]) {
    db.exec(readFileSync(new URL(path, import.meta.url), "utf8"));
  }
  db.exec(`CREATE TABLE preview_mail_attempts (
    request_id TEXT, kind TEXT, attempted_at TEXT, outcome TEXT, http_status INTEGER, finished_at TEXT,
    PRIMARY KEY (request_id, kind)
  );`);
  const create = db.prepare(`INSERT INTO intake_requests (id, reference, request_type, name, email,
    company, project_type, budget_range, message, created_at, updated_at)
    VALUES (?, ?, 'prospect','Fixture','fixture@example.invalid','','','','Synthetic QA',?,?)`);
  const intent = db.prepare("INSERT INTO intake_notifications (request_id,kind,attempts) VALUES (?,?,?)");
  const capture = db.prepare("INSERT INTO captured_emails VALUES (?,?,?,'fixture@example.invalid',NULL,'Subject','Private evidence')");
  const rows = ["legacy", "pending", "mixed", "uncertain", "unrecorded"].map((id) => ({ id }));
  for (const { id } of rows) create.run(id, id, at, at);
  intent.run("legacy", "internal", 0);
  db.prepare("INSERT INTO preview_mail_attempts VALUES ('legacy','internal',?,'accepted',204,?)").run(at, at);
  ensureMailAttempts(db);
  ensureMailAttempts(db);
  intent.run("pending", "internal", 2);
  intent.run("pending", "acknowledgment", 0);
  capture.run("pending", "acknowledgment", at);
  for (const kind of ["internal", "acknowledgment"]) for (const id of ["mixed", "uncertain"]) {
    intent.run(id, kind, 0);
    capture.run(id, kind, at);
  }
  const attempt = db.prepare("INSERT INTO preview_mail_attempts VALUES (?,?,?,?,?,?,?)");
  attempt.run("mixed", "internal", at, "accepted", 204, at, 1);
  attempt.run("mixed", "acknowledgment", at, "rejected", 422, at, 1);
  attempt.run("uncertain", "internal", at, "unconfirmed", null, null, 1);
  attempt.run("uncertain", "acknowledgment", at, "accepted", 204, at, 0);
  attachNotificationEvidence(db, rows);
  assert.deepEqual(rows.map(({ notifications }) => notifications), [
    { internal: { status: "unknown", recordedAt: at }, acknowledgment: { status: "unknown" } },
    { internal: { status: "pending", captureRetries: 2 }, acknowledgment: { status: "captured", recordedAt: at } },
    { internal: { status: "accepted", recordedAt: at, httpStatus: 204 }, acknowledgment: { status: "failed", recordedAt: at, httpStatus: 422 } },
    { internal: { status: "ambiguous", recordedAt: at }, acknowledgment: { status: "unknown", recordedAt: at } },
    { internal: { status: "unknown" }, acknowledgment: { status: "unknown" } },
  ]);
});
