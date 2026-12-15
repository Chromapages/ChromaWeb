-- Preserve In Review on existing records. Waiting requires an explicit staff change.
alter table chroma_intake.requests drop constraint requests_status_check,
  add constraint requests_status_check check (status in ('new','active','in_review','waiting_for_client','done'));
alter table chroma_intake.openbot_events add column environment text
  check (environment in ('preview','production'));

-- Retain the readiness probe, serialized receipt retry and intake limit.
create or replace function public.chroma_contact_hostinger(input jsonb)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  saved chroma_intake.requests;
  submitted_at timestamptz;
  cutoff text;
  local_time timestamp;
  review_at timestamp;
  new_id uuid := gen_random_uuid();
  target text := input->>'triageEnvironment';
begin
  if input is null or input = 'null'::jsonb then
    perform 1 from chroma_intake.requests limit 1;
    return '{"result":"ready"}'::jsonb;
  end if;

  if coalesce(input->>'keyHash', '') !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid Contact attempt' using errcode = '22023';
  end if;

  -- Serialize new site submissions so the shared quota holds across app instances.
  perform pg_catalog.pg_advisory_xact_lock(72351917);
  select * into saved from chroma_intake.requests
  where submission_key_hash = input->>'keyHash';
  if found then
    return jsonb_build_object('result', 'saved', 'request', chroma_intake.request_json(saved));
  end if;

  submitted_at := clock_timestamp();
  cutoff := to_char((submitted_at - interval '10 minutes') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  if exists (
    select 1 from chroma_intake.requests
    where created_at >= cutoff
    order by created_at desc, seq desc offset 29 limit 1
  ) then
    return '{"result":"limited"}'::jsonb;
  end if;

  local_time := submitted_at at time zone 'America/Los_Angeles';
  review_at := local_time::date + time '09:00';
  if local_time >= review_at then review_at := review_at + interval '6 hours'; end if;
  if local_time >= review_at then review_at := local_time::date + 1 + time '09:00'; end if;
  while extract(isodow from review_at) > 5 loop
    review_at := review_at::date + 1 + time '09:00';
  end loop;

  perform public.chroma_contact('save', (input - 'queueOpenBot') || jsonb_build_object(
    'id', new_id,
    'createdAt', to_char(submitted_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ));
  update chroma_intake.requests
    set notes = E'Owner: Eric\nDue: ' ||
      to_char((review_at at time zone 'America/Los_Angeles') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || E'\n'
    where id = new_id returning * into strict saved;

  if target in ('preview','production') then
    begin
      insert into chroma_intake.openbot_events(request_id, environment) values (new_id, target);
    exception when others then
      -- Optional notification bookkeeping must not undo the saved receipt.
      raise warning 'Inquiry handoff unavailable. Review staff inbox.';
    end;
  end if;
  return jsonb_build_object('result', 'saved', 'request', chroma_intake.request_json(saved));
end;
$$;
revoke execute on function public.chroma_contact_hostinger(jsonb) from public, anon, authenticated;
grant execute on function public.chroma_contact_hostinger(jsonb) to service_role;

-- No queue backfill. Unlabelled legacy rows and other environments are excluded.
create function public.chroma_inquiry_handoff(operation text, target text, inquiry uuid)
returns jsonb language plpgsql set search_path = '' as $$
begin
  if target is null or target not in ('preview','production') then
    raise exception 'Invalid handoff environment';
  end if;
  if operation = 'pending' then
    return (select coalesce(jsonb_agg(q order by q."createdAt", q.id), '[]'::jsonb) from (
      select r.id, r.created_at as "createdAt"
      from chroma_intake.openbot_events e join chroma_intake.requests r on r.id = e.request_id
      where e.environment = target and e.delivered_at is null and r.status <> 'done'
        and (inquiry is null or r.id = inquiry)
      order by r.created_at, r.id limit 10
    ) q);
  elsif operation = 'accepted' then
    update chroma_intake.openbot_events set delivered_at = to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      where request_id = inquiry and environment = target and delivered_at is null;
    return to_jsonb(found);
  elsif operation = 'read' then
    -- Derive hints in the database. Never return customer text, contact details or free-form notes.
    return (
      select jsonb_build_object(
        'inquiryId', r.id, 'requestType', r.request_type, 'status', r.status,
        'assignment', substring(r.notes from E'^Owner: [^\r\n]+\r?\nDue: [^\r\n]+'),
        'possibleOutage', r.message ~* '\m(outage|offline|down|unavailable)\M|not loading',
        'possibleBlocker', r.message ~* '\m(blocked|urgent|critical)\M|locked out|cannot (access|log in)'
      )
      from chroma_intake.openbot_events e join chroma_intake.requests r on r.id = e.request_id
      where r.id = inquiry and e.environment = target and r.status <> 'done'
        and (e.delivered_at is null or e.delivered_at::timestamptz > now() - interval '48 hours')
    );
  end if;
  raise exception 'Invalid handoff operation';
end;
$$;
revoke execute on function public.chroma_inquiry_handoff(text,text,uuid) from public, anon, authenticated;
grant execute on function public.chroma_inquiry_handoff(text,text,uuid) to service_role;
