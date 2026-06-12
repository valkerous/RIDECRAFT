import type { GoalKey, IntensityKey } from '@/constants/plan-onboarding'
import { workoutTypeLabelForGoal } from '@/constants/plan-onboarding'
import type { PlanPreview } from '@/utils/planOnboardingPreview'

export type ScheduledWorkoutInsertRow = {
  user_id: string
  training_plan_id: string
  activity_type_id: string
  scheduled_date: string
  planned_distance_km: number
  planned_duration_seconds: number
  intensity: string
  status: 'planned'
  notes: string
}

function getMonday(d: Date): Date {
  const x = new Date(d)
  const day = x.getDay()
  const diff = day === 0 ? -6 : 1 - day
  x.setDate(x.getDate() + diff)
  x.setHours(0, 0, 0, 0)
  return x
}

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function dateISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function weekdayOrder(a: number, b: number): number {
  const off = (wd: number) => (wd === 0 ? 6 : wd - 1)
  return off(a) - off(b)
}

/** weekday: 0=CN … 6=T7 (giống getDay) */
function dateForWeekday(monday: Date, weekday: number): Date {
  const off = weekday === 0 ? 6 : weekday - 1
  const dt = new Date(monday)
  dt.setDate(dt.getDate() + off)
  return startOfDay(dt)
}

/**
 * Sinh tất cả buổi trong kế hoạch: mỗi tuần × các ngày `repeat_days`,
 * km & phút/ buổi theo `weeklyDistances` và sessions_per_week.
 */
export function buildScheduledWorkoutRows(params: {
  userId: string
  trainingPlanId: string
  activityTypeId: string
  planStart: Date
  durationWeeks: number
  sessionsPerWeek: number
  repeatDays: number[]
  intensity: IntensityKey
  goal: GoalKey
  preview: PlanPreview
}): ScheduledWorkoutInsertRow[] {
  const {
    userId,
    trainingPlanId,
    activityTypeId,
    planStart,
    durationWeeks,
    sessionsPerWeek,
    repeatDays,
    intensity,
    goal,
    preview,
  } = params

  const planStart0 = startOfDay(planStart)
  const planMonday = getMonday(planStart0)
  const sortedDays = [...repeatDays].sort(weekdayOrder)
  const workoutType = workoutTypeLabelForGoal(goal)
  const rows: ScheduledWorkoutInsertRow[] = []

  for (let w = 0; w < durationWeeks; w++) {
    const monday = new Date(planMonday)
    monday.setDate(monday.getDate() + w * 7)

    const weekKm =
      preview.weeklyDistances[w] ??
      preview.weeklyDistances[preview.weeklyDistances.length - 1] ??
      0
    const perSessionKm =
      Math.max(1, Math.round((weekKm / Math.max(1, sessionsPerWeek)) * 10) / 10)
    const durationMin = Math.max(15, Math.round(perSessionKm * 2.5))

    for (const wd of sortedDays) {
      const dt = dateForWeekday(monday, wd)
      if (dt < planStart0) continue

      rows.push({
        user_id: userId,
        training_plan_id: trainingPlanId,
        activity_type_id: activityTypeId,
        scheduled_date: dateISO(dt),
        planned_distance_km: perSessionKm,
        planned_duration_seconds: durationMin * 60,
        intensity,
        status: 'planned',
        notes: JSON.stringify({ workout_type: workoutType }),
      })
    }
  }

  return rows.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
}
