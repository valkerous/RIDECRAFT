import { supabase } from '@/lib/supabase'
import { addDays, localDateISO, parseLocalDate } from '@/utils/trainingDates'
import type { HomeTrainingPlanRow } from '@/services/homeTraining.service'

export type PlanSummaryStats = {
  planId: string
  planName: string
  durationWeeks: number
  startDateISO: string
  endDateISO: string
  dateRangeLabel: string
  totalDistanceKm: number
  plannedDistanceKm: number
  totalSessions: number
  plannedSessions: number
  totalDurationSeconds: number
  longestStreakDays: number
  progressPercent: number
  isComplete: boolean
}

function formatDateShortVi(iso: string, withYear = false): string {
  const d = parseLocalDate(iso)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  if (withYear || year !== new Date().getFullYear()) return `${day}/${month}/${year}`
  return `${day}/${month}`
}

function planEndDateISO(plan: HomeTrainingPlanRow & { end_date?: string | null }): string {
  if (plan.end_date) return plan.end_date.split('T')[0]
  const start = parseLocalDate(plan.start_date)
  const end = addDays(start, plan.duration_weeks * 7 - 1)
  return localDateISO(end)
}

function longestStreakDays(completedDates: string[]): number {
  if (completedDates.length === 0) return 0
  const sorted = [...new Set(completedDates)].sort()
  let best = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = parseLocalDate(sorted[i - 1])
    const cur = parseLocalDate(sorted[i])
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000))
    if (diffDays === 1) {
      run += 1
      best = Math.max(best, run)
    } else if (diffDays > 1) {
      run = 1
    }
  }
  return best
}

export async function fetchTrainingPlanById(planId: string, userId: string) {
  const { data, error } = await (supabase as any)
    .from('training_plans')
    .select(
      'id,name,plan_goal,intensity,duration_weeks,sessions_per_week,summary_total_distance_km,summary_total_sessions,summary_total_duration_seconds,weekly_distance_preview,repeat_days,start_date,end_date,status'
    )
    .eq('id', planId)
    .eq('user_id', userId)
    .maybeSingle()

  return { plan: data as (HomeTrainingPlanRow & { end_date?: string | null; status?: string }) | null, error }
}

export async function fetchPlanSummaryStats(
  userId: string,
  planId: string
): Promise<PlanSummaryStats | null> {
  const { plan, error } = await fetchTrainingPlanById(planId, userId)
  if (error || !plan) return null

  const endISO = planEndDateISO(plan)
  const startISO = plan.start_date.split('T')[0]

  const { data: scheduled } = await (supabase as any)
    .from('scheduled_workouts')
    .select('id, scheduled_date')
    .eq('user_id', userId)
    .eq('training_plan_id', planId)

  const scheduledRows = (scheduled ?? []) as { id: string; scheduled_date: string }[]
  const scheduledIds = scheduledRows.map((r) => r.id)
  const plannedSessions = scheduledIds.length

  let completedSessions = 0
  let totalDistanceKm = 0
  let totalDurationSeconds = 0
  const completedDates: string[] = []

  if (scheduledIds.length > 0) {
    const { data: sessions } = await (supabase as any)
      .from('workout_sessions')
      .select('scheduled_workout_id, distance_km, duration_seconds, started_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .in('scheduled_workout_id', scheduledIds)

    const seen = new Set<string>()
    for (const s of (sessions ?? []) as {
      scheduled_workout_id: string
      distance_km: number | string | null
      duration_seconds: number | null
      started_at: string
    }[]) {
      if (!s.scheduled_workout_id || seen.has(s.scheduled_workout_id)) continue
      seen.add(s.scheduled_workout_id)
      completedSessions += 1
      totalDistanceKm += Number(s.distance_km ?? 0)
      totalDurationSeconds += Number(s.duration_seconds ?? 0)
      const row = scheduledRows.find((r) => r.id === s.scheduled_workout_id)
      if (row) completedDates.push(row.scheduled_date)
    }
  }

  const plannedDistanceKm = Number(plan.summary_total_distance_km ?? 0)
  const sessionRatio =
    plannedSessions > 0 ? completedSessions / plannedSessions : 0
  const kmRatio =
    plannedDistanceKm > 0 ? Math.min(1, totalDistanceKm / plannedDistanceKm) : sessionRatio
  const progressPercent = Math.min(
    100,
    Math.round(100 * (sessionRatio * 0.5 + kmRatio * 0.5))
  )

  const todayISO = localDateISO(new Date())
  const pastPlanEnd = todayISO > endISO
  const isComplete =
    plan.status === 'completed' ||
    (plannedSessions > 0 && completedSessions >= plannedSessions) ||
    (pastPlanEnd && progressPercent >= 80)

  const planLabel =
    plan.name?.trim() ||
    `Kế hoạch ${plan.duration_weeks} tuần`

  return {
    planId,
    planName: planLabel,
    durationWeeks: plan.duration_weeks,
    startDateISO: startISO,
    endDateISO: endISO,
    dateRangeLabel: `${formatDateShortVi(startISO)} - ${formatDateShortVi(endISO, true)}`,
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
    plannedDistanceKm,
    totalSessions: completedSessions,
    plannedSessions,
    totalDurationSeconds,
    longestStreakDays: longestStreakDays(completedDates),
    progressPercent,
    isComplete,
  }
}

export async function markTrainingPlanCompleted(planId: string, userId: string) {
  const { error } = await (supabase as any)
    .from('training_plans')
    .update({
      status: 'completed',
      end_date: localDateISO(new Date()),
      updated_at: new Date().toISOString(),
    })
    .eq('id', planId)
    .eq('user_id', userId)

  return { error }
}

export async function checkAndCompletePlanIfNeeded(
  userId: string,
  planId: string
): Promise<{ completed: boolean; stats: PlanSummaryStats | null }> {
  const stats = await fetchPlanSummaryStats(userId, planId)
  if (!stats?.isComplete) return { completed: false, stats }

  await markTrainingPlanCompleted(planId, userId)
  return { completed: true, stats }
}
