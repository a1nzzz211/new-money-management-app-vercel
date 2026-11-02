-- ============================================================================
-- Money Tracker - sample data for the two RLS smoke-test users
--
-- Run this in the Supabase SQL Editor (it runs as postgres and bypasses RLS,
-- which is intended for seeding). It does NOT create users - it only fills
-- user A and user B with demo data.
--
-- Change the two emails below if your test users are different.
-- Safe to re-run: every seeded row is tagged '[seed]' and removed first.
-- ============================================================================

do $$
declare
  v_email_a text := 'user-a@example.com';
  v_email_b text := 'user-b@example.com';

  v_a uuid;
  v_b uuid;

  v_month date := date_trunc('month', current_date)::date;
  v_prev  date := (date_trunc('month', current_date) - interval '1 month')::date;

  v_goal uuid;
  v_tx   uuid;
begin
  select id into v_a from auth.users where email = v_email_a;
  select id into v_b from auth.users where email = v_email_b;

  if v_a is null or v_b is null then
    raise exception
      'Seed users not found (user A=%, user B=%). Update the emails at the top.',
      v_email_a, v_email_b;
  end if;

  -- -------------------------------------------------------------------------
  -- Profiles: the signup trigger normally creates these already.
  -- -------------------------------------------------------------------------
  insert into public.profiles (id, email)
  select id, email from auth.users where id in (v_a, v_b)
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- Default categories: no-op when the signup trigger already seeded them.
  -- -------------------------------------------------------------------------
  insert into public.categories (user_id, name, kind, color, is_default)
  select u.id, d.name, d.kind, d.color, true
  from (values (v_a), (v_b)) as u(id)
  cross join (values
    ('Makanan & Minuman', 'expense', '#ef4444'),
    ('Transportasi',      'expense', '#f97316'),
    ('Belanja',           'expense', '#eab308'),
    ('Tagihan',           'expense', '#3b82f6'),
    ('Hiburan',           'expense', '#8b5cf6'),
    ('Kesehatan',         'expense', '#22c55e'),
    ('Lain-lain',         'expense', '#6b7280'),
    ('Gaji',              'income',  '#14b8a6'),
    ('Bonus',             'income',  '#0d9488'),
    ('Investasi',         'income',  '#0891b2'),
    ('Lainnya',           'income',  '#6b7280'),
    ('Tabungan',          'savings', '#3b82f6'),
    ('Dana Darurat',      'savings', '#8b5cf6')
  ) as d(name, kind, color)
  where not exists (
    select 1
    from public.categories c
    where c.user_id = u.id
      and c.kind = d.kind
      and lower(c.name) = lower(d.name)
  );

  -- -------------------------------------------------------------------------
  -- Remove rows from a previous run. Deleting goals first cascades their
  -- contributions, then the seed transactions are removed.
  -- -------------------------------------------------------------------------
  delete from public.savings_goals
  where user_id in (v_a, v_b) and name like '[seed]%';

  delete from public.transactions
  where user_id in (v_a, v_b) and description like '[seed]%';

  -- -------------------------------------------------------------------------
  -- User A - transactions (this month and last month)
  -- -------------------------------------------------------------------------
  insert into public.transactions (user_id, category_id, type, amount, description, occurred_on)
  select
    v_a,
    (select c.id from public.categories c
      where c.user_id = v_a and c.kind = d.kind and c.name = d.category
      limit 1),
    d.kind,
    d.amount,
    '[seed] ' || d.description,
    d.occurred_on
  from (values
    ('income',  'Gaji',            8500000.00, 'Gaji bulan ini',        v_month + 0),
    ('income',  'Bonus',           1000000.00, 'Bonus proyek',          v_month + 15),
    ('expense', 'Makanan & Minuman',  45000.00, 'Makan siang',          v_month + 2),
    ('expense', 'Makanan & Minuman',  60000.00, 'Makan malam',          v_month + 4),
    ('expense', 'Transportasi',       25000.00, 'Ojek online',          v_month + 3),
    ('expense', 'Belanja',           350000.00, 'Belanja bulanan',      v_month + 6),
    ('expense', 'Tagihan',           500000.00, 'Tagihan listrik',      v_month + 7),
    ('expense', 'Hiburan',           150000.00, 'Nonton bioskop',      v_month + 8),
    ('expense', 'Kesehatan',         200000.00, 'Vitamin',              v_month + 10),
    ('savings', 'Tabungan',         1000000.00, 'Tabungan rutin',       v_month + 5),
    ('income',  'Gaji',            8500000.00, 'Gaji bulan lalu',      v_prev + 0),
    ('expense', 'Makanan & Minuman', 300000.00, 'Makan sebulan',        v_prev + 5),
    ('expense', 'Tagihan',           450000.00, 'Tagihan bulan lalu',   v_prev + 7),
    ('savings', 'Tabungan',         1000000.00, 'Tabungan rutin',       v_prev + 5)
  ) as d(kind, category, amount, description, occurred_on);

  -- -------------------------------------------------------------------------
  -- User B - a smaller data set, so RLS isolation is easy to eyeball.
  -- -------------------------------------------------------------------------
  insert into public.transactions (user_id, category_id, type, amount, description, occurred_on)
  select
    v_b,
    (select c.id from public.categories c
      where c.user_id = v_b and c.kind = d.kind and c.name = d.category
      limit 1),
    d.kind,
    d.amount,
    '[seed] ' || d.description,
    d.occurred_on
  from (values
    ('income',  'Gaji',            6000000.00, 'Gaji bulan ini',     v_month + 0),
    ('expense', 'Makanan & Minuman',  50000.00, 'Makan siang',       v_month + 2),
    ('expense', 'Transportasi',       30000.00, 'Bensin',            v_month + 3),
    ('expense', 'Belanja',           250000.00, 'Belanja bulanan',   v_month + 6),
    ('savings', 'Tabungan',          500000.00, 'Tabungan rutin',    v_month + 5),
    ('income',  'Gaji',            6000000.00, 'Gaji bulan lalu',   v_prev + 0),
    ('expense', 'Makanan & Minuman', 200000.00, 'Makan sebulan',     v_prev + 5)
  ) as d(kind, category, amount, description, occurred_on);

  -- -------------------------------------------------------------------------
  -- Budgets for the current month (upsert keeps re-runs clean).
  -- -------------------------------------------------------------------------
  insert into public.budgets (user_id, category_id, month, limit_amount)
  select b.user_id, c.id, v_month, b.limit_amount
  from (values
    (v_a, 'Makanan & Minuman', 1500000.00),
    (v_a, 'Transportasi',       500000.00),
    (v_a, 'Belanja',            750000.00),
    (v_a, 'Tagihan',           1000000.00),
    (v_a, 'Hiburan',            500000.00),
    (v_b, 'Makanan & Minuman', 1000000.00),
    (v_b, 'Transportasi',       300000.00)
  ) as b(user_id, category_name, limit_amount)
  join public.categories c
    on c.user_id = b.user_id
   and c.kind = 'expense'
   and c.name = b.category_name
  on conflict (user_id, category_id, month)
  do update set limit_amount = excluded.limit_amount;

  -- -------------------------------------------------------------------------
  -- User A goal 1: Dana Darurat
  -- -------------------------------------------------------------------------
  insert into public.savings_goals (user_id, name, target_amount, deadline, status)
  values (v_a, '[seed] Dana Darurat', 30000000.00, current_date + 365, 'active')
  returning id into v_goal;

  insert into public.transactions (user_id, category_id, type, amount, description, occurred_on)
  select v_a,
         (select id from public.categories
           where user_id = v_a and kind = 'savings'
           order by is_default desc, created_at
           limit 1),
         'savings', 2000000.00, '[seed] Setoran Dana Darurat', v_month + 5
  returning id into v_tx;

  insert into public.goal_contributions (user_id, goal_id, transaction_id, amount, contributed_on)
  values (v_a, v_goal, v_tx, 2000000.00, v_month + 5);

  -- -------------------------------------------------------------------------
  -- User A goal 2: Liburan Bali
  -- -------------------------------------------------------------------------
  insert into public.savings_goals (user_id, name, target_amount, deadline, status)
  values (v_a, '[seed] Liburan Bali', 8000000.00, current_date + 180, 'active')
  returning id into v_goal;

  insert into public.transactions (user_id, category_id, type, amount, description, occurred_on)
  select v_a,
         (select id from public.categories
           where user_id = v_a and kind = 'savings'
           order by is_default desc, created_at
           limit 1),
         'savings', 1500000.00, '[seed] Setoran Liburan Bali', v_month + 9
  returning id into v_tx;

  insert into public.goal_contributions (user_id, goal_id, transaction_id, amount, contributed_on)
  values (v_a, v_goal, v_tx, 1500000.00, v_month + 9);

  -- -------------------------------------------------------------------------
  -- User B goal: Motor Baru
  -- -------------------------------------------------------------------------
  insert into public.savings_goals (user_id, name, target_amount, deadline, status)
  values (v_b, '[seed] Motor Baru', 20000000.00, current_date + 240, 'active')
  returning id into v_goal;

  insert into public.transactions (user_id, category_id, type, amount, description, occurred_on)
  select v_b,
         (select id from public.categories
           where user_id = v_b and kind = 'savings'
           order by is_default desc, created_at
           limit 1),
         'savings', 1000000.00, '[seed] Setoran Motor Baru', v_month + 8
  returning id into v_tx;

  insert into public.goal_contributions (user_id, goal_id, transaction_id, amount, contributed_on)
  values (v_b, v_goal, v_tx, 1000000.00, v_month + 8);

  raise notice 'Seed data inserted for user A (%) and user B (%).', v_a, v_b;
end $$;

-- ============================================================================
-- Quick verification (should show rows for both users, separate counts)
-- ============================================================================
select
  u.email,
  (select count(*) from public.transactions t where t.user_id = u.id) as transactions,
  (select count(*) from public.budgets b where b.user_id = u.id)        as budgets,
  (select count(*) from public.savings_goals g where g.user_id = u.id)  as goals,
  (select coalesce(sum(amount), 0) from public.goal_contributions c where c.user_id = u.id) as contributions
from auth.users u
where u.email in ('user-a@example.com', 'user-b@example.com')
order by u.email;
