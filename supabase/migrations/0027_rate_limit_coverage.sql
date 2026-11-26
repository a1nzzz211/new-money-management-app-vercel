-- ============================================================================
-- Ainzz's Planner - rate-limit coverage buckets (2026-11-26)
--
-- Adds consume_rate_limit_v2 with the full action allow-list. The old
-- consume_rate_limit stays in place for rollback and for clients deployed
-- before this migration. A missing v2 function makes the app helper fail open,
-- so a code deploy that lands before this migration cannot block writes.
--
-- Idempotent: safe to run more than once. Apply after 0026.
-- ============================================================================

create or replace function public.consume_rate_limit_v2(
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

  if p_action is null or p_action not in (
    'export', 'avatar-upload', 'prune-challenge', 'prune-data',
    'finance-write', 'finance-read', 'profile-write', 'feature-event',
    'feature-vote', 'notification-write', 'income-post', 'savings-settle'
  ) then
    return false;
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / v_window) * v_window
  );

  insert into public.rate_limits (user_id, action, window_start, count)
  values (v_user, p_action, v_window_start, 1)
  on conflict (user_id, action, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  delete from public.rate_limits where window_start < now() - interval '2 days';

  return v_count <= v_limit;
end;
$$;

revoke all on function public.consume_rate_limit_v2(text, integer, integer) from public;
revoke all on function public.consume_rate_limit_v2(text, integer, integer) from anon;
grant execute on function public.consume_rate_limit_v2(text, integer, integer) to authenticated;
