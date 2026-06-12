import { useQuery } from '@tanstack/react-query'
import {
  fetchActiveTrainingPlan,
  type HomeTrainingPlanRow,
} from '@/services/homeTraining.service'

/** Chuẩn hóa cache cũ (từng lưu `{ plan, error }` thay vì plan thuần). */
export function normalizeActiveTrainingPlan(data: unknown): HomeTrainingPlanRow | null {
  if (!data || typeof data !== 'object') return null
  if ('plan' in data && (data as { plan?: HomeTrainingPlanRow | null }).plan) {
    return (data as { plan: HomeTrainingPlanRow }).plan
  }
  return data as HomeTrainingPlanRow
}

export function useActiveTrainingPlan(userId: string | undefined) {
  return useQuery({
    queryKey: ['home-active-plan', userId],
    queryFn: async () => {
      if (!userId) return null
      const { plan, error } = await fetchActiveTrainingPlan(userId)
      if (error) return null
      return plan
    },
    enabled: !!userId,
    select: normalizeActiveTrainingPlan,
  })
}
