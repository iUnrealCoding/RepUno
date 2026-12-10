-- Follow-up after 20261210140000_init.sql. Safe to apply on the live project.

alter table public.ai_settings alter column model set default 'gemini-3.5-flash-lite';
update public.ai_settings
set model = 'gemini-3.5-flash-lite', updated_at = now()
where model = 'gemini-2.5-flash';

create schema if not exists extensions;

do $$
begin
  if exists (
    select 1
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'citext' and n.nspname = 'public'
  ) then
    alter extension citext set schema extensions;
  elsif not exists (select 1 from pg_extension where extname = 'citext') then
    create extension citext with schema extensions;
  end if;
end $$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.audit_ai_settings() from public, anon, authenticated;
grant execute on function public.handle_new_user() to supabase_auth_admin;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_trainer() from public, anon;
revoke all on function public.current_role_name() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_trainer() to authenticated;
grant execute on function public.current_role_name() to authenticated;

create table public.rate_limits (
  bucket text primary key,
  hits integer not null,
  window_start timestamptz not null
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.consume_rate_limit(bucket text, max_hits integer, window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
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

create table public.exercise_media (
  exercise_id text primary key,
  media_url text,
  updated_at timestamptz not null default now()
);

alter table public.exercise_media enable row level security;
create policy exercise_media_read on public.exercise_media for select to anon, authenticated using (true);
create policy exercise_media_write on public.exercise_media for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create index if not exists food_entries_user_date on public.food_entries (user_id, date);
create index if not exists workouts_user_started on public.workouts (user_id, started_at desc);
create index if not exists posts_created on public.posts (created_at desc);
create index if not exists workout_sets_user on public.workout_sets (user_id, exercise_id);
