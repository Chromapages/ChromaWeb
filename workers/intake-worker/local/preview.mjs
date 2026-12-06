import { timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { handleCalendly } from "./calendly.mjs";
import { attachNotificationEvidence, ensureMailAttempts } from "./notification-evidence.mjs";
import { captureDueEmails } from "./notifications.mjs";
import { sqliteD1 } from "./sqlite-d1.mjs";

const directory = new URL("../.wrangler/", import.meta.url);
const file = new URL("item4.sqlite", directory);
if (process.argv[2] === "--captures") {
  const sqlite = new DatabaseSync(file, { readOnly: true });
  const reference = process.argv[3] ?? null;
  const rows = sqlite.prepare(`SELECT r.reference, c.kind, c.captured_at, c.recipient, c.reply_to, c.subject, c.body
    FROM captured_emails c JOIN intake_requests r ON r.id = c.request_id
    WHERE ? IS NULL OR r.reference = ? ORDER BY r.seq DESC, c.kind LIMIT 50`).all(reference, reference);
  sqlite.close();
  console.log(JSON.stringify(rows, null, 2));
} else {
  const secret = process.env.INTAKE_SECRET;
  if (!secret?.trim()) {
    throw new Error("Set local INTAKE_SECRET before starting capture preview.");
  }
  if (!crypto.subtle.timingSafeEqual) {
    Object.defineProperty(crypto.subtle, "timingSafeEqual", {
      value: (left, right) => timingSafeEqual(new Uint8Array(left), new Uint8Array(right)),
    });
  }
  mkdirSync(directory, { recursive: true });
  const sqlite = new DatabaseSync(file, { timeout: 1000 });
  sqlite.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
  if (sqlite.prepare("PRAGMA user_version").get().user_version === 0) {
    const migrations = ["../migrations/0001_create_requests.sql", "./0002_notifications.sql"]
      .map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));
    sqlite.exec(`BEGIN; ${migrations.join("\n")} PRAGMA user_version=1; COMMIT;`);
  }
  if (sqlite.prepare("PRAGMA user_version").get().user_version === 1) {
    const migration = readFileSync(new URL("./0003_calendly.sql", import.meta.url), "utf8");
    sqlite.exec(`BEGIN; ${migration} PRAGMA user_version=2; COMMIT;`);
  }
  if (sqlite.prepare("PRAGMA user_version").get().user_version === 2) {
    const migration = readFileSync(new URL("../migrations/0002_intake_idempotency.sql", import.meta.url), "utf8");
    sqlite.exec(`BEGIN; ${migration} PRAGMA user_version=3; COMMIT;`);
  }
  ensureMailAttempts(sqlite);
  const env = { DB: sqliteD1(sqlite), INTAKE_SECRET: secret, LOCAL_CAPTURE: true, LOCAL_BOOKINGS: true };
  const signingKey = process.env.CALENDLY_WEBHOOK_SIGNING_KEY;
  const origin = "http://127.0.0.1:8789";
  createServer(async (incoming, outgoing) => {
    const pathname = new URL(origin + incoming.url).pathname;
    const callback = incoming.method === "POST" && pathname === "/webhooks/calendly";
    const isCreate = incoming.method === "POST" && (pathname === "/requests" || pathname === "/requests/idempotent");
    const isRead = incoming.method === "GET" && (pathname === "/requests" || pathname === "/health");
    const isPatch = incoming.method === "PATCH" && /^\/requests\/[^/]+$/.test(pathname);
    if (!callback && !isCreate && !isRead && !isPatch) {
      outgoing.writeHead(404, { "Cache-Control": "no-store" }).end();
      return;
    }
    try {
      const headers = new Headers(incoming.headers);
      const request = new Request(origin + incoming.url, {
        method: incoming.method,
        headers,
        ...(isCreate || isPatch || callback ? { body: Readable.toWeb(incoming), duplex: "half" } : {}),
      });
      const response = callback ? await handleCalendly(request, sqlite, signingKey) : await worker.fetch(request, env);
      let text;
      if (response.ok && (isPatch || (isRead && pathname === "/requests"))) {
        const payload = await response.json();
        attachNotificationEvidence(sqlite, isPatch ? [payload.request] : payload.requests);
        text = JSON.stringify(payload);
      } else {
        text = await response.text();
      }
      outgoing.writeHead(response.status, Object.fromEntries(response.headers)).end(text);
    } catch {
      outgoing.writeHead(500, { "Cache-Control": "no-store" }).end();
    }
  }).listen(8789, "127.0.0.1", () => console.log(`Local capture intake ready at ${origin}`));
  setInterval(() => {
    try {
      captureDueEmails(sqlite);
    } catch {
      console.error("Local capture will retry on the next tick.");
    }
  }, 1000);
}
