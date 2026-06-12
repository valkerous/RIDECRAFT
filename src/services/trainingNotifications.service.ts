import { supabase } from '@/lib/supabase'
import { localDateISO } from '@/utils/trainingDates'

/** Nhãn buổi tập hôm nay cho thông báo (vd. "Đạp xe sức bền - 20km"). */
export async function fetchTodayWorkoutNotificationLabel(
  userId: string,
): Promise<string | null> {
  const today = localDateISO(new Date())

  const { data: scheduled, error } = await (supabase as any)
    .from('scheduled_workouts')
    .select(
      `
      planned_distance_km,
      intensity,
      activity_types ( display_name )
    `,
    )
    .eq('user_id', userId)
    .eq('scheduled_date', today)
    .in('status', ['planned', 'completed'])
    .maybeSingle()

  if (error || !scheduled) return null

  const activityName =
    scheduled.activity_types?.display_name ?? 'Buổi đạp xe'
  const km = Number(scheduled.planned_distance_km ?? 0)
  const kmPart = km > 0 ? ` - ${km % 1 === 0 ? km : km.toFixed(1)}km` : ''
  const intensity = scheduled.intensity ? ` (${scheduled.intensity})` : ''

  return `${activityName}${kmPart}${intensity}`.trim()
}
