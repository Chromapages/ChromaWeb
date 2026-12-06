import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { connectHostingerMail } from "./hostinger-mail.mjs";
import { startPreviewDelivery } from "./mail-preview.mjs";
import { captureDueEmails } from "./notifications.mjs";

const approved = "preview-mail@example.invalid";
const support = "support@chromapages.com";
const base = "https://api.mail.hostinger.com/api/v1";

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("PRAGMA foreign_keys=ON;");
  for (const file of ["../migrations/0001_create_requests.sql", "./0002_notifications.sql"]) {
    db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  return { db, save(reference, email = approved, type = "prospect") {
    const id = randomUUID();
    db.prepare(`INSERT INTO intake_requests (id, reference, request_type, email, name, company, project_type, budget_range,
      message, created_at, updated_at) VALUES (?, ?, ?, ?, 'Synthetic Name', 'Synthetic Company', 'Website', 'Unknown',
      'Synthetic full message', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`).run(id, reference, type, email);
    db.prepare("INSERT INTO intake_notifications (request_id, kind) VALUES (?, 'internal'), (?, 'acknowledgment')").run(id, id);
  } };
}

test("a session excludes existing intents even if captured later, ineligible addresses and other request types", async (t) => {
  const { db, save } = fixture(t);
  save("REQ-old");
  const calls = [];
  const send = await connectHostingerMail({ token: "fake-session-token", adapter: async (config) => {
    if (config.method === "get" && config.url === `${base}/me`) {
      return { status: 200, data: { data: { mailboxes: [{ resourceId: "MB_fixture", address: support }] } } };
    }
    assert.deepEqual([config.method, config.url], ["post", `${base}/mailboxes/MB_fixture/send`]);
    calls.push(JSON.parse(config.data));
    return { status: 204 };
  } });
  const poll = startPreviewDelivery(db, approved, send);
  save("REQ-unapproved", "other@example.invalid");
  save("REQ-other-type", approved, "client");
  save("REQ-new", approved.toUpperCase());
  captureDueEmails(db);
  assert.equal(db.prepare("SELECT count(*) AS n FROM captured_emails").get().n, 8);
  const results = await poll();
  assert.deepEqual(results.map(({ kind, reference, outcome, status }) => [kind, reference, outcome, status]), [
    ["acknowledgment", "REQ-new", "accepted", 204], ["internal", "REQ-new", "accepted", 204],
  ]);
  const [ack, internal] = calls;
  assert.deepEqual([ack.to, internal.to], [[approved], [support]]);
  for (const message of calls) {
    assert.deepEqual([message.cc, message.bcc], [[], []]);
    assert.ok(message.subject.includes("REQ-new"));
    assert.ok(message.text.includes("Reference: REQ-new"));
  }
  assert.ok(ack.text.includes("https://calendly.com/chromapages/new-meeting"));
  assert.ok(!ack.text.includes("Synthetic full message"));
  for (const text of ["Synthetic Name", approved.toUpperCase(), "Synthetic Company", "Website", "Unknown", "Synthetic full message"]) {
    assert.ok(internal.text.includes(text), text);
  }
  assert.deepEqual(await poll(), []);
  assert.equal(calls.length, 2);
});

test("a timeout on one intent does not suppress the other or permit a resend after session restart", async (t) => {
  const { db, save } = fixture(t);
  let posts = 0;
  const send = await connectHostingerMail({ token: "fake-session-token", adapter: async (config) => {
    if (config.method === "get") {
      return { status: 200, data: { data: { mailboxes: [{ resourceId: "MB_fixture", address: support }] } } };
    }
    posts++;
    if (JSON.parse(config.data).to[0] === support) throw new Error("fake timeout with sensitive detail");
    return { status: 204 };
  } });
  const poll = startPreviewDelivery(db, approved, send);
  save("REQ-new");
  captureDueEmails(db);
  await Promise.all([poll(), poll()]);
  assert.deepEqual(db.prepare("SELECT kind, outcome, http_status FROM preview_mail_attempts ORDER BY kind").all()
    .map((row) => Object.values(row)), [["acknowledgment", "accepted", 204], ["internal", "unconfirmed", null]]);
  assert.deepEqual(await poll(), []);
  assert.deepEqual(await startPreviewDelivery(db, approved, send)(), []);
  assert.equal(posts, 2);
});
