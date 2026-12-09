# Client portal pilot

The staff inbox’s **Client projects** link opens the pilot management pages. Create a project, grant access to a named email, and privately share the project’s sign-in link. There is no public account registration. The link carries no credential: the client must enter a code delivered to their invited mailbox. Request another code to sign in again. If a client loses the mailbox, verify their identity through an established contact method, remove access for the old address, and explicitly grant the replacement.

Clients see only explicitly granted projects, create and track requests, and reply in the request thread. Staff publish replies and set status from the same thread. Remove project access to block future reads and writes for that account, even with an existing session. Previous requests and replies are kept. Client and staff sessions use separate cookies.

## Private test

Use the regular local Supabase configuration and synthetic emails. Run the Next app on port 3107 against `http://127.0.0.1:55421` with `CLIENT_PORTAL_ENABLED=1`, and read email at `http://127.0.0.1:55424`. Follow the [staff inbox runbook](staff-inbox-release.md) for setting up the synthetic staff account and captured mail.

Verify client sign-in, two-project navigation, request and reply retries, role and project isolation, immediate access removal, and signed-out pages. Verify that disabling the pilot preserves the legacy Contact redirects.

## Approval before a hosted pilot

- Apply only the new client portal migration in the approved environment. Keep public sign-ups disabled.
- Configure and verify the Supabase **Magic Link** email template with `supabase/templates/client-sign-in.html`; it delivers a code rather than a link. Check for other consumers before changing the project-wide template. Leave the separate staff recovery template and expiry settings in place.
- Keep `CLIENT_PORTAL_ENABLED` unset until the new migration, mail path, and designated pilot are approved. Verify mail delivery and an authorized/unauthorized staff and client session in an isolated hosted preview before inviting a real client.
