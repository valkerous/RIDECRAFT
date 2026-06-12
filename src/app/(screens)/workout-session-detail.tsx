import React, { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { useAuth } from '@/context/auth-provider'
import {
  badgeStatusForScheduledWorkout,
  fetchCompletedScheduledWorkoutIds,
  fetchScheduledWorkoutById,
  type FeaturedWorkoutBadgeStatus,
} from '@/services/homeTraining.service'
import { localDateISO } from '@/utils/trainingDates'
import {
  formatIntensityDetailLabel,
  parseScheduledWorkoutNotes,
  type IntensityKey,
} from '@/constants/plan-onboarding'
import {
  WORKOUT_INSTRUCTIONS,
  formatPlannedDistanceKm,
  formatPlannedDurationMinutes,
} from '@/constants/workout-detail'
import { useWorkoutChecklist } from '@/hooks/useWorkoutChecklist'
import { FeaturedWorkoutStatusBadge } from '@/components/training/FeaturedWorkoutStatusBadge'
import { WorkoutDetailChecklist } from '@/components/training/WorkoutDetailChecklist'
import { images } from '@/constants'
import * as Location from 'expo-location'
import { ERouteTable, activeWorkoutPath, postponeWorkoutPath, screensHref } from '@/constants/route-table'

export default function WorkoutSessionDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuth()
  const userId = user?.id
  const { width } = useWindowDimensions()
  const [starting, setStarting] = useState(false)

  const { data, isPending } = useQuery({
    queryKey: ['workout-session-detail', id, userId],
    queryFn: async () => {
      if (!id || !userId) return null
      const { row } = await fetchScheduledWorkoutById(id, userId)
      if (!row) return null

      const completedIds = await fetchCompletedScheduledWorkoutIds(userId, [id])
      const todayISO = localDateISO(new Date())
      const badgeStatus = badgeStatusForScheduledWorkout(
        { id: row.id, scheduled_date: row.scheduled_date, status: row.status || 'planned' },
        completedIds,
        todayISO
      )

      return { ...row, badgeStatus }
    },
    enabled: !!id && !!userId,
  })

  const badgeStatus: FeaturedWorkoutBadgeStatus = data?.badgeStatus ?? 'ready'
  const isReady = badgeStatus === 'ready'
  const isMissed = badgeStatus === 'missed'
  const isCompleted = badgeStatus === 'completed'
  const checklistReadOnly = isCompleted || isMissed

  const { checklist, checkedCount, allChecked, hydrated, toggleAt, total } = useWorkoutChecklist(
    id,
    checklistReadOnly
  )

  const openPostpone = useCallback(() => {
    if (!id) return
    router.push(postponeWorkoutPath(id) as never)
  }, [id, router])

  const openEdit = useCallback(() => {
    router.push(screensHref(ERouteTable.EDIT_WORKOUT_SESSION, { id }) as never)
  }, [id, router])

  const handleStart = useCallback(async () => {
    if (!allChecked || !id || starting) return

    setStarting(true)
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        Alert.alert(
          'Cần quyền vị trí',
          'Bật quyền vị trí để ghi quãng đường khi đạp xe.',
          [{ text: 'OK' }]
        )
        return
      }
      router.push(activeWorkoutPath(id) as never)
    } finally {
      setStarting(false)
    }
  }, [allChecked, id, starting, router])

  if (!id) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <Text className="text-[#637381]">Thiếu mã buổi tập</Text>
        <TouchableOpacity className="mt-4" onPress={() => router.back()}>
          <Text className="text-brandLime font-semibold">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (isPending || !data) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
      </SafeAreaView>
    )
  }

  const notes = parseScheduledWorkoutNotes(data.notes)
  const title = notes.workout_type || 'Đạp xe sức bền'
  const distLabel = formatPlannedDistanceKm(
    data.planned_distance_km != null ? Number(data.planned_distance_km) : null
  )
  const durLabel = formatPlannedDurationMinutes(
    data.planned_duration_seconds != null ? Number(data.planned_duration_seconds) : null
  )
  const intensLabel = formatIntensityDetailLabel((data.intensity as IntensityKey) || 'moderate')

  const canStart = isReady && allChecked && hydrated
  const showFooter = !isCompleted
  const showStart = isReady
  const showPostpone = isReady || isMissed

  const checklistChecked =
    isCompleted || isMissed ? checklist.map(() => true) : checklist

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3">
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} className="w-10">
          <Ionicons name="chevron-back" size={26} color="#212B36" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-[#212B36] flex-1 text-center mx-2" numberOfLines={1}>
          {title}
        </Text>
        <TouchableOpacity onPress={openEdit} hitSlop={12} className="w-10 items-end">
          <Ionicons name="create-outline" size={24} color="#212B36" />
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1 mb-10"
        contentContainerStyle={{ paddingBottom: showFooter ? 120 : 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-4 mt-1">
          <View
            className="rounded-3xl overflow-hidden relative bg-white"
            style={{ width: width - 32, height: 200 }}
          >
            <Image source={images.ride} contentFit="cover" style={{ width: '100%', height: '100%' }} />
            <FeaturedWorkoutStatusBadge status={badgeStatus} />
          </View>
        </View>

        <View className="px-4 mt-6">
          <Text className="text-lg font-bold text-[#212B36] mb-4">Chi tiết</Text>

          <DetailRow label="Quãng đường:" value={distLabel} />
          <DetailRow label="Thời gian:" value={durLabel} />
          <DetailRow label="Cường độ:" value={intensLabel} />

          <View className="h-px bg-gray-200 my-4" />

          <Text className="text-lg font-bold text-[#212B36] mb-3">Hướng dẫn</Text>
          {WORKOUT_INSTRUCTIONS.map((line) => (
            <View key={line} className="flex-row items-center mb-2">
              <View className="w-1.5 h-1.5 rounded-full bg-[#212B36] mr-2" />
              <Text className="text-[#212B36] text-base">{line}</Text>
            </View>
          ))}

          <View className="h-px bg-gray-200 my-4" />

          <WorkoutDetailChecklist
            checked={checklistChecked}
            checkedCount={isCompleted || isMissed ? total : checkedCount}
            total={total}
            readOnly={checklistReadOnly}
            onToggle={toggleAt}
          />
        </View>
      </ScrollView>

      {showFooter ? (
        <View className="absolute bottom-0 left-0 right-0 px-4 pb-8 pt-3 bg-[#F5F5F7]">
          {showPostpone ? (
            <TouchableOpacity
              className="bg-white border border-gray-200 rounded-full py-4 items-center mb-3"
              onPress={openPostpone}
            >
              <Text className="text-[#212B36] font-semibold text-base">Dời buổi tập</Text>
            </TouchableOpacity>
          ) : null}

          {showStart ? (
            <TouchableOpacity
              className={`rounded-full py-4 items-center ${canStart && !starting ? 'bg-brandLime' : 'bg-[#E5E7EB]'}`}
              disabled={!canStart || starting}
              onPress={() => void handleStart()}
              activeOpacity={canStart ? 0.85 : 1}
            >
              {starting ? (
                <ActivityIndicator color="#212B36" />
              ) : (
                <Text
                  className={`font-bold text-base ${canStart ? 'text-[#212B36]' : 'text-[#9CA3AF]'}`}
                >
                  Bắt đầu buổi tập
                </Text>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

    </SafeAreaView>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between mb-3">
      <Text className="text-[#637381] font-medium text-base">{label}</Text>
      <Text className="text-[#212B36] font-bold text-base">{value}</Text>
    </View>
  )
}
