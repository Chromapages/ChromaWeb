import assert from "node:assert/strict";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker from "../src/worker.js";
import { handleCalendly } from "./calendly.mjs";
import { captureDueEmails } from "./notifications.mjs";
import { sqliteD1 } from "./sqlite-d1.mjs";

if (!crypto.subtle.timingSafeEqual) {
  Object.defineProperty(crypto.subtle, "timingSafeEqual", {
    value: (left, right) => timingSafeEqual(new Uint8Array(left), new Uint8Array(right)),
  });
}
const signingKey = "synthetic-calendly-signing-fixture";
const now = 1_800_000_000_000;
const timestamp = now / 1000;
const invitee = () => `https://api.calendly.com/scheduled_events/${randomUUID()}/invitees/${randomUUID()}`;

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("PRAGMA foreign_keys=ON");
  for (const file of ["../migrations/0001_create_requests.sql", "./0002_notifications.sql", "./0003_calendly.sql"]) {
    db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  const env = { DB: sqliteD1(db), INTAKE_SECRET: "local-intake-fixture", LOCAL_CAPTURE: true, LOCAL_BOOKINGS: true };
  const intake = (method, body, suffix = "") => worker.fetch(new Request(`http://127.0.0.1/requests${suffix}`, {
    method, headers: { Authorization: "Bearer local-intake-fixture" }, body: body ? JSON.stringify(body) : undefined,
  }), env);
  return { db,
    async save() {
      const response = await intake("POST", { name: "Synthetic Prospect", email: "match@example.invalid",
        requestType: "prospect", message: "Synthetic Calendly test inquiry only." });
      assert.equal(response.status, 201);
      return response.json();
    },
    async rows() { return (await (await intake("GET")).json()).requests; },
    patch: (id, notes) => intake("PATCH", { notes }, `/${id}`),
    async event(event, payload, options = {}) {
      const raw = options.raw ?? JSON.stringify({ event, payload }, null, 2);
      const t = options.timestamp ?? timestamp;
      const digest = createHmac("sha256", options.key ?? signingKey).update(`${t}.${raw}`).digest("hex");
      return handleCalendly(new Request("http://127.0.0.1/webhooks/calendly", { method: "POST", body: options.tampered ?? raw,
        headers: { "Calendly-Webhook-Signature": `t=${t},v1=${digest}` } }), db, options.disabled ? "" : signingKey, now);
    },
  };
}

const state = ({ bookingStatus, bookingNudgeEligible }) => [bookingStatus, bookingNudgeEligible];
const tracked = (uri, bookingToken, more) => ({ uri, email: "match@example.invalid", tracking: { utm_content: bookingToken }, ...more });

test("a saved receipt and captured acknowledgment share only the opaque tracking token; invalid signatures cannot book", async (t) => {
  const { db, save, rows, event } = fixture(t);
  const { id, reference, bookingToken } = await save();
  assert.notEqual(bookingToken, id);
  assert.match(bookingToken, /^[a-f0-9-]{36}$/);
  captureDueEmails(db);
  const ack = db.prepare("SELECT body FROM captured_emails WHERE kind='acknowledgment'").get().body;
  assert.ok(ack.includes(`Reference: ${reference}`));
  const url = new URL(ack.match(/https:\/\/calendly\.com\/[^\s]+/)[0]);
  assert.deepEqual([...url.searchParams], [["utm_content", bookingToken]]);
  assert.ok(!url.href.includes(id) && !url.href.includes(reference) && !url.href.includes("match"));
  assert.deepEqual(state((await rows())[0]), ["not_booked", true]);
  const payload = tracked(invitee(), bookingToken);
  for (const bad of [{ key: "incorrect" }, { timestamp: timestamp - 181 }, { timestamp: timestamp + 181 }, { tampered: "{}" }]) {
    assert.equal((await event("invitee.created", payload, bad)).status, 401);
  }
  assert.equal((await event("invitee.created", payload, { disabled: true })).status, 503);
  assert.equal((await event("invitee.created", payload, { raw: "x".repeat(65 * 1024) })).status, 413);
  assert.equal((await event("invitee.created", payload, { raw: "invalid-json" })).status, 400);
  assert.deepEqual(state((await rows())[0]), ["not_booked", true]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM calendly_invitees").get().n, 0);
});

test("duplicates, reversed reschedules and cancellation-before-create preserve the right booking state", async (t) => {
  const { db, event, rows, save, patch } = fixture(t);
  const { id, bookingToken } = await save();
  const old = invitee(), replacement = invitee(), last = invitee();
  const deliver = async (kind, payload) => assert.deepEqual(await (await event(kind, payload)).json(), { outcome: "matched" });
  await deliver("invitee.created", tracked(old, bookingToken));
  await deliver("invitee.created", tracked(old, bookingToken));
  assert.deepEqual(state((await rows())[0]), ["booked", false]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM calendly_invitees").get().n, 1);
  await deliver("invitee.created", { uri: replacement, old_invitee: old });
  await deliver("invitee.canceled", { uri: old, new_invitee: replacement, rescheduled: true });
  assert.deepEqual(state((await rows())[0]), ["booked", false]);
  await deliver("invitee.canceled", { uri: replacement, new_invitee: last, rescheduled: true });
  assert.deepEqual(state((await rows())[0]), ["rescheduling", false]);
  await deliver("invitee.canceled", { uri: last });
  await deliver("invitee.created", { uri: last, old_invitee: replacement });
  assert.deepEqual(state((await rows())[0]), ["canceled", false]);
  const update = await patch(id, "notes stay independent");
  assert.equal(update.status, 200);
  const row = (await update.json()).request;
  assert.deepEqual(state(row), ["canceled", false]);
  assert.equal(row.notes, "notes stay independent");
  assert.equal('bookingToken' in row, false);
});

test("unmatched events do not use email, and delayed invitee links cannot merge two inquiries", async (t) => {
  const { event, rows, save } = fixture(t);
  const a = await save(), b = await save();
  const old = invitee(), replacement = invitee(), other = invitee();
  const outcome = async (kind, payload) => (await (await event(kind, payload)).json()).outcome;
  assert.equal(await outcome("invitee.created", tracked(replacement, randomUUID(), { old_invitee: old })), "unmatched");
  assert.ok((await rows()).every((r) => r.bookingStatus === "not_booked"));
  assert.equal(await outcome("invitee.canceled", tracked(old, a.bookingToken, { rescheduled: true })), "matched");
  assert.equal(await outcome("invitee.created", tracked(other, b.bookingToken, { old_invitee: old })), "unmatched");
  assert.deepEqual((await rows()).map((r) => [r.id, r.bookingStatus]).sort(), [[a.id, "booked"], [b.id, "not_booked"]].sort());
  assert.equal(await outcome("invitee.canceled", { uri: other }), "unmatched");
  assert.deepEqual((await rows()).map((r) => [r.id, r.bookingStatus]).sort(), [[a.id, "booked"], [b.id, "not_booked"]].sort());
});
