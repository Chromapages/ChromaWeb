-- Separate from intake so alert failures cannot roll back a receipt.
create table chroma_intake.inquiry_alerts (
  request_id uuid primary key references chroma_intake.requests(id) on delete cascade,
  state text not null default 'claimed' check (state in ('claimed', 'accepted', 'failed')),
  updated_at timestamptz not null default now()
);
alter table chroma_intake.inquiry_alerts enable row level security;
revoke all on chroma_intake.inquiry_alerts from public, anon, authenticated;
grant select, insert, update on chroma_intake.inquiry_alerts to service_role;

create function public.chroma_inquiry_alert(receipt text, action text)
returns boolean language plpgsql set search_path = '' as $$
begin
  if action = 'claim' then
    insert into chroma_intake.inquiry_alerts (request_id)
      select id from chroma_intake.requests
      where reference = receipt and status = 'new' and submission_key_hash is not null
    on conflict (request_id) do nothing;
  elsif action in ('accepted', 'failed') then
    update chroma_intake.inquiry_alerts a set state = action, updated_at = now()
    from chroma_intake.requests r
    where r.id = a.request_id and r.reference = receipt and a.state = 'claimed';
  else
    raise exception 'Unknown alert action';
  end if;
  return found;
end;
$$;
revoke execute on function public.chroma_inquiry_alert(text, text) from public, anon, authenticated;
grant execute on function public.chroma_inquiry_alert(text, text) to service_role;
