-- ============================================================================
-- Ainzz's Planner - login rate limit (2026-11-26)
--
-- IP-scoped limiter for the unauthenticated password sign-in action.
-- Idempotent. Apply after 0022.
-- ============================================================================

create table if not exists public.login_attempts (
  ip_hash text not null,
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0),
  primary key (ip_hash, window_start)
);

alter table public.login_attempts enable row level security;
-- No policies: only the security-definer function below touches this table.

create or replace function public.consume_login_attempt(p_ip text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit constant integer := 10;
  v_window constant integer := 900;
  v_hash text;
  v_window_start timestamptz;
  v_count integer;
begin
  if p_ip is null or length(trim(p_ip)) = 0 then
    return false;
  end if;

  v_hash := md5(trim(p_ip));
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / v_window) * v_window
  );

  insert into public.login_attempts (ip_hash, window_start, count)
  values (v_hash, v_window_start, 1)
  on conflict (ip_hash, window_start)
  do update set count = public.login_attempts.count + 1
  returning count into v_count;

  -- Guaranteed retention, independent of pg_cron.
  delete from public.login_attempts where window_start < now() - interval '1 day';

  return v_count <= v_limit;
end;
$$;

revoke all on function public.consume_login_attempt(text) from public;
grant execute on function public.consume_login_attempt(text) to anon, authenticated;
