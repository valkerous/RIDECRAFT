import React, { useState, useCallback, useEffect } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  Modal,
  Pressable,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, useLocalSearchParams } from 'expo-router'
import DateTimePicker from '@react-native-community/datetimepicker'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Import constants and services
import {
  GOALS,
  FITNESS_LEVELS,
  INTENSITIES,
  DURATION_WEEKS,
  SESSIONS_PER_WEEK,
  WEEKDAYS,
  type GoalKey,
  type FitnessLevelKey,
  type IntensityKey,
} from '../../constants/plan-onboarding'
import { useAuth } from '../../context/auth-provider'
import { useActiveTrainingPlan } from '@/hooks/useActiveTrainingPlan'
import { parseLocalDate } from '@/utils/trainingDates'
import IconCheckedActive from '~/assets/icons/IconCheckedActive'
import IconChecked from '~/assets/icons/IconChecked'
import IconCalendar from '~/assets/icons/IconCalendar'

const PLAN_ONBOARDING_MODE_KEY = '@plan_onboarding_mode'

function isGoalKey(value: string): value is GoalKey {
  return GOALS.some(g => g.key === value)
}

function isFitnessLevelKey(value: string): value is FitnessLevelKey {
  return FITNESS_LEVELS.some(l => l.key === value)
}

function isIntensityKey(value: string): value is IntensityKey {
  return INTENSITIES.some(i => i.key === value)
}

export default function PlanOnboarding() {
  const router = useRouter()
  const { mode } = useLocalSearchParams<{ mode?: string }>()
  const isEditMode = mode === 'edit'
  const { user, loading } = useAuth()
  const { data: activePlan, isPending: planLoading } = useActiveTrainingPlan(user?.id)
  const [prefilled, setPrefilled] = useState(!isEditMode)

  // Form state
  const [goal, setGoal] = useState<GoalKey>('endurance')
  const [level, setLevel] = useState<FitnessLevelKey>('intermediate')
  const [intensity, setIntensity] = useState<IntensityKey>('moderate')
  const [weeks, setWeeks] = useState(4)
  const [sessions, setSessions] = useState(4)
  const [selectedDays, setSelectedDays] = useState<number[]>([2, 4, 6, 0]) // T3, T5, T7, CN
  const [startDate, setStartDate] = useState(() => new Date())
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [showDurationDropdown, setShowDurationDropdown] = useState(false)

  useEffect(() => {
    if (!isEditMode || prefilled) return
    if (!activePlan) {
      if (!planLoading) setPrefilled(true)
      return
    }

    if (isGoalKey(activePlan.plan_goal)) setGoal(activePlan.plan_goal)
    if (isFitnessLevelKey(activePlan.fitness_level)) setLevel(activePlan.fitness_level)
    if (isIntensityKey(activePlan.intensity)) setIntensity(activePlan.intensity)
    if (DURATION_WEEKS.includes(activePlan.duration_weeks as (typeof DURATION_WEEKS)[number])) {
      setWeeks(activePlan.duration_weeks)
    }
    if (SESSIONS_PER_WEEK.includes(activePlan.sessions_per_week as (typeof SESSIONS_PER_WEEK)[number])) {
      setSessions(activePlan.sessions_per_week)
    }
    if (activePlan.repeat_days?.length) setSelectedDays(activePlan.repeat_days)
    if (activePlan.start_date) setStartDate(parseLocalDate(activePlan.start_date))
    setPrefilled(true)
  }, [isEditMode, activePlan, prefilled, planLoading])

  const headerTitle = isEditMode ? 'Điều chỉnh kế hoạch' : 'Tạo kế hoạch'

  const toggleDay = useCallback((day: number) => {
    setSelectedDays(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day]
    )
  }, [])

  const handleGoNext = useCallback(() => {
    // Store form data in AsyncStorage and navigate to preview
    const formData = {
      goal,
      level,
      intensity,
      weeks,
      sessions,
      selectedDays,
      startDate: startDate.toISOString(),
    }

    Promise.all([
      AsyncStorage.setItem('@plan_onboarding_data', JSON.stringify(formData)),
      AsyncStorage.setItem(PLAN_ONBOARDING_MODE_KEY, isEditMode ? 'edit' : 'create'),
    ]).then(() => {
      router.push(isEditMode ? '/plan-preview?mode=edit' : '/plan-preview')
    })
  }, [goal, level, intensity, weeks, sessions, selectedDays, startDate, router, isEditMode])

  const handleGoBack = useCallback(() => {
    router.back()
  }, [router])

  const handleSkip = useCallback(() => {
    router.replace('/home')
  }, [router])

  const formatDateVietnamese = useCallback((date: Date) => {
    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }
    return date.toLocaleDateString('vi-VN', options)
  }, [])

  if (loading || (isEditMode && planLoading && !prefilled)) {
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
        {/* Invisible overlay to close dropdown */}
        {showDurationDropdown && (
          <Pressable
            className="absolute inset-0 z-0"
            onPress={() => setShowDurationDropdown(false)}
          />
        )}

        {/* Goal Section */}
        <View className="mt-6">
          <Text className="text-lg font-bold text-gray-900 mb-4">Mục tiêu</Text>
          <View className="flex-row flex-wrap gap-3">
            {GOALS.map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => setGoal(item.key)}
                className={`px-6 py-3 w-[48%] rounded-full ${
                  goal === item.key
                    ? 'bg-brandLime'
                    : 'bg-white border border-gray-200'
                }`}
              >
                <Text className={`font-medium text-center ${goal === item.key ? 'text-black' : 'text-gray-700'}`}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Level Section */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Trình độ</Text>
          <View className="flex-row flex-wrap gap-3">
            {FITNESS_LEVELS.map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => setLevel(item.key)}
                className={`px-6 py-3 w-[48%] rounded-full ${
                  level === item.key
                    ? 'bg-brandLime'
                    : 'bg-white border border-gray-200'
                }`}
              >
                <Text className={`font-medium text-center ${level === item.key ? 'text-black' : 'text-gray-700'}`}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Duration Section */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Thời gian</Text>
          <View className="relative">
            <TouchableOpacity
              onPress={() => setShowDurationDropdown(!showDurationDropdown)}
              className={`px-4 py-4 bg-white rounded-full border flex-row items-center justify-between ${
                showDurationDropdown ? 'border-brandLime' : 'border-gray-200'
              }`}
            >
              <Text className="text-gray-900 font-medium text-base">{weeks} tuần</Text>
              <Text className={`text-lg transform transition-transform ${
                showDurationDropdown ? 'rotate-180' : 'rotate-0'
              } text-gray-400`}>⌄</Text>
            </TouchableOpacity>

            {showDurationDropdown && (
              <View className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-gray-200 z-20">
                {DURATION_WEEKS.map((week) => (
                  <TouchableOpacity
                    key={week}
                    onPress={() => {
                      setWeeks(week)
                      setShowDurationDropdown(false)
                    }}
                    className={`px-4 py-3 flex-row items-center justify-between ${
                      week === weeks ? 'bg-brandLime/10' : ''
                    }`}
                  >
                    <Text className={`font-medium ${
                      week === weeks ? 'text-gray-900' : 'text-gray-700'
                    }`}>
                      {week} tuần
                    </Text>
                    {week === weeks && (
                      <Text className="text-brandLime text-lg">✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Sessions Section */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Số buổi mỗi tuần</Text>
          <View className="flex-row justify-between">
            {SESSIONS_PER_WEEK.map((session) => (
              <TouchableOpacity
                key={session}
                onPress={() => setSessions(session)}
                className={`w-[24%] h-14 rounded-full items-center justify-center ${
                  sessions === session
                    ? 'bg-brandLime'
                    : 'bg-white border border-gray-200'
                }`}
              >
                <Text className={`text-lg font-bold ${sessions === session ? 'text-black' : 'text-gray-600'}`}>
                  {session}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Intensity Section */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Cường độ</Text>
          <View className="flex-row flex-wrap gap-3">
            {INTENSITIES.map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={() => setIntensity(item.key)}
                className={`px-6 py-3 w-[30%] rounded-full ${
                  intensity === item.key
                    ? 'bg-brandLime'
                    : 'bg-white border border-gray-200'
                }`}
              >
                <Text className={`font-medium text-center ${intensity === item.key ? 'text-black' : 'text-gray-700'}`}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Days Section */}
        <View className="mt-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Ngày tập</Text>
          <View className="flex-row justify-between px-2">
            {WEEKDAYS.map((weekday) => (
              <View key={weekday.key} className="items-center">
                <Text className="text-xs text-gray-500 mb-3 font-medium">{weekday.label}</Text>
                <TouchableOpacity
                  onPress={() => toggleDay(weekday.key)}
                  // className={`w-10 h-10 rounded-full border-2 items-center justify-center ${
                  //   selectedDays.includes(weekday.key)
                  //     ? 'bg-brandLime border-brandLime'
                  //     : 'bg-white border-gray-300'
                  // }`}
                >
                  {selectedDays.includes(weekday.key) ? (
                    <IconCheckedActive />
                  ) : (
                    <IconChecked />
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        {/* Start Date Section */}
        <View className="mt-8 mb-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">Ngày bắt đầu</Text>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            className="px-4 py-4 bg-white rounded-xl border border-gray-200 flex-row items-center justify-between"
          >
            <Text className="text-gray-900 font-medium text-base">
              {formatDateVietnamese(startDate)}
            </Text>
            <Text className="text-gray-400 text-lg">
              <IconCalendar />
            </Text>
          </TouchableOpacity>
        </View>

        <View className="h-20" />
      </ScrollView>

      {/* Footer */}
      <View className="px-4 py-4 bg-white border-t border-gray-100">
        <TouchableOpacity
          onPress={handleGoNext}
          className="bg-brandLime rounded-full py-4 items-center "
        >
          <Text className="text-black font-bold text-lg">Xem trước kế hoạch</Text>
        </TouchableOpacity>
      </View>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <Pressable
            className="flex-1 bg-black/50 justify-end"
            onPress={() => setShowDatePicker(false)}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View className="bg-white rounded-t-3xl p-6 pb-8">
                {/* Header */}
                <View className="flex-row justify-between items-center mb-6">
                  <Text className="text-xl font-bold text-gray-900">Chọn ngày bắt đầu</Text>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(false)}
                    className="px-3 py-1"
                  >
                    <Text className="text-brandLime font-bold text-lg">Xong</Text>
                  </TouchableOpacity>
                </View>

                {/* Date Picker */}
                <DateTimePicker
                  value={startDate}
                  mode="date"
                  display="spinner"
                  onChange={(event, selectedDate) => {
                    if (selectedDate) {
                      setStartDate(selectedDate)
                    }
                  }}
                  minimumDate={isEditMode ? undefined : new Date()}
                  style={{
                    backgroundColor: 'white',
                    height: 200
                  }}
                  textColor="#111827"
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </SafeAreaView>
  )
}
