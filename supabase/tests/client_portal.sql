begin;

insert into public.chroma_client_projects (id, name) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Pilot project one'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'Pilot project two');
insert into public.chroma_client_members (project_id, user_id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000003', 'pilot@example.com');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-4000-8000-000000000003","email":"pilot@example.com","amr":[{"method":"password"}]}', true);

do $$
begin
  if exists (select from public.chroma_client_projects) then
    raise exception 'A password-only session received client access';
  end if;
  if has_function_privilege('public.chroma_client_account(text)', 'execute') then
    raise exception 'Client session has access to privileged auth lookup';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-4000-8000-000000000003","email":"pilot@example.com","amr":[{"method":"otp"}]}', true);

do $$
begin
  if (select count(*) from public.chroma_client_projects) <> 1 then
    raise exception 'A client must see exactly the granted project';
  end if;
  begin
    insert into public.chroma_client_requests (id, project_id, title, description)
      values ('aaaaaaaa-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000002', 'Blocked', 'Wrong project');
    raise exception 'A client wrote into another project';
  exception when insufficient_privilege then null;
  end;
end $$;

insert into public.chroma_client_requests (id, project_id, title, description) values
  ('aaaaaaaa-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 'New request', 'Test description');
insert into public.chroma_client_replies (id, request_id, body) values
  ('aaaaaaaa-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000004', 'Client reply');

do $$
begin
  if (select sender from public.chroma_client_replies limit 1) is distinct from 'client' then
    raise exception 'A reply authored by the client lost its sender label';
  end if;
  if has_column_privilege('public.chroma_client_replies', 'sender', 'insert')
    or has_column_privilege('public.chroma_client_requests', 'status', 'update') then
    raise exception 'A client gained staff write permissions';
  end if;
end $$;

reset role;
set local role service_role;
select public.chroma_client_account('no-portal-account@example.com');
update public.chroma_client_members set revoked_at = now() where email = 'pilot@example.com';

reset role;
set local role authenticated;
do $$
begin
  if exists (select from public.chroma_client_projects)
    or exists (select from public.chroma_client_requests)
    or exists (select from public.chroma_client_replies) then
    raise exception 'Revoked membership could still read data in the same session';
  end if;
end $$;

-- Exercise the verified replacement identity without sending any invitation.
reset role;
insert into public.chroma_client_members (project_id, user_id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000006', 'replacement@example.test');
set local role authenticated;
do $$
begin
  assert not exists (select from public.chroma_client_projects), 'The prior account regained access';
  begin
    insert into public.chroma_client_replies (id, request_id, body) values
      (gen_random_uuid(), 'aaaaaaaa-0000-4000-8000-000000000004', 'Revoked reply');
    raise exception 'Revoked membership could still reply';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-4000-8000-000000000006","email":"replacement@example.test","amr":[{"method":"otp"}]}', true);
do $$
begin
  assert (select count(*) from public.chroma_client_projects) = 1, 'Unexpected replacement project count';
  assert exists (select from public.chroma_client_requests where id = 'aaaaaaaa-0000-4000-8000-000000000004'),
    'Replacement member cannot reach the original thread';
  assert not has_function_privilege('public.chroma_staff_find_receipt(text)', 'execute'),
    'Membership granted staff receipt access';
end $$;

rollback;
