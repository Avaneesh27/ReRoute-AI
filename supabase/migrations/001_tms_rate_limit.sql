-- Shared rate limiter across Vercel instances. One row per TMS API key.
create table if not exists public.tms_rate_windows (
  api_key_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 0
);

create or replace function public.consume_tms_rate_limit(p_api_key_hash text)
returns table(allowed boolean, retry_after_seconds integer, remaining integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_start timestamptz;
  v_count integer;
begin
  insert into tms_rate_windows(api_key_hash, window_started_at, request_count)
  values (p_api_key_hash, v_now, 1)
  on conflict (api_key_hash) do update
    set window_started_at = case
          when tms_rate_windows.window_started_at <= v_now - interval '60 seconds' then v_now
          else tms_rate_windows.window_started_at end,
        request_count = case
          when tms_rate_windows.window_started_at <= v_now - interval '60 seconds' then 1
          else tms_rate_windows.request_count + 1 end
  returning tms_rate_windows.window_started_at, tms_rate_windows.request_count
  into v_start, v_count;

  if v_count <= 30 then
    return query select true, 0, greatest(0, 30 - v_count);
  else
    return query select false,
      greatest(1, ceil(extract(epoch from (v_start + interval '60 seconds' - v_now)))::integer),
      0;
  end if;
end;
$$;

revoke all on function public.consume_tms_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_tms_rate_limit(text) to service_role;
