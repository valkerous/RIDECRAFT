import React, { useState, useCallback, useEffect } from 'react'
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Import constants
import {
  formatGoalLabel,
  formatLevelLabel,
  formatIntensityLabel,
  formatSelectedDays,
  type GoalKey,
  type FitnessLevelKey,
  type IntensityKey,
} from '../../constants/plan-onboarding'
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

export default function PlanReady() {
  const router = useRouter()
  const { user, loading } = useAuth()

  const [formData, setFormData] = useState<FormData | null>(null)

  // Try to load form data for display (optional - if AsyncStorage was cleared)
  useEffect(() => {
    AsyncStorage.getItem('@plan_onboarding_data')
      .then((data) => {
        if (data) {
          setFormData(JSON.parse(data))
          // Clean up after getting data
          AsyncStorage.removeItem('@plan_onboarding_data')
        }
      })
      .catch(() => {
        // No problem if we can't load data
      })
  }, [])

  const handleStartToday = useCallback(() => {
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

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#C1F800" />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-1 items-center justify-center px-4">
        {/* Success Icon */}
        <View className="w-24 h-24 bg-green-500 rounded-full items-center justify-center mb-8">
          <Text className="text-white text-4xl">✓</Text>
        </View>

        {/* Success Message */}
        <Text className="text-3xl font-bold text-gray-900 text-center mb-3">
          Kế hoạch đã sẵn sàng!
        </Text>
        <Text className="text-gray-600 text-center text-base mb-12 leading-6">
          Bạn đã sẵn sàng{'\n'}chinh phục mục tiêu mới.
        </Text>

        {/* Summary */}
        {formData && (
          <View className="w-full bg-white rounded-2xl p-6 mb-12 ">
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
        )}

        {/* Action Button */}
        <TouchableOpacity
          onPress={handleStartToday}
          className="w-full bg-brandLime rounded-full py-4 items-center "
        >
          <Text className="text-black font-bold text-lg">Bắt đầu ngay</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}
