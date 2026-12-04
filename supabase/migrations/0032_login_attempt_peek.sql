-- ============================================================================
-- Ainzz's Planner - login limiter peek (2026-12-04)
--
-- The limiter used to run before the password check, so successful sign-ins
-- spent a slot. Moving it after the check fixed that, but then failed attempts
-- past the limit still reached Supabase Auth and a correct password still
-- logged in. The action now peeks before the password check and consumes only
-- on failure, so consume_login_attempt gains a read-only mode:
--   * p_consume = false reads the current bucket and inserts nothing,
--   * p_consume = true (the default) keeps the original count-and-check.
--
-- p_ip is validated as inet. A null, empty, or unparseable value lands in the
-- fixed 0.0.0.0 sentinel bucket instead of skipping the limiter. IPv4 values
-- hash the same as before (md5 of the trimmed text), so live buckets carry
-- over. Limits and the 15-minute window are unchanged.
--
-- The old one-argument signature is dropped first: adding a defaulted argument
-- would otherwise create an overload and make one-argument calls ambiguous.
--
-- Idempotent: safe to run more than once. Apply after 0031, then reload the
-- app so auth calls send p_consume.
-- ============================================================================

drop function if exists public.consume_login_attempt(text);

create or replace function public.consume_login_attempt(
  p_ip text,
  p_consume boolean default true
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit constant integer := 10;
  v_window constant integer := 900;
  v_sentinel constant text := '0.0.0.0';
  v_ip inet;
  v_hash text;
  v_window_start timestamptz;
  v_count integer;
  v_allowed boolean;
begin
  -- Invalid or missing input shares one bucket rather than bypassing the limit.
  begin
    v_ip := coalesce(nullif(trim(p_ip), ''), v_sentinel)::inet;
  exception when invalid_text_representation then
    v_ip := v_sentinel::inet;
  end;

  v_hash := md5(host(v_ip));
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / v_window) * v_window
  );

  if coalesce(p_consume, true) then
    insert into public.login_attempts (ip_hash, window_start, count)
    values (v_hash, v_window_start, 1)
    on conflict (ip_hash, window_start)
    do update set count = public.login_attempts.count + 1
    returning count into v_count;

    -- Guaranteed retention, independent of pg_cron.
    delete from public.login_attempts where window_start < now() - interval '1 day';

    -- v_count includes this attempt: 10 allowed, 11 blocked.
    v_allowed := v_count <= v_limit;
  else
    select count into v_count
    from public.login_attempts
    where ip_hash = v_hash and window_start = v_window_start;

    -- No increment here, so a bucket already at the limit has no room left.
    v_allowed := coalesce(v_count, 0) < v_limit;
  end if;

  return v_allowed;
end;
$$;

revoke all on function public.consume_login_attempt(text, boolean) from public;
grant execute on function public.consume_login_attempt(text, boolean)
  to anon, authenticated;
