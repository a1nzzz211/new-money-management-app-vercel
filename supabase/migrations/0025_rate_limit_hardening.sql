-- ============================================================================
-- Money Tracker - harden the rate-limit RPC (2026-11-26)
--
-- Closes SEC-06 and SEC-09. consume_rate_limit is security definer and
-- callable directly over PostgREST, so the caller previously chose the
-- action name, the limit, and the window. This version:
--   * only accepts the actions the app actually uses (allow-list),
--   * clamps p_limit to 1..1000 and p_window_seconds to >= 60,
--   * deletes stale windows on every call, so retention no longer depends
--     on pg_cron being enabled.
--
-- Same signature, still security definer with a pinned search_path.
-- Idempotent: safe to run more than once. Apply after 0024.
-- ============================================================================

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
  v_limit integer := least(greatest(coalesce(p_limit, 0), 1), 1000);
  v_window integer := greatest(coalesce(p_window_seconds, 0), 60);
  v_window_start timestamptz;
  v_count integer;
begin
  if v_user is null then
    return false;
  end if;

  -- Every action must be listed here. Add to this list when a new caller lands.
  if p_action is null or p_action not in (
    'export',
    'avatar-upload',
    'prune-challenge',
    'prune-data'
  ) then
    return false;
  end if;

  -- Fixed window aligned to the epoch, for example 10:00-10:59:59.
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / v_window) * v_window
  );

  insert into public.rate_limits (user_id, action, window_start, count)
  values (v_user, p_action, v_window_start, 1)
  on conflict (user_id, action, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  -- Old windows are only useful for debugging; drop them after two days.
  -- Guaranteed path: runs on every call, independent of pg_cron.
  delete from public.rate_limits where window_start < now() - interval '2 days';

  return v_count <= v_limit;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

-- Scheduled cleanup stays as a backstop when pg_cron is enabled
-- (Dashboard -> Integrations -> Cron); otherwise this block is a no-op.
do $cleanup$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'cleanup-rate-limits') then
      perform cron.schedule(
        'cleanup-rate-limits',
        '15 3 * * *',
        $job$ delete from public.rate_limits where window_start < now() - interval '2 days' $job$
      );
    end if;
  end if;
end;
$cleanup$;
