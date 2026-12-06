create table public.portal_state (
  id integer primary key check (id = 1),
  revision bigint not null default 0 check (revision >= 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object')
);

alter table public.portal_state enable row level security;
revoke all on table public.portal_state from public, anon, authenticated, service_role;
grant select, update on table public.portal_state to service_role;

insert into public.portal_state (id, snapshot) values (
  1, '{
    "organizations": [], "projects": [], "users": [], "memberships": [],
    "invitations": [], "requests": [], "messages": [], "internalNotes": [],
    "estimates": [], "approvals": [], "events": [], "requestCounter": 100000
  }'
);
