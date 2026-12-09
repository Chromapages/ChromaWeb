create table public.chroma_client_projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120)
);

create table public.chroma_client_members (
  project_id uuid not null references public.chroma_client_projects(id),
  user_id uuid not null,
  email text not null check (email = lower(email) and char_length(email) <= 254),
  revoked_at timestamptz,
  primary key (project_id, user_id)
);
create index chroma_client_members_login on public.chroma_client_members (email) where revoked_at is null;
create index chroma_client_members_user on public.chroma_client_members (user_id);

create table public.chroma_client_requests (
  id uuid primary key,
  project_id uuid not null references public.chroma_client_projects(id),
  reference bigint generated always as identity (start with 100000) unique,
  author_id uuid not null default auth.uid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  status text not null default 'received' check (status in ('received', 'in_progress', 'complete')),
  created_at timestamptz not null default now()
);
create index chroma_client_requests_project on public.chroma_client_requests (project_id, reference desc);

create table public.chroma_client_replies (
  id uuid primary key,
  request_id uuid not null references public.chroma_client_requests(id),
  author_id uuid not null default auth.uid(),
  sender text not null default 'client' check (sender in ('client', 'studio')),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index chroma_client_replies_request on public.chroma_client_replies (request_id, created_at, id);

alter table public.chroma_client_projects enable row level security;
alter table public.chroma_client_members enable row level security;
alter table public.chroma_client_requests enable row level security;
alter table public.chroma_client_replies enable row level security;

revoke all on public.chroma_client_projects, public.chroma_client_members,
  public.chroma_client_requests, public.chroma_client_replies from public, anon, authenticated, service_role;
grant select on public.chroma_client_projects, public.chroma_client_members,
  public.chroma_client_requests, public.chroma_client_replies to authenticated;
grant insert (id, project_id, title, description) on public.chroma_client_requests to authenticated;
grant insert (id, request_id, body) on public.chroma_client_replies to authenticated;
grant select, insert on public.chroma_client_projects, public.chroma_client_members,
  public.chroma_client_replies to service_role;
grant update on public.chroma_client_members to service_role;
grant select, update (status) on public.chroma_client_requests to service_role;

create policy client_member_read on public.chroma_client_members for select to authenticated using (
  user_id = (select auth.uid()) and revoked_at is null
  and email = lower((select auth.jwt()) ->> 'email')
  and ((select auth.jwt()) -> 'amr') @> '[{"method":"otp"}]'::jsonb
);
create policy client_project_read on public.chroma_client_projects for select to authenticated using (
  exists (select 1 from public.chroma_client_members where project_id = chroma_client_projects.id)
);
create policy client_request_read on public.chroma_client_requests for select to authenticated using (
  exists (select 1 from public.chroma_client_projects where id = chroma_client_requests.project_id)
);
create policy client_request_insert on public.chroma_client_requests for insert to authenticated with check (
  author_id = (select auth.uid())
  and exists (select 1 from public.chroma_client_projects where id = chroma_client_requests.project_id)
);
create policy client_reply_read on public.chroma_client_replies for select to authenticated using (
  exists (select 1 from public.chroma_client_requests where id = chroma_client_replies.request_id)
);
create policy client_reply_insert on public.chroma_client_replies for insert to authenticated with check (
  author_id = (select auth.uid()) and sender = 'client'
  and exists (select 1 from public.chroma_client_requests where id = chroma_client_replies.request_id)
);

-- Only the server can look up an existing Auth ID when granting project access.
-- The lookup runs as the migration owner so the service role needs no auth.users table grant.
create function public.chroma_client_account(email_address text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from auth.users
  where lower(email) = email_address and is_anonymous is false and is_sso_user is false and deleted_at is null
$$;
revoke all on function public.chroma_client_account(text) from public, anon, authenticated, service_role;
grant execute on function public.chroma_client_account(text) to service_role;
