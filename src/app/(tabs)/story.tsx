import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useActiveTrainingPlan } from '@/hooks/useActiveTrainingPlan'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/context/auth-provider'
import { useNotificationCount } from '@/hooks/useNotificationCount'
import { ERouteTable, planOnboardingHref } from '@/constants/route-table'
import { AppHeader } from '@/components/common/AppHeader'
import {
  formatGoalLabel,
  formatIntensityLabel,
  parseScheduledWorkoutNotes,
  type GoalKey,
  type IntensityKey,
} from '@/constants/plan-onboarding'
import { FeaturedWorkoutHeroCard } from '@/components/training/FeaturedWorkoutHeroCard'
import { PlanDayCalendarStrip, type PlanDayCell } from '@/components/training/PlanDayCalendarStrip'
import { PlanEmptyDayCard } from '@/components/training/PlanEmptyDayCard'
import { PlanWeeklySessionRow } from '@/components/training/PlanWeeklySessionRow'
import {
  badgeStatusForScheduledWorkout,
  calendarDotForScheduledOnDate,
  fetchCompletedScheduledWorkoutIds,
  fetchScheduledWorkoutsForPlanRange,
  listRowToneForDay,
  type ScheduledWorkoutRow,
} from '@/services/homeTraining.service'
import {
  addDays,
  clampDateToRange,
  defaultSelectedDateInWeek,
  formatMonthDayVi,
  formatWeekRangeLabel,
  localDateISO,
  parseLocalDate,
  startOfWeekMonday,
  weekdayLongViHeading,
  weekdayShortViFromGetDay,
} from '@/utils/trainingDates'
import { images } from '@/constants'

function formatKmVi(n: number) {
  return n.toFixed(1).replace('.', ',')
}

function formatDurationSeconds(total: number) {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  if (h <= 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h${m}m`
}

export default function PlanScreen() {
  const { user } = useAuth()
  const userId = user?.id
  const queryClient = useQueryClient()
  const { unreadCount } = useNotificationCount()

  const [weekMonday, setWeekMonday] = useState<Date | null>(null)
  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(null)
  const [weekPickerOpen, setWeekPickerOpen] = useState(false)

  const { data: plan, isPending: planPending } = useActiveTrainingPlan(userId)

  const planBounds = useMemo(() => {
    if (!plan?.start_date) return null
    const planStart = parseLocalDate(plan.start_date)
    const planMonday = startOfWeekMonday(planStart)
    const lastMonday = addDays(planMonday, Math.max(0, (plan.duration_weeks ?? 1) - 1) * 7)
    return { planMonday, lastMonday }
  }, [plan?.start_date, plan?.duration_weeks])

  /** Tuần mặc định theo plan — tránh kẹt loading khi state chưa kịp sync sau focus/refetch. */
  const defaultWeekMonday = useMemo(() => {
    if (!planBounds) return null
    const todayM = startOfWeekMonday(new Date())
    return clampDateToRange(todayM, planBounds.planMonday, planBounds.lastMonday)
  }, [planBounds])

  const effectiveWeekMonday = weekMonday ?? defaultWeekMonday
  const mondayISO = effectiveWeekMonday ? localDateISO(effectiveWeekMonday) : ''
  const sundayISO = effectiveWeekMonday ? localDateISO(addDays(effectiveWeekMonday, 6)) : ''

  const effectiveSelectedDateISO = useMemo(() => {
    if (selectedDateISO) return selectedDateISO
    if (!effectiveWeekMonday) return null
    return defaultSelectedDateInWeek(effectiveWeekMonday)
  }, [selectedDateISO, effectiveWeekMonday])

  useEffect(() => {
    if (!planBounds || !defaultWeekMonday) return
    setWeekMonday((prev) => prev ?? defaultWeekMonday)
    setSelectedDateISO((prev) => prev ?? defaultSelectedDateInWeek(defaultWeekMonday))
  }, [plan?.id, planBounds, defaultWeekMonday])

  const { data: weekPack, isPending: weekPending } = useQuery({
    queryKey: ['plan-screen-week', userId, plan?.id, mondayISO],
    queryFn: async () => {
      if (!userId || !plan?.id || !mondayISO || !sundayISO) {
        return { rows: [] as ScheduledWorkoutRow[], completedIds: new Set<string>() }
      }
      const rows = await fetchScheduledWorkoutsForPlanRange(userId, plan.id, mondayISO, sundayISO)
      const ids = rows.map((r) => r.id)
      const completedIds = await fetchCompletedScheduledWorkoutIds(userId, ids)
      return { rows, completedIds }
    },
    enabled: !!userId && !!plan?.id && !!mondayISO,
    placeholderData: (prev) => prev,
  })

  const weekInitialLoading = weekPending && !weekPack

  const rows = useMemo(() => weekPack?.rows ?? [], [weekPack])
  const completedIds = useMemo(
    () => weekPack?.completedIds ?? new Set<string>(),
    [weekPack]
  )
  const todayISO = localDateISO(new Date())

  useFocusEffect(
    useCallback(() => {
      if (!userId) return
      void queryClient.invalidateQueries({ queryKey: ['home-active-plan', userId] })
      if (plan?.id && mondayISO) {
        void queryClient.invalidateQueries({
          queryKey: ['plan-screen-week', userId, plan.id, mondayISO],
        })
      }
    }, [userId, plan?.id, mondayISO, queryClient])
  )

  const weekIndex = useMemo(() => {
    if (!planBounds || !effectiveWeekMonday) return 1
    const diffMs = effectiveWeekMonday.getTime() - planBounds.planMonday.getTime()
    const w = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1
    return Math.min(plan?.duration_weeks ?? w, Math.max(1, w))
  }, [planBounds, effectiveWeekMonday, plan?.duration_weeks])

  const byDate = useMemo(() => {
    const m = new Map<string, ScheduledWorkoutRow[]>()
    for (const r of rows) {
      const arr = m.get(r.scheduled_date) ?? []
      arr.push(r)
      m.set(r.scheduled_date, arr)
    }
    return m
  }, [rows])

  const dayStripCells: PlanDayCell[] = useMemo(() => {
    if (!effectiveWeekMonday) return []
    const cells: PlanDayCell[] = []
    for (let i = 0; i < 7; i++) {
      const d = addDays(effectiveWeekMonday, i)
      const dateISO = localDateISO(d)
      const onDay = byDate.get(dateISO) ?? []
      cells.push({
        dateISO,
        shortLabel: weekdayShortViFromGetDay(d.getDay()),
        dateNum: String(d.getDate()).padStart(2, '0'),
        selected: effectiveSelectedDateISO === dateISO,
        isToday: dateISO === todayISO,
        dot: calendarDotForScheduledOnDate(onDay, completedIds),
      })
    }
    return cells
  }, [effectiveWeekMonday, byDate, effectiveSelectedDateISO, todayISO, completedIds])

  const selectedRows = effectiveSelectedDateISO ? byDate.get(effectiveSelectedDateISO) ?? [] : []
  const primaryRow = selectedRows[0]

  const openWorkoutDetail = useCallback((workoutId: string) => {
    router.push(`/(screens)/workout-session-detail?id=${workoutId}` as never)
  }, [])

  const openNotifications = useCallback(() => {
    router.push('/(screens)/notifications' as never)
  }, [])

  const goPrevWeek = useCallback(() => {
    if (!planBounds || !effectiveWeekMonday) return
    const prev = addDays(effectiveWeekMonday, -7)
    if (prev.getTime() < planBounds.planMonday.getTime()) return
    setWeekMonday(prev)
    setSelectedDateISO(defaultSelectedDateInWeek(prev))
  }, [planBounds, effectiveWeekMonday])

  const goNextWeek = useCallback(() => {
    if (!planBounds || !effectiveWeekMonday) return
    const next = addDays(effectiveWeekMonday, 7)
    if (next.getTime() > planBounds.lastMonday.getTime()) return
    setWeekMonday(next)
    setSelectedDateISO(defaultSelectedDateInWeek(next))
  }, [planBounds, effectiveWeekMonday])

  const selectWeekIndex = useCallback(
    (index1: number) => {
      if (!planBounds) return
      const mon = addDays(planBounds.planMonday, (index1 - 1) * 7)
      setWeekMonday(mon)
      setSelectedDateISO(defaultSelectedDateInWeek(mon))
      setWeekPickerOpen(false)
    },
    [planBounds]
  )

  const canPrevWeek =
    planBounds && effectiveWeekMonday
      ? effectiveWeekMonday.getTime() > planBounds.planMonday.getTime()
      : false
  const canNextWeek =
    planBounds && effectiveWeekMonday
      ? effectiveWeekMonday.getTime() < planBounds.lastMonday.getTime()
      : false

  const listItems = useMemo(() => {
    return [...rows].sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
  }, [rows])

  const selectedDayTitle = effectiveSelectedDateISO
    ? `${weekdayLongViHeading(parseLocalDate(effectiveSelectedDateISO))}, ${formatMonthDayVi(effectiveSelectedDateISO)}`
    : ''

  const heroTitle = useMemo(() => {
    if (!plan || !primaryRow) return ''
    const n = parseScheduledWorkoutNotes(primaryRow.notes)
    return (
      n.workout_type ||
      plan.name ||
      `Đạp xe ${formatGoalLabel(plan.plan_goal as GoalKey)}`
    )
  }, [plan, primaryRow])

  const heroDistance = primaryRow?.planned_distance_km != null ? formatKmVi(Number(primaryRow.planned_distance_km)) : '0,0'
  const heroDuration =
    primaryRow?.planned_duration_seconds != null
      ? formatDurationSeconds(Number(primaryRow.planned_duration_seconds))
      : '–'
  const heroIntensity = primaryRow?.intensity
    ? formatIntensityLabel(primaryRow.intensity as IntensityKey)
    : '–'

  const heroBadge =
    primaryRow != null ? badgeStatusForScheduledWorkout(primaryRow, completedIds, todayISO) : null

  const onAdjustPlan = useCallback(() => {
    router.push(planOnboardingHref('edit') as never)
  }, [])

  const onAddWorkout = useCallback(() => {
    router.push('/(screens)/add-workout' as never)
  }, [])

  if (!userId) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center" edges={['top']}>
        <Text className="text-[#637381]">Đăng nhập để xem kế hoạch</Text>
      </SafeAreaView>
    )
  }

  if (planPending && !plan) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F5F7]">
        <ActivityIndicator size="large" color="#C1F800" />
      </View>
    )
  }

  if (!plan) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
        <AppHeader title="Kế hoạch" unreadCount={unreadCount} />
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="px-4 pb-32 items-center">
            <Text className="text-[#637381] text-center mt-8">Chưa có kế hoạch tập luyện.</Text>
            <TouchableOpacity
              className="mt-6 w-full bg-brandLime rounded-full py-4 items-center"
              onPress={() => router.push(ERouteTable.PLAN_ONBOARDING as never)}
            >
              <Text className="text-[#212B36] font-bold text-base">Tạo kế hoạch</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  if (!planBounds || !effectiveWeekMonday || !effectiveSelectedDateISO) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F5F7]">
        <ActivityIndicator size="large" color="#C1F800" />
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
      <AppHeader title="Kế hoạch" unreadCount={unreadCount} />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-4 pb-32">

          <View className="flex-row items-center justify-between mb-1">
            <TouchableOpacity
              onPress={() => setWeekPickerOpen(true)}
              className="flex-row items-center bg-white rounded-full px-3 py-2 border border-gray-100"
            >
              <Text className="text-[#212B36] font-semibold text-sm">Tuần {weekIndex}</Text>
              <View className="ml-1">
                <Ionicons name="chevron-down" size={16} color="#212B36" />
              </View>
            </TouchableOpacity>
            <Text className="text-[#637381] text-sm font-medium">{formatWeekRangeLabel(mondayISO)}</Text>
            <View className="flex-row">
              <Pressable
                onPress={goPrevWeek}
                disabled={!canPrevWeek}
                className={`w-10 h-10 rounded-full items-center justify-center mr-1 ${
                  canPrevWeek ? 'bg-white border border-gray-100' : 'bg-gray-100 opacity-50'
                }`}
              >
                <Ionicons name="chevron-back" size={20} color="#212B36" />
              </Pressable>
              <Pressable
                onPress={goNextWeek}
                disabled={!canNextWeek}
                className={`w-10 h-10 rounded-full items-center justify-center ${
                  canNextWeek ? 'bg-white border border-gray-100' : 'bg-gray-100 opacity-50'
                }`}
              >
                <Ionicons name="chevron-forward" size={20} color="#212B36" />
              </Pressable>
            </View>
          </View>

          {weekInitialLoading ? (
            <View className="py-8 items-center">
              <ActivityIndicator color="#C1F800" />
            </View>
          ) : (
            <PlanDayCalendarStrip days={dayStripCells} onSelectDate={setSelectedDateISO} />
          )}

          <Text className="text-[#212B36] font-semibold text-base mt-5 mb-3">{selectedDayTitle}</Text>

          {primaryRow ? (
            <FeaturedWorkoutHeroCard
              heroSource={images.ride}
              title={heroTitle}
              distanceLabel={`${heroDistance} km`}
              durationLabel={heroDuration}
              intensityLabel={heroIntensity}
              badgeStatus={heroBadge}
              onPress={() => openWorkoutDetail(primaryRow.id)}
              onPressArrow={() => openWorkoutDetail(primaryRow.id)}
            />
          ) : (
            <PlanEmptyDayCard
              headline="Không có buổi tập"
              description="Ngày hôm nay không có buổi tập nào"
              onAddPress={onAddWorkout}
            />
          )}

          <View className="mt-6 bg-white rounded-[24px] border border-gray-100 px-4 py-3">
            <Text className="text-[#212B36] font-bold text-base mb-1">Các buổi trong tuần</Text>
            {listItems.length === 0 ? (
              <Text className="text-[#637381] text-sm py-4">Chưa có buổi nào trong tuần này.</Text>
            ) : (
              listItems.map((r) => {
                const tone = listRowToneForDay([r], completedIds)
                const n = parseScheduledWorkoutNotes(r.notes)
                const title =
                  n.workout_type ||
                  plan.name ||
                  `Đạp xe ${formatGoalLabel(plan.plan_goal as GoalKey)}`
                const km = r.planned_distance_km != null ? formatKmVi(Number(r.planned_distance_km)) : '0'
                const dur =
                  r.planned_duration_seconds != null
                    ? formatDurationSeconds(Number(r.planned_duration_seconds))
                    : '–'
                return (
                  <TouchableOpacity key={r.id} onPress={() => openWorkoutDetail(r.id)} activeOpacity={0.85}>
                    <PlanWeeklySessionRow
                      weekdayLabel={weekdayLongViHeading(parseLocalDate(r.scheduled_date))}
                      title={title}
                      subtitle={`${km} km • ${dur}`}
                      tone={tone}
                    />
                  </TouchableOpacity>
                )
              })
            )}
          </View>

          <TouchableOpacity
            className="mt-6 w-full bg-brandLime rounded-full py-4 items-center"
            onPress={onAdjustPlan}
            activeOpacity={0.9}
          >
            <Text className="text-[#212B36] font-bold text-base">Điều chỉnh kế hoạch</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={weekPickerOpen} transparent animationType="fade">
        <Pressable className="flex-1 bg-black/40 justify-end" onPress={() => setWeekPickerOpen(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View className="bg-white rounded-t-3xl pb-8 pt-2 max-h-[50%]">
              <Text className="text-center font-bold text-lg py-3 border-b border-gray-100">Chọn tuần</Text>
              <ScrollView className="px-2">
                {Array.from({ length: plan.duration_weeks }, (_, i) => i + 1).map((n) => (
                  <TouchableOpacity
                    key={n}
                    className="py-4 px-4 border-b border-gray-50 flex-row justify-between items-center"
                    onPress={() => selectWeekIndex(n)}
                  >
                    <Text className={`text-base ${n === weekIndex ? 'font-bold text-brandLime' : 'text-[#212B36]'}`}>
                      Tuần {n}
                    </Text>
                    {n === weekIndex ? <Ionicons name="checkmark" size={20} color="#212B36" /> : null}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}
