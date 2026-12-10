-- The parameter and the rate_limits.bucket column share a name. Without this
-- directive Postgres rejects the function as ambiguous, and the coach treats
-- that error as a rate limit. Matches the live hotfix.

create or replace function public.consume_rate_limit(bucket text, max_hits integer, window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  current_hits integer;
begin
  insert into public.rate_limits as current_limit (bucket, hits, window_start)
  values (bucket, 1, now())
  on conflict (bucket) do update
    set hits = case
          when current_limit.window_start < now() - make_interval(secs => window_seconds) then 1
          else current_limit.hits + 1
        end,
        window_start = case
          when current_limit.window_start < now() - make_interval(secs => window_seconds) then now()
          else current_limit.window_start
        end
  returning hits into current_hits;
  return current_hits <= max_hits;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
