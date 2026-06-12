import React, { useState, useCallback, useMemo, useEffect } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, useLocalSearchParams } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Import constants and services
import {
  formatGoalLabel,
  formatLevelLabel,
  formatIntensityLabel,
  formatSelectedDays,
  type GoalKey,
  type FitnessLevelKey,
  type IntensityKey,
} from '../../constants/plan-onboarding'
import { calculatePlanPreview, type PlanPreview } from '../../utils/planOnboardingPreview'
import {
  syncProfileAfterSignUp,
  insertOnboardingTrainingPlan,
  type OnboardingPlanData
} from '../../services/trainingPlanOnboarding.service'
import { PENDING_LOCATION_PROMPT_KEY } from '../../constants/storage-keys'
import { useAuth } from '../../context/auth-provider'

interface FormData {
  goal: GoalKey
  level: FitnessLevelKey
  intensity: IntensityKey
  weeks: number
  sessions: number
  selectedDays: number[]
  startDate: string
}

export default function PlanPreview() {
  const router = useRouter()
  const { mode } = useLocalSearchParams<{ mode?: string }>()
  const isEditMode = mode === 'edit'
  const { user, loading } = useAuth()
  const headerTitle = isEditMode ? 'Điều chỉnh kế hoạch' : 'Tạo kế hoạch'

  // Loading state
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState<FormData | null>(null)

  // Load form data from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('@plan_onboarding_data')
      .then((data) => {
        if (data) {
          setFormData(JSON.parse(data))
        } else {
          // No data, go back to form
          router.replace('/plan-onboarding')
        }
      })
      .catch(() => {
        router.replace('/plan-onboarding')
      })
  }, [router])

  // Calculate preview data
  const preview = useMemo<PlanPreview | null>(() => {
    if (!formData) return null

    return calculatePlanPreview({
      goal: formData.goal,
      level: formData.level,
      intensity: formData.intensity,
      durationWeeks: formData.weeks,
      sessionsPerWeek: formData.sessions,
      selectedDays: formData.selectedDays
    })
  }, [formData])

  const handleGoBack = useCallback(() => {
    router.back()
  }, [router])

  const handleSkip = useCallback(() => {
    router.replace('/home')
  }, [router])

  const formatDateVietnamese = useCallback((dateString: string) => {
    const date = new Date(dateString)
    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }
    return date.toLocaleDateString('vi-VN', options)
  }, [])

  const handleStartPlan = useCallback(async () => {
    if (!user || !formData || !preview) {
      Alert.alert('Lỗi', 'Vui lòng đăng nhập lại')
      return
    }

    setSaving(true)
    try {
      // Sync profile first
      await syncProfileAfterSignUp(user.id)

      // Prepare plan data
      const planData: OnboardingPlanData = {
        goal: formData.goal,
        level: formData.level,
        intensity: formData.intensity,
        durationWeeks: formData.weeks,
        sessionsPerWeek: formData.sessions,
        selectedDays: formData.selectedDays,
        startDate: new Date(formData.startDate),
        preview
      }

      // Insert training plan
      const result = await insertOnboardingTrainingPlan(user.id, planData)

      if (result.success) {
        // Set flag for location permission prompt later
        await AsyncStorage.setItem(PENDING_LOCATION_PROMPT_KEY, '1')

        // Clear form data
        await AsyncStorage.removeItem('@plan_onboarding_data')

        // Navigate to ready screen
        router.replace('/plan-ready')
      } else {
        Alert.alert('Lỗi', 'Không thể tạo kế hoạch. Vui lòng thử lại.')
      }
    } catch (error) {
      console.error('Error creating plan:', error)
      Alert.alert('Lỗi', 'Có lỗi xảy ra. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }, [user, formData, preview, router])

  if (loading || !formData || !preview) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#C1F800" />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-4 bg-white border-b border-gray-100">
        <TouchableOpacity onPress={handleGoBack}>
          <Text className="text-lg text-gray-600">←</Text>
        </TouchableOpacity>
        <Text className="text-lg font-bold text-gray-900">{headerTitle}</Text>
        {isEditMode ? (
          <View className="w-12" />
        ) : (
          <TouchableOpacity onPress={handleSkip}>
            <Text className="text-gray-500 text-sm">Bỏ qua</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView className="flex-1 px-4 bg-gray-50">
        {/* Preview Card */}
        <View className="mt-6 p-6 bg-[#B3F00B14] rounded-[32px] border-2 border-primary-main">
          <Text className="text-lg font-bold text-gray-900 mb-6">Dự kiến</Text>
          <View className="flex-row justify-between">
            <View className="items-center flex-1">
              <Text className="text-3xl font-bold text-gray-900 mb-1">{preview.totalDistance} km</Text>
              <Text className="text-sm text-gray-500 text-center">Tổng quãng đường</Text>
            </View>
            <View className="items-center flex-1">
              <Text className="text-3xl font-bold text-gray-900 mb-1">{preview.totalSessions} buổi</Text>
              <Text className="text-sm text-gray-500 text-center">Tổng số buổi</Text>
            </View>
            <View className="items-center flex-1">
              <Text className="text-3xl font-bold text-gray-900 mb-1">{preview.totalDuration}</Text>
              <Text className="text-sm text-gray-500 text-center">Tổng thời gian</Text>
            </View>
          </View>
        </View>

        {/* Summary Section */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Tổng quan</Text>
          <View className="bg-white rounded-2xl p-4 ">
            <View className="">
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Mục tiêu</Text>
                <Text className="text-gray-900 font-semibold text-base">{formatGoalLabel(formData.goal)}</Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Trình độ</Text>
                <Text className="text-gray-900 font-semibold text-base">{formatLevelLabel(formData.level)}</Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Thời gian</Text>
                <Text className="text-gray-900 font-semibold text-base">{formData.weeks} tuần</Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Tần suất</Text>
                <Text className="text-gray-900 font-semibold text-base">{formData.sessions} buổi/ tuần</Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Cường độ</Text>
                <Text className="text-gray-900 font-semibold text-base">{formatIntensityLabel(formData.intensity)}</Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Ngày tập</Text>
                <Text className="text-gray-900 font-semibold text-base">{formatSelectedDays(formData.selectedDays)}</Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-gray-600 text-base">Ngày bắt đầu</Text>
                <Text className="text-gray-900 font-semibold text-base">{formatDateVietnamese(formData.startDate)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Weekly Breakdown */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Phân bổ theo tuần</Text>
          <View className="bg-white rounded-2xl p-4 ">
            {preview.weeklyDistances.map((distance, index) => (
              <View key={index} className="flex-row items-center justify-between mb-4 last:mb-0">
                <Text className="text-gray-900 font-semibold text-base w-20">Tuần {index + 1}</Text>
                <View className="flex-1 mx-4 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <View
                    className="h-full bg-brandLime rounded-full"
                    style={{
                      width: `${(distance / Math.max(...preview.weeklyDistances)) * 100}%`
                    }}
                  />
                </View>
                <Text className="text-gray-600 w-12 text-right font-medium">{distance}km</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="h-20" />
      </ScrollView>

      {/* Footer */}
      <View className="px-4 py-4 bg-white border-t border-gray-100">
        <TouchableOpacity
          onPress={handleStartPlan}
          disabled={saving}
          className="bg-brandLime rounded-full py-4 items-center "
        >
          {saving ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text className="text-black font-bold text-lg">Bắt đầu kế hoạch</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}
