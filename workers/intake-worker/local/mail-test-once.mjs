import { randomUUID, timingSafeEqual } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import worker from "../src/worker.js";
import { connectHostingerMail, isMailTestRecipient } from "./hostinger-mail.mjs";
import { captureDueEmails, inquiriesMailbox } from "./notifications.mjs";
import { sqliteD1 } from "./sqlite-d1.mjs";

const attemptDirectory = fileURLToPath(new URL("../.wrangler/", import.meta.url));
const alreadyReserved = "One-time test already reserved in this checkout. Check the prior result; do not resend.";

async function createSyntheticIntake(file, kind, email) {
  if (!crypto.subtle.timingSafeEqual) {
    Object.defineProperty(crypto.subtle, "timingSafeEqual", {
      value: (left, right) => timingSafeEqual(new Uint8Array(left), new Uint8Array(right)),
    });
  }
  const db = new DatabaseSync(file);
  try {
    db.exec("PRAGMA foreign_keys = ON");
    for (const path of ["../migrations/0001_create_requests.sql", "./0002_notifications.sql"]) {
      db.exec(readFileSync(new URL(path, import.meta.url), "utf8"));
    }
    const runId = randomUUID();
    const localToken = randomUUID();
    const response = await worker.fetch(new Request("http://127.0.0.1/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localToken}` },
      body: JSON.stringify({
        requestType: "prospect", name: "Synthetic Hostinger Mail API test",
        email, message: `Authorized one-time local preview test. Run: ${runId}`,
      }),
    }), { DB: sqliteD1(db), INTAKE_SECRET: localToken, LOCAL_CAPTURE: true });
    if (response.status !== 201) throw new Error();
    const { id, reference } = await response.json();
    captureDueEmails(db);
    const notification = db.prepare(`SELECT recipient, subject, body FROM captured_emails
      WHERE request_id = ? AND kind = ?`).get(id, kind);
    return { reference, runId, notification };
  } finally {
    db.close();
  }
}

export async function runMailApiTest({ token, kind = "internal", recipient, directory = attemptDirectory, adapter }) {
  if (kind !== "internal" && kind !== "acknowledgment") throw new Error("Unknown one-time test type.");
  const prospect = kind === "acknowledgment";
  const to = prospect ? recipient?.trim() : inquiriesMailbox;
  if (prospect && !isMailTestRecipient(to)) {
    throw new Error("Set exactly one approved prospect test inbox. No send attempted.");
  }
  const file = join(directory, prospect ? "hostinger-mail-prospect-test.sqlite" : "hostinger-mail-test.sqlite");
  if (existsSync(file)) throw new Error(alreadyReserved);
  const send = await connectHostingerMail({ token, adapter });

  try {
    mkdirSync(directory, { recursive: true });
    // The separate SQLite file is an exclusive reservation. Never remove it on failure.
    closeSync(openSync(file, "wx", 0o600));
  } catch (error) {
    throw new Error(error.code === "EEXIST" ? alreadyReserved : "Could not reserve the local test. No send attempted.");
  }
  let intake;
  try {
    intake = await createSyntheticIntake(file, kind, prospect ? to : "mail-api-test@example.invalid");
    if (intake.notification?.recipient !== to) throw new Error();
  } catch {
    throw new Error("Local synthetic intake could not be confirmed. No send attempted; reservation retained.");
  }
  const { reference, runId, notification: { subject, body } } = intake;
  const details = { kind, subject, reference, runId, from: inquiriesMailbox, ...(!prospect && { to }) };
  console.log(JSON.stringify({ ...details, attemptedAt: new Date().toISOString() }));
  const sent = await send({ to, subject, body });
  if (sent.outcome !== "accepted") {
    const hint = sent.status === null ? "" : ` (HTTP ${sent.status})`;
    throw new Error(`Hostinger did not confirm acceptance${hint}. Do not resend; check provider evidence.`);
  }
  return { ...details, status: sent.status, acceptedAt: new Date().toISOString() };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.HOSTINGER_MAIL_API_TOKEN;
  const recipient = process.env.HOSTINGER_MAIL_TEST_RECIPIENT;
  delete process.env.HOSTINGER_MAIL_API_TOKEN;
  delete process.env.HOSTINGER_MAIL_TEST_RECIPIENT;
  try {
    const args = process.argv.slice(2);
    const prospect = args.length === 1 && args[0] === "--prospect";
    if (args.length && !prospect) throw new Error("Usage: node mail-test-once.mjs [--prospect]");
    if (!prospect && recipient !== undefined) throw new Error("Use --prospect when a test inbox is supplied.");
    console.log(JSON.stringify(await runMailApiTest({ token, recipient, kind: prospect ? "acknowledgment" : "internal" })));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
