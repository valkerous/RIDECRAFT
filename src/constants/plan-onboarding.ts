export const GOALS = [
  { key: 'health', label: 'Tăng sức khỏe' },
  { key: 'weight_loss', label: 'Giảm cân' },
  { key: 'endurance', label: 'Tăng sức bền' },
  { key: 'achievement', label: 'Thành tích' },
] as const

export const FITNESS_LEVELS = [
  { key: 'beginner', label: 'Người mới' },
  { key: 'intermediate', label: 'Đã tập' },
  { key: 'advanced', label: 'Nâng cao' },
] as const

export const INTENSITIES = [
  { key: 'light', label: 'Nhẹ' },
  { key: 'moderate', label: 'Vừa' },
  { key: 'high', label: 'Cao' },
] as const

export const DURATION_WEEKS = [4, 6, 8, 12] as const
export const SESSIONS_PER_WEEK = [3, 4, 5, 6] as const

export const WEEKDAYS = [
  { key: 0, label: 'CN' },
  { key: 1, label: 'T2' },
  { key: 2, label: 'T3' },
  { key: 3, label: 'T4' },
  { key: 4, label: 'T5' },
  { key: 5, label: 'T6' },
  { key: 6, label: 'T7' },
] as const

export type GoalKey = typeof GOALS[number]['key']
export type FitnessLevelKey = typeof FITNESS_LEVELS[number]['key']
export type IntensityKey = typeof INTENSITIES[number]['key']

// Utility functions
export function formatGoalLabel(key: GoalKey): string {
  return GOALS.find(g => g.key === key)?.label || key
}

export function formatLevelLabel(key: FitnessLevelKey): string {
  return FITNESS_LEVELS.find(l => l.key === key)?.label || key
}

export function formatIntensityLabel(key: IntensityKey): string {
  return INTENSITIES.find(i => i.key === key)?.label || key
}

/** Nhãn cường độ trên màn chi tiết buổi tập (Figma). */
export function formatIntensityDetailLabel(key: IntensityKey): string {
  const map: Record<IntensityKey, string> = {
    light: 'Nhẹ',
    moderate: 'Trung bình',
    high: 'Cao',
  }
  return map[key] ?? key
}

export function formatSelectedDays(selectedDays: number[]): string {
  return selectedDays
    .map(day => WEEKDAYS.find(w => w.key === day)?.label)
    .filter(Boolean)
    .join(', ')
}

/** Nhãn loại buổi (màn chỉnh sửa / card home) — gắn với mục tiêu kế hoạch */
export function workoutTypeLabelForGoal(goal: GoalKey): string {
  const map: Record<GoalKey, string> = {
    health: 'Đạp xe tăng sức khỏe',
    weight_loss: 'Đạp xe giảm cân',
    endurance: 'Đạp xe sức bền',
    achievement: 'Đạp xe thành tích',
  }
  return map[goal] ?? 'Đạp xe'
}

export function parseScheduledWorkoutNotes(raw: string | null): { workout_type?: string } {
  if (!raw) return {}
  try {
    const o = JSON.parse(raw) as { workout_type?: string }
    return typeof o === 'object' && o ? o : {}
  } catch {
    return {}
  }
}