import { supabase } from '@/lib/supabase'
import { fetchActiveTrainingPlan, fetchThisWeekDistanceKm } from '@/services/homeTraining.service'
import type { HomeTrainingPlanRow } from '@/services/homeTraining.service'

export type StatsRangeKey = 'week' | 'month' | '3months' | 'all'

function localDateISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function startOfWeekMonday(d: Date): Date {
  const date = new Date(d)
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1)
  date.setDate(diff)
  date.setHours(0, 0, 0, 0)
  return date
}

function endOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

export function getStatsRangeBounds(range: StatsRangeKey): { from: Date; to: Date } {
  const to = endOfDay(new Date())
  const from = new Date(to)
  from.setHours(0, 0, 0, 0)

  if (range === 'week') {
    const mon = startOfWeekMonday(new Date())
    return { from: mon, to }
  }
  if (range === 'month') {
    from.setDate(from.getDate() - 29)
    return { from, to }
  }
  if (range === '3months') {
    from.setMonth(from.getMonth() - 3)
    return { from, to }
  }
  from.setFullYear(from.getFullYear() - 5)
  return { from, to }
}

type SessionRow = {
  id: string
  started_at: string
  distance_km: number | string | null
  duration_seconds: number | string | null
  activity_types: { slug: string } | null
}

export async function fetchCompletedSessionsInRange(
  userId: string,
  from: Date,
  to: Date
): Promise<{ rows: SessionRow[]; error: unknown }> {
  const { data, error } = await (supabase as any)
    .from('workout_sessions')
    .select(
      `
      id,
      started_at,
      distance_km,
      duration_seconds,
      activity_types ( slug )
    `
    )
    .eq('user_id', userId)
    .eq('status', 'completed')
    .gte('started_at', from.toISOString())
    .lte('started_at', to.toISOString())
    .order('started_at', { ascending: true })

  return { rows: (data as SessionRow[]) ?? [], error }
}

export function computeStreakDays(rows: SessionRow[]): number {
  const dayKeys = new Set<string>()
  for (const r of rows) {
    const d = new Date(r.started_at)
    dayKeys.add(localDateISO(d))
  }
  if (dayKeys.size === 0) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  let cursor = new Date(today)
  if (!dayKeys.has(localDateISO(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let streak = 0
  while (dayKeys.has(localDateISO(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export type StatsSummary = {
  totalDistanceKm: number
  totalDurationSeconds: number
  completedSessions: number
  streakDays: number
}

export async function fetchStatsSummary(
  userId: string,
  range: StatsRangeKey
): Promise<StatsSummary> {
  const { from, to } = getStatsRangeBounds(range)
  const { rows } = await fetchCompletedSessionsInRange(userId, from, to)

  let totalDistanceKm = 0
  let totalDurationSeconds = 0
  for (const r of rows) {
    totalDistanceKm += Number(r.distance_km ?? 0)
    totalDurationSeconds += Number(r.duration_seconds ?? 0)
  }

  const streakFrom = new Date()
  streakFrom.setFullYear(streakFrom.getFullYear() - 1)
  const { rows: streakRows } = await fetchCompletedSessionsInRange(userId, streakFrom, to)

  return {
    totalDistanceKm,
    totalDurationSeconds,
    completedSessions: rows.length,
    streakDays: computeStreakDays(streakRows),
  }
}

export type ChartPoint = { value: number; label: string }

/** Điểm biểu đồ theo tab thời gian (Tuần: T2–CN trong tuần hiện tại). */
export async function fetchDistanceChartSeries(
  userId: string,
  range: StatsRangeKey
): Promise<ChartPoint[]> {
  const { from, to } = getStatsRangeBounds(range)
  const { rows } = await fetchCompletedSessionsInRange(userId, from, to)

  const addKm = (map: Map<string, number>, key: string, km: number) => {
    map.set(key, (map.get(key) ?? 0) + km)
  }

  if (range === 'week') {
    const mon = startOfWeekMonday(new Date())
    const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
    const keys: string[] = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon)
      d.setDate(mon.getDate() + i)
      keys.push(localDateISO(d))
    }
    const byDay = new Map<string, number>()
    for (const r of rows) {
      const k = localDateISO(new Date(r.started_at))
      if (keys.includes(k)) {
        addKm(byDay, k, Number(r.distance_km ?? 0))
      }
    }
    return keys.map((k, i) => ({
      value: Math.round((byDay.get(k) ?? 0) * 100) / 100,
      label: labels[i],
    }))
  }

  if (range === 'month') {
    const points: ChartPoint[] = []
    const start = new Date(from)
    for (let i = 0; i < 30; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      if (d > to) break
      points.push({ value: 0, label: i % 5 === 0 ? String(d.getDate()) : '' })
    }
    const byDay = new Map<string, number>()
    for (const r of rows) {
      const k = localDateISO(new Date(r.started_at))
      addKm(byDay, k, Number(r.distance_km ?? 0))
    }
    for (let i = 0; i < points.length; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      if (d > to) break
      const k = localDateISO(d)
      points[i].value = Math.round((byDay.get(k) ?? 0) * 100) / 100
    }
    return points
  }

  if (range === '3months') {
    const points: ChartPoint[] = []
    const cursor = new Date(from)
    cursor.setHours(0, 0, 0, 0)
    let weekIndex = 1
    while (cursor <= to) {
      const weekEnd = new Date(cursor)
      weekEnd.setDate(weekEnd.getDate() + 6)
      if (weekEnd > to) weekEnd.setTime(to.getTime())
      const keyFrom = cursor.getTime()
      const keyTo = weekEnd.getTime()
      let sum = 0
      for (const r of rows) {
        const t = new Date(r.started_at).getTime()
        if (t >= keyFrom && t <= keyTo) {
          sum += Number(r.distance_km ?? 0)
        }
      }
      points.push({
        value: Math.round(sum * 100) / 100,
        label: weekIndex % 2 === 1 ? `T${weekIndex}` : '',
      })
      weekIndex += 1
      cursor.setDate(cursor.getDate() + 7)
    }
    return points.length ? points : [{ value: 0, label: '' }]
  }

  const points: ChartPoint[] = []
  const cursor = new Date(from)
  cursor.setDate(1)
  while (cursor <= to) {
    const y = cursor.getFullYear()
    const m = cursor.getMonth()
    const monthStart = new Date(y, m, 1)
    const monthEnd = new Date(y, m + 1, 0, 23, 59, 59, 999)
    if (monthStart > to) break
    const startMs = monthStart.getTime()
    const endMs = Math.min(monthEnd.getTime(), to.getTime())
    let sum = 0
    for (const r of rows) {
      const t = new Date(r.started_at).getTime()
      if (t >= startMs && t <= endMs) {
        sum += Number(r.distance_km ?? 0)
      }
    }
    points.push({
      value: Math.round(sum * 100) / 100,
      label: `${m + 1}`,
    })
    cursor.setMonth(cursor.getMonth() + 1)
  }
  return points.length ? points : [{ value: 0, label: '' }]
}

export type ClassificationSlice = {
  label: string
  value: number
  color: string
  percent: number
}

const SLUG_TO_CLASS: Record<
  string,
  { label: string; color: string }
> = {
  cycling_city: { label: 'Thư giãn', color: '#22C55E' },
  cycling_endurance: { label: 'Sức bền', color: '#3B82F6' },
  cycling_mountain: { label: 'Thời gian', color: '#F97316' },
  cycling_long: { label: 'Đường dài', color: '#EF4444' },
}

export function buildClassificationBreakdown(rows: SessionRow[]): ClassificationSlice[] {
  const totals = new Map<string, { label: string; color: string; km: number }>()
  let otherKm = 0

  for (const r of rows) {
    const slug = r.activity_types?.slug ?? ''
    const km = Number(r.distance_km ?? 0)
    const mapped = SLUG_TO_CLASS[slug]
    if (mapped) {
      const prev = totals.get(slug) ?? { ...mapped, km: 0 }
      prev.km += km
      totals.set(slug, prev)
    } else {
      otherKm += km
    }
  }

  if (otherKm > 0) {
    const relax = totals.get('cycling_city') ?? {
      label: 'Thư giãn',
      color: '#22C55E',
      km: 0,
    }
    relax.km += otherKm
    totals.set('cycling_city', relax)
  }

  const list = Array.from(totals.values()).filter((t) => t.km > 0)
  const sumKm = list.reduce((a, t) => a + t.km, 0)
  if (sumKm <= 0) return []

  return list.map((t) => ({
    label: t.label,
    value: t.km,
    color: t.color,
    percent: Math.round((t.km / sumKm) * 100),
  }))
}

export async function fetchClassificationForRange(
  userId: string,
  range: StatsRangeKey
): Promise<ClassificationSlice[]> {
  const { from, to } = getStatsRangeBounds(range)
  const { rows } = await fetchCompletedSessionsInRange(userId, from, to)
  return buildClassificationBreakdown(rows)
}

function weekTargetKmFromPlan(plan: HomeTrainingPlanRow): number {
  const preview = plan.weekly_distance_preview
  if (Array.isArray(preview) && preview.length > 0 && typeof preview[0] === 'number') {
    return Number(preview[0])
  }
  if (plan.summary_total_distance_km && plan.duration_weeks) {
    return Number(plan.summary_total_distance_km) / Math.max(1, plan.duration_weeks)
  }
  return 60
}

export type WeekPlanProgress = {
  targetKm: number
  doneKm: number
  plannedSessions: number
  completedSessions: number
  progressPercent: number
  onTrack: boolean
} | null

export async function fetchWeekPlanProgress(userId: string): Promise<WeekPlanProgress> {
  const { plan } = await fetchActiveTrainingPlan(userId)
  if (!plan) return null

  const monday = startOfWeekMonday(new Date())
  const sunday = new Date(monday)
  sunday.setDate(sunday.getDate() + 6)
  const from = localDateISO(monday)
  const to = localDateISO(sunday)

  const { data: scheduled, error: schedErr } = await (supabase as any)
    .from('scheduled_workouts')
    .select('id')
    .eq('user_id', userId)
    .eq('training_plan_id', plan.id)
    .gte('scheduled_date', from)
    .lte('scheduled_date', to)

  if (schedErr) return null

  const ids = (scheduled as { id: string }[] | null)?.map((s) => s.id) ?? []
  const plannedSessions = ids.length

  let completedSessions = 0
  if (ids.length > 0) {
    const { data: done } = await (supabase as any)
      .from('workout_sessions')
      .select('scheduled_workout_id')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .in('scheduled_workout_id', ids)

    const uniq = new Set(
      (done as { scheduled_workout_id: string }[] | null)?.map((d) => d.scheduled_workout_id) ?? []
    )
    completedSessions = uniq.size
  }

  const doneKm = await fetchThisWeekDistanceKm(userId)
  const targetKm = Math.max(1, weekTargetKmFromPlan(plan))

  const kmRatio = Math.min(1, doneKm / targetKm)
  const sessionRatio =
    plannedSessions > 0 ? Math.min(1, completedSessions / plannedSessions) : kmRatio
  const progressPercent = Math.round(100 * (kmRatio * 0.5 + sessionRatio * 0.5))

  const onTrack =
    doneKm >= targetKm * 0.85 &&
    (plannedSessions === 0 || completedSessions >= Math.ceil(plannedSessions * 0.8))

  return {
    targetKm,
    doneKm,
    plannedSessions,
    completedSessions,
    progressPercent: Math.min(100, Math.max(0, progressPercent)),
    onTrack,
  }
}
