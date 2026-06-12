import React, { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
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
import {
  deleteScheduledWorkout,
  fetchScheduledWorkoutById,
  updateScheduledWorkout,
} from '@/services/homeTraining.service'
import {
  GOALS,
  INTENSITIES,
  parseScheduledWorkoutNotes,
  workoutTypeLabelForGoal,
  type IntensityKey,
} from '@/constants/plan-onboarding'

const WORKOUT_TYPE_OPTIONS = Array.from(
  new Set([
    ...GOALS.map((g) => workoutTypeLabelForGoal(g.key)),
    'Đạp xe leo núi',
    'Đạp xe phố',
    'Đường dài',
  ])
)

export default function EditWorkoutSessionScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id

  const [workoutType, setWorkoutType] = useState('')
  const [distanceKm, setDistanceKm] = useState(24)
  const [durationMin, setDurationMin] = useState(90)
  const [intensity, setIntensity] = useState<IntensityKey>('moderate')
  const [typeModalOpen, setTypeModalOpen] = useState(false)

  const { data: row, isLoading } = useQuery({
    queryKey: ['scheduled-workout', id, userId],
    queryFn: async () => {
      if (!id || !userId) return null
      const { row: r, error } = await fetchScheduledWorkoutById(id, userId)
      if (error || !r) return null
      return r
    },
    enabled: !!id && !!userId,
  })

  React.useEffect(() => {
    if (!row) return
    const n = parseScheduledWorkoutNotes(row.notes)
    setWorkoutType(n.workout_type || WORKOUT_TYPE_OPTIONS[0])
    setDistanceKm(Math.max(1, Math.round(Number(row.planned_distance_km ?? 24))))
    setDurationMin(
      Math.max(5, Math.round(Number(row.planned_duration_seconds ?? 5400) / 60))
    )
    setIntensity((row.intensity as IntensityKey) || 'moderate')
  }, [row])

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!id || !userId) throw new Error('Thiếu thông tin')
      const notes = JSON.stringify({ workout_type: workoutType })
      return updateScheduledWorkout(id, userId, {
        planned_distance_km: distanceKm,
        planned_duration_seconds: durationMin * 60,
        intensity,
        notes,
      })
    },
    onSuccess: (res) => {
      if (res.error) {
        Alert.alert('Lỗi', 'Không lưu được. Thử lại sau.')
        return
      }
      void queryClient.invalidateQueries({ queryKey: ['workout-session-detail'] })
      void queryClient.invalidateQueries({ queryKey: ['home-week-highlight'] })
      void queryClient.invalidateQueries({ queryKey: ['home-featured-badge'] })
      void queryClient.invalidateQueries({ queryKey: ['plan-screen-week'] })
      router.back()
    },
    onError: () => Alert.alert('Lỗi', 'Không lưu được.'),
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!id || !userId) throw new Error('Thiếu thông tin')
      return deleteScheduledWorkout(id, userId)
    },
    onSuccess: (res) => {
      if (res.error) {
        Alert.alert('Lỗi', 'Không xóa được buổi tập.')
        return
      }
      void queryClient.invalidateQueries({ queryKey: ['workout-session-detail'] })
      void queryClient.invalidateQueries({ queryKey: ['home-week-highlight'] })
      void queryClient.invalidateQueries({ queryKey: ['home-featured-badge'] })
      void queryClient.invalidateQueries({ queryKey: ['plan-screen-week'] })
      router.back()
    },
  })

  const confirmDelete = useCallback(() => {
    Alert.alert('Xóa buổi tập?', 'Hành động này không hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(),
      },
    ])
  }, [deleteMutation])

  const bumpDistance = useCallback((delta: number) => {
    setDistanceKm((d) => Math.min(300, Math.max(1, d + delta)))
  }, [])

  const bumpDuration = useCallback((delta: number) => {
    setDurationMin((m) => Math.min(600, Math.max(5, m + delta)))
  }, [])

  if (!id) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-600">Thiếu mã buổi tập</Text>
        <TouchableOpacity className="mt-4" onPress={() => router.back()}>
          <Text className="text-brandLime font-semibold">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (isLoading || !row) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#212B36" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-[#212B36]">Chỉnh sửa buổi tập</Text>
        <TouchableOpacity onPress={confirmDelete} hitSlop={12} disabled={deleteMutation.isPending}>
          <Ionicons name="trash-outline" size={22} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 px-4 pt-6" keyboardShouldPersistTaps="handled">
        <Text className="text-[#212B36] font-semibold mb-2">Loại buổi tập</Text>
        <TouchableOpacity
          className="bg-white rounded-2xl border border-gray-200 px-4 py-4 flex-row items-center justify-between mb-6"
          onPress={() => setTypeModalOpen(true)}
        >
          <Text className="text-[#212B36] font-medium flex-1">{workoutType}</Text>
          <Ionicons name="chevron-down" size={20} color="#637381" />
        </TouchableOpacity>

        <Text className="text-[#212B36] font-semibold mb-2">Quãng đường (km)</Text>
        <View className="flex-row items-center bg-white rounded-full border border-gray-200 px-2 py-2 mb-6">
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center"
            onPress={() => bumpDistance(-1)}
          >
            <Text className="text-xl text-[#637381]">−</Text>
          </TouchableOpacity>
          <Text className="flex-1 text-center text-2xl font-bold text-[#212B36]">{distanceKm}</Text>
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center"
            onPress={() => bumpDistance(1)}
          >
            <Text className="text-xl text-[#637381]">+</Text>
          </TouchableOpacity>
        </View>

        <Text className="text-[#212B36] font-semibold mb-2">Thời gian (phút)</Text>
        <View className="flex-row items-center bg-white rounded-full border border-gray-200 px-2 py-2 mb-6">
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center"
            onPress={() => bumpDuration(-5)}
          >
            <Text className="text-xl text-[#637381]">−</Text>
          </TouchableOpacity>
          <Text className="flex-1 text-center text-2xl font-bold text-[#212B36]">{durationMin}</Text>
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center"
            onPress={() => bumpDuration(5)}
          >
            <Text className="text-xl text-[#637381]">+</Text>
          </TouchableOpacity>
        </View>

        <Text className="text-[#212B36] font-semibold mb-2">Cường độ</Text>
        <View className="flex-row gap-2 mb-8">
          {INTENSITIES.map((item) => {
            const selected = intensity === item.key
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setIntensity(item.key)}
                className={`flex-1 py-3 rounded-full items-center ${
                  selected ? 'bg-brandLime' : 'bg-white border border-gray-200'
                }`}
              >
                <Text
                  className={`font-semibold text-sm ${selected ? 'text-[#212B36]' : 'text-[#637381]'}`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </ScrollView>

      <View className="px-4 pb-8 pt-2 bg-[#F5F5F7]">
        <TouchableOpacity
          className="bg-brandLime rounded-full py-4 items-center"
          onPress={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending ? (
            <ActivityIndicator color="#212B36" />
          ) : (
            <Text className="text-[#212B36] font-bold text-base">Lưu thay đổi</Text>
          )}
        </TouchableOpacity>
      </View>

      <Modal visible={typeModalOpen} transparent animationType="fade">
        <Pressable className="flex-1 bg-black/40 justify-end" onPress={() => setTypeModalOpen(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View className="bg-white rounded-t-3xl max-h-[70%] pb-8">
              <Text className="text-center font-bold text-lg py-4 border-b border-gray-100">
                Chọn loại buổi tập
              </Text>
              <ScrollView className="px-2">
                {WORKOUT_TYPE_OPTIONS.map((t) => (
                  <TouchableOpacity
                    key={t}
                    className="py-4 px-4 border-b border-gray-50"
                    onPress={() => {
                      setWorkoutType(t)
                      setTypeModalOpen(false)
                    }}
                  >
                    <Text className={`text-base ${t === workoutType ? 'font-bold text-brandLime' : 'text-[#212B36]'}`}>
                      {t}
                    </Text>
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
