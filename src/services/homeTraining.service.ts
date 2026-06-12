import { supabase } from '@/lib/supabase'
import { localDateISO, startOfWeekMonday } from '@/utils/trainingDates'

export type HomeTrainingPlanRow = {
  id: string
  name: string
  plan_goal: string
  fitness_level: string
  intensity: string
  duration_weeks: number
  sessions_per_week: number
  summary_total_distance_km: number | null
  summary_total_sessions: number | null
  summary_total_duration_seconds: number | null
  weekly_distance_preview: number[] | null
  repeat_days: number[] | null
  start_date: string
}

export async function fetchActiveTrainingPlan(userId: string) {
  const { data, error } = await (supabase as any)
    .from('training_plans')
    .select(
      'id,name,plan_goal,fitness_level,intensity,duration_weeks,sessions_per_week,summary_total_distance_km,summary_total_sessions,summary_total_duration_seconds,weekly_distance_preview,repeat_days,start_date'
    )
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return { plan: data as HomeTrainingPlanRow | null, error }
}

export async function fetchThisWeekDistanceKm(userId: string): Promise<number> {
  const monday = startOfWeekMonday(new Date())
  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .select('distance_km')
    .eq('user_id', userId)
    .gte('started_at', monday.toISOString())

  if (error || !data?.length) return 0
  return data.reduce(
    (acc: number, row: { distance_km: number | string | null }) =>
      acc + Number(row.distance_km ?? 0),
    0
  )
}

/** Trạng thái badge trên thẻ buổi tập nổi bật (theo lịch hôm nay + phiên tập). */
export type FeaturedWorkoutBadgeStatus = 'ready' | 'missed' | 'completed'

async function hasCompletedWorkoutSessionToday(
  userId: string,
  dayISO: string
): Promise<boolean> {
  const [y, mo, da] = dayISO.split('-').map(Number)
  const start = new Date(y, mo - 1, da, 0, 0, 0, 0)
  const end = new Date(y, mo - 1, da, 23, 59, 59, 999)
  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .gte('started_at', start.toISOString())
    .lte('started_at', end.toISOString())
    .limit(1)
    .maybeSingle()

  if (error) return false
  return !!data
}

/**
 * - Có `scheduled_workouts` cho plan + hôm nay: skipped/cancelled → missed;
 *   planned + đã có `workout_sessions` completed gắn id đó → completed; còn lại → ready.
 * - Chưa có lịch: nếu user đã có buổi completed trong ngày → completed (fallback); không → ready.
 */
export async function fetchFeaturedWorkoutBadgeStatus(
  userId: string,
  trainingPlanId: string
): Promise<FeaturedWorkoutBadgeStatus> {
  const today = localDateISO(new Date())

  const { data: scheduled, error: schedErr } = await (supabase as any)
    .from('scheduled_workouts')
    .select('id,status')
    .eq('user_id', userId)
    .eq('training_plan_id', trainingPlanId)
    .eq('scheduled_date', today)
    .maybeSingle()

  if (schedErr) {
    return (await hasCompletedWorkoutSessionToday(userId, today)) ? 'completed' : 'ready'
  }

  if (!scheduled) {
    return (await hasCompletedWorkoutSessionToday(userId, today)) ? 'completed' : 'ready'
  }

  const st = scheduled.status as string
  if (st === 'skipped' || st === 'cancelled') {
    return 'missed'
  }

  const { data: done } = await (supabase as any)
    .from('workout_sessions')
    .select('id')
    .eq('scheduled_workout_id', scheduled.id)
    .eq('status', 'completed')
    .limit(1)
    .maybeSingle()

  if (done) return 'completed'
  return 'ready'
}

/** Buổi lên lịch hiển thị trên card home (ưu tiên hôm nay → sắp tới trong tuần → buổi cuối tuần). */
export type WeekCardScheduledRow = {
  id: string
  scheduled_date: string
  planned_distance_km: number | null
  planned_duration_seconds: number | null
  intensity: string | null
  notes: string | null
}

export async function fetchCurrentWeekHighlightScheduledWorkout(
  userId: string,
  planId: string
): Promise<WeekCardScheduledRow | null> {
  const monday = startOfWeekMonday(new Date())
  const sun = new Date(monday)
  sun.setDate(sun.getDate() + 6)
  const from = localDateISO(monday)
  const to = localDateISO(sun)

  const { data, error } = await (supabase as any)
    .from('scheduled_workouts')
    .select(
      'id, scheduled_date, planned_distance_km, planned_duration_seconds, intensity, notes'
    )
    .eq('user_id', userId)
    .eq('training_plan_id', planId)
    .gte('scheduled_date', from)
    .lte('scheduled_date', to)
    .order('scheduled_date', { ascending: true })

  if (error || !data?.length) return null

  const today = localDateISO(new Date())
  const todayRow = data.find((r: WeekCardScheduledRow) => r.scheduled_date === today)
  if (todayRow) return todayRow
  const next = data.find((r: WeekCardScheduledRow) => r.scheduled_date > today)
  if (next) return next
  return data[data.length - 1] as WeekCardScheduledRow
}

export async function fetchScheduledWorkoutById(id: string, userId: string) {
  const { data, error } = await (supabase as any)
    .from('scheduled_workouts')
    .select(
      'id, scheduled_date, planned_distance_km, planned_duration_seconds, intensity, notes, training_plan_id, status, activity_type_id'
    )
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle()

  return {
    row: data as WeekCardScheduledRow & {
      training_plan_id?: string
      status?: string
      activity_type_id?: string
    } | null,
    error,
  }
}

export async function rescheduleScheduledWorkout(
  id: string,
  userId: string,
  scheduledDate: string
) {
  const { error } = await (supabase as any)
    .from('scheduled_workouts')
    .update({
      scheduled_date: scheduledDate,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', userId)

  return { error }
}

export async function updateScheduledWorkout(
  id: string,
  userId: string,
  patch: {
    planned_distance_km: number
    planned_duration_seconds: number
    intensity: string
    notes: string
  }
) {
  const { error } = await (supabase as any)
    .from('scheduled_workouts')
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', userId)

  return { error }
}

export async function deleteScheduledWorkout(id: string, userId: string) {
  const { error } = await (supabase as any)
    .from('scheduled_workouts')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  return { error }
}

export async function createScheduledWorkout(payload: {
  user_id: string
  training_plan_id: string
  activity_type_id: string
  scheduled_date: string
  planned_distance_km: number
  planned_duration_seconds: number
  intensity: string
  notes: string
}) {
  const { data, error } = await (supabase as any)
    .from('scheduled_workouts')
    .insert([
      {
        ...payload,
        status: 'planned',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  return { data, error }
}

export async function fetchActivityTypesBySlugs(slugs: string[]) {
  const { data, error } = await (supabase as any)
    .from('activity_types')
    .select('id, slug')
    .in('slug', slugs)

  return { data: data as { id: string; slug: string }[] | null, error }
}

export type ScheduledWorkoutRow = WeekCardScheduledRow & { status: string }

/** Buổi lên lịch trong khoảng ngày (theo plan). */
export async function fetchScheduledWorkoutsForPlanRange(
  userId: string,
  planId: string,
  fromISO: string,
  toISO: string
): Promise<ScheduledWorkoutRow[]> {
  const { data, error } = await (supabase as any)
    .from('scheduled_workouts')
    .select(
      'id, scheduled_date, planned_distance_km, planned_duration_seconds, intensity, notes, status'
    )
    .eq('user_id', userId)
    .eq('training_plan_id', planId)
    .gte('scheduled_date', fromISO)
    .lte('scheduled_date', toISO)
    .order('scheduled_date', { ascending: true })
    .order('id', { ascending: true })

  if (error || !data?.length) return []
  return data as ScheduledWorkoutRow[]
}

/** Các `scheduled_workout_id` đã có phiên completed. */
export async function fetchCompletedScheduledWorkoutIds(
  userId: string,
  scheduledIds: string[]
): Promise<Set<string>> {
  if (scheduledIds.length === 0) return new Set()
  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .select('scheduled_workout_id')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .in('scheduled_workout_id', scheduledIds)

  if (error || !data?.length) return new Set()
  const set = new Set<string>()
  for (const row of data as { scheduled_workout_id: string | null }[]) {
    if (row.scheduled_workout_id) set.add(row.scheduled_workout_id)
  }
  return set
}

export function badgeStatusForScheduledWorkout(
  row: { scheduled_date: string; status: string; id: string },
  completedIds: Set<string>,
  todayISO: string
): FeaturedWorkoutBadgeStatus {
  if (row.status === 'skipped' || row.status === 'cancelled') return 'missed'
  if (completedIds.has(row.id)) return 'completed'
  if (row.scheduled_date < todayISO) return 'missed'
  return 'ready'
}

export type PlanCalendarDotKind = 'none' | 'done' | 'upcoming'

export function calendarDotForScheduledOnDate(
  rowsOnDay: ScheduledWorkoutRow[],
  completedIds: Set<string>
): PlanCalendarDotKind {
  if (rowsOnDay.length === 0) return 'none'
  const allDone = rowsOnDay.every((r) => completedIds.has(r.id))
  if (allDone) return 'done'
  return 'upcoming'
}

export function listRowToneForDay(
  rowsOnDay: ScheduledWorkoutRow[],
  completedIds: Set<string>
): 'done' | 'upcoming' {
  return calendarDotForScheduledOnDate(rowsOnDay, completedIds) === 'done' ? 'done' : 'upcoming'
}
