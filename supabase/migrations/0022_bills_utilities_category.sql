-- ============================================================================
-- Ainzz's Planner - default "Tagihan & Utilitas" category (2026-11-25)
--
-- Adds the bills and utilities category to every existing profile and
-- reseeds the signup trigger so new accounts get it too.
--
-- Idempotent: safe to run more than once. Apply after 0021.
-- ============================================================================

insert into public.categories (user_id, name, kind, color, is_default)
select p.id, 'Tagihan & Utilitas', 'expense', '#3b82f6', true
from public.profiles p
where not exists (
  select 1
  from public.categories c
  where c.user_id = p.id
    and c.kind = 'expense'
    and lower(c.name) = lower('Tagihan & Utilitas')
);

-- ---------------------------------------------------------------------------
-- Signup trigger: seed the new category for new accounts
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := new.id;
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    v_uid,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name',
             new.raw_user_meta_data ->> 'name',
             split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  );

  insert into public.categories (user_id, name, kind, color, is_default) values
    (v_uid, 'Makanan & Minuman',  'expense', '#ef4444', true),
    (v_uid, 'Transportasi',       'expense', '#f97316', true),
    (v_uid, 'Belanja',            'expense', '#eab308', true),
    (v_uid, 'Tagihan & Utilitas', 'expense', '#3b82f6', true),
    (v_uid, 'Hutang/Piutang',     'expense', '#ef4444', true),
    (v_uid, 'Hiburan',            'expense', '#8b5cf6', true),
    (v_uid, 'Kesehatan',          'expense', '#22c55e', true),
    (v_uid, 'Lain-lain',          'expense', '#6b7280', true);

  insert into public.categories (user_id, name, kind, color, is_default) values
    (v_uid, 'Gaji',      'income', '#14b8a6', true),
    (v_uid, 'Bonus',     'income', '#0d9488', true),
    (v_uid, 'Investasi', 'income', '#0891b2', true),
    (v_uid, 'Lainnya',   'income', '#6b7280', true);

  insert into public.categories (user_id, name, kind, color, is_default) values
    (v_uid, 'Tabungan',     'savings', '#3b82f6', true),
    (v_uid, 'Dana Darurat', 'savings', '#8b5cf6', true);

  insert into public.savings_accounts (
    user_id, category_id, name, account_type, color
  )
  select v_uid, c.id, c.name, 'bank', c.color
  from public.categories c
  where c.user_id = v_uid and c.kind = 'savings';

  return new;
end;
$$;
