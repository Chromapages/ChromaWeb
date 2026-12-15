# ChromaPages | Single-owner inquiry handoff

Local implementation for [release 4004c49](https://github.com/Chromapages/ChromaWeb/commit/4004c493eb46c99e4e5c3f5d704728fdbe71cda7) · [Weekly plan](https://app.notion.com/p/42faab33a6e1813580e1c38b488725a1) · [Contact requirements](https://github.com/Chromapages/ChromaWeb/issues/2)

## What Eric sees

- Each new website inquiry gets Eric as owner and an internal review time at the next weekday 9 a.m. or 3 p.m. in America/Los_Angeles. A submission at a review time rolls to the following slot. Weekends are skipped. Holidays follow the weekday schedule. Times are stored in UTC and shown in the browser's local zone. This is a review reminder in the inbox, with no promised customer response time.
- Use New, In Progress, Waiting for Client or Completed. Existing In Review items retain their meaning until explicitly changed. Existing notes and owners are untouched. Older records with no assignment show Eric as the default and need a review time.
- After sending a first human reply, add its time to the draft and save notes. Edit the timestamp in UTC if logging later. The inbox never sends a message through this action. An old free-text note is not a verified timestamp. Filters operate on loaded records, so load older pages and refresh during reviews.
- Keep reviewing the [staff inbox](https://chromapages.com/portal-admin) even when notifications work. No backup responder is configured.

## Receiver setup for a dedicated project thread

Have Chroma check existing Chroma Intake routines before creating anything. Keep preview separate. Use one signed webhook with type `chromapages.inquiry.created` and a filter on `/environment` within data equal to the intended environment. Link the sanitized result once to Chroma. Use an OpenBot recovery routine for the separate dispatch call if automatic retry is wanted. No scheduler is installed by this patch.

The server sends `type`, `occurredAt` and `data` with only `environment` and `inquiryId` (UUID). Use the same delivery ID `chromaweb.<environment>.<inquiryId>` on retries. Verify the receiver's current signing contract against the existing preview convention. The HMAC-SHA256 input is the seconds timestamp, a dot, the delivery ID, a dot and the exact JSON body. Acceptance (202 or a recognized duplicate 200) only records transport acceptance. Confirm the actual Intake run and linked Chroma result independently.

- **Read** via `GET /triage/inquiries/<UUID>` on the configured website origin, using the environment's read key as a Bearer token. Only accept a UUID and the expected environment. Never use a URL from event data. Match the ID and environment in the response. Read access covers a single known, queued, open item per call. It expires 48 hours after acceptance. Completed, missing or mismatched items return 404.
- **Interpret** only the returned category, status, confirmed Eric ownership, UTC review time, overdue indicator and possible outage or blocker flags. Flags use simple word matching and need human review. A null owner means verify manually. Free-form text, staff notes, customer names, addresses and receipt numbers stay out of this API. Suppress repeated work by delivery ID. Prepare only a generic draft when details are insufficient. Keep the handoff private and require Eric's approval for any response.
- **Recover** via `POST /triage/dispatch` with a separate Bearer dispatch key and no body. It attempts up to ten pending, open records for the configured environment and returns only attempted, accepted and unconfirmed counts. A 503 requires review. Retry after recovery until no pending records are returned. Do not resubmit Contact. A disabled integration creates no queue history. If queue recording fails, use the staff inbox and investigate the server warning.

## Release controls

1. Validate on a separate preview database and receiver with fictional data first. Use no production credentials. Keep the existing paused preview routine unchanged until its reader and recovery instructions match the routes above.
2. After Eric approves, confirm the correct project, restorable backup, current application version and migration history. Review `supabase/migrations/20261213235900_inquiry_handoff.sql` against the deployed Contact function. Apply the migration before the matching application. It assigns new requests even with webhook delivery off. The separate email alert migration and mailbox are independent.
3. Configure server-only `OPENBOT_TRIAGE_ENVIRONMENT` (preview or production), `OPENBOT_WEBHOOK_URL`, `OPENBOT_WEBHOOK_SECRET`, `OPENBOT_TRIAGE_READ_KEY`, and `OPENBOT_TRIAGE_DISPATCH_KEY`. Use independent random URL-safe read and dispatch keys of 32–256 characters. Give each routine only its own key via secure configuration. Never share Supabase service credentials. Never mix environment URLs, keys, or databases. Verify origin, filter, signature format and deduplication before activation.
4. With separate approval, enable the correct receiver before the sender. Confirm one authorized test produces one receipt, one assignment, one accepted event, one Intake result and one private Chroma recommendation. Verify manual follow-up independently. Never send a customer message automatically.
5. To stop delivery, unset the environment switch and restart the application. Pause matching routines and retain the queue. Continue manual review. Before reverting to an older application, ensure it can read `waiting_for_client` or use a compatible build. Older builds may reject the entire list if an unknown status exists. Preserve all requests, notes, permissions and alert history.

## Local verification boundary

The local production-mode preview uses synthetic sessions, an in-memory PostgreSQL database with simulated auth tables, and a simulated OpenBot receiver. It does not establish hosted callback execution, signal delivery to OpenBot, AI output, live mail, or a human acknowledgment. Screen reader, physical phone, native zoom, complete contrast and uncoached usability checks remain open. No new public motion or sales content was introduced.
