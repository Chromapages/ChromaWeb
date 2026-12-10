create function public.chroma_staff_find_receipt(input_reference text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select chroma_intake.request_json(r)
  from chroma_intake.requests r
  where r.reference = input_reference;
$$;

revoke execute on function public.chroma_staff_find_receipt(text) from public, anon, authenticated;
grant execute on function public.chroma_staff_find_receipt(text) to service_role;
