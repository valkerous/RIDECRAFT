import React, { useState } from 'react'
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/auth-provider'
import { useActiveTrainingPlan } from '@/hooks/useActiveTrainingPlan'
import { createScheduledWorkout, fetchActivityTypesBySlugs } from '@/services/homeTraining.service'
import { localDateISO } from '@/utils/trainingDates'

const TYPE_TO_SLUG: Record<string, string> = {
  relax: 'cycling_city',
  endurance: 'cycling_endurance',
  time: 'cycling_mountain',
  long: 'cycling_long',
}

type WorkoutType = 'relax' | 'endurance' | 'time' | 'long'
type Intensity = 'light' | 'moderate' | 'high'

export default function AddWorkoutScreen() {
  const { user } = useAuth()
  const userId = user?.id
  const queryClient = useQueryClient()

  const [step, setStep] = useState<'selection' | 'manual'>('selection')
  const [selectedType, setSelectedType] = useState<WorkoutType>('endurance')
  const [distance, setDistance] = useState(24)
  const [duration, setDuration] = useState(90)
  const [intensity, setIntensity] = useState<Intensity>('moderate')
  const [isSaving, setIsSaving] = useState(false)

  const { data: plan, isPending: planPending } = useActiveTrainingPlan(userId)

  const workoutTypes = [
    { key: 'relax', label: 'Thư giãn', icon: 'fitness-outline' },
    { key: 'endurance', label: 'Sức bền', icon: 'bicycle-outline' },
    { key: 'time', label: 'Thời gian', icon: 'timer-outline' },
    { key: 'long', label: 'Đường dài', icon: 'map-outline' },
  ]

  const handleBack = () => {
    if (step === 'manual') {
      setStep('selection')
    } else {
      router.back()
    }
  }

  const handleCreate = async (isSuggestion = false) => {
    if (!userId || !plan) {
      Alert.alert('Lỗi', 'Không tìm thấy kế hoạch tập luyện hiện tại')
      return
    }

    setIsSaving(true)
    try {
      const today = localDateISO(new Date())
      
      const typeKey = isSuggestion ? 'endurance' : selectedType
      const slug = TYPE_TO_SLUG[typeKey]
      
      const { data: activityTypes, error: actErr } = await fetchActivityTypesBySlugs([slug])
      if (actErr || !activityTypes?.length) {
        throw new Error('Không tìm thấy loại hoạt động tương ứng')
      }
      const activityTypeId = activityTypes[0].id

      const typeLabel = workoutTypes.find(t => t.key === typeKey)?.label || 'Đạp xe'
      const finalDistance = isSuggestion ? 12 : distance
      const finalDuration = isSuggestion ? 40 : duration
      const finalIntensity = isSuggestion ? 'moderate' : intensity

      const payload = {
        user_id: userId,
        training_plan_id: plan.id,
        activity_type_id: activityTypeId,
        scheduled_date: today,
        planned_distance_km: finalDistance,
        planned_duration_seconds: finalDuration * 60,
        intensity: finalIntensity,
        notes: JSON.stringify({ workout_type: typeLabel }),
      }

      const { error } = await createScheduledWorkout(payload)

      if (error) throw error

      await queryClient.invalidateQueries({ queryKey: ['home-active-plan', userId] })
      await queryClient.invalidateQueries({ queryKey: ['plan-screen-week', userId] })
      
      Alert.alert('Thành công', 'Đã thêm buổi tập mới', [
        { text: 'OK', onPress: () => router.back() }
      ])
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể tạo buổi tập')
    } finally {
      setIsSaving(false)
    }
  }

  const renderWorkoutTypes = () => (
    <View className="flex-row flex-wrap justify-between mt-4">
      {workoutTypes.map((type) => {
        const isActive = selectedType === type.key
        return (
          <TouchableOpacity
            key={type.key}
            onPress={() => setSelectedType(type.key as WorkoutType)}
            className={`w-[48%] h-40 rounded-[32px] items-center justify-center mb-4 border ${
              isActive ? 'bg-[#C1F800] border-[#C1F800]' : 'bg-white border-gray-100'
            }`}
          >
            <Ionicons name={type.icon as any} size={32} color="#212B36" />
            <Text className="text-[#212B36] font-bold mt-3 text-base">{type.label}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )

  const renderSelectionStep = () => (
    <View className="flex-1 px-6">
      <View className="flex-row items-center justify-center py-4 relative">
        <TouchableOpacity onPress={handleBack} className="absolute left-0 p-2">
          <Ionicons name="arrow-back" size={24} color="#212B36" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-[#212B36]">Thêm buổi tập</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text className="text-lg font-bold text-[#212B36] mt-4">Chọn loại buổi tập</Text>
        {renderWorkoutTypes()}

        <View className="mt-6">
          <Text className="text-lg font-bold text-[#212B36]">Gợi ý cho bạn</Text>
          <View className="bg-[#E9F5F2] rounded-[32px] p-6 mt-3">
            <Text className="text-[#637381] text-sm">Gợi ý dựa trên kế hoạch hiện tại:</Text>
            <Text className="text-[#212B36] text-xl font-bold mt-2">Đạp xe sức bền</Text>
            <Text className="text-[#212B36] text-base mt-1">12km  •  40 phút  •  Vừa</Text>
          </View>
        </View>
      </ScrollView>

      <View className="flex-row items-center justify-between py-6 gap-3">
        <TouchableOpacity 
          onPress={() => setStep('manual')}
          disabled={isSaving}
          className="flex-1 py-4 border border-gray-200 rounded-full items-center justify-center"
        >
          <Text className="text-[#212B36] font-bold text-base">Thủ công</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => handleCreate(true)}
          disabled={isSaving}
          className={`flex-1 py-4 bg-[#C1F800] rounded-full items-center justify-center ${isSaving ? 'opacity-50' : ''}`}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#212B36" />
          ) : (
            <Text className="text-[#212B36] font-bold text-base">Sử dụng gợi ý</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )

  const renderManualStep = () => (
    <View className="flex-1 px-6">
      <View className="flex-row items-center justify-center py-4 relative">
        <TouchableOpacity onPress={handleBack} className="absolute left-0 p-2">
          <Ionicons name="arrow-back" size={24} color="#212B36" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-[#212B36]">Thêm buổi tập thủ công</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text className="text-lg font-bold text-[#212B36] mt-4">Chọn loại buổi tập</Text>
        {renderWorkoutTypes()}

        <View className="mt-6">
          <Text className="text-[#212B36] font-bold text-base mb-3">Quãng đường (km)</Text>
          <View className="flex-row items-center justify-between bg-white rounded-full border border-gray-100 px-2 py-2">
            <TouchableOpacity 
              onPress={() => setDistance(Math.max(0, distance - 1))}
              className="w-12 h-12 items-center justify-center"
            >
              <Ionicons name="remove" size={20} color="#637381" />
            </TouchableOpacity>
            <Text className="text-lg font-bold text-[#212B36]">{distance}</Text>
            <TouchableOpacity 
              onPress={() => setDistance(distance + 1)}
              className="w-12 h-12 items-center justify-center"
            >
              <Ionicons name="add" size={20} color="#637381" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="mt-6">
          <Text className="text-[#212B36] font-bold text-base mb-3">Thời gian (phút)</Text>
          <View className="flex-row items-center justify-between bg-white rounded-full border border-gray-100 px-2 py-2">
            <TouchableOpacity 
              onPress={() => setDuration(Math.max(0, duration - 5))}
              className="w-12 h-12 items-center justify-center"
            >
              <Ionicons name="remove" size={20} color="#637381" />
            </TouchableOpacity>
            <Text className="text-lg font-bold text-[#212B36]">{duration}</Text>
            <TouchableOpacity 
              onPress={() => setDuration(duration + 5)}
              className="w-12 h-12 items-center justify-center"
            >
              <Ionicons name="add" size={20} color="#637381" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="mt-6">
          <Text className="text-[#212B36] font-bold text-base mb-3">Cường độ</Text>
          <View className="flex-row bg-gray-100 rounded-full p-1">
            {(['light', 'moderate', 'high'] as Intensity[]).map((level) => {
              const labels = { light: 'Nhẹ', moderate: 'Vừa', high: 'Cao' }
              const isActive = intensity === level
              return (
                <TouchableOpacity
                  key={level}
                  onPress={() => setIntensity(level)}
                  className={`flex-1 py-3 rounded-full items-center justify-center ${
                    isActive ? 'bg-[#C1F800]' : ''
                  }`}
                >
                  <Text className={`font-bold ${isActive ? 'text-[#212B36]' : 'text-[#637381]'}`}>
                    {labels[level]}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
        
        <View className="h-10" />
      </ScrollView>

      <View className="py-6">
        <TouchableOpacity 
          onPress={() => handleCreate(false)}
          disabled={isSaving}
          className={`w-full py-4 bg-[#C1F800] rounded-full items-center justify-center ${isSaving ? 'opacity-50' : ''}`}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#212B36" />
          ) : (
            <Text className="text-[#212B36] font-bold text-base">Tạo buổi tập</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )

  if (planPending && !plan) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top', 'left', 'right']}>
      {step === 'selection' ? renderSelectionStep() : renderManualStep()}
    </SafeAreaView>
  )
}
