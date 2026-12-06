import { createHmac, timingSafeEqual } from "node:crypto";

const maxBytes = 64 * 1024;
const tokenPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const inviteePattern = /^https:\/\/api\.calendly\.com\/scheduled_events\/[0-9a-f-]{36}\/invitees\/[0-9a-f-]{36}$/;
const reply = (status, outcome) => Response.json({ outcome }, { status, headers: { "Cache-Control": "no-store" } });

const related = `WITH RECURSIVE component(uri) AS (
  VALUES (?) UNION
  SELECT CASE WHEN i.uri = c.uri THEN i.old_uri ELSE i.uri END FROM calendly_invitees i
    JOIN component c ON i.uri = c.uri OR i.old_uri = c.uri WHERE i.old_uri IS NOT NULL UNION
  SELECT CASE WHEN i.uri = c.uri THEN i.new_uri ELSE i.uri END FROM calendly_invitees i
    JOIN component c ON i.uri = c.uri OR i.new_uri = c.uri WHERE i.new_uri IS NOT NULL
)`;

function recordEvent(db, { uri, old, next, state, token }) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const previous = db.prepare("SELECT old_uri, new_uri FROM calendly_invitees WHERE uri = ?").get(uri);
    if ((old && previous?.old_uri && old !== previous.old_uri) || (next && previous?.new_uri && next !== previous.new_uri)) {
      db.exec("ROLLBACK");
      return "unmatched";
    }
    const linked = token ? db.prepare("SELECT id FROM intake_requests WHERE booking_token = ?").get(token)?.id : null;
    // A cancel for an invitee is terminal, even if its create event arrives later.
    db.prepare(`INSERT INTO calendly_invitees (uri, old_uri, new_uri, state) VALUES (?, ?, ?, ?)
      ON CONFLICT(uri) DO UPDATE SET state = MAX(state, excluded.state),
      old_uri = COALESCE(old_uri, excluded.old_uri), new_uri = COALESCE(new_uri, excluded.new_uri)`)
      .run(uri, old, next, state);
    const owners = db.prepare(`${related}
      SELECT DISTINCT request_id FROM calendly_invitees JOIN component USING(uri) WHERE request_id IS NOT NULL LIMIT 2`).all(uri);
    if (owners.length > 1 || (linked && owners[0] && owners[0].request_id !== linked)) {
      db.exec("ROLLBACK");
      return "unmatched";
    }
    const owner = linked ?? owners[0]?.request_id;
    if (owner) db.prepare(`${related} UPDATE calendly_invitees SET request_id = ?
      WHERE request_id IS NULL AND uri IN (SELECT uri FROM component)`).run(uri, owner);
    db.exec("COMMIT");
    return owner ? "matched" : "unmatched";
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export async function handleCalendly(request, db, signingKey, now = Date.now()) {
  if (!signingKey?.trim()) return reply(503, "disabled");
  const signature = /^t=(\d{10}),\s*v1=([0-9a-f]{64})$/.exec(request.headers.get("Calendly-Webhook-Signature") ?? "");
  if (!signature || Math.abs(now - Number(signature[1]) * 1000) > 180_000) return reply(401, "unauthorized");
  if (Number(request.headers.get("Content-Length")) > maxBytes) return reply(413, "too_large");
  const reader = request.body?.getReader();
  if (!reader) return reply(400, "invalid_event");
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return reply(413, "too_large");
    }
    chunks.push(value);
  }
  const bytes = Buffer.concat(chunks, size);
  const expected = createHmac("sha256", signingKey).update(`${signature[1]}.`).update(bytes).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature[2], "hex"))) return reply(401, "unauthorized");
  let body;
  try {
    body = JSON.parse(bytes.toString("utf8"));
  } catch {
    return reply(400, "invalid_event");
  }
  if (body?.event !== "invitee.created" && body?.event !== "invitee.canceled") return reply(200, "ignored");
  const { uri, old_invitee: old = null, new_invitee: next = null, rescheduled, tracking } = body.payload ?? {};
  if (typeof uri !== "string" || !inviteePattern.test(uri) ||
      [old, next].some((link) => link !== null && (typeof link !== "string" || !inviteePattern.test(link) || link === uri)) ||
      (old !== null && old === next)) return reply(400, "invalid_event");
  const token = tracking?.utm_content;
  return reply(200, recordEvent(db, { uri, old, next, token: typeof token === "string" && tokenPattern.test(token) ? token : null,
    state: body.event === "invitee.created" ? 1 : rescheduled === true ? 2 : 3 }));
}
