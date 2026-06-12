import { useEffect, useRef } from 'react'
import { AppState, AppStateStatus } from 'react-native'
import { notificationService } from '@/services/notifications.service'
import { fetchTodayWorkoutNotificationLabel } from '@/services/trainingNotifications.service'
import { supabase } from '@/lib/supabase'

/**
 * Lên lịch thông báo tự động (ghi vào bảng `notifications` trên Supabase).
 * Realtime + toast qua NotificationProvider.
 */
export const useNotificationScheduler = () => {
  const appState = useRef(AppState.currentState)
  const intervalIds = useRef<ReturnType<typeof setInterval>[]>([])
  const notifiedToday = useRef<Set<string>>(new Set())

  const wasNotifiedToday = (key: string): boolean => {
    const fullKey = `${new Date().toDateString()}-${key}`
    return notifiedToday.current.has(fullKey)
  }

  const markAsNotified = (key: string) => {
    notifiedToday.current.add(`${new Date().toDateString()}-${key}`)
  }

  const clearDailyNotifications = () => {
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(0, 0, 0, 0)
    const msUntilMidnight = tomorrow.getTime() - now.getTime()
    setTimeout(() => {
      notifiedToday.current.clear()
      clearDailyNotifications()
    }, msUntilMidnight)
  }

  const currentTimeHm = () => {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  }

  const normalizeTime = (t: string) => (t.length >= 5 ? t.slice(0, 5) : t)

  const checkTrainingReminders = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const settings = await notificationService.getSettings()
      if (!settings) return

      const hm = currentTimeHm()

      if (
        settings.exercise_enabled &&
        normalizeTime(settings.exercise_time) === hm &&
        !wasNotifiedToday('exercise')
      ) {
        const label = await fetchTodayWorkoutNotificationLabel(user.id)
        await notificationService.createExerciseReminder(label ?? undefined)
        markAsNotified('exercise')
      }

      if (
        settings.goal_notifications_enabled &&
        hm === '08:00' &&
        !wasNotifiedToday('plan-on-track')
      ) {
        await notificationService.createPlanOnTrackReminder()
        markAsNotified('plan-on-track')
      }

      if (
        settings.goal_notifications_enabled &&
        hm === '20:00' &&
        !wasNotifiedToday('daily-progress')
      ) {
        await notificationService.createDailyProgressReminder()
        markAsNotified('daily-progress')
      }
    } catch (error) {
      console.error('Error checking training reminders:', error)
    }
  }

  const startScheduler = () => {
    intervalIds.current.forEach(clearInterval)
    intervalIds.current = []

    const mainInterval = setInterval(() => {
      checkTrainingReminders()
    }, 60_000)

    intervalIds.current = [mainInterval]
    checkTrainingReminders()
  }

  const stopScheduler = () => {
    intervalIds.current.forEach(clearInterval)
    intervalIds.current = []
  }

  useEffect(() => {
    startScheduler()
    clearDailyNotifications()

    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        startScheduler()
      } else if (nextAppState.match(/inactive|background/)) {
        stopScheduler()
      }
      appState.current = nextAppState
    })

    return () => {
      stopScheduler()
      subscription.remove()
    }
  }, [])

  return { startScheduler, stopScheduler }
}
