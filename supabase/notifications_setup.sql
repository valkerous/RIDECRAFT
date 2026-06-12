-- Thông báo tự động: cài đặt mặc định khi tạo profile + RLS (chạy trên Supabase SQL Editor nếu chưa có)

-- Bảng notifications / notification_settings phải tồn tại (xem fitness_app_schema.sql hoặc migration app)

alter table public.notification_settings
  drop constraint if exists notification_settings_user_id_key;

alter table public.notification_settings
  add constraint notification_settings_user_id_key unique (user_id);

create or replace function public.ensure_notification_settings_for_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notification_settings (
    user_id,
    breakfast_enabled,
    lunch_enabled,
    dinner_enabled,
    water_enabled,
    exercise_enabled,
    exercise_time,
    sleep_enabled,
    goal_notifications_enabled
  )
  values (
    new.id,
    false,
    false,
    false,
    false,
    true,
    '07:00',
    false,
    true
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_profiles_notification_settings on public.profiles;
create trigger trg_profiles_notification_settings
  after insert on public.profiles
  for each row
  execute procedure public.ensure_notification_settings_for_profile();

-- Realtime (Dashboard → Database → Replication): bật INSERT cho bảng notifications

comment on table public.notifications is
  'Thông báo in-app; app client scheduler insert theo giờ tập + mục tiêu.';
