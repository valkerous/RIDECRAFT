import { useCallback, useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  WORKOUT_CHECKLIST_ITEMS,
  workoutChecklistStorageKey,
} from '@/constants/workout-detail'

export function useWorkoutChecklist(workoutId: string | undefined, readOnly: boolean) {
  const [checklist, setChecklist] = useState<boolean[]>(
    () => new Array(WORKOUT_CHECKLIST_ITEMS.length).fill(false)
  )
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (!workoutId) return
    let cancelled = false

    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(workoutChecklistStorageKey(workoutId))
        if (cancelled) return
        if (raw) {
          const parsed = JSON.parse(raw) as boolean[]
          if (Array.isArray(parsed) && parsed.length === WORKOUT_CHECKLIST_ITEMS.length) {
            setChecklist(parsed)
          }
        }
      } catch {
        // ignore corrupt storage
      } finally {
        if (!cancelled) setHydrated(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [workoutId])

  const persist = useCallback(
    async (next: boolean[]) => {
      if (!workoutId) return
      try {
        await AsyncStorage.setItem(workoutChecklistStorageKey(workoutId), JSON.stringify(next))
      } catch {
        // ignore
      }
    },
    [workoutId]
  )

  const toggleAt = useCallback(
    (index: number) => {
      if (readOnly) return
      setChecklist((prev) => {
        const next = [...prev]
        next[index] = !next[index]
        void persist(next)
        return next
      })
    },
    [persist, readOnly]
  )

  const checkedCount = checklist.filter(Boolean).length
  const allChecked = checkedCount === WORKOUT_CHECKLIST_ITEMS.length

  return {
    checklist,
    checkedCount,
    allChecked,
    hydrated,
    toggleAt,
    total: WORKOUT_CHECKLIST_ITEMS.length,
  }
}
