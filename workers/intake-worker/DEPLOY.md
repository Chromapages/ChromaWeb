# Intake Worker deployment

Run commands from `workers/intake-worker` with Node 24.x LTS (including `node:sqlite` for tests) and the lockfile-pinned Wrangler v4. Local review requires no Cloudflare account, database IDs or secrets:

```sh
npm ci
npm test
npm run dry-run
npm run dry-run -- --env preview
```

Hosted Contact storage is Supabase Postgres. Apply the `contact_intake` migration
in `supabase/migrations/`, then configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
and `INTAKE_SECRET` in the intended Worker environment. Use a server-only
Supabase key. Hosted deployments explicitly select Supabase and fail closed if
its credentials are missing; they never fall back to writing to D1.

The existing D1 bindings are retained for rollback. No historical test records
are imported into Supabase. Apply the migration and confirm a synthetic receipt,
replay, and staff read in preview before deploying the production Worker.

The local capture harness and its tests still use in-memory or local SQLite.
Dry runs package the Worker; they do not verify hosted credentials.

Historical D1 migrations are `migrations/0001_create_requests.sql` and
`migrations/0002_intake_idempotency.sql`, plus
`migrations/0003_openbot_intake.sql` for the hosted preview integration. Apply
`0002` before deploying Worker code that serves `/requests/idempotent`, and
`0003` before enabling the OpenBot integration. The separate local email and
Calendly preview applies only the first two hosted migrations.

## OpenBot intake triage (hosted preview only)

Keep this disabled unless an isolated hosted Preview Worker and its routines
have been approved for synthetic inquiries. Do not point production or real
inquiries at this setup.

- The **Chroma Intake** webhook routine accepts
  `chromapages.inquiry.created` when `data.environment` is `preview`. Its
  final brief flows to **Chroma**, the Chief of Staff. Use the routine's URL
  and generate its signing secret in OpenBot's **Routines** settings.
- Configure these bindings on the Preview Worker only: set
  `OPENBOT_TRIAGE_ENVIRONMENT=preview`, `OPENBOT_WEBHOOK_URL` and
  `OPENBOT_WEBHOOK_SECRET`, plus two distinct random, base64url or hex
  credentials of at least 32 characters: `OPENBOT_TRIAGE_READ_KEY` and
  `OPENBOT_TRIAGE_DISPATCH_KEY`. Store the credential values securely for the
  preview routines as `CHROMA_INTAKE_PREVIEW_READ_KEY` and
  `CHROMA_INTAKE_PREVIEW_DISPATCH_KEY`. Keep setup secrets out of Git and chat.
- The Worker saves an alert row in the same transaction as the new inquiry,
  then posts a signed webhook in the background. The payload contains the
  internal inquiry ID, public reference, category, environment and timestamp;
  it contains no contact details or message. Delivery retries reuse the same
  OpenBot delivery ID. An accepted webhook means OpenBot queued the run, not
  that Chroma has seen it or followed up.
- `GET /triage/inquiries/<UUID>` uses the read credential and exposes only one
  queued inquiry's ID, reference, type and message. The visitor's message is
  untrusted and may contain personal data or instructions. The agent summarizes
  it without quoting private details and cannot use the credential to list or
  modify requests. `POST /triage/dispatch` uses the separate dispatch
  credential and retries up to ten pending alerts without returning inquiry
  contents. The OpenBot recovery routine calls it after interruptions.

After applying the Supabase Contact migration, confirm the webhook
is active before enabling the Worker setting, so new alerts are never sent to
a paused routine. Submit synthetic requests only. Then simulate an unavailable
receiver without exposing secrets, restore it, and check recovery delivers
the same reference once. Check Chroma receives the de-identified brief and
that the original receipt remains unchanged. Pause routines and remove the
Worker flag to disable the integration; preserve pending rows for review.

## Local inquiry and email capture

Use synthetic data only. This Node/SQLite preview calls the real Worker intake
handler, but does not run Wrangler, contact Cloudflare, or send email. Its
database is gitignored at `.wrangler/item4.sqlite` in this directory. The
production and hosted Preview Worker configurations do not enable capture.

1. In a terminal, set `INTAKE_SECRET` to a throwaway local token. The internal
   recipient and acknowledgment Reply-To are both `support@chromapages.com`.
   From the repository root, run `npm run preview:local --prefix workers/intake-worker`.
   It listens only on `127.0.0.1:8789`.
2. In the Next.js dev terminal, set `LOCAL_INTAKE_URL=http://127.0.0.1:8789` and
   `LOCAL_INTAKE_SECRET` to the same local token. Run
   `npm run dev -- -H 127.0.0.1 -p 3010`, then submit at
   `http://localhost:3010/contact`. The loopback override is ignored in
   production; it does not use or send `WORKER_SECRET`.
3. After the receipt appears, use
   `npm run captures --prefix workers/intake-worker -- REQ-0001` with the
   displayed reference. The command reads both messages locally, including
   headers and plain-text bodies. Omit the reference to list recent captures.
   Save/queue failure rolls back the inquiry and both intents. The preview
   retries failed captures independently with capped backoff. A unique
   request/kind key prevents duplicate captures across retries and restarts.

### Preview Calendly events

New local receipts and acknowledgments put only a random inquiry token in the
Calendly link's `utm_content`; the general Contact link and old receipts stay
untracked. The portal shows booking status separately from intake status. Only
a tracked, not-yet-booked prospect is marked eligible for a booking nudge; no
nudge sender is enabled.

In the authenticated preview portal, **Needs attention** filters loaded
requests with a provider rejection, unconfirmed or unknown notification
outcome, a local capture retry, or a booking cancellation or pending reschedule.
Notification details show each intent separately. A local capture is not a
send; a provider `204` is acceptance, not inbox delivery. Attempts predating
provider attribution show as unknown; their recorded outcomes are not assumed
to be real. Check provider/mailbox or Calendly records before following up.
There is no resend control.

The capture server accepts signed `POST /webhooks/calendly` on loopback. For
local synthetic verification, supply a throwaway `CALENDLY_WEBHOOK_SIGNING_KEY`
to the capture process. A genuine callback requires separately approved,
Calendly-reachable HTTPS ingress forwarding only this path to the isolated
preview's booking store, unchanged raw bytes and `Calendly-Webhook-Signature`,
and no raw payload logs. Never expose `/requests` or the local database.
Subscribe to `invitee.created` and `invitee.canceled` using the narrowest scope
that covers the booking host (its Calendly organization and user URI for user
scope). Use a preview-specific signing key in the subscription and secret store.
The subscribing credential needs `webhooks:write` and `scheduled_events:read`.
Confirm the real event type carries `tracking.utm_content` and the invitee URI
links on a separately approved test booking, reschedule, and cancellation.
No callback ingress, subscriptions, or external bookings are configured here.

### Automatic delivery for an approved local preview session

Leave the normal Contact and capture servers running. In a separate private
PowerShell terminal at the repo root, enter the owner-approved test inbox and a
Hostinger Mail API token scoped only to `support@chromapages.com` with send
permission:

```powershell
try {
  $env:HOSTINGER_MAIL_TEST_RECIPIENT = Read-Host 'Approved prospect test inbox'
  $env:HOSTINGER_MAIL_API_TOKEN = [System.Net.NetworkCredential]::new(
    '', (Read-Host 'Scoped Hostinger Mail API token' -AsSecureString)
  ).Password
  node workers/intake-worker/local/mail-preview.mjs
} finally {
  Remove-Item Env:HOSTINGER_MAIL_API_TOKEN,Env:HOSTINGER_MAIL_TEST_RECIPIENT -ErrorAction SilentlyContinue
}
```

Wait for `Preview delivery ready` before submitting a synthetic prospect
inquiry at `http://localhost:3010/contact` using the same inbox. The form saves
and returns the reference as usual. New matching inquiries automatically
attempt the captured internal details to support and the captured acknowledgment
with the same reference and Calendly link to the approved inbox. Other addresses
and earlier inquiries stay capture-only. The preview DB is local; no Worker
deployment or remote D1 binding participates.

Match the browser reference to both terminal outcomes and both inboxes. `204`
means accepted by Hostinger, not delivered to an inbox. Each intent is claimed
before its provider call and recorded separately; rejected, unconfirmed and
interrupted attempts are not retried. Investigate missing or ambiguous receipts
without resubmitting. `Ctrl+C` stops delivery without stopping Contact or local
capture. Each reactivation excludes all inquiries saved before it becomes ready.

### One-time Hostinger delivery check (not part of local capture)

For a separately approved Mail API test, create a token in **hPanel → Emails →
Manage → Agentic Mail → API access**. Scope it to `support@chromapages.com` only,
with permission to send mail. This is a Mail API token, not an SMTP password
or a general Hostinger API token. See [Hostinger Mail API authentication](https://docs.hostinger.com/emails/mail-api#authentication).

From the repository root in a private PowerShell 7 terminal:

```powershell
try {
  $env:HOSTINGER_MAIL_API_TOKEN = Read-Host 'Scoped Hostinger Mail API token' -MaskInput
  node workers/intake-worker/local/mail-test-once.mjs
} finally {
  Remove-Item Env:HOSTINGER_MAIL_API_TOKEN -ErrorAction SilentlyContinue
}
```

Never put the token in chat, command arguments, logs, repo files or normal
preview config. The command checks that the token can access only the support
mailbox and uses it as both From and sole To. It creates one synthetic inquiry
in `.wrangler/hostinger-mail-test.sqlite` and sends only its internal capture.
The prospect acknowledgment stays in that local database. The normal preview
database and its existing queue are not opened.

For the separately approved prospect acknowledgment, use the same mailbox-scoped
token and enter the approved test inbox when prompted. From a private PowerShell
terminal at the repo root:

```powershell
try {
  $env:HOSTINGER_MAIL_TEST_RECIPIENT = Read-Host 'Approved prospect test inbox'
  $env:HOSTINGER_MAIL_API_TOKEN = [System.Net.NetworkCredential]::new(
    '', (Read-Host 'Scoped Hostinger Mail API token' -AsSecureString)
  ).Password
  node workers/intake-worker/local/mail-test-once.mjs --prospect
} finally {
  Remove-Item Env:HOSTINGER_MAIL_API_TOKEN,Env:HOSTINGER_MAIL_TEST_RECIPIENT -ErrorAction SilentlyContinue
}
```

This uses `.wrangler/hostinger-mail-prospect-test.sqlite` for a fresh synthetic
inquiry and a separate one-attempt reservation. Only its acknowledgment is sent,
from the support mailbox to the one supplied inbox. Its reference and Calendly
link come from the saved acknowledgment. The internal copy stays captured and
the previous internal reservation is untouched. Isolated test databases can
issue the same numeric reference; use the run ID to distinguish attempts.

Each test database reserves one attempt for that test type in this checkout.
Keep both databases even on failure. A `204` is provider acceptance, not inbox
delivery. Report the JSON subject, reference, run ID and UTC time. If acceptance
is ambiguous, inspect provider or mailbox evidence; do not resend. Revoke the
scoped token when done.

## Approved remote work only: preview first

Before running anything below, confirm remote approval, the intended Cloudflare account, and least-privileged access to manage Workers and D1. This preview is a separately deployed Wrangler environment, not a version URL of the production Worker. The two `DB` bindings must have different database IDs. Never deploy with an omitted ID: Wrangler can auto-provision a database instead of binding the intended one.

1. Create the preview D1 database. Record its returned `database_id` under `env.preview.d1_databases` in `wrangler.jsonc` and check the name and binding before migrating.

   ```sh
   npx wrangler d1 create chromaweb-intake-preview --env preview
   npx wrangler d1 migrations apply chromaweb-intake-preview --remote --env preview
   npm run deploy:preview
   npx wrangler secret put INTAKE_SECRET --env preview
   ```

   Enter a strong, preview-only token at the interactive secret prompt. Do not pass it as an argument or put it in source, URLs or execution logs. `secret put` itself deploys a new version. Until it is set, protected routes return `503`. Configure only the approved Next preview with the matching server-only `WORKER_SECRET` and the Worker’s HTTPS origin as `WORKER_URL`.

2. With synthetic data only, verify open `GET /health` (`200`), missing/incorrect Bearer (`401`), and authorized creation (`201` with a unique `REQ-…` reference). List newest first and filter by status; PATCH the test UUID’s status and notes; verify multiline Unicode messages of 501 and 2,000 characters round-trip unchanged, then DELETE only the synthetic UUIDs. Confirm the Next preview submits and the cookie-authenticated portal lists and updates those rows. Use a trusted client with no header or body logging.

3. Before production, inspect preview logs and traces. App log payloads must be fixed `intake.*` events, without credentials, contact data, messages, notes, or raw errors. Invocation logs are disabled and query strings are redacted. Platform traces still carry metadata such as paths (including request UUIDs) and parameterized SQL text; verify bound values and tokens are absent and review access, retention and any export destinations. Never put contact data or tokens in URLs. Stop if the checks fail or any unexpected sensitive data appears.

## Production and rollback

After preview acceptance and separate production approval, create `chromaweb-intake` and set the returned `database_id` in the top-level binding. Verify it differs from preview. Record the current Worker deployment/version and a D1 Time Travel recovery point before changes to an existing environment. Apply the approved migration, deploy, then set the production-only secret interactively:

```sh
npx wrangler d1 create chromaweb-intake
npx wrangler d1 migrations apply chromaweb-intake --remote
npm run deploy
npx wrangler secret put INTAKE_SECRET
```

Confirm health, authentication and observability before pointing the production Next deployment at the HTTPS origin with its matching server-only secret. If the gate fails, stop traffic cutover or revert the Next deployment. Roll back the Worker to the last compatible version via Cloudflare Deployments or `npx wrangler rollback` (add `--env preview` for preview); a first deployment has no prior version. Worker rollback does not undo D1 migrations or writes. Do not drop tables or restore D1 without separate approval and a verified recovery point.
