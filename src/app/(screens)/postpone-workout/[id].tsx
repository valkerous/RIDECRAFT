import React, { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/context/auth-provider'
import { useActiveTrainingPlan } from '@/hooks/useActiveTrainingPlan'
import {
  fetchCompletedScheduledWorkoutIds,
  fetchScheduledWorkoutById,
  fetchScheduledWorkoutsForPlanRange,
  rescheduleScheduledWorkout,
} from '@/services/homeTraining.service'
import { parseScheduledWorkoutNotes } from '@/constants/plan-onboarding'
import { localDateISO, monthCalendarGrid, monthRangeISO, parseLocalDate } from '@/utils/trainingDates'
import { buildDotsByDate } from '@/utils/rescheduleCalendar'
import { RescheduleWorkoutSummaryCard } from '@/components/training/RescheduleWorkoutSummaryCard'
import { RescheduleMonthCalendar } from '@/components/training/RescheduleMonthCalendar'
import { RescheduleConfirmDialog } from '@/components/training/RescheduleConfirmDialog'

function invalidateAfterReschedule(queryClient: ReturnType<typeof useQueryClient>, userId: string) {
  void queryClient.invalidateQueries({ queryKey: ['workout-session-detail'] })
  void queryClient.invalidateQueries({ queryKey: ['scheduled-workout'] })
  void queryClient.invalidateQueries({ queryKey: ['home-active-plan', userId] })
  void queryClient.invalidateQueries({ queryKey: ['plan-screen-week', userId] })
  void queryClient.invalidateQueries({ queryKey: ['home-week-highlight', userId] })
  void queryClient.invalidateQueries({ queryKey: ['home-featured-badge', userId] })
  void queryClient.invalidateQueries({ queryKey: ['reschedule-month'] })
}

export default function PostponeWorkoutScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ id: string | string[] }>()
  const workoutId = Array.isArray(params.id) ? params.id[0] : params.id
  const { user } = useAuth()
  const userId = user?.id
  const queryClient = useQueryClient()

  const [confirmOpen, setConfirmOpen] = useState(false)

  const { data: workout, isPending: workoutPending } = useQuery({
    queryKey: ['scheduled-workout', workoutId, userId],
    queryFn: async () => {
      if (!workoutId || !userId) return null
      const { row } = await fetchScheduledWorkoutById(workoutId, userId)
      return row
    },
    enabled: !!workoutId && !!userId,
  })

  const { data: plan } = useActiveTrainingPlan(userId)

  const initialDate = workout?.scheduled_date ?? localDateISO(new Date())
  const initialMonth = parseLocalDate(initialDate)

  const [viewYear, setViewYear] = useState(initialMonth.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialMonth.getMonth() + 1)
  const [selectedDateISO, setSelectedDateISO] = useState(initialDate)

  React.useEffect(() => {
    if (!workout?.scheduled_date) return
    const d = parseLocalDate(workout.scheduled_date)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth() + 1)
    setSelectedDateISO(workout.scheduled_date)
  }, [workout?.scheduled_date])

  const monthGrid = useMemo(
    () => monthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  )
  const gridFrom = monthGrid[0]?.dateISO ?? monthRangeISO(viewYear, viewMonth).from
  const gridTo = monthGrid[monthGrid.length - 1]?.dateISO ?? monthRangeISO(viewYear, viewMonth).to
  const todayISO = localDateISO(new Date())

  const { data: monthPack, isPending: monthPending } = useQuery({
    queryKey: ['reschedule-month', userId, plan?.id, viewYear, viewMonth],
    queryFn: async () => {
      if (!userId || !plan?.id) return { rows: [], completedIds: new Set<string>() }
      const rows = await fetchScheduledWorkoutsForPlanRange(userId, plan.id, gridFrom, gridTo)
      const ids = rows.map((r) => r.id)
      const completedIds = await fetchCompletedScheduledWorkoutIds(userId, ids)
      return { rows, completedIds }
    },
    enabled: !!userId && !!plan?.id,
  })

  const dotsByDate = useMemo(
    () => buildDotsByDate(monthPack?.rows ?? [], monthPack?.completedIds ?? new Set(), todayISO),
    [monthPack, todayISO]
  )

  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      if (!workoutId || !userId) throw new Error('Thiếu thông tin')
      const { error } = await rescheduleScheduledWorkout(workoutId, userId, selectedDateISO)
      if (error) throw error
    },
    onSuccess: () => {
      if (userId) invalidateAfterReschedule(queryClient, userId)
      setConfirmOpen(false)
      router.back()
    },
    onError: () => {
      setConfirmOpen(false)
      Alert.alert('Lỗi', 'Không thể dời buổi tập. Thử lại sau.')
    },
  })

  const goPrevMonth = useCallback(() => {
    setViewMonth((m) => {
      if (m <= 1) {
        setViewYear((y) => y - 1)
        return 12
      }
      return m - 1
    })
  }, [])

  const goNextMonth = useCallback(() => {
    setViewMonth((m) => {
      if (m >= 12) {
        setViewYear((y) => y + 1)
        return 1
      }
      return m + 1
    })
  }, [])

  const openConfirm = useCallback(() => {
    if (selectedDateISO === workout?.scheduled_date) {
      Alert.alert('Chọn ngày mới', 'Vui lòng chọn ngày khác với ngày hiện tại.')
      return
    }
    if (selectedDateISO < todayISO) {
      Alert.alert('Ngày không hợp lệ', 'Không thể dời buổi tập về ngày trong quá khứ.')
      return
    }
    setConfirmOpen(true)
  }, [selectedDateISO, workout?.scheduled_date, todayISO])

  if (!workoutId) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <Text className="text-[#637381]">Thiếu mã buổi tập</Text>
        <TouchableOpacity className="mt-4" onPress={() => router.back()}>
          <Text className="text-brandLime font-semibold">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (workoutPending || !workout) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
      </SafeAreaView>
    )
  }

  const notes = parseScheduledWorkoutNotes(workout.notes)
  const title = notes.workout_type || 'Đạp xe sức bền'
  const distanceKm =
    workout.planned_distance_km != null ? Number(workout.planned_distance_km) : null

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 bg-white">
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} className="w-10">
          <Ionicons name="chevron-back" size={26} color="#212B36" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-lg font-bold text-[#212B36] mr-10">
          Dời buổi tập
        </Text>
      </View>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        <RescheduleWorkoutSummaryCard
          title={title}
          scheduledDateISO={workout.scheduled_date}
          distanceKm={distanceKm}
        />

        <Text className="text-[#212B36] font-bold text-base mt-6 mb-3">Chọn ngày mới</Text>

        {monthPending && !monthPack ? (
          <View className="py-12 items-center">
            <ActivityIndicator color="#C1F800" />
          </View>
        ) : (
          <RescheduleMonthCalendar
            year={viewYear}
            month={viewMonth}
            selectedDateISO={selectedDateISO}
            currentWorkoutDateISO={workout.scheduled_date}
            dotsByDate={dotsByDate}
            minDateISO={todayISO}
            onPrevMonth={goPrevMonth}
            onNextMonth={goNextMonth}
            onSelectDate={setSelectedDateISO}
          />
        )}

        <View className="h-28" />
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 px-4 pb-8 pt-3 bg-[#F5F5F7] border-t border-gray-100">
        <TouchableOpacity
          className="bg-brandLime rounded-full py-4 items-center"
          onPress={openConfirm}
          disabled={rescheduleMutation.isPending}
        >
          <Text className="text-[#212B36] font-bold text-base">Xác nhận</Text>
        </TouchableOpacity>
      </View>

      <RescheduleConfirmDialog
        visible={confirmOpen}
        saving={rescheduleMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => rescheduleMutation.mutate()}
      />
    </SafeAreaView>
  )
}
