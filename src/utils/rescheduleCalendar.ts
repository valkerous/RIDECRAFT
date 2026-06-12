import {
  badgeStatusForScheduledWorkout,
  type ScheduledWorkoutRow,
} from '@/services/homeTraining.service'
import type { RescheduleDayDot } from '@/components/training/RescheduleMonthCalendar'

/** Một chấm trạng thái mỗi ngày (ưu tiên: bỏ lỡ → sắp tới → hoàn thành). */
export function rescheduleDotForDay(
  rowsOnDay: ScheduledWorkoutRow[],
  completedIds: Set<string>,
  todayISO: string
): RescheduleDayDot {
  if (rowsOnDay.length === 0) return null

  let hasMissed = false
  let hasReady = false
  let allCompleted = true

  for (const row of rowsOnDay) {
    const status = badgeStatusForScheduledWorkout(
      { id: row.id, scheduled_date: row.scheduled_date, status: row.status },
      completedIds,
      todayISO
    )
    if (status === 'missed') hasMissed = true
    else if (status === 'ready') hasReady = true
    else if (status !== 'completed') allCompleted = false
  }

  if (hasMissed) return 'missed'
  if (hasReady) return 'upcoming'
  if (allCompleted) return 'done'
  return 'upcoming'
}

export function buildDotsByDate(
  rows: ScheduledWorkoutRow[],
  completedIds: Set<string>,
  todayISO: string
): Record<string, RescheduleDayDot> {
  const byDate = new Map<string, ScheduledWorkoutRow[]>()
  for (const row of rows) {
    const arr = byDate.get(row.scheduled_date) ?? []
    arr.push(row)
    byDate.set(row.scheduled_date, arr)
  }

  const dots: Record<string, RescheduleDayDot> = {}
  for (const [dateISO, dayRows] of byDate) {
    dots[dateISO] = rescheduleDotForDay(dayRows, completedIds, todayISO)
  }
  return dots
}
