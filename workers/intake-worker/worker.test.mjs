import assert from "node:assert/strict";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker from "./src/worker.js";
import { captureDueEmails } from "./local/notifications.mjs";
import { sqliteD1 } from "./local/sqlite-d1.mjs";

if (typeof crypto.subtle.timingSafeEqual !== "function") {
  Object.defineProperty(crypto.subtle, "timingSafeEqual", {
    value: (left, right) => timingSafeEqual(new Uint8Array(left), new Uint8Array(right)),
  });
}

const migration = readFileSync(new URL("./migrations/0001_create_requests.sql", import.meta.url), "utf8");
const testToken = "synthetic-intake-test-token";
const intake = {
  requestType: "prospect",
  name: "Example Person",
  email: "intake-qa@example.test",
  company: "Example Company",
  projectType: "Marketing Website",
  budgetRange: "Under $2,500",
  message: "Synthetic message for intake QA.",
};

function fixture(t, capture = false) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec(`PRAGMA foreign_keys = ON; ${migration}`);
  if (capture) sqlite.exec(readFileSync(new URL("./local/0002_notifications.sql", import.meta.url), "utf8"));
  const env = { INTAKE_SECRET: testToken, DB: sqliteD1(sqlite), LOCAL_CAPTURE: capture };
  async function send(method, path, body, authorization = `Bearer ${testToken}`, bindings = env) {
    const headers = body === undefined ? {} : { "Content-Type": "application/json" };
    if (authorization !== null) headers.Authorization = authorization;
    const response = await worker.fetch(new Request(`https://worker.example.test${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    }), bindings);
    return { status: response.status, cacheControl: response.headers.get("Cache-Control"), body: await response.json() };
  }
  async function create(fields = intake) {
    const response = await send("POST", "/requests", fields);
    assert.equal(response.status, 201);
    assert.equal(response.body.ok, true);
    return response.body;
  }
  return { send, create, env, sqlite };
}

function exactMessage(length) {
  const start = " \t\r\nCafé 東京 🎨\n";
  const end = "\r\n  \t";
  return start + "x".repeat(length - start.length - end.length) + end;
}

test("health is open; every request operation fails closed", async (t) => {
  const { send, env } = fixture(t);
  assert.deepEqual(await send("GET", "/health", undefined, null, {}), {
    status: 200, cacheControl: "no-store", body: { ok: true, service: "chromaweb-intake" },
  });
  for (const [verb, path] of [
    ["POST", "/requests"], ["GET", "/requests"],
    ["PATCH", "/requests/00000000-0000-4000-8000-000000000001"],
    ["DELETE", "/requests/00000000-0000-4000-8000-000000000001"],
  ]) {
    for (const authorization of [null, testToken, `Basic ${testToken}`, "Bearer x", `Bearer ${testToken}x`, `Bearer ${testToken}, value`]) {
      assert.equal((await send(verb, path, undefined, authorization)).status, 401);
    }
  }
  for (const secret of [undefined, "", "  \t"]) {
    assert.equal((await send("GET", "/requests", undefined, undefined, { ...env, INTAKE_SECRET: secret })).status, 503);
  }
  assert.equal((await send("GET", "/requests", undefined, undefined, { INTAKE_SECRET: testToken })).status, 503);
  assert.equal((await send("GET", "/requests", undefined, `bearer ${testToken}`)).status, 200);
});

test("creation and listing preserve exact messages and the complete record contract", async (t) => {
  const { send, create, sqlite } = fixture(t);
  for (const [seq, length] of [501, 2000, 10000].entries()) {
    const message = exactMessage(length);
    const fields = { ...intake, message };
    const created = await create(fields);
    assert.match(created.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.match(created.createdAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    assert.deepEqual(created, { ok: true, id: created.id, reference: `REQ-000${seq + 1}`, createdAt: created.createdAt });
    const response = await send("GET", "/requests?limit=1");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.requests, [{
      ...fields, id: created.id, reference: created.reference, status: "new", notes: "",
      createdAt: created.createdAt, updatedAt: created.createdAt,
    }]);
    assert.equal(sqlite.prepare("SELECT message FROM intake_requests WHERE id = ?").get(created.id).message, message);
  }
});

test("references are unique across concurrent creates, never recycled, and can exceed four digits", async (t) => {
  const { send, create, sqlite } = fixture(t);
  const records = await Promise.all(Array.from({ length: 5 }, () => create()));
  assert.equal(new Set(records.map(({ id }) => id)).size, 5);
  assert.deepEqual(records.map(({ reference }) => reference).sort(), ["REQ-0001", "REQ-0002", "REQ-0003", "REQ-0004", "REQ-0005"]);
  const last = records.find(({ reference }) => reference === "REQ-0005");
  assert.equal((await send("DELETE", `/requests/${last.id}`)).status, 200);
  assert.equal((await create()).reference, "REQ-0006");
  sqlite.exec("UPDATE sqlite_sequence SET seq = 9999 WHERE name = 'intake_requests'");
  assert.equal((await create()).reference, "REQ-10000");
});

test("if the second D1 statement fails, the provisional row and sequence roll back", async (t) => {
  const { send, create, sqlite } = fixture(t);
  const errorLog = t.mock.method(console, "error", () => {});
  sqlite.exec(`CREATE TRIGGER reject_reference BEFORE UPDATE OF reference ON intake_requests
    BEGIN SELECT RAISE(ABORT, 'private-database-diagnostic'); END;`);
  assert.deepEqual(await send("POST", "/requests", intake), {
    status: 500, cacheControl: "no-store", body: { ok: false, error: "internal_error" },
  });
  assert.deepEqual(sqlite.prepare("SELECT seq, reference FROM intake_requests").all(), []);
  assert.deepEqual(errorLog.mock.calls.map(({ arguments: args }) => args), [['{"event":"intake.error"}']]);
  sqlite.exec("DROP TRIGGER reject_reference");
  assert.equal((await create()).reference, "REQ-0001");
});

test("OpenBot preview keeps a durable, deduplicated alert and isolates inquiry access", async (t) => {
  const { send, env, sqlite } = fixture(t);
  for (const path of ["0002_intake_idempotency", "0003_openbot_intake"]) {
    sqlite.exec(readFileSync(new URL(`./migrations/${path}.sql`, import.meta.url), "utf8"));
  }
  const previous = await send("POST", "/requests", intake);
  const preview = {
    ...env,
    OPENBOT_TRIAGE_ENVIRONMENT: "preview",
    OPENBOT_WEBHOOK_URL: "https://signal.openbot.run/v1/webhooks/synthetic-test",
    OPENBOT_WEBHOOK_SECRET: "synthetic-signing-fixture",
    OPENBOT_TRIAGE_READ_KEY: "synthetic-read-fixture-only-example",
    OPENBOT_TRIAGE_DISPATCH_KEY: "synthetic-dispatch-fixture-only-example",
  };
  const post = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  const queued = [];
  const key = randomUUID();
  const create = async () => {
    const result = await worker.fetch(new Request("https://worker.example.test/requests/idempotent", {
      method: "POST",
      headers: { Authorization: `Bearer ${testToken}`, "Idempotency-Key": key },
      body: JSON.stringify(intake),
    }), preview, { waitUntil: (promise) => queued.push(promise) });
    assert.equal(result.status, 201);
    return result.json();
  };
  const inquiry = await create();
  await Promise.all(queued);
  assert.equal(post.mock.callCount(), 1);
  assert.equal(sqlite.prepare("SELECT delivered_at FROM intake_openbot_events").get().delivered_at, null);
  const read = `Bearer ${preview.OPENBOT_TRIAGE_READ_KEY}`;
  const dispatch = `Bearer ${preview.OPENBOT_TRIAGE_DISPATCH_KEY}`;
  const lookup = `/triage/inquiries/${inquiry.id}`;
  assert.equal((await send("GET", lookup, undefined, read)).status, 404);
  assert.equal((await send("GET", lookup, undefined, dispatch, preview)).status, 401);
  assert.equal((await send("GET", lookup, undefined, undefined, preview)).status, 401);
  assert.equal((await send("GET", "/requests", undefined, read, preview)).status, 401);
  assert.equal((await send("POST", "/triage/dispatch", undefined, read, preview)).status, 401);
  assert.equal((await send("GET", `/triage/inquiries/${previous.body.id}`, undefined, read, preview)).status, 404);
  assert.deepEqual(await send("GET", lookup, undefined, read, preview), {
    status: 200,
    cacheControl: "no-store",
    body: { ok: true, inquiry: {
      id: inquiry.id, reference: inquiry.reference, requestType: intake.requestType, message: intake.message,
    } },
  });

  // The first attempt may have been received even if its response was lost.
  post.mock.mockImplementation(async () => new Response(null, { status: 200 }));
  const recovery = await send("POST", "/triage/dispatch", undefined, dispatch, preview);
  assert.deepEqual(recovery.body, { ok: true, attempted: 1, delivered: 1, pending: 0 });
  assert.deepEqual(await create(), inquiry);
  await Promise.all(queued);
  assert.equal(post.mock.callCount(), 2);
  for (const { arguments: [url, init] } of post.mock.calls) {
    assert.equal(url, preview.OPENBOT_WEBHOOK_URL);
    assert.equal(init.redirect, "error");
    const timestamp = init.headers["x-openbot-timestamp"];
    const deliveryId = init.headers["x-openbot-delivery-id"];
    assert.equal(deliveryId, `chromaweb.preview.${inquiry.id}`);
    assert.equal(init.headers["x-openbot-signature"], `sha256=${createHmac("sha256", preview.OPENBOT_WEBHOOK_SECRET)
      .update(`${timestamp}.${deliveryId}.${init.body}`).digest("hex")}`);
    assert.deepEqual(JSON.parse(init.body), {
      type: "chromapages.inquiry.created",
      occurredAt: inquiry.createdAt,
      data: { environment: "preview", inquiryId: inquiry.id, reference: inquiry.reference, requestType: intake.requestType },
    });
  }

  sqlite.exec(`CREATE TRIGGER reject_openbot_event BEFORE INSERT ON intake_openbot_events
    BEGIN SELECT RAISE(ABORT, 'synthetic outbox failure'); END;`);
  assert.equal((await send("POST", "/requests", intake, undefined, preview)).status, 500);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM intake_requests").get().total, 2);
  assert.equal((await send("DELETE", `/requests/${inquiry.id}`, undefined, undefined, preview)).status, 200);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM intake_openbot_events").get().total, 0);
});

test("notification intent failure rolls back the inquiry and prevents both captures", async (t) => {
  const { send, sqlite } = fixture(t, true);
  sqlite.exec(`CREATE TRIGGER reject_second_intent BEFORE INSERT ON intake_notifications
    WHEN NEW.kind = 'acknowledgment' BEGIN SELECT RAISE(ABORT, 'outbox unavailable'); END;`);
  assert.equal((await send("POST", "/requests", intake)).status, 500);
  captureDueEmails(sqlite);
  for (const table of ["intake_requests", "intake_notifications", "captured_emails"]) {
    assert.equal(sqlite.prepare(`SELECT count(*) AS total FROM ${table}`).get().total, 0);
  }
});

test("each captured email retries independently, retains its content and never duplicates", async (t) => {
  for (const failing of ["internal", "acknowledgment"]) {
    const { create, sqlite } = fixture(t, true);
    const message = "Checked all details.\n  Café 東京 — keep formatting  ";
    const saved = await create({ ...intake, message });
    const intents = () => sqlite.prepare("SELECT kind, attempts FROM intake_notifications ORDER BY kind").all();
    const captures = () => sqlite.prepare("SELECT * FROM captured_emails ORDER BY kind").all();
    assert.equal(intents().length, 2);
    assert.equal(captures().length, 0);
    sqlite.exec(`CREATE TRIGGER capture_failure BEFORE INSERT ON captured_emails
      WHEN NEW.kind = '${failing}' BEGIN SELECT RAISE(ABORT, 'transport unavailable'); END;`);
    captureDueEmails(sqlite, 0);
    assert.deepEqual(captures().map((row) => row.kind), [failing === "internal" ? "acknowledgment" : "internal"]);
    assert.deepEqual(intents().map(({ kind, attempts }) => attempts === Number(kind === failing)), [true, true]);
    sqlite.exec("DROP TRIGGER capture_failure");
    captureDueEmails(sqlite, 999);
    assert.equal(captures().length, 1);
    captureDueEmails(sqlite, 1000);
    const captured = captures();
    captureDueEmails(sqlite, 3000);
    assert.deepEqual(captures(), captured);
    assert.equal(captured.length, 2);
    const [ack, internal] = captured;
    assert.equal(ack.recipient, intake.email);
    assert.equal(ack.reply_to, "support@chromapages.com");
    assert.match(ack.body, /https:\/\/calendly\.com\/chromapages\/new-meeting/);
    assert.ok(ack.body.includes(saved.reference));
    assert.ok(!ack.body.includes(message));
    assert.equal(internal.recipient, "support@chromapages.com");
    for (const value of [saved.reference, saved.createdAt, ...Object.values(intake).slice(0, -1)]) {
      assert.ok(internal.body.includes(value), value);
    }
    assert.ok(internal.body.endsWith(message));
  }
});

test("listing traverses 105 records in stable order and the oldest remains editable", async (t) => {
  const { send, sqlite } = fixture(t);
  sqlite.exec(`WITH RECURSIVE numbers(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM numbers WHERE n < 105)
    INSERT INTO intake_requests
      (id, reference, status, request_type, name, email, company, project_type, budget_range, message, created_at, updated_at)
    SELECT printf('00000000-0000-4000-8000-%012x', n), printf('REQ-%04d', n),
      CASE WHEN n % 2 = 0 THEN 'in_review' ELSE 'new' END,
      'question', 'Example Person', 'intake-qa@example.test', '', '', '', 'Synthetic message.',
      CASE WHEN n = 105 THEN '2025-01-01T00:00:00.000Z' ELSE '2026-01-01T00:00:00.000Z' END,
      '2026-01-02T00:00:00.000Z' FROM numbers;`);
  const first = await send("GET", "/requests");
  assert.equal(first.status, 200);
  assert.equal(first.cacheControl, "no-store");
  assert.equal(first.body.ok, true);
  assert.equal(first.body.requests.length, 50);
  assert.equal(typeof first.body.nextCursor, "string");
  const continuation = `/requests?${new URLSearchParams({ cursor: first.body.nextCursor })}`;
  assert.equal((await send("GET", continuation, undefined, null)).status, 401);
  const second = await send("GET", continuation);
  assert.equal(second.status, 200);
  assert.equal(second.body.requests.length, 50);
  assert.equal(typeof second.body.nextCursor, "string");
  const lastPath = `/requests?${new URLSearchParams({ cursor: second.body.nextCursor })}`;
  const third = await send("GET", lastPath);
  assert.equal(third.status, 200);
  assert.equal(third.body.requests.length, 5);
  assert.equal(third.body.nextCursor, null);

  const all = [...first.body.requests, ...second.body.requests, ...third.body.requests];
  const expected = Array.from({ length: 104 }, (_, i) => `REQ-${String(104 - i).padStart(4, "0")}`);
  assert.deepEqual(all.map(({ reference }) => reference), [...expected, "REQ-0105"]);
  assert.equal(new Set(all.map(({ id }) => id)).size, 105);
  const oldest = all.at(-1);
  const patch = await send("PATCH", `/requests/${oldest.id}`, { status: "done", notes: "Reviewed oldest inquiry." });
  assert.equal(patch.status, 200);
  assert.equal(patch.body.request.reference, "REQ-0105");
  const reloaded = await send("GET", lastPath);
  assert.deepEqual(reloaded.body.requests.at(-1), {
    ...oldest, status: "done", notes: "Reviewed oldest inquiry.", updatedAt: patch.body.request.updatedAt,
  });

  const max = await send("GET", "/requests?limit=100");
  assert.deepEqual(max.body.requests.map(({ reference }) => reference), expected.slice(0, 100));
  assert.equal(max.body.nextCursor, second.body.nextCursor);
  const filtered = (await send("GET", "/requests?status=in_review&limit=2")).body;
  assert.deepEqual(filtered.requests.map(({ status, reference }) => [status, reference]), [
    ["in_review", "REQ-0104"], ["in_review", "REQ-0102"],
  ]);
  const filteredNext = (await send("GET", `/requests?${new URLSearchParams({
    status: "in_review", limit: "2", cursor: filtered.nextCursor,
  })}`)).body;
  assert.deepEqual(filteredNext.requests.map(({ status, reference }) => [status, reference]), [
    ["in_review", "REQ-0100"], ["in_review", "REQ-0098"],
  ]);
  assert.deepEqual((await send("GET", "/requests?status=active")).body, { ok: true, requests: [], nextCursor: null });
  assert.equal((await send("GET", "/requests?limit=2&status=done")).body.nextCursor, null);

  assert.equal((await send("DELETE", `/requests/${first.body.requests.at(-1).id}`)).status, 200);
  assert.deepEqual(await send("GET", continuation), second);
});

test("patch updates status and/or notes, delete removes only the identified row", async (t) => {
  const { send, create, sqlite } = fixture(t);
  const created = await create();
  const kept = await create();
  const path = `/requests/${created.id}`;
  assert.equal((await send("GET", path)).status, 404);
  sqlite.prepare("UPDATE intake_requests SET updated_at = ? WHERE id = ?").run("2000-01-01T00:00:00.000Z", created.id);
  const active = await send("PATCH", path, { status: "active" });
  assert.equal(active.status, 200);
  assert.equal(active.body.ok, true);
  assert.equal(active.body.request.status, "active");
  assert.equal(active.body.request.notes, "");
  assert.equal(active.body.request.createdAt, created.createdAt);
  assert.ok(active.body.request.updatedAt >= created.createdAt);
  const notes = exactMessage(5000);
  const noted = await send("PATCH", path, { notes });
  assert.deepEqual(noted.body.request, { ...active.body.request, notes, updatedAt: noted.body.request.updatedAt });
  const done = await send("PATCH", path, { status: "done", notes: "" });
  assert.deepEqual(done.body.request, { ...noted.body.request, status: "done", notes: "", updatedAt: done.body.request.updatedAt });
  assert.deepEqual((await send("DELETE", path)).body, { ok: true, deleted: true });
  assert.equal((await send("DELETE", path)).status, 404);
  assert.equal((await send("PATCH", path, { status: "new" })).status, 404);
  assert.deepEqual((await send("GET", "/requests")).body.requests.map(({ id }) => id), [kept.id]);
});

test("invalid body, query, ID and unknown inputs are rejected without changing records", async (t) => {
  const { send, create, env } = fixture(t);
  const invalidJson = await worker.fetch(new Request("https://worker.example.test/requests", {
    method: "POST", headers: { Authorization: `Bearer ${testToken}` }, body: "{",
  }), env);
  assert.equal(invalidJson.status, 400);
  for (const body of [null, [], "string", {},
    { ...intake, requestType: "other" }, { ...intake, name: "  " }, { ...intake, email: "x@" },
    { ...intake, name: "a".repeat(121) }, { ...intake, email: `${"a".repeat(244)}@example.test` },
    { ...intake, company: "a".repeat(121) }, { ...intake, projectType: {} }, { ...intake, budgetRange: [] },
    { ...intake, projectType: "a".repeat(121) }, { ...intake, budgetRange: "a".repeat(121) },
    { ...intake, message: "  short\n " }, { ...intake, message: 500 },
    { ...intake, message: exactMessage(10001) }, { ...intake, notes: "must not persist" },
  ]) {
    assert.equal((await send("POST", "/requests", body)).status, 400);
  }
  assert.deepEqual((await send("GET", "/requests")).body.requests, []);
  const { id } = await create({ requestType: "client", name: intake.name, email: intake.email, message: intake.message });
  const [record] = (await send("GET", "/requests")).body.requests;
  assert.equal(record.company, "");
  assert.equal(record.projectType, "");
  assert.equal(record.budgetRange, "");
  for (const body of [null, [], {}, { status: "closed" }, { status: null }, { notes: null },
    { notes: "x".repeat(5001) }, { status: "active", name: "cannot change" }]) {
    assert.equal((await send("PATCH", `/requests/${id}`, body)).status, 400);
  }
  for (const query of ["status=", "status=other", "status=new&status=done", "limit=", "limit=0", "limit=-1", "limit=101", "limit=1.5", "limit=1&limit=2", "other=1"]) {
    assert.equal((await send("GET", `/requests?${query}`)).status, 400);
  }
  const cursor = "2026-01-01T00:00:00.000Z~1";
  for (const query of [
    "cursor=", "cursor=invalid", `cursor=${cursor}&cursor=${cursor}`, `cursor=${cursor}%0A`,
    "cursor=2026-02-30T00:00:00.000Z~1", "cursor=2026-01-01T00:00:00.000Z~9223372036854775808",
  ]) {
    assert.deepEqual(await send("GET", `/requests?${query}`), {
      status: 400, cacheControl: "no-store", body: { ok: false, error: "invalid_query" },
    });
  }
  assert.equal((await send("PATCH", "/requests/not-a-uuid", { status: "active" })).status, 400);
  assert.equal((await send("DELETE", "/requests/not-a-uuid")).status, 400);
  assert.equal((await send("GET", "/unknown")).status, 404);
  assert.equal((await send("PUT", "/requests", intake)).status, 404);
  assert.deepEqual((await send("GET", "/requests")).body.requests, [record]);
});

test("POST rejects over 32 KiB of streamed UTF-8 without inserting a request", async (t) => {
  const { env, send } = fixture(t);
  const json = JSON.stringify({ ...intake, message: "界".repeat(10000) });
  const bytes = new TextEncoder().encode(json + " ".repeat(32769 - Buffer.byteLength(json)));
  let next = 0;
  const body = new ReadableStream({
    pull(controller) {
      if (next >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(next, next += 4096));
    },
  });
  const response = await worker.fetch(new Request("https://worker.example.test/requests", {
    method: "POST", body, duplex: "half", headers: { Authorization: `Bearer ${testToken}` },
  }), env);
  assert.equal(response.status, 413);
  assert.deepEqual(await response.json(), { ok: false, error: "payload_too_large" });
  assert.deepEqual((await send("GET", "/requests")).body.requests, []);
});

test("application logs are fixed JSON events, with no token or record data", async (t) => {
  const { send, create } = fixture(t);
  const log = t.mock.method(console, "log", () => {});
  const error = t.mock.method(console, "error", () => {});
  const { id } = await create();
  const path = `/requests/${id}`;
  assert.equal((await send("PATCH", path, { notes: "private QA note" })).status, 200);
  assert.equal((await send("GET", "/requests")).status, 200);
  assert.equal((await send("DELETE", path)).status, 200);
  assert.equal((await send("GET", "/requests?unknown=private-qa-query")).status, 400);
  assert.equal((await send("POST", "/requests", intake, "Bearer private-qa-token")).status, 401);
  assert.equal((await send("GET", "/requests", undefined, undefined, {})).status, 503);
  assert.deepEqual(log.mock.calls.map(({ arguments: args }) => args), [
    ['{"event":"intake.request_created"}'], ['{"event":"intake.request_updated"}'],
    ['{"event":"intake.requests_listed"}'], ['{"event":"intake.request_deleted"}'], ['{"event":"intake.unauthorized"}'],
  ]);
  assert.deepEqual(error.mock.calls.map(({ arguments: args }) => args), [['{"event":"intake.error"}']]);
});
