create or replace function public.chroma_contact_hostinger(input jsonb)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  saved chroma_intake.requests;
  submitted_at timestamptz;
  cutoff text;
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

  return jsonb_build_object('result', 'saved', 'request', public.chroma_contact('save',
    (input - 'queueOpenBot') || jsonb_build_object(
      'id', gen_random_uuid(),
      'createdAt', to_char(submitted_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    )
  ));
end;
$$;

revoke execute on function public.chroma_contact_hostinger(jsonb) from public, anon, authenticated;
grant execute on function public.chroma_contact_hostinger(jsonb) to service_role;
