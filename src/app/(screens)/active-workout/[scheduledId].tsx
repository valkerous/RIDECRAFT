import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import MapView, { Polyline, PROVIDER_DEFAULT } from 'react-native-maps'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/context/auth-provider'
import {
  fetchActivityTypesBySlugs,
  fetchScheduledWorkoutById,
} from '@/services/homeTraining.service'
import { createWorkoutSession, completeWorkoutSession } from '@/services/workoutTracking.service'
import { useLiveWorkoutTracking } from '@/hooks/useLiveWorkoutTracking'
import { formatDistanceKmVi, formatTimerHms } from '@/utils/geo'
import { parseScheduledWorkoutNotes } from '@/constants/plan-onboarding'
import { workoutCompletedPath } from '@/constants/route-table'

export default function ActiveWorkoutScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ scheduledId: string | string[] }>()
  const scheduledId = Array.isArray(params.scheduledId) ? params.scheduledId[0] : params.scheduledId
  const { user } = useAuth()
  const userId = user?.id

  const [workoutMeta, setWorkoutMeta] = useState<{
    title: string
    plannedKm: number
    activityTypeId: string
  } | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [bootError, setBootError] = useState<string | null>(null)
  const [finishing, setFinishing] = useState(false)
  const sessionCreating = useRef(false)

  const tracking = useLiveWorkoutTracking({ enabled: !!workoutMeta && !!sessionId })

  useEffect(() => {
    if (!scheduledId || !userId) return

    let cancelled = false

    void (async () => {
      const { row, error } = await fetchScheduledWorkoutById(scheduledId, userId)
      if (cancelled) return
      if (error || !row) {
        setBootError('Không tải được buổi tập')
        return
      }

      let activityTypeId = row.activity_type_id
      if (!activityTypeId) {
        const { data: types } = await fetchActivityTypesBySlugs(['cycling_endurance'])
        activityTypeId = types?.[0]?.id
      }
      if (!activityTypeId) {
        setBootError('Thiếu loại hoạt động')
        return
      }

      const notes = parseScheduledWorkoutNotes(row.notes)
      setWorkoutMeta({
        title: notes.workout_type || 'Đạp xe sức bền',
        plannedKm: Number(row.planned_distance_km ?? 0),
        activityTypeId,
      })
    })()

    return () => {
      cancelled = true
    }
  }, [scheduledId, userId])

  useEffect(() => {
    if (!workoutMeta || !userId || !scheduledId || sessionId || sessionCreating.current) return
    sessionCreating.current = true

    void (async () => {
      const { session, error } = await createWorkoutSession({
        userId,
        scheduledWorkoutId: scheduledId,
        activityTypeId: workoutMeta.activityTypeId,
      })
      if (error || !session) {
        setBootError('Không tạo được phiên tập')
        sessionCreating.current = false
        return
      }
      setSessionId(session.id)
    })()
  }, [workoutMeta, userId, scheduledId, sessionId])

  const mapRegion = useMemo(() => {
    const p = tracking.currentPosition
    if (!p) {
      return {
        latitude: 21.0285,
        longitude: 105.8542,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }
    }
    return {
      latitude: p.latitude,
      longitude: p.longitude,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    }
  }, [tracking.currentPosition])

  const handleFinish = useCallback(() => {
    if (!sessionId || !userId) return

    Alert.alert('Hoàn thành buổi tập?', 'Kết thúc và lưu quãng đường đã đạp.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Hoàn thành',
        onPress: () => {
          setFinishing(true)
          void (async () => {
            await tracking.stopWatch()
            const { session, error } = await completeWorkoutSession(sessionId, userId, {
              distanceKm: tracking.distanceKm,
              durationSeconds: tracking.elapsedSeconds,
              pausedAccumulatedSeconds: tracking.getPausedAccumulatedSeconds(),
              routePoints: tracking.routePoints,
            })
            setFinishing(false)
            if (error || !session) {
              Alert.alert('Lỗi', 'Không lưu được buổi tập')
              return
            }
            router.replace(workoutCompletedPath(session.id) as never)
          })()
        },
      },
    ])
  }, [sessionId, userId, tracking, router])

  if (!scheduledId) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <Text className="text-[#637381]">Thiếu mã buổi tập</Text>
      </SafeAreaView>
    )
  }

  if (bootError) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center px-6">
        <Text className="text-[#637381] text-center mb-4">{bootError}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-brandLime font-semibold">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (tracking.permissionDenied) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center px-6">
        <Text className="text-[#637381] text-center mb-4">
          Cần quyền vị trí để ghi quãng đường đạp xe.
        </Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-brandLime font-semibold">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!workoutMeta || !sessionId || !tracking.isReady) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
        <Text className="text-[#637381] mt-4">Đang bắt đầu GPS…</Text>
      </SafeAreaView>
    )
  }

  const plannedLabel =
    workoutMeta.plannedKm > 0
      ? `${workoutMeta.plannedKm.toFixed(0)} km`
      : '–'

  return (
    <View className="flex-1 bg-[#E8ECEF]">
      <SafeAreaView className="absolute top-0 left-0 right-0 z-10" edges={['top']}>
        <View className="flex-row items-center px-4 py-2">
          <TouchableOpacity onPress={() => router.back()} hitSlop={12} className="w-10">
            <Ionicons name="chevron-back" size={26} color="#212B36" />
          </TouchableOpacity>
          <Text className="flex-1 text-center text-lg font-bold text-[#212B36] mr-10">
            Đang đạp xe
          </Text>
        </View>
      </SafeAreaView>

      <MapView
        provider={PROVIDER_DEFAULT}
        style={{ flex: 1 }}
        region={mapRegion}
        showsUserLocation
        followsUserLocation={!tracking.isPaused}
        showsMyLocationButton={false}
      >
        {tracking.routePoints.length >= 2 ? (
          <Polyline
            coordinates={tracking.routePoints}
            strokeColor="#C1F800"
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        ) : null}
      </MapView>

      <View className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[28px] px-5 pt-6 pb-10 shadow-lg">
        <Text className="text-center text-4xl font-bold text-[#212B36] tracking-tight">
          {formatTimerHms(tracking.elapsedSeconds)}
        </Text>
        <Text className="text-center text-[#637381] text-sm mt-1 mb-5">Thời gian</Text>

        <View className="flex-row gap-3 mb-6">
          <View className="flex-1 bg-[#F5F5F7] rounded-2xl py-4 px-3 items-center">
            <Text className="text-2xl font-bold text-[#212B36]">
              {formatDistanceKmVi(tracking.distanceKm)}
            </Text>
          </View>
          <View className="flex-1 bg-[#F5F5F7] rounded-2xl py-4 px-3 items-center">
            <Text className="text-[#637381] text-xs font-semibold mb-1">KẾ HOẠCH</Text>
            <Text className="text-xl font-bold text-[#212B36]">{plannedLabel}</Text>
          </View>
        </View>

        <View className="flex-row gap-3">
          <TouchableOpacity
            className="flex-1 bg-[#FF5630] rounded-full py-4 items-center"
            onPress={tracking.togglePause}
            disabled={finishing}
          >
            <Text className="text-white font-bold text-base">
              {tracking.isPaused ? 'Tiếp tục' : 'Tạm dừng'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 bg-[#212B36] rounded-full py-4 items-center"
            onPress={handleFinish}
            disabled={finishing}
          >
            {finishing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-bold text-base">Hoàn thành</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}
