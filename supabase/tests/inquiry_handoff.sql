-- Synthetic records only. Run on an isolated migrated database.
begin;
do $$
begin
  assert not has_function_privilege('anon','public.chroma_inquiry_handoff(text,text,uuid)','execute');
  assert not has_function_privilege('authenticated','public.chroma_inquiry_handoff(text,text,uuid)','execute');
end;
$$;

set local role service_role;
do $$
declare
  submission jsonb := jsonb_build_object('keyHash',repeat('b',64),'requestType','client',
    'name','Example','email','private@example.invalid','message','Urgent. Website is offline.',
    'company','','projectType','','budgetRange','','triageEnvironment','preview');
  response jsonb;
  item uuid;
  review_time timestamp;
  summary jsonb;
begin
  assert public.chroma_contact_hostinger(null)->>'result' = 'ready';
  response := public.chroma_contact_hostinger(submission)->'request';
  item := (response->>'id')::uuid;
  assert response->>'notes' like E'Owner: Eric\nDue: %Z\n', 'Owner missing';
  review_time := substring(split_part(response->>'notes', E'\n', 2) from 6)::timestamptz at time zone 'America/Los_Angeles';
  assert extract(isodow from review_time) <= 5 and review_time::time in ('09:00','15:00');
  assert review_time > (response->>'createdAt')::timestamptz at time zone 'America/Los_Angeles';
  assert public.chroma_contact_hostinger(submission)->'request' = response;
  assert jsonb_array_length(public.chroma_inquiry_handoff('pending','preview',item)) = 1;
  assert public.chroma_inquiry_handoff('pending','production',item) = '[]'::jsonb;
  assert public.chroma_inquiry_handoff('read','production',item) is null;
  assert public.chroma_inquiry_handoff('accepted','production',item) = 'false'::jsonb;
  summary := public.chroma_inquiry_handoff('read','preview',item);
  assert summary->>'possibleOutage' = 'true' and summary->>'possibleBlocker' = 'true';
  assert summary->>'assignment' = rtrim(response->>'notes', E'\n');
  assert not (summary ?| array['name','message','notes','email','company','reference']);
  assert public.chroma_inquiry_handoff('accepted','preview',item) = 'true'::jsonb;
  assert public.chroma_inquiry_handoff('accepted','preview',item) = 'false'::jsonb;
  assert public.chroma_inquiry_handoff('pending','preview',item) = '[]'::jsonb;
  assert public.chroma_inquiry_handoff('read','preview',item) is not null;
  update chroma_intake.requests set status = 'waiting_for_client', notes = notes || 'Internal only' where id = item;
  assert public.chroma_inquiry_handoff('read','preview',item) ->>'assignment' = summary->>'assignment';
  assert public.chroma_contact_hostinger(submission)->'request'->>'status' = 'waiting_for_client';
  update chroma_intake.openbot_events set delivered_at = (now() - interval '49 hours')::text where request_id = item;
  assert public.chroma_inquiry_handoff('read','preview',item) is null;
  update chroma_intake.openbot_events set delivered_at = null where request_id = item;
  update chroma_intake.requests set status = 'done' where id = item;
  assert public.chroma_inquiry_handoff('read','preview',item) is null;
  assert public.chroma_inquiry_handoff('pending','preview',item) = '[]'::jsonb;

  submission := (submission - 'triageEnvironment') || jsonb_build_object('keyHash',repeat('c',64),'queueOpenBot',true);
  item := (public.chroma_contact_hostinger(submission)->'request'->>'id')::uuid;
  perform public.chroma_contact_hostinger(submission || '{"triageEnvironment":"production"}');
  assert not exists(select 1 from chroma_intake.openbot_events where request_id = item), 'Retroactive event';
end;
$$;
rollback;
