-- ============================================================================
-- Money Tracker - per-user request rate limits (2026-11-06)
--
-- Fixed-window counters for expensive or sensitive endpoints. Counters are
-- keyed by auth.uid() and reached only through the security-definer function,
-- so users can never read or reset another user's bucket.
--
-- Idempotent: safe to run more than once. Apply after 0001-0009.
-- ============================================================================

create table if not exists public.rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (char_length(action) between 1 and 64),
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0),
  primary key (user_id, action, window_start)
);

create index if not exists rate_limits_window_start_idx
  on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;

-- Intentionally no policies: only the security-definer function below touches
-- this table. Direct selects/writes from the app return no rows.

create or replace function public.consume_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_window_start timestamptz;
  v_count integer;
begin
  if v_user is null then
    return false;
  end if;

  if p_limit <= 0 or p_window_seconds < 1 then
    return false;
  end if;

  -- Fixed window aligned to the epoch, for example 10:00-10:59:59.
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.rate_limits (user_id, action, window_start, count)
  values (v_user, p_action, v_window_start, 1)
  on conflict (user_id, action, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

-- Old windows are only useful for debugging; drop them after two days.
-- Scheduled automatically when pg_cron is enabled (Dashboard -> Integrations
-- -> Cron); otherwise this block is a no-op.
do $cleanup$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'cleanup-rate-limits',
      '15 3 * * *',
      $job$ delete from public.rate_limits where window_start < now() - interval '2 days' $job$
    );
  end if;
end;
$cleanup$;
