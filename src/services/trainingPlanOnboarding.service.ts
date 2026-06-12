import { supabase } from '../lib/supabase'
import type { GoalKey, FitnessLevelKey, IntensityKey } from '../constants/plan-onboarding'
import type { PlanPreview } from '../utils/planOnboardingPreview'
import { buildScheduledWorkoutRows } from '../utils/scheduledWorkoutsFromPlan'

export interface OnboardingPlanData {
  goal: GoalKey
  level: FitnessLevelKey
  intensity: IntensityKey
  durationWeeks: number
  sessionsPerWeek: number
  selectedDays: number[]
  startDate: Date
  preview: PlanPreview
}

const GOAL_ACTIVITY_SLUG: Record<GoalKey, string> = {
  endurance: 'cycling_endurance',
  health: 'cycling_city',
  weight_loss: 'cycling_city',
  achievement: 'cycling_long',
}

export async function getActivityTypeIdForGoal(goal: GoalKey): Promise<string | null> {
  const slug = GOAL_ACTIVITY_SLUG[goal]
  const { data, error } = await (supabase as any)
    .from('activity_types')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()

  if (!error && data?.id) return data.id as string

  const { data: fb } = await (supabase as any)
    .from('activity_types')
    .select('id')
    .eq('sport', 'cycling')
    .order('sort_order', { ascending: true })
    .limit(1)
    .maybeSingle()

  return (fb?.id as string) ?? null
}

/** @deprecated dùng getActivityTypeIdForGoal */
export async function getDefaultActivityTypeId(): Promise<string | null> {
  return getActivityTypeIdForGoal('endurance')
}

export async function syncProfileAfterSignUp(userId: string) {
  try {
    const { data: existingProfile } = await (supabase as any)
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (!existingProfile) {
      const { error } = await (supabase as any)
        .from('profiles')
        .insert([
          {
            id: userId,
            updated_at: new Date().toISOString(),
          },
        ])

      if (error) {
        console.error('Error creating profile:', error)
        throw error
      }
    }

    return { success: true }
  } catch (error) {
    console.error('Error syncing profile:', error)
    return { success: false, error }
  }
}

export async function insertOnboardingTrainingPlan(
  userId: string,
  planData: OnboardingPlanData
): Promise<{ success: boolean; planId?: string; error?: any }> {
  try {
    const activityTypeId = await getActivityTypeIdForGoal(planData.goal)
    if (!activityTypeId) {
      return { success: false, error: new Error('Không tìm thấy activity_types (đạp xe)') }
    }

    const planInsert = {
      user_id: userId,
      activity_type_id: activityTypeId,
      name: `Kế hoạch ${planData.durationWeeks} tuần`,
      description: `Kế hoạch tập ${planData.durationWeeks} tuần với mục tiêu ${planData.goal}`,
      plan_goal: planData.goal,
      fitness_level: planData.level,
      duration_weeks: planData.durationWeeks,
      sessions_per_week: planData.sessionsPerWeek,
      intensity: planData.intensity,
      status: 'active' as const,
      start_date: planData.startDate.toISOString().split('T')[0],
      summary_total_distance_km: planData.preview.totalDistance,
      summary_total_sessions: planData.preview.totalSessions,
      summary_total_duration_seconds: Math.round(
        planData.preview.totalSessions * 45 * 60
      ),
      weekly_distance_preview: planData.preview.weeklyDistances,
      repeat_days: planData.selectedDays,
    }

    const { data: planRow, error: planErr } = await (supabase as any)
      .from('training_plans')
      .insert([planInsert])
      .select('id')
      .single()

    if (planErr || !planRow?.id) {
      console.error('Error inserting training plan:', planErr)
      return { success: false, error: planErr }
    }

    const planId = planRow.id as string

    const scheduledRows = buildScheduledWorkoutRows({
      userId,
      trainingPlanId: planId,
      activityTypeId,
      planStart: planData.startDate,
      durationWeeks: planData.durationWeeks,
      sessionsPerWeek: planData.sessionsPerWeek,
      repeatDays: planData.selectedDays,
      intensity: planData.intensity,
      goal: planData.goal,
      preview: planData.preview,
    })

    if (scheduledRows.length > 0) {
      const { error: schedErr } = await (supabase as any)
        .from('scheduled_workouts')
        .insert(scheduledRows)

      if (schedErr) {
        console.error('Error inserting scheduled_workouts:', schedErr)
        await (supabase as any).from('training_plans').delete().eq('id', planId)
        return { success: false, error: schedErr }
      }
    }

    return { success: true, planId }
  } catch (error) {
    console.error('Error creating training plan:', error)
    return { success: false, error }
  }
}
