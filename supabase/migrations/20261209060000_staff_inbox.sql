create table chroma_intake.staff_email_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  sends timestamptz[] not null default '{}',
  failures timestamptz[] not null default '{}'
);

create table chroma_intake.staff_email_sessions (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  challenge_id uuid,
  code_digest text,
  used_digests text[] not null default '{}',
  expires_at timestamptz,
  delivered boolean not null default false,
  last_activity_at timestamptz
);
create index on chroma_intake.staff_email_sessions (user_id);

alter table chroma_intake.staff_email_limits enable row level security;
alter table chroma_intake.staff_email_sessions enable row level security;
revoke all on chroma_intake.staff_email_limits, chroma_intake.staff_email_sessions
  from public, anon, authenticated;

create function chroma_intake.clear_staff_email_sessions()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from chroma_intake.staff_email_sessions where user_id = new.id;
  return new;
end;
$$;
revoke all on function chroma_intake.clear_staff_email_sessions() from public, anon, authenticated;

create trigger chroma_clear_staff_email_sessions
after update of email on auth.users
for each row when (lower(old.email) is distinct from lower(new.email))
execute function chroma_intake.clear_staff_email_sessions();

create function public.chroma_staff_session(
  operation text, account_id uuid, auth_session_id uuid, account_email text,
  digest text default null, challenge uuid default null
) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  session_row auth.sessions;
  staff_session chroma_intake.staff_email_sessions;
  limits chroma_intake.staff_email_limits;
  checked_at timestamptz;
  retry_at timestamptz;
begin
  if operation not in ('check', 'activity', 'issue', 'confirm_delivery', 'verify') then
    raise exception 'Unknown staff operation' using errcode = '22023';
  end if;

  select s.* into session_row from auth.sessions s join auth.users u on u.id = s.user_id
    where s.id = auth_session_id and s.user_id = account_id
      and u.email_confirmed_at is not null and lower(u.email) = account_email
    for key share of s;
  checked_at := clock_timestamp();
  if not found or session_row.created_at is null
    or session_row.created_at <= checked_at - interval '12 hours'
    or session_row.not_after <= checked_at then
    return '{"kind":"expired"}'::jsonb;
  end if;

  if operation in ('issue', 'verify') then
    -- Serialize budgets across browsers and application instances for this staff account.
    insert into chroma_intake.staff_email_limits (user_id) values (account_id) on conflict do nothing;
    select * into limits from chroma_intake.staff_email_limits where user_id = account_id for update;
  else
    select * into limits from chroma_intake.staff_email_limits where user_id = account_id;
  end if;

  select * into staff_session from chroma_intake.staff_email_sessions
    where session_id = auth_session_id for update;
  checked_at := clock_timestamp();
  if staff_session.email is distinct from account_email and staff_session.session_id is not null then
    return '{"kind":"expired"}'::jsonb;
  end if;
  if staff_session.last_activity_at <= checked_at - interval '30 minutes' then
    return '{"kind":"expired"}'::jsonb;
  end if;

  if staff_session.last_activity_at is not null then
    -- Only verification of a new code grants a new session; an old code cannot refresh it.
    if operation = 'verify' then return '{"kind":"invalid_code"}'::jsonb; end if;
    if operation not in ('check', 'activity') then return '{"kind":"already_verified"}'::jsonb; end if;
    if operation = 'activity' then
      update chroma_intake.staff_email_sessions set last_activity_at = checked_at
        where session_id = auth_session_id;
      staff_session.last_activity_at := checked_at;
    end if;
    return jsonb_build_object('kind', 'authorized', 'expiresAt',
      least(staff_session.last_activity_at + interval '30 minutes', session_row.created_at + interval '12 hours', session_row.not_after));
  end if;

  limits.failures := array(select stamp from unnest(limits.failures) stamp
    where stamp > checked_at - interval '10 minutes' order by stamp);
  limits.sends := array(select stamp from unnest(limits.sends) stamp
    where stamp > checked_at - interval '15 minutes' order by stamp);
  retry_at := greatest(
    limits.sends[cardinality(limits.sends)] + interval '60 seconds',
    case when cardinality(limits.sends) >= 3 then limits.sends[1] + interval '15 minutes' end,
    case when cardinality(limits.failures) >= 5 then limits.failures[1] + interval '10 minutes' end
  );

  if operation = 'check' or operation = 'activity' then
    return jsonb_build_object('kind', 'challenge', 'sent',
      coalesce(staff_session.delivered and staff_session.expires_at > checked_at, false),
      'retryAt', case when retry_at > checked_at then retry_at end);
  end if;

  if operation = 'issue' then
    if retry_at > checked_at then
      return jsonb_build_object('kind', 'limited', 'retryAt', retry_at);
    end if;
    if challenge is null or coalesce(digest, '') !~ '^[0-9a-f]{64}$' then
      raise exception 'Invalid staff challenge' using errcode = '22023';
    end if;
    if digest = any(staff_session.used_digests) then return '{"kind":"collision"}'::jsonb; end if;
    insert into chroma_intake.staff_email_sessions
      (session_id, user_id, email, challenge_id, code_digest, used_digests, expires_at)
      values (auth_session_id, account_id, account_email, challenge, digest, array[digest], checked_at + interval '10 minutes')
      on conflict (session_id) do update set challenge_id = excluded.challenge_id,
        code_digest = excluded.code_digest, expires_at = excluded.expires_at, delivered = false,
        used_digests = array_append(staff_email_sessions.used_digests, digest);
    update chroma_intake.staff_email_limits set sends = array_append(limits.sends, checked_at)
      where user_id = account_id;
    return jsonb_build_object('kind', 'issued', 'retryAt', greatest(checked_at + interval '60 seconds',
      case when cardinality(limits.sends) = 2 then limits.sends[1] + interval '15 minutes' end));
  end if;

  if operation = 'confirm_delivery' then
    update chroma_intake.staff_email_sessions set delivered = true
      where session_id = auth_session_id and challenge_id = challenge and expires_at > checked_at;
    return case when found then '{"kind":"sent"}'::jsonb else '{"kind":"invalid_code"}'::jsonb end;
  end if;

  if cardinality(limits.failures) >= 5 then
    return jsonb_build_object('kind', 'limited', 'retryAt', limits.failures[1] + interval '10 minutes');
  end if;
  if not coalesce(staff_session.delivered and staff_session.expires_at > checked_at, false)
    or staff_session.code_digest is null then
    return '{"kind":"invalid_code"}'::jsonb;
  end if;
  if staff_session.code_digest is distinct from digest then
    update chroma_intake.staff_email_limits set failures = array_append(limits.failures, checked_at)
      where user_id = account_id;
    if cardinality(limits.failures) = 4 then
      update chroma_intake.staff_email_sessions set code_digest = null, delivered = false
        where user_id = account_id and last_activity_at is null;
      return jsonb_build_object('kind', 'limited', 'retryAt', limits.failures[1] + interval '10 minutes');
    end if;
    return '{"kind":"invalid_code"}'::jsonb;
  end if;

  update chroma_intake.staff_email_sessions set
    last_activity_at = checked_at, code_digest = null, delivered = false, challenge_id = null
    where session_id = auth_session_id;
  return '{"kind":"verified"}'::jsonb;
end;
$$;

revoke all on function public.chroma_staff_session(text, uuid, uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.chroma_staff_session(text, uuid, uuid, text, text, uuid) to service_role;

create function public.chroma_staff_patch(input jsonb)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  saved chroma_intake.requests;
begin
  select * into saved from chroma_intake.requests where id = (input->>'id')::uuid for update;
  if not found then
    return '{"kind":"missing"}'::jsonb;
  end if;

  if input ? 'notes' then
    -- A matching retry confirms a save even if the first response was lost.
    if saved.notes = input->>'notes' and (not (input ? 'status') or saved.status = input->>'status') then
      return jsonb_build_object('kind', 'saved', 'request', chroma_intake.request_json(saved));
    end if;
    if encode(sha256(convert_to(saved.notes, 'UTF8')), 'hex') is distinct from (input->>'notesVersion') then
      return '{"kind":"conflict"}'::jsonb;
    end if;
  end if;
  return jsonb_build_object('kind', 'saved', 'request', public.chroma_contact('patch', input));
end;
$$;

revoke all on function public.chroma_staff_patch(jsonb) from public, anon, authenticated;
grant execute on function public.chroma_staff_patch(jsonb) to service_role;
