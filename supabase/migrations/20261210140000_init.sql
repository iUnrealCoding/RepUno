-- UnoRep server schema. Apply with the Supabase CLI. The iPhone log stays in SQLite
-- and is copied here as user_snapshots when the athlete is signed in.

create extension if not exists citext;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext unique not null,
  display_name text not null default 'Athlete',
  role text not null default 'user' check (role in ('user', 'trainer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_trainer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('trainer', 'admin'));
$$;

create or replace function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create table public.user_snapshots (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.foods (
  id text primary key,
  name text not null,
  brand text,
  kcal numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  source text not null default 'custom'
);

create table public.food_entries (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  date text not null,
  meal_name text,
  name text not null,
  grams numeric,
  kcal numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  updated_at timestamptz not null default now()
);

create table public.exercises (
  id text primary key,
  name text not null,
  muscle text,
  equipment text,
  owner_id uuid references public.profiles (id) on delete cascade
);

create table public.routines (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.routine_exercises (
  routine_id text not null references public.routines (id) on delete cascade,
  exercise_id text not null,
  sort_order integer not null,
  primary key (routine_id, sort_order)
);

create table public.workouts (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text,
  started_at timestamptz not null,
  finished_at timestamptz
);

create table public.workout_sets (
  id text primary key,
  workout_id text not null references public.workouts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id text not null,
  set_index integer not null,
  weight_kg numeric,
  reps integer,
  rpe numeric,
  warmup boolean not null default false
);

create table public.body_metrics (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  date text not null,
  kg numeric not null
);

create table public.body_measurements (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  date text not null,
  waist_cm numeric,
  chest_cm numeric,
  arm_cm numeric
);

create table public.progress_photos (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now()
);

create table public.recovery_checkins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date text not null,
  sleep_hours numeric,
  sleep_quality integer,
  stress integer,
  energy integer,
  soreness jsonb not null default '{}',
  primary key (user_id, date)
);

create table public.scores (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date text not null,
  total integer not null,
  detail jsonb not null default '{}',
  primary key (user_id, date)
);

create table public.achievements (
  id text primary key,
  name text not null
);

create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (post_id, user_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  primary key (follower_id, followee_id)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  starts_on date,
  ends_on date
);

create table public.challenge_members (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (challenge_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null,
  target_id text not null,
  reason text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id),
  report_id uuid references public.reports (id),
  action text not null,
  created_at timestamptz not null default now()
);

create table public.academy_articles (
  id text primary key,
  category text not null,
  title text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

create table public.trainer_clients (
  trainer_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'active',
  primary key (trainer_id, client_id)
);

create table public.assigned_programs (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.trainer_messages (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.subscription_tiers (
  id text primary key,
  name text not null,
  rank integer not null
);

insert into public.subscription_tiers (id, name, rank) values
  ('free', 'Free', 0),
  ('plus', 'Plus', 1),
  ('pro', 'Pro', 2);

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tier text not null default 'free' references public.subscription_tiers (id),
  status text not null default 'active',
  updated_at timestamptz not null default now()
);

create table public.entitlements (
  tier text not null references public.subscription_tiers (id),
  feature text not null,
  primary key (tier, feature)
);

insert into public.entitlements (tier, feature) values
  ('free', 'log'),
  ('plus', 'log'),
  ('plus', 'analytics'),
  ('pro', 'log'),
  ('pro', 'analytics'),
  ('pro', 'coach');

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.ai_settings (
  id integer primary key default 1 check (id = 1),
  provider text not null default 'gemini' check (provider in ('gemini', 'openai', 'anthropic', 'compat')),
  model text not null default 'gemini-2.5-flash',
  compat_base_url text,
  updated_at timestamptz not null default now()
);

insert into public.ai_settings (id, provider, model) values (1, 'gemini', 'gemini-2.5-flash');

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text,
  created_at timestamptz not null default now()
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'display_name', 'Athlete')
  );
  insert into public.subscriptions (user_id, tier) values (new.id, 'free');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.audit_ai_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log (actor_id, action, target, detail)
  values (auth.uid(), 'ai_settings.update', 'ai_settings', jsonb_build_object('provider', new.provider, 'model', new.model));
  return new;
end;
$$;

create trigger ai_settings_audit
  after update on public.ai_settings
  for each row execute function public.audit_ai_settings();

create view public.leaderboard with (security_invoker = true) as
select p.id as user_id, p.username::text as username, count(w.id) as workouts
from public.profiles p
left join public.workouts w on w.user_id = p.id and w.finished_at is not null
group by p.id, p.username;

alter table public.profiles enable row level security;
alter table public.user_snapshots enable row level security;
alter table public.foods enable row level security;
alter table public.food_entries enable row level security;
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_sets enable row level security;
alter table public.body_metrics enable row level security;
alter table public.body_measurements enable row level security;
alter table public.progress_photos enable row level security;
alter table public.recovery_checkins enable row level security;
alter table public.scores enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.follows enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.academy_articles enable row level security;
alter table public.trainer_clients enable row level security;
alter table public.assigned_programs enable row level security;
alter table public.trainer_messages enable row level security;
alter table public.subscription_tiers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.entitlements enable row level security;
alter table public.audit_log enable row level security;
alter table public.ai_settings enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = public.current_role_name());
create policy profiles_admin on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy own_snapshot on public.user_snapshots for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy foods_read on public.foods for select to authenticated using (true);
create policy foods_write on public.foods for insert to authenticated with check (true);

create policy own_food on public.food_entries for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy exercises_read on public.exercises for select to authenticated using (owner_id is null or owner_id = auth.uid() or public.is_admin());
create policy exercises_write on public.exercises for insert to authenticated with check (owner_id = auth.uid() or owner_id is null);
create policy own_routines on public.routines for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy routine_exercises_all on public.routine_exercises for all to authenticated
  using (exists (select 1 from public.routines r where r.id = routine_id and (r.user_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid()));
create policy own_workouts on public.workouts for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy own_sets on public.workout_sets for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy own_weight on public.body_metrics for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy own_measure on public.body_measurements for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy own_photos on public.progress_photos for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy own_checkins on public.recovery_checkins for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy own_scores on public.scores for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy achievements_read on public.achievements for select to authenticated using (true);
create policy own_badges on public.user_achievements for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());

create policy posts_read on public.posts for select to authenticated using (hidden = false or author_id = auth.uid() or public.is_admin());
create policy posts_write on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy posts_update on public.posts for update to authenticated using (author_id = auth.uid() or public.is_admin());
create policy comments_read on public.comments for select to authenticated using (true);
create policy comments_write on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy likes_all on public.likes for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy follows_all on public.follows for all to authenticated using (follower_id = auth.uid() or public.is_admin()) with check (follower_id = auth.uid());
create policy challenges_read on public.challenges for select to authenticated using (true);
create policy challenges_write on public.challenges for insert to authenticated with check (created_by = auth.uid());
create policy challenge_members_all on public.challenge_members for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy reports_read on public.reports for select to authenticated using (reporter_id = auth.uid() or public.is_admin());
create policy moderation_admin on public.moderation_actions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy academy_read on public.academy_articles for select to authenticated using (true);
create policy academy_admin on public.academy_articles for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy trainer_clients_read on public.trainer_clients for select to authenticated
  using (trainer_id = auth.uid() or client_id = auth.uid() or public.is_admin());
create policy trainer_clients_write on public.trainer_clients for insert to authenticated
  with check (trainer_id = auth.uid() and public.is_trainer());
create policy assigned_read on public.assigned_programs for select to authenticated
  using (trainer_id = auth.uid() or client_id = auth.uid() or public.is_admin());
create policy assigned_write on public.assigned_programs for insert to authenticated
  with check (trainer_id = auth.uid() and public.is_trainer());
create policy messages_read on public.trainer_messages for select to authenticated
  using (trainer_id = auth.uid() or client_id = auth.uid() or public.is_admin());
create policy messages_write on public.trainer_messages for insert to authenticated
  with check (sender_id = auth.uid() and (trainer_id = auth.uid() or client_id = auth.uid()));

create policy tiers_read on public.subscription_tiers for select to authenticated using (true);
create policy entitlements_read on public.entitlements for select to authenticated using (true);
create policy subscriptions_read on public.subscriptions for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy subscriptions_admin on public.subscriptions for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_admin on public.audit_log for select to authenticated using (public.is_admin());
create policy ai_settings_admin on public.ai_settings for select to authenticated using (public.is_admin());
create policy ai_settings_update on public.ai_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy ai_conversations_own on public.ai_conversations for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy ai_messages_own on public.ai_messages for select to authenticated
  using (exists (select 1 from public.ai_conversations c where c.id = conversation_id and (c.user_id = auth.uid() or public.is_admin())));

grant select on public.leaderboard to authenticated;

insert into storage.buckets (id, name, public) values ('progress-photos', 'progress-photos', false)
on conflict (id) do nothing;

create policy photo_objects on storage.objects for all to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);
