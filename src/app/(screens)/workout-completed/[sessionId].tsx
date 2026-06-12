import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/auth-provider'
import { fetchScheduledWorkoutById } from '@/services/homeTraining.service'
import { fetchWorkoutSessionById } from '@/services/workoutTracking.service'
import { formatDistanceKmVi } from '@/utils/geo'
import { parseScheduledWorkoutNotes } from '@/constants/plan-onboarding'
import { images } from '@/constants'
import { checkAndCompletePlanIfNeeded } from '@/services/planCompletion.service'
import { planCompletedPath } from '@/constants/route-table'

function formatDurationMinutes(seconds: number | null): string {
  if (seconds == null) return '–'
  const m = Math.round(seconds / 60)
  return `${m} phút`
}

function invalidateAllWorkoutQueries(queryClient: ReturnType<typeof useQueryClient>, userId: string) {
  void queryClient.invalidateQueries({ queryKey: ['workout-session-detail'] })
  void queryClient.invalidateQueries({ queryKey: ['scheduled-workout'] })
  void queryClient.invalidateQueries({ queryKey: ['home-active-plan', userId] })
  void queryClient.invalidateQueries({ queryKey: ['plan-screen-week', userId] })
  void queryClient.invalidateQueries({ queryKey: ['home-week-highlight', userId] })
  void queryClient.invalidateQueries({ queryKey: ['home-featured-badge', userId] })
  void queryClient.invalidateQueries({ queryKey: ['home-week-km', userId] })
}

export default function WorkoutCompletedScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const params = useLocalSearchParams<{ sessionId: string | string[] }>()
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId
  const { user } = useAuth()
  const userId = user?.id

  const [title, setTitle] = useState('Đạp xe sức bền')
  const [plannedKm, setPlannedKm] = useState<number | null>(null)
  const [actualKm, setActualKm] = useState<number | null>(null)
  const [durationSec, setDurationSec] = useState<number | null>(null)
  const [trainingPlanId, setTrainingPlanId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!sessionId || !userId) return

    let cancelled = false

    void (async () => {
      const { session, error } = await fetchWorkoutSessionById(sessionId, userId)
      if (cancelled) return
      if (error || !session) {
        setLoading(false)
        return
      }

      setActualKm(session.distance_km != null ? Number(session.distance_km) : 0)
      setDurationSec(session.duration_seconds)

      if (session.scheduled_workout_id) {
        const { row } = await fetchScheduledWorkoutById(session.scheduled_workout_id, userId)
        if (row) {
          const notes = parseScheduledWorkoutNotes(row.notes)
          setTitle(notes.workout_type || 'Đạp xe sức bền')
          setPlannedKm(row.planned_distance_km != null ? Number(row.planned_distance_km) : null)
          if (row.training_plan_id) setTrainingPlanId(row.training_plan_id)
        }
      }
      setLoading(false)
    })()

    return () => {
      cancelled = true
    }
  }, [sessionId, userId])

  const handleSave = useCallback(async () => {
    if (!userId || saving) return
    setSaving(true)
    invalidateAllWorkoutQueries(queryClient, userId)

    if (trainingPlanId) {
      const { completed } = await checkAndCompletePlanIfNeeded(userId, trainingPlanId)
      if (completed) {
        router.replace(planCompletedPath(trainingPlanId) as never)
        return
      }
    }

    router.replace('/story' as never)
  }, [queryClient, router, userId, trainingPlanId, saving])

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
      </SafeAreaView>
    )
  }

  const plannedLabel =
    plannedKm != null ? `${plannedKm.toFixed(1).replace('.', ',')}km` : '–'
  const actualLabel = actualKm != null ? formatDistanceKmVi(actualKm) : '–'

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1 px-6"
        contentContainerStyle={{ paddingBottom: 32, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[#00B8D9] text-3xl font-bold mt-8">Hoàn thành!</Text>
        <Text className="text-[#212B36] text-lg font-semibold mt-2">{title}</Text>

        <Image
          source={images.ride}
          className="w-full h-56 mt-6 rounded-3xl"
          resizeMode="cover"
        />

        <View className="w-full bg-white rounded-[24px] border border-gray-100 mt-8 px-5 py-2">
          <SummaryRow label="Thời gian" value={formatDurationMinutes(durationSec)} />
          <View className="h-px bg-gray-100" />
          <SummaryRow label="Kế hoạch" value={plannedLabel} />
          <View className="h-px bg-gray-100" />
          <SummaryRow label="Thực tế" value={actualLabel} bold />
        </View>
      </ScrollView>

      <View className="px-6 pb-4">
        <TouchableOpacity
          className="bg-brandLime rounded-full py-4 items-center"
          onPress={() => void handleSave()}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#212B36" />
          ) : (
            <Text className="text-[#212B36] font-bold text-base">Lưu</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

function SummaryRow({
  label,
  value,
  bold,
}: {
  label: string
  value: string
  bold?: boolean
}) {
  return (
    <View className="flex-row justify-between items-center py-4">
      <Text className="text-[#637381] text-base">{label}</Text>
      <Text className={`text-[#212B36] text-base ${bold ? 'font-bold' : 'font-semibold'}`}>
        {value}
      </Text>
    </View>
  )
}
