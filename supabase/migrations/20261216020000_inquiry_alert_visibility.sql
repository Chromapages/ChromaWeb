-- Return alert status only through the existing restricted intake functions.
-- A missing alert is unconfirmed, never proof that the inquiry was lost.
create or replace function chroma_intake.request_json(r chroma_intake.requests)
returns jsonb language sql stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id, 'reference', r.reference, 'status', r.status,
    'requestType', r.request_type, 'name', r.name, 'email', r.email,
    'company', r.company, 'projectType', r.project_type, 'budgetRange', r.budget_range,
    'alertState', (select a.state from chroma_intake.inquiry_alerts a where a.request_id = r.id),
    'message', r.message, 'notes', r.notes, 'createdAt', r.created_at, 'updatedAt', r.updated_at
  );
$$;
