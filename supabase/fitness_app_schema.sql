-- =============================================================================
-- FITNESS / CYCLING APP — Supabase schema (public + storage)
-- Chạy toàn bộ file này trên project Supabase mới (SQL Editor).
-- Auth: dùng sẵn auth.users (email, Google OAuth, reset password, OTP…).
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.plan_status as enum ('active', 'completed', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.scheduled_workout_status as enum ('planned', 'skipped', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.workout_session_status as enum ('in_progress', 'paused', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.goal_metric as enum ('distance_km', 'duration_minutes', 'session_count', 'calories');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.goal_timeframe as enum ('week', 'month', 'quarter', 'year', 'all');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.recurrence_kind as enum ('none', 'daily', 'weekly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_category as enum (
    'workout_reminder',
    'schedule',
    'achievement',
    'goal',
    'system'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Drop (thứ tự phụ thuộc) — an toàn khi chạy lại trên DB đang thử nghiệm
-- ---------------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user() cascade;

drop table if exists public.favorite_workout_templates cascade;
drop table if exists public.user_achievements cascade;
drop table if exists public.workout_sessions cascade;
drop table if exists public.scheduled_workouts cascade;
drop table if exists public.goals cascade;
drop table if exists public.training_plans cascade;
drop table if exists public.workout_template_tasks cascade;
drop table if exists public.workout_templates cascade;
drop table if exists public.notifications cascade;
drop table if exists public.app_content cascade;
drop table if exists public.achievements cascade;
drop table if exists public.activity_types cascade;
drop table if exists public.profiles cascade;

-- ---------------------------------------------------------------------------
-- Profiles (mở rộng auth.users — đăng ký / Google / hồ sơ cá nhân)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  full_name text,
  phone_number text,
  avatar_url text,
  notifications_enabled boolean not null default true,
  preferred_language text not null default 'vi',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_username on public.profiles (username) where username is not null;

-- ---------------------------------------------------------------------------
-- Loại hoạt động (đạp xe bền, leo núi, phố, đường dài, chạy, bơi, gym…)
-- ---------------------------------------------------------------------------
create table public.activity_types (
  id uuid primary key default gen_random_uuid(),
  sport text not null check (sport in ('cycling', 'running', 'swimming', 'gym', 'other')),
  slug text not null unique,
  display_name text not null,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_activity_types_sport on public.activity_types (sport);

-- ---------------------------------------------------------------------------
-- Thư viện bài tập (template)
-- ---------------------------------------------------------------------------
create table public.workout_templates (
  id uuid primary key default gen_random_uuid(),
  activity_type_id uuid not null references public.activity_types (id) on delete restrict,
  title text not null,
  description text,
  cover_image_url text,
  target_distance_km numeric(10, 2),
  target_duration_seconds int,
  intensity text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_workout_templates_activity on public.workout_templates (activity_type_id);

create table public.workout_template_tasks (
  id uuid primary key default gen_random_uuid(),
  workout_template_id uuid not null references public.workout_templates (id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index idx_workout_template_tasks_template on public.workout_template_tasks (workout_template_id);

-- ---------------------------------------------------------------------------
-- Kế hoạch luyện tập (plan) do user tạo
-- ---------------------------------------------------------------------------
create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_type_id uuid not null references public.activity_types (id) on delete restrict,
  name text not null,
  description text,
  start_date date not null,
  end_date date,
  goal_distance_km numeric(12, 2),
  goal_duration_seconds int,
  repeat_days smallint[] not null default '{}'
    check (repeat_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  reminder_time time,
  recurrence public.recurrence_kind not null default 'none',
  status public.plan_status not null default 'active',
  -- Onboarding (màn “Tạo kế hoạch” sau đăng ký)
  plan_goal text not null default 'endurance'
    check (plan_goal in ('health', 'weight_loss', 'endurance', 'achievement')),
  fitness_level text not null default 'beginner'
    check (fitness_level in ('beginner', 'intermediate', 'advanced')),
  duration_weeks int not null default 4 check (duration_weeks >= 1 and duration_weeks <= 52),
  sessions_per_week int not null default 3 check (sessions_per_week >= 1 and sessions_per_week <= 7),
  intensity text not null default 'moderate'
    check (intensity in ('light', 'moderate', 'high')),
  summary_total_distance_km numeric(12, 2),
  summary_total_sessions int,
  summary_total_duration_seconds int,
  weekly_distance_preview jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_training_plans_user on public.training_plans (user_id);
create index idx_training_plans_dates on public.training_plans (user_id, start_date, end_date);

-- ---------------------------------------------------------------------------
-- Lịch: buổi tập đã lên lịch (có thể gắn plan + template hoặc nhập tay)
-- ---------------------------------------------------------------------------
create table public.scheduled_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  training_plan_id uuid references public.training_plans (id) on delete set null,
  workout_template_id uuid references public.workout_templates (id) on delete set null,
  activity_type_id uuid not null references public.activity_types (id) on delete restrict,
  scheduled_date date not null,
  start_time time,
  end_time time,
  planned_distance_km numeric(10, 2),
  planned_duration_seconds int,
  intensity text,
  recurrence public.recurrence_kind not null default 'none',
  recurrence_until date,
  status public.scheduled_workout_status not null default 'planned',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_scheduled_workouts_user_date on public.scheduled_workouts (user_id, scheduled_date);

-- ---------------------------------------------------------------------------
-- Phiên tập thực tế (GPS, tạm dừng, mood sau buổi…)
-- ---------------------------------------------------------------------------
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scheduled_workout_id uuid references public.scheduled_workouts (id) on delete set null,
  workout_template_id uuid references public.workout_templates (id) on delete set null,
  activity_type_id uuid not null references public.activity_types (id) on delete restrict,
  status public.workout_session_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  paused_accumulated_seconds int not null default 0,
  distance_km numeric(12, 3),
  duration_seconds int,
  calories_burned int,
  avg_speed_kmh numeric(10, 2),
  max_speed_kmh numeric(10, 2),
  route_geojson jsonb,
  mood_rating smallint check (mood_rating is null or (mood_rating >= 1 and mood_rating <= 5)),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_workout_sessions_user_started on public.workout_sessions (user_id, started_at desc);
create index idx_workout_sessions_activity on public.workout_sessions (user_id, activity_type_id);

-- ---------------------------------------------------------------------------
-- Mục tiêu (định mức tuần/tháng — thống kê)
-- ---------------------------------------------------------------------------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  metric public.goal_metric not null,
  timeframe public.goal_timeframe not null,
  target_value numeric(14, 4) not null,
  period_start date not null,
  period_end date,
  activity_type_id uuid references public.activity_types (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_goals_user_period on public.goals (user_id, period_start, period_end);

-- ---------------------------------------------------------------------------
-- Thành tích
-- ---------------------------------------------------------------------------
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  icon_url text,
  criteria jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index idx_user_achievements_user on public.user_achievements (user_id);

-- ---------------------------------------------------------------------------
-- Thông báo in-app
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category public.notification_category not null default 'system',
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_unread on public.notifications (user_id, created_at desc)
  where read_at is null;

-- ---------------------------------------------------------------------------
-- Nội dung tĩnh (Giới thiệu, Điều khoản, Bảo mật) — tùy app có CMS hay không
-- ---------------------------------------------------------------------------
create table public.app_content (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content text not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Yêu thích — bài tập trong thư viện
-- ---------------------------------------------------------------------------
create table public.favorite_workout_templates (
  user_id uuid not null references public.profiles (id) on delete cascade,
  workout_template_id uuid not null references public.workout_templates (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, workout_template_id)
);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Apply updated_at triggers
do $t$
declare r record;
begin
  for r in
    select unnest(array[
      'profiles',
      'activity_types',
      'workout_templates',
      'training_plans',
      'scheduled_workouts',
      'workout_sessions',
      'goals'
    ]) as tbl
  loop
    execute format('
      drop trigger if exists trg_%I_updated_at on public.%I;
      create trigger trg_%I_updated_at
      before update on public.%I
      for each row execute procedure public.set_updated_at();
    ', r.tbl, r.tbl, r.tbl, r.tbl);
  end loop;
end $t$;

-- ---------------------------------------------------------------------------
-- Auth: tạo profile khi đăng ký
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full text;
  v_user text;
begin
  v_full := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    null
  );
  v_user := coalesce(
    new.raw_user_meta_data->>'username',
    case when new.email is not null then split_part(new.email, '@', 1) else null end,
    'user'
  );

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    v_user,
    v_full,
    coalesce(new.raw_user_meta_data->>'avatar_url', null)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.activity_types enable row level security;
alter table public.workout_templates enable row level security;
alter table public.workout_template_tasks enable row level security;
alter table public.training_plans enable row level security;
alter table public.scheduled_workouts enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.goals enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.notifications enable row level security;
alter table public.app_content enable row level security;
alter table public.favorite_workout_templates enable row level security;

-- Profiles: chỉ chủ sở hữu
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Catalog: đọc cho user đã đăng nhập
create policy "activity_types_select_authenticated"
  on public.activity_types for select
  to authenticated
  using (true);

create policy "workout_templates_select_authenticated"
  on public.workout_templates for select
  to authenticated
  using (is_published = true);

create policy "workout_template_tasks_select_authenticated"
  on public.workout_template_tasks for select
  to authenticated
  using (
    exists (
      select 1 from public.workout_templates wt
      where wt.id = workout_template_tasks.workout_template_id
        and wt.is_published = true
    )
  );

-- Achievements definitions: đọc công khai cho user đăng nhập
create policy "achievements_select_authenticated"
  on public.achievements for select
  to authenticated
  using (true);

-- App content: đọc cho user đăng nhập
create policy "app_content_select_authenticated"
  on public.app_content for select
  to authenticated
  using (true);

-- User-owned tables
create policy "training_plans_all_own"
  on public.training_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "scheduled_workouts_all_own"
  on public.scheduled_workouts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "workout_sessions_all_own"
  on public.workout_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "goals_all_own"
  on public.goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user_achievements_select_own"
  on public.user_achievements for select
  using (auth.uid() = user_id);

create policy "user_achievements_insert_own"
  on public.user_achievements for insert
  with check (auth.uid() = user_id);

-- Notifications: server có thể insert qua service role; client chỉ đọc/cập nhật của mình
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = user_id);

create policy "notifications_insert_own"
  on public.notifications for insert
  with check (auth.uid() = user_id);

-- Favorites
create policy "favorites_all_own"
  on public.favorite_workout_templates for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Storage: bucket avatars (ảnh hồ sơ)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Xóa policy cũ nếu chạy lại (tên cố định)
drop policy if exists "Avatars public read" on storage.objects;
drop policy if exists "Avatars upload own folder" on storage.objects;
drop policy if exists "Avatars update own folder" on storage.objects;
drop policy if exists "Avatars delete own folder" on storage.objects;

create policy "Avatars public read"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Avatars upload own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Avatars update own folder"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Avatars delete own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- Seed: activity_types (đúng mockup phân loại đạp xe)
-- ---------------------------------------------------------------------------
insert into public.activity_types (sport, slug, display_name, description, sort_order) values
  ('cycling', 'cycling_endurance', 'Đạp xe bền', null, 1),
  ('cycling', 'cycling_mountain', 'Đạp xe leo núi', null, 2),
  ('cycling', 'cycling_city', 'Đạp xe phố', null, 3),
  ('cycling', 'cycling_long', 'Đường dài', null, 4),
  ('running', 'running_default', 'Chạy bộ', null, 10),
  ('swimming', 'swimming_default', 'Bơi lội', null, 20),
  ('gym', 'gym_default', 'Gym', null, 30),
  ('other', 'other', 'Khác', null, 99)
on conflict (slug) do nothing;

-- (Tuỳ chọn) seed achievements mẫu — bật nếu cần
-- insert into public.achievements (slug, title, description, sort_order) values
--   ('first_ride', 'Buổi đầu tiên', 'Hoàn thành buổi đạp đầu tiên', 1);
