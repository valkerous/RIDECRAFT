-- Chạy trên Supabase đã có bảng training_plans (bản schema cũ thiếu cột onboarding).
-- Bản cài mới chỉ cần fitness_app_schema.sql đầy đủ.

alter table public.training_plans
  add column if not exists plan_goal text default 'endurance',
  add column if not exists fitness_level text default 'beginner',
  add column if not exists duration_weeks int default 4,
  add column if not exists sessions_per_week int default 3,
  add column if not exists intensity text default 'moderate',
  add column if not exists summary_total_distance_km numeric(12, 2),
  add column if not exists summary_total_sessions int,
  add column if not exists summary_total_duration_seconds int,
  add column if not exists weekly_distance_preview jsonb default '[]'::jsonb;

update public.training_plans set plan_goal = 'endurance' where plan_goal is null;
update public.training_plans set fitness_level = 'beginner' where fitness_level is null;
update public.training_plans set duration_weeks = 4 where duration_weeks is null;
update public.training_plans set sessions_per_week = 3 where sessions_per_week is null;
update public.training_plans set intensity = 'moderate' where intensity is null;
update public.training_plans set weekly_distance_preview = '[]'::jsonb where weekly_distance_preview is null;

alter table public.training_plans alter column plan_goal set not null;
alter table public.training_plans alter column fitness_level set not null;
alter table public.training_plans alter column duration_weeks set not null;
alter table public.training_plans alter column sessions_per_week set not null;
alter table public.training_plans alter column intensity set not null;
alter table public.training_plans alter column weekly_distance_preview set not null;

do $$ begin
  alter table public.training_plans add constraint training_plans_plan_goal_check
    check (plan_goal in ('health', 'weight_loss', 'endurance', 'achievement'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.training_plans add constraint training_plans_fitness_level_check
    check (fitness_level in ('beginner', 'intermediate', 'advanced'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.training_plans add constraint training_plans_duration_weeks_check
    check (duration_weeks >= 1 and duration_weeks <= 52);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.training_plans add constraint training_plans_sessions_per_week_check
    check (sessions_per_week >= 1 and sessions_per_week <= 7);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.training_plans add constraint training_plans_intensity_check
    check (intensity in ('light', 'moderate', 'high'));
exception when duplicate_object then null; end $$;
