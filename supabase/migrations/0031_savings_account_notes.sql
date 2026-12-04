-- ============================================================================
-- Ainzz's Planner - savings account notes (2026-12-04)
--
-- The savings form collects notes, but create_savings_account never wrote the
-- column, so a new account always opened without its note. The function now
-- takes p_notes and stores the trimmed value (empty input becomes null).
--
-- The old five-argument signature is dropped first because adding a parameter
-- would otherwise create an overload and make five-argument calls ambiguous.
--
-- Idempotent: safe to run more than once. Apply after 0030, then reload the
-- app so create calls send p_notes.
-- ============================================================================

drop function if exists public.create_savings_account(
  text, text, numeric, text, uuid
);

create or replace function public.create_savings_account(
  p_name text,
  p_account_type text,
  p_opening_balance numeric,
  p_color text,
  p_request_id uuid default null,
  p_notes text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing uuid;
  v_category uuid;
  v_account uuid;
  v_notes text := nullif(trim(p_notes), '');
begin
  if v_uid is null then
    raise exception 'Tidak terautentikasi';
  end if;

  if p_request_id is not null then
    select id into v_existing
    from public.savings_accounts
    where user_id = v_uid and request_id = p_request_id;
    if found then
      return v_existing;
    end if;
  end if;

  if coalesce(trim(p_name), '') = '' then
    raise exception 'Nama rekening wajib diisi';
  end if;

  insert into public.categories (user_id, name, kind, color, is_default, request_id)
  values (v_uid, trim(p_name), 'savings', coalesce(p_color, '#3b82f6'), false, p_request_id)
  returning id into v_category;

  insert into public.savings_accounts (
    user_id, category_id, name, account_type, opening_balance, color, notes, request_id
  )
  values (
    v_uid,
    v_category,
    trim(p_name),
    coalesce(p_account_type, 'bank'),
    coalesce(p_opening_balance, 0),
    coalesce(p_color, '#3b82f6'),
    v_notes,
    p_request_id
  )
  returning id into v_account;

  return v_account;
end;
$$;

revoke all on function public.create_savings_account(
  text, text, numeric, text, uuid, text
) from public;
revoke all on function public.create_savings_account(
  text, text, numeric, text, uuid, text
) from anon;
grant execute on function public.create_savings_account(
  text, text, numeric, text, uuid, text
) to authenticated;
