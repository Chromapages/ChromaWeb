-- Run only on the isolated development database after the alert migration.
begin;
do $$
begin
  if has_function_privilege('anon', 'public.chroma_inquiry_alert(text,text)', 'execute')
    or has_function_privilege('authenticated', 'public.chroma_inquiry_alert(text,text)', 'execute')
    then raise exception 'Alert procedure is exposed'; end if;
end;
$$;
set local role service_role;
do $$
declare
  ref text;
begin
  insert into chroma_intake.requests
    (id, submission_key_hash, request_type, name, email, company, project_type, budget_range, message, created_at, updated_at)
  values (gen_random_uuid(), repeat('a', 32) || replace(gen_random_uuid()::text, '-', ''),
    'question', 'Example', 'qa@example.invalid', '', '', '', 'Fictional inquiry', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
  returning reference into ref;
  if public.chroma_inquiry_alert('missing', 'claim') then raise exception 'Missing record claimed'; end if;
  if not public.chroma_inquiry_alert(ref, 'claim') then raise exception 'First claim failed'; end if;
  if public.chroma_inquiry_alert(ref, 'claim') then raise exception 'Duplicate claim'; end if;
  if not public.chroma_inquiry_alert(ref, 'accepted') then raise exception 'Acceptance lost'; end if;
  if public.chroma_inquiry_alert(ref, 'failed') then raise exception 'Final state overwritten'; end if;
  if public.chroma_inquiry_alert(ref, 'claim') then raise exception 'Duplicate after completion'; end if;
end;
$$;
rollback;
