import { supabase } from '@/lib/supabase'
import type { LatLng } from '@/utils/geo'
import { routeToGeoJson } from '@/utils/geo'

export type WorkoutSessionRow = {
  id: string
  scheduled_workout_id: string | null
  activity_type_id: string
  status: string
  started_at: string
  ended_at: string | null
  distance_km: number | null
  duration_seconds: number | null
  paused_accumulated_seconds: number
  route_geojson: unknown
}

export async function createWorkoutSession(input: {
  userId: string
  scheduledWorkoutId: string
  activityTypeId: string
}) {
  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .insert([
      {
        user_id: input.userId,
        scheduled_workout_id: input.scheduledWorkoutId,
        activity_type_id: input.activityTypeId,
        status: 'in_progress',
        started_at: new Date().toISOString(),
      },
    ])
    .select('id, scheduled_workout_id, activity_type_id, status, started_at')
    .single()

  return { session: data as WorkoutSessionRow | null, error }
}

export async function completeWorkoutSession(
  sessionId: string,
  userId: string,
  payload: {
    distanceKm: number
    durationSeconds: number
    pausedAccumulatedSeconds: number
    routePoints: LatLng[]
  }
) {
  const route_geojson = routeToGeoJson(payload.routePoints)
  const avgSpeed =
    payload.durationSeconds > 0
      ? (payload.distanceKm / payload.durationSeconds) * 3600
      : null

  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .update({
      status: 'completed',
      ended_at: new Date().toISOString(),
      distance_km: payload.distanceKm,
      duration_seconds: payload.durationSeconds,
      paused_accumulated_seconds: payload.pausedAccumulatedSeconds,
      route_geojson,
      avg_speed_kmh: avgSpeed,
      updated_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('user_id', userId)
    .select()
    .single()

  return { session: data as WorkoutSessionRow | null, error }
}

export async function fetchWorkoutSessionById(sessionId: string, userId: string) {
  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .select(
      'id, scheduled_workout_id, activity_type_id, status, started_at, ended_at, distance_km, duration_seconds, paused_accumulated_seconds, route_geojson'
    )
    .eq('id', sessionId)
    .eq('user_id', userId)
    .maybeSingle()

  return { session: data as WorkoutSessionRow | null, error }
}
