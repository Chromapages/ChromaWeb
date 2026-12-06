create schema chroma_intake;
revoke all on schema chroma_intake from public, anon, authenticated;
grant usage on schema chroma_intake to service_role;

create table chroma_intake.requests (
  seq bigint generated always as identity (start with 10000) primary key,
  id uuid not null unique,
  reference text generated always as ('REQ-' || seq::text) stored unique,
  submission_key_hash text unique,
  status text not null default 'new' check (status in ('new', 'active', 'in_review', 'done')),
  request_type text not null check (request_type in ('prospect', 'client', 'question')),
  name text not null,
  email text not null,
  company text not null,
  project_type text not null,
  budget_range text not null,
  message text not null,
  notes text not null default '',
  created_at text not null,
  updated_at text not null
);
create index on chroma_intake.requests (created_at desc, seq desc);
create index on chroma_intake.requests (status, created_at desc, seq desc);

create table chroma_intake.openbot_events (
  request_id uuid primary key references chroma_intake.requests(id) on delete cascade,
  delivered_at text
);

alter table chroma_intake.requests enable row level security;
alter table chroma_intake.openbot_events enable row level security;
grant select, insert, update, delete on all tables in schema chroma_intake to service_role;
grant usage on all sequences in schema chroma_intake to service_role;

create function chroma_intake.request_json(r chroma_intake.requests)
returns jsonb language sql immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id, 'reference', r.reference, 'status', r.status,
    'requestType', r.request_type, 'name', r.name, 'email', r.email,
    'company', r.company, 'projectType', r.project_type, 'budgetRange', r.budget_range,
    'message', r.message, 'notes', r.notes, 'createdAt', r.created_at, 'updatedAt', r.updated_at
  );
$$;

create function public.chroma_contact(operation text, input jsonb)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  saved chroma_intake.requests;
  request_id_value uuid := (input->>'id')::uuid;
  submission_hash text := input->>'keyHash';
  page_limit int := least(greatest(coalesce((input->>'limit')::int, 51), 1), 101);
begin
  case operation
    when 'save' then
      -- On a concurrent retry, wait for its transaction before reading the existing receipt.
      insert into chroma_intake.requests (
        id, submission_key_hash, request_type, name, email, company,
        project_type, budget_range, message, created_at, updated_at
      ) values (
        request_id_value, submission_hash, input->>'requestType', input->>'name',
        input->>'email', input->>'company', input->>'projectType', input->>'budgetRange',
        input->>'message', input->>'createdAt', input->>'createdAt'
      ) on conflict (submission_key_hash) do nothing
      returning * into saved;
      if found then
        if input->>'queueOpenBot' = 'true' then
          insert into chroma_intake.openbot_events (request_id) values (saved.id);
        end if;
      else
        select * into strict saved from chroma_intake.requests
        where submission_key_hash = submission_hash;
      end if;
      return chroma_intake.request_json(saved);
    when 'list' then
      return (
        select coalesce(jsonb_agg(
          chroma_intake.request_json(r) || jsonb_build_object('pageSequence', r.seq::text)
          order by r.created_at desc, r.seq desc
        ), '[]'::jsonb)
        from (
          select * from chroma_intake.requests
          where (input->>'status' is null or status = input->>'status')
            and (input->>'createdAt' is null or (created_at, seq) < (input->>'createdAt', (input->>'seq')::bigint))
          order by created_at desc, seq desc limit page_limit
        ) r
      );
    when 'patch' then
      update chroma_intake.requests
      set status = coalesce(input->>'status', status),
          notes = coalesce(input->>'notes', notes), updated_at = input->>'updatedAt'
      where id = request_id_value returning * into saved;
      return case when found then chroma_intake.request_json(saved) else null end;
    when 'remove' then
      delete from chroma_intake.requests where id = request_id_value;
      return to_jsonb(found);
    when 'triage_read' then
      return (
        select jsonb_build_object('id', r.id, 'reference', r.reference, 'requestType', r.request_type, 'message', r.message)
        from chroma_intake.requests r join chroma_intake.openbot_events e on e.request_id = r.id
        where r.id = request_id_value
      );
    when 'triage_pending' then
      return (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', requests.id, 'reference', requests.reference, 'requestType', requests.request_type, 'createdAt', requests.created_at
        ) order by requests.seq), '[]'::jsonb)
        from (
          select r.id, r.reference, r.request_type, r.created_at, r.seq
          from chroma_intake.requests r join chroma_intake.openbot_events e on e.request_id = r.id
          where e.delivered_at is null and (request_id_value is null or r.id = request_id_value)
          order by r.seq limit 10
        ) requests
      );
    when 'triage_count' then
      return (select to_jsonb(count(*)) from chroma_intake.openbot_events where delivered_at is null);
    when 'triage_delivered' then
      update chroma_intake.openbot_events set delivered_at = input->>'deliveredAt'
      where request_id = request_id_value and delivered_at is null;
      return to_jsonb(found);
    else
      raise exception 'Unknown Contact operation' using errcode = '22023';
  end case;
end;
$$;

revoke execute on function public.chroma_contact(text, jsonb) from public, anon, authenticated;
grant execute on function public.chroma_contact(text, jsonb) to service_role;
