import type { GoalKey, FitnessLevelKey, IntensityKey } from '../constants/plan-onboarding'

export interface PlanPreview {
  totalDistance: number
  totalSessions: number
  totalDuration: string
  weeklyDistances: number[]
}

interface PlanConfig {
  goal: GoalKey
  level: FitnessLevelKey
  intensity: IntensityKey
  durationWeeks: number
  sessionsPerWeek: number
  selectedDays: number[]
}

// Base distances per session based on fitness level (km)
const BASE_DISTANCES = {
  beginner: 8,
  intermediate: 12,
  advanced: 16
} as const

// Multipliers based on intensity
const INTENSITY_MULTIPLIERS = {
  light: 0.8,
  moderate: 1.0,
  high: 1.3
} as const

// Goal adjustments
const GOAL_ADJUSTMENTS = {
  health: 1.0,
  weight_loss: 1.1,
  endurance: 1.2,
  achievement: 1.4
} as const

export function calculatePlanPreview(config: PlanConfig): PlanPreview {
  const baseDistance = BASE_DISTANCES[config.level]
  const intensityMultiplier = INTENSITY_MULTIPLIERS[config.intensity]
  const goalAdjustment = GOAL_ADJUSTMENTS[config.goal]
  
  // Calculate distance per session
  const distancePerSession = Math.round(baseDistance * intensityMultiplier * goalAdjustment)
  
  // Calculate weekly distance
  const weeklyDistance = distancePerSession * config.sessionsPerWeek
  
  // Calculate total metrics
  const totalSessions = config.durationWeeks * config.sessionsPerWeek
  const totalDistance = weeklyDistance * config.durationWeeks
  
  // Calculate duration per session (minutes)
  const durationPerSessionMinutes = Math.round(distancePerSession * 2.5) // Rough estimate: 2.5 min per km
  const totalDurationMinutes = totalSessions * durationPerSessionMinutes
  const hours = Math.floor(totalDurationMinutes / 60)
  const minutes = totalDurationMinutes % 60
  const totalDuration = `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`
  
  // Generate weekly distance progression
  const weeklyDistances: number[] = []
  for (let week = 0; week < config.durationWeeks; week++) {
    const progress =
      config.durationWeeks <= 1 ? 0 : week / (config.durationWeeks - 1)
    const factor = 0.85 + progress * 0.25
    weeklyDistances.push(Math.round(weeklyDistance * factor))
  }
  
  return {
    totalDistance,
    totalSessions,
    totalDuration,
    weeklyDistances
  }
}

export function formatDistance(km: number): string {
  return `${km}km`
}

export function formatDuration(duration: string): string {
  return duration
}

export function formatSessions(sessions: number): string {
  return `${sessions} buổi`
}