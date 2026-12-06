import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { runMailApiTest } from "./mail-test-once.mjs";

const base = "https://api.mail.hostinger.com/api/v1";
const support = { resourceId: "MB_fixture", address: "support@chromapages.com" };
const token = "fake-scoped-token";

function fixture(t, mailboxes = [support], send = () => ({ status: 204 })) {
  const dir = mkdtempSync(join(tmpdir(), "chroma-mail-test-"));
  const file = join(dir, "hostinger-mail-test.sqlite");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const calls = [];
  const adapter = async (config) => {
    assert.equal(config.headers.get("Authorization"), `Bearer ${token}`);
    assert.equal(config.maxRedirects, 0);
    calls.push([config.method, config.url]);
    if (config.method === "get" && config.url === `${base}/me`) {
      return { status: 200, data: { data: { mailboxes } } };
    }
    assert.deepEqual([config.method, config.url], ["post", `${base}/mailboxes/MB_fixture/send`]);
    return send(JSON.parse(config.data));
  };
  return { run: (options) => runMailApiTest({ token, directory: dir, adapter, ...options }), calls, file, dir };
}

test("the installed SDK sends only the fresh saved internal capture to support", async (t) => {
  let payload;
  const { run, calls, file } = fixture(t, [support], (body) => { payload = body; return { status: 204 }; });
  const result = await run();
  assert.equal(result.status, 204);
  assert.equal(result.from, support.address);
  assert.equal(result.to, support.address);
  assert.match(result.acceptedAt, /^\d{4}-\d{2}-\d{2}T.*Z$/);
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare(`SELECT r.reference, c.kind, c.recipient, c.reply_to, c.subject, c.body
      FROM captured_emails c JOIN intake_requests r ON r.id = c.request_id ORDER BY c.kind`).all();
    const [ack, internal] = rows;
    assert.deepEqual(rows.map(({ kind }) => kind), ["acknowledgment", "internal"]);
    assert.equal(internal.reference, result.reference);
    assert.equal(internal.recipient, support.address);
    assert.equal(ack.recipient, "mail-api-test@example.invalid");
    assert.equal(ack.reply_to, support.address);
    assert.deepEqual(payload, { to: [support.address], cc: [], bcc: [], displayName: "Chromapages Preview Test",
      subject: internal.subject, text: internal.body });
    assert.ok(internal.body.includes(result.runId));
  } finally {
    db.close();
  }
  await assert.rejects(run, /already reserved/);
  assert.deepEqual(calls, [["get", `${base}/me`], ["post", `${base}/mailboxes/MB_fixture/send`]]);
});

test("other or broader mailbox scopes cannot send or reserve an attempt", async (t) => {
  const other = { resourceId: "MB_other", address: "other@example.invalid" };
  for (const mailboxes of [[other], [support, other]]) {
    const { run, calls, file } = fixture(t, mailboxes);
    await assert.rejects(run, /access to exactly support@chromapages.com/);
    assert.deepEqual(calls, [["get", `${base}/me`]]);
    assert.equal(existsSync(file), false);
  }
});

test("an ambiguous provider result is sanitized and cannot be retried", async (t) => {
  for (const kind of ["internal", "acknowledgment"]) {
    const { run, calls, dir, file } = fixture(t, [support], () => {
      throw new Error(`fake connection lost after send; sensitive value: ${token}`);
    });
    const options = { kind, recipient: "prospect-qa@example.invalid" };
    const reservation = kind === "internal" ? file : join(dir, "hostinger-mail-prospect-test.sqlite");
    await assert.rejects(run(options), { message: "Hostinger did not confirm acceptance. Do not resend; check provider evidence." });
    assert.equal(existsSync(reservation), true);
    await assert.rejects(run(options), /already reserved/);
    assert.deepEqual(calls, [["get", `${base}/me`], ["post", `${base}/mailboxes/MB_fixture/send`]]);
  }
});

test("prospect mode sends only the saved acknowledgment and preserves the internal reservation", async (t) => {
  const recipient = "prospect-qa@example.invalid";
  const payloads = [];
  const { run, calls, dir, file } = fixture(t, [support], (body) => {
    payloads.push(body);
    return { status: 204 };
  });
  const oldReservation = "existing internal attempt: do not touch";
  writeFileSync(file, oldReservation);
  const options = { kind: "acknowledgment", recipient };
  const { reference, status, kind } = await run(options);
  assert.equal(kind, "acknowledgment");
  assert.equal(status, 204);
  const db = new DatabaseSync(join(dir, "hostinger-mail-prospect-test.sqlite"), { readOnly: true });
  try {
    const rows = db.prepare(`SELECT r.reference, r.email, c.kind, c.recipient, c.subject, c.body
      FROM captured_emails c JOIN intake_requests r ON r.id = c.request_id ORDER BY c.kind`).all();
    const [ack, internal] = rows;
    assert.deepEqual(rows.map((row) => row.kind), ["acknowledgment", "internal"]);
    assert.equal(ack.reference, reference);
    assert.equal(ack.email, recipient);
    assert.equal(ack.recipient, recipient);
    assert.equal(internal.recipient, support.address);
    assert.deepEqual(payloads, [{ to: [recipient], cc: [], bcc: [], displayName: "Chromapages Preview Test",
      subject: `We received your inquiry ${reference}`, text: ack.body }]);
    assert.ok(ack.body.includes(`Reference: ${reference}`));
    assert.ok(ack.body.includes("https://calendly.com/chromapages/new-meeting"));
    assert.notEqual(ack.body, internal.body);
  } finally {
    db.close();
  }
  await assert.rejects(run({ ...options, recipient: "different@example.invalid" }), /already reserved/);
  assert.equal(readFileSync(file, "utf8"), oldReservation);
  assert.deepEqual(calls, [["get", `${base}/me`], ["post", `${base}/mailboxes/MB_fixture/send`]]);
});

test("prospect mode never falls back to internal and rejects multiple recipients before provider access", async (t) => {
  const { run, calls, dir } = fixture(t);
  for (const recipient of [undefined, "", "one@example.invalid,two@example.invalid"]) {
    await assert.rejects(run({ kind: "acknowledgment", recipient }), /exactly one approved prospect test inbox/);
  }
  assert.deepEqual(calls, []);
  assert.equal(existsSync(join(dir, "hostinger-mail-prospect-test.sqlite")), false);
});
