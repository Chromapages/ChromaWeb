-- Run against the isolated preview database. All synthetic rows are rolled back.
begin;

do $$
#variable_conflict use_variable
declare
  staff_id uuid := gen_random_uuid();
  session_id uuid := gen_random_uuid();
  second_session_id uuid := gen_random_uuid();
  staff_email text := 'staff@example.test';
  first_challenge uuid := gen_random_uuid();
  second_challenge uuid := gen_random_uuid();
  third_challenge uuid := gen_random_uuid();
  inquiry_id uuid := gen_random_uuid();
  first_digest text := repeat('a', 64);
  second_digest text := repeat('b', 64);
  third_digest text := repeat('c', 64);
  wrong_digest text := repeat('d', 64);
  empty_version text := encode(sha256(''::bytea), 'hex');
  saved_version text := encode(sha256(convert_to('Updated notes', 'UTF8')), 'hex');
  attempt jsonb;
begin
  assert not has_schema_privilege('anon', 'chroma_intake', 'usage'), 'Anonymous intake schema access';
  assert not has_schema_privilege('authenticated', 'chroma_intake', 'usage'), 'Ordinary intake schema access';
  assert not has_table_privilege('authenticated', 'chroma_intake.requests', 'select'), 'Ordinary inquiry read';
  assert not has_table_privilege('authenticated', 'public.portal_state', 'select'), 'Ordinary roster read';
  assert not has_function_privilege('authenticated', 'public.chroma_staff_session(text,uuid,uuid,text,text,uuid)', 'execute'), 'Ordinary staff RPC';
  assert not has_table_privilege('authenticated', 'chroma_intake.staff_email_sessions', 'select'), 'Ordinary challenge read';
  assert not has_table_privilege('anon', 'chroma_intake.staff_email_limits', 'select'), 'Anonymous throttling read';
  assert not has_function_privilege('anon', 'public.chroma_staff_patch(jsonb)', 'execute'), 'Anonymous staff patch';
  assert not has_function_privilege('authenticated', 'public.chroma_contact(text,jsonb)', 'execute'), 'Ordinary Contact RPC';
  assert not has_function_privilege('anon', 'public.chroma_contact_hostinger(jsonb)', 'execute'), 'Anonymous Contact RPC';
  assert has_function_privilege('service_role', 'public.chroma_staff_patch(jsonb)', 'execute'), 'Service patch missing';
  assert not has_function_privilege('anon', 'public.chroma_staff_find_receipt(text)', 'execute'), 'Anonymous receipt lookup';
  assert not has_function_privilege('authenticated', 'public.chroma_staff_find_receipt(text)', 'execute'), 'Client receipt lookup';
  assert has_function_privilege('service_role', 'public.chroma_staff_find_receipt(text)', 'execute'), 'Service receipt lookup missing';

  insert into auth.users (id, email, email_confirmed_at) values (staff_id, staff_email, clock_timestamp());
  insert into auth.sessions (id, user_id, created_at, aal) values
    (session_id, staff_id, clock_timestamp(), 'aal1'),
    (second_session_id, staff_id, clock_timestamp(), 'aal1');
  assert public.chroma_staff_session('check', staff_id, session_id, staff_email)->>'kind' = 'challenge', 'Password-only session granted access';
  assert public.chroma_staff_session('issue', staff_id, session_id, 'wrong@example.test', first_digest, first_challenge)->>'kind' = 'expired', 'Wrong mailbox accepted';
  assert public.chroma_staff_session('issue', staff_id, session_id, staff_email, first_digest, first_challenge)->>'kind' = 'issued', 'Initial code not reserved';
  assert public.chroma_staff_session('verify', staff_id, session_id, staff_email, first_digest)->>'kind' = 'invalid_code', 'Unsent code accepted';
  assert public.chroma_staff_session('confirm_delivery', staff_id, session_id, staff_email, null, first_challenge)->>'kind' = 'sent', 'Delivery not confirmed';
  assert public.chroma_staff_session('verify', staff_id, second_session_id, staff_email, first_digest)->>'kind' = 'invalid_code', 'Code accepted in another session';
  assert public.chroma_staff_session('issue', staff_id, second_session_id, staff_email, second_digest, second_challenge)->>'kind' = 'limited', 'Resend cooldown bypassed in another session';

  update chroma_intake.staff_email_limits set sends = array[clock_timestamp() - interval '2 minutes'] where user_id = staff_id;
  assert public.chroma_staff_session('issue', staff_id, session_id, staff_email, first_digest, second_challenge)->>'kind' = 'collision', 'Previous numeric code reissued to the same sign-in';
  assert public.chroma_staff_session('issue', staff_id, session_id, staff_email, second_digest, second_challenge)->>'kind' = 'issued', 'Resend failed';
  assert public.chroma_staff_session('confirm_delivery', staff_id, session_id, staff_email, null, first_challenge)->>'kind' = 'invalid_code', 'Old delivery confirmed a replacement code';
  assert public.chroma_staff_session('confirm_delivery', staff_id, session_id, staff_email, null, second_challenge)->>'kind' = 'sent', 'Replacement not delivered';
  assert public.chroma_staff_session('verify', staff_id, session_id, staff_email, first_digest)->>'kind' = 'invalid_code', 'Old code accepted after resend';
  assert public.chroma_staff_session('verify', staff_id, session_id, staff_email, second_digest)->>'kind' = 'verified', 'Valid code rejected';
  assert public.chroma_staff_session('verify', staff_id, session_id, staff_email, second_digest)->>'kind' = 'invalid_code', 'Consumed code accepted';
  assert public.chroma_staff_session('check', staff_id, session_id, staff_email)->>'kind' = 'authorized', 'Verified inbox session not granted';

  update chroma_intake.staff_email_limits set sends = array[clock_timestamp() - interval '4 minutes', clock_timestamp() - interval '2 minutes'] where user_id = staff_id;
  assert public.chroma_staff_session('issue', staff_id, second_session_id, staff_email, third_digest, third_challenge)->>'kind' = 'issued', 'Third send was not reserved';
  assert public.chroma_staff_session('confirm_delivery', staff_id, second_session_id, staff_email, null, third_challenge)->>'kind' = 'sent';
  update chroma_intake.staff_email_limits set sends = array[clock_timestamp() - interval '6 minutes', clock_timestamp() - interval '4 minutes', clock_timestamp() - interval '2 minutes'] where user_id = staff_id;
  assert public.chroma_staff_session('issue', staff_id, second_session_id, staff_email, first_digest, first_challenge)->>'kind' = 'limited', 'Rolling send limit bypassed';
  for attempt_number in 1..3 loop
    assert public.chroma_staff_session('verify', staff_id, second_session_id, staff_email, wrong_digest)->>'kind' = 'invalid_code';
  end loop;
  assert public.chroma_staff_session('verify', staff_id, second_session_id, staff_email, wrong_digest)->>'kind' = 'limited', 'Resend or new session reset the account attempt budget';
  assert public.chroma_staff_session('verify', staff_id, second_session_id, staff_email, third_digest)->>'kind' = 'limited', 'Correct code worked after exhausting attempts';
  update chroma_intake.staff_email_limits set sends = '{}', failures = '{}' where user_id = staff_id;
  assert public.chroma_staff_session('verify', staff_id, second_session_id, staff_email, third_digest)->>'kind' = 'invalid_code', 'Old code revived when lockout finished';
  assert public.chroma_staff_session('issue', staff_id, second_session_id, staff_email, first_digest, first_challenge)->>'kind' = 'issued';
  assert public.chroma_staff_session('confirm_delivery', staff_id, second_session_id, staff_email, null, first_challenge)->>'kind' = 'sent';
  update chroma_intake.staff_email_sessions set expires_at = clock_timestamp() - interval '1 minute' where staff_email_sessions.session_id = second_session_id;
  assert public.chroma_staff_session('verify', staff_id, second_session_id, staff_email, first_digest)->>'kind' = 'invalid_code', 'Expired code accepted';

  update chroma_intake.staff_email_sessions set last_activity_at = clock_timestamp() - interval '29 minutes' where staff_email_sessions.session_id = session_id;
  perform public.chroma_staff_session('check', staff_id, session_id, staff_email);
  assert (select last_activity_at < clock_timestamp() - interval '28 minutes' from chroma_intake.staff_email_sessions a where a.session_id = session_id),
    'Passive check extended the session';
  assert public.chroma_staff_session('activity', staff_id, session_id, staff_email)->>'kind' = 'authorized', 'Activity declined';
  assert (select last_activity_at > clock_timestamp() - interval '1 minute' from chroma_intake.staff_email_sessions a where a.session_id = session_id),
    'Explicit activity did not extend the session';
  update auth.sessions set created_at = clock_timestamp() - interval '12 hours 1 minute' where id = session_id;
  assert public.chroma_staff_session('activity', staff_id, session_id, staff_email)->>'kind' = 'expired', 'Activity bypassed hard limit';
  update auth.sessions set created_at = clock_timestamp() where id = session_id;
  update chroma_intake.staff_email_sessions set last_activity_at = clock_timestamp() - interval '31 minutes' where staff_email_sessions.session_id = session_id;
  assert public.chroma_staff_session('verify', staff_id, session_id, staff_email, second_digest)->>'kind' = 'expired', 'Verification revived idle session';
  update auth.users set email = 'new@example.test' where auth.users.id = staff_id;
  assert not exists (select 1 from chroma_intake.staff_email_sessions a where a.user_id = staff_id), 'Mailbox change did not invalidate inbox state';
  delete from auth.sessions where id = session_id;
  assert public.chroma_staff_session('check', staff_id, session_id, staff_email)->>'kind' = 'expired', 'Revoked session accepted';

  insert into chroma_intake.requests (id, request_type, name, email, company, project_type, budget_range, message, created_at, updated_at)
    values (inquiry_id, 'question', 'Synthetic preview', 'inquiry@example.test', '', '', '', 'Synthetic message', '2026-12-09T00:00:00.000Z', '2026-12-09T00:00:00.000Z');
  attempt := jsonb_build_object('id', inquiry_id, 'notes', 'Updated notes', 'notesVersion', empty_version, 'updatedAt', '2026-12-09T00:01:00.000Z');
  assert public.chroma_staff_patch(attempt)->>'kind' = 'saved', 'First save failed';
  assert public.chroma_staff_patch(attempt)->>'kind' = 'saved', 'Retry could not verify same save';
  assert public.chroma_staff_patch(attempt || '{"notes":"Stale overwrite"}')->>'kind' = 'conflict', 'A stale note overwrote newer notes';
  assert public.chroma_staff_patch(attempt || jsonb_build_object('notes', 'Reconciled notes', 'notesVersion', saved_version))->>'kind' = 'saved',
    'Reviewed changes could not be saved';
end;
$$;

-- In an isolated fixture, the oldest receipt must remain reachable beyond the loaded 50.
do $$
declare
  oldest text;
  first_page jsonb;
  next_page jsonb;
  last_visible jsonb;
begin
  insert into chroma_intake.requests
    (id, request_type, name, email, company, project_type, budget_range, message, created_at, updated_at)
  select gen_random_uuid(), 'client', 'Paging fixture ' || n, 'paging@example.test', '', '', '',
    'Fictional request', '2099-01-01T00:00:00.000Z', '2099-01-01T00:00:00.000Z'
  from generate_series(1, 55) n;
  select reference into strict oldest from chroma_intake.requests
    where email = 'paging@example.test' order by seq limit 1;
  first_page := public.chroma_contact('list', '{"limit":51}');
  assert jsonb_array_length(first_page) = 51, 'Missing next-page sentinel';
  assert not exists (select from jsonb_array_elements(first_page) r where r->>'reference' = oldest),
    'Older fixture unexpectedly on page one';
  last_visible := first_page->49;
  next_page := public.chroma_contact('list', jsonb_build_object(
    'limit', 51, 'createdAt', last_visible->>'createdAt', 'seq', last_visible->>'pageSequence'));
  assert (select count(*) from jsonb_array_elements(next_page) r where r->>'reference' = oldest) = 1,
    'Pagination lost or duplicated the older request';
  assert public.chroma_staff_find_receipt(oldest)->>'requestType' = 'client',
    'Exact lookup failed outside the first page';
end;
$$;

rollback;
