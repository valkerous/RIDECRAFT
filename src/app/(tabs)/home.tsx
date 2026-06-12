import React, { useCallback, useMemo, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFocusEffect } from 'expo-router'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { useActiveTrainingPlan } from '@/hooks/useActiveTrainingPlan'
import { LineChart } from 'react-native-gifted-charts'
import { useProfile } from '@/hooks/useProfile'
import { useAuth } from '@/context/auth-provider'
import { getAvatarSource } from '@/utils/avatar'
import { Ionicons } from '@expo/vector-icons'
import { LocationPermissionModal } from '@/modules/onboarding/components/LocationPermissionModal'
import { PENDING_LOCATION_PROMPT_KEY } from '@/constants/storage-keys'
import { ERouteTable } from '@/constants/route-table'
import {
  formatGoalLabel,
  formatIntensityLabel,
  parseScheduledWorkoutNotes,
  type GoalKey,
  type IntensityKey,
} from '@/constants/plan-onboarding'
import {
  fetchCurrentWeekHighlightScheduledWorkout,
  fetchFeaturedWorkoutBadgeStatus,
  fetchThisWeekDistanceKm,
  type FeaturedWorkoutBadgeStatus,
  type HomeTrainingPlanRow,
} from '@/services/homeTraining.service'
import { FeaturedWorkoutHeroCard } from '@/components/training/FeaturedWorkoutHeroCard'
import { images } from '@/constants'

const WEEK_CHART_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function formatKmVi(n: number) {
  return n.toFixed(2).replace('.', ',')
}

function formatDurationSeconds(total: number) {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  if (h <= 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h${m}m`
}

function weekTargetKmFromPlan(plan: HomeTrainingPlanRow): number {
  const preview = plan.weekly_distance_preview
  if (Array.isArray(preview) && preview.length > 0 && typeof preview[0] === 'number') {
    return preview[0]
  }
  const total = Number(plan.summary_total_distance_km ?? 0)
  const w = Math.max(1, plan.duration_weeks)
  return Math.round(total / w) || 80
}

function featuredMetrics(plan: HomeTrainingPlanRow) {
  const sessions = Math.max(1, plan.sessions_per_week)
  const weekKm = weekTargetKmFromPlan(plan)
  const dist = weekKm / sessions
  const totalSec = Number(plan.summary_total_duration_seconds ?? 0)
  const totalSess = Math.max(1, Number(plan.summary_total_sessions ?? sessions))
  const sec = totalSec > 0 ? Math.round(totalSec / totalSess) : 45 * 60
  return {
    distanceKm: Math.round(dist * 10) / 10,
    durationLabel: formatDurationSeconds(sec),
    intensityLabel: formatIntensityLabel(plan.intensity as 'light' | 'moderate' | 'high'),
  }
}

function buildChartValues(
  plan: HomeTrainingPlanRow | null,
  weekDoneKm: number,
  weekTargetKm: number
): number[] {
  if (plan?.weekly_distance_preview && Array.isArray(plan.weekly_distance_preview)) {
    const arr = plan.weekly_distance_preview as number[]
    if (arr.length >= 7) {
      return arr.slice(0, 7).map((v) => Number(v) || 0)
    }
    if (arr.length > 0) {
      const base = arr[0] / Math.max(1, plan.sessions_per_week)
      return WEEK_CHART_LABELS.map((_, i) => Math.max(4, base * (0.6 + i * 0.08)))
    }
  }
  if (weekDoneKm > 0 && weekTargetKm > 0) {
    const scale = weekDoneKm / weekTargetKm
    return [8, 10, 12, 14, 16, 18, Math.min(30, 12 + scale * 18)]
  }
  return [8, 12, 10, 14, 18, 22, 12.05]
}

type WeeklyRideChartProps = {
  values: number[]
  highlightIndex?: number
  highlightLabel?: string
}

function WeeklyRideChart({ values, highlightIndex = 5 }: WeeklyRideChartProps) {
  const { width: screenW } = useWindowDimensions()
  const chartWidth = Math.min(screenW - 48, 340)

  const chartData = useMemo(() => {
    return values.map((v, i) => ({
      value: v,
      label: WEEK_CHART_LABELS[i] || '',
    }))
  }, [values])

  const maxValue = useMemo(() => {
    const m = Math.max(...values, 30)
    return Math.ceil(m / 5) * 5
  }, [values])

  return (
    <View className="mt-4 items-center">
      <LineChart
        areaChart
        curved
        data={chartData}
        width={chartWidth - 20}
        height={132}
        spacing={(chartWidth - 40) / 6}
        initialSpacing={10}
        endSpacing={10}
        color="#C1F800"
        thickness={3}
        startFillColor="#C1F800"
        endFillColor="#C1F800"
        startOpacity={0.3}
        endOpacity={0.01}
        rulesType="solid"
        rulesColor="#F0F2F5"
        yAxisThickness={0}
        xAxisThickness={0}
        yAxisTextStyle={{ color: '#9CA3AF', fontSize: 10 }}
        xAxisLabelTextStyle={{ color: '#9CA3AF', fontSize: 10 }}
        hideDataPoints
        maxValue={maxValue}
        noOfSections={3}
        pointerConfig={{
          pointerStripColor: '#C1F800',
          pointerStripWidth: 2,
          pointerColor: '#212B36',
          radius: 4,
          pointerLabelWidth: 80,
          pointerLabelHeight: 30,
          activatePointersOnLongPress: false,
          autoAdjustPointerLabelPosition: true,
          pointerLabelComponent: (items: any) => (
            <View className="bg-[#212B36] px-2 py-1 rounded-lg">
              <Text className="text-white text-[11px] font-semibold">
                {items[0]?.value.toFixed(2).replace('.', ',')} km
              </Text>
            </View>
          ),
        }}
      />
    </View>
  )
}

export default function Home() {
  const { user } = useAuth()
  const { profile } = useProfile()
  const [locationModalOpen, setLocationModalOpen] = useState(false)

  const userId = user?.id

  const { data: plan, isPending: planPending } = useActiveTrainingPlan(userId)

  const { data: weekDoneKm = 0 } = useQuery({
    queryKey: ['home-week-km', userId],
    queryFn: () => (userId ? fetchThisWeekDistanceKm(userId) : Promise.resolve(0)),
    enabled: !!userId,
  })

  const { data: featuredBadgeStatus = 'ready', refetch: refetchFeaturedBadge } = useQuery({
    queryKey: ['home-featured-badge', userId, plan?.id],
    queryFn: ({ queryKey }) => {
      const uid = queryKey[1] as string | undefined
      const planId = queryKey[2] as string | undefined
      if (!uid || !planId) return Promise.resolve('ready' as FeaturedWorkoutBadgeStatus)
      return fetchFeaturedWorkoutBadgeStatus(uid, planId)
    },
    enabled: !!userId && !!plan?.id,
  })

  const { data: weekHighlight, refetch: refetchWeekHighlight } = useQuery({
    queryKey: ['home-week-highlight', userId, plan?.id],
    queryFn: ({ queryKey }) => {
      const uid = queryKey[1] as string | undefined
      const planId = queryKey[2] as string | undefined
      if (!uid || !planId) return Promise.resolve(null)
      return fetchCurrentWeekHighlightScheduledWorkout(uid, planId)
    },
    enabled: !!userId && !!plan?.id,
  })

  useFocusEffect(
    useCallback(() => {
      if (userId && plan?.id) {
        void refetchFeaturedBadge()
        void refetchWeekHighlight()
      }
    }, [userId, plan?.id, refetchFeaturedBadge, refetchWeekHighlight])
  )

  useFocusEffect(
    useCallback(() => {
      let alive = true
      void (async () => {
        const flag = await AsyncStorage.getItem(PENDING_LOCATION_PROMPT_KEY)
        if (!alive || flag !== '1') return
        await AsyncStorage.removeItem(PENDING_LOCATION_PROMPT_KEY)
        setLocationModalOpen(true)
      })()
      return () => {
        alive = false
      }
    }, [])
  )

  const greetingName = profile?.username || user?.email?.split('@')[0] || 'bạn'
  const firstName = greetingName.split(/\s+/)[0] ?? greetingName

  const weekTargetKm = useMemo(() => (plan ? weekTargetKmFromPlan(plan) : 80), [plan])

  const weekDurationLabel = useMemo(() => {
    if (!plan) return '5h20m'
    const sec = plan.summary_total_duration_seconds
    if (!sec || !plan.summary_total_sessions) return '5h20m'
    const perWeek = (sec / plan.summary_total_sessions) * plan.sessions_per_week
    return formatDurationSeconds(Math.round(perWeek))
  }, [plan])

  const intensityWeek = useMemo(
    () =>
      plan
        ? formatIntensityLabel(plan.intensity as 'light' | 'moderate' | 'high')
        : 'Vừa',
    [plan]
  )

  const chartValues = useMemo(
    () => buildChartValues(plan ?? null, weekDoneKm, weekTargetKm),
    [plan, weekDoneKm, weekTargetKm]
  )

  const featured = useMemo(() => (plan ? featuredMetrics(plan) : null), [plan])

  const cardTitle = useMemo(() => {
    if (!plan) return ''
    if (weekHighlight) {
      const n = parseScheduledWorkoutNotes(weekHighlight.notes)
      return (
        n.workout_type ||
        plan.name ||
        `Đạp xe ${formatGoalLabel(plan.plan_goal as GoalKey)}`
      )
    }
    return plan.name || `Đạp xe ${formatGoalLabel(plan.plan_goal as GoalKey)}`
  }, [plan, weekHighlight])

  const cardDistanceKm = useMemo(() => {
    if (weekHighlight?.planned_distance_km != null) {
      return Number(weekHighlight.planned_distance_km)
    }
    return featured?.distanceKm ?? 0
  }, [weekHighlight, featured])

  const cardDurationLabel = useMemo(() => {
    if (weekHighlight?.planned_duration_seconds != null) {
      return formatDurationSeconds(Number(weekHighlight.planned_duration_seconds))
    }
    return featured?.durationLabel ?? '–'
  }, [weekHighlight, featured])

  const cardIntensityLabel = useMemo(() => {
    if (weekHighlight?.intensity) {
      return formatIntensityLabel(weekHighlight.intensity as IntensityKey)
    }
    return featured?.intensityLabel ?? '–'
  }, [weekHighlight, featured])

  const openFeaturedWorkout = useCallback(() => {
    if (weekHighlight?.id) {
      router.push(`/(screens)/workout-session-detail?id=${weekHighlight.id}` as never)
      return
    }
    router.push('/story' as never)
  }, [weekHighlight?.id])

  if (planPending && !plan) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F5F5F7]">
        <ActivityIndicator size="large" color="#C1F800" />
      </View>
    )
  }

  return (
    <>
      <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
        <View className="flex-row px-4 pt-2 items-center justify-between">
          <TouchableOpacity
            className="flex-row items-center flex-1"
            onPress={() => router.push(ERouteTable.USER)}
            activeOpacity={0.85}
          >
            <View className="w-12 h-12 rounded-full bg-white items-center justify-center mr-3 overflow-hidden border border-gray-100">
              {profile?.avatar_url ? (
                <Image
                  source={getAvatarSource(profile.avatar_url, profile.username ?? 'U')}
                  contentFit="cover"
                  style={{ width: 48, height: 48, borderRadius: 24 }}
                />
              ) : (
                <Ionicons name="person" size={22} color="#637381" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-[#212B36] text-base font-bold">
                Chào {firstName}!
              </Text>
              <Text className="text-[#637381] text-sm mt-0.5">
                Cùng nhau đạp xe nhé.
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            className="w-11 h-11 rounded-full bg-white items-center justify-center border border-gray-100"
            onPress={() => router.push('/(screens)/notifications' as never)}
            activeOpacity={0.85}
          >
            <Ionicons name="notifications-outline" size={22} color="#212B36" />
            <View className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#3B82F6]" />
          </TouchableOpacity>
        </View>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="px-4">

            <Text className="text-[#212B36] text-4xl font-bold mt-6">
              Hôm nay bạn{'\n'}sẵn sàng chưa?
            </Text>

            {plan && featured ? (
              <View className="mt-5">
                <FeaturedWorkoutHeroCard
                  heroSource={images.ride}
                  title={cardTitle}
                  distanceLabel={`${formatKmVi(cardDistanceKm)} km`}
                  durationLabel={cardDurationLabel}
                  intensityLabel={cardIntensityLabel}
                  badgeStatus={featuredBadgeStatus}
                  onPress={openFeaturedWorkout}
                  onPressArrow={openFeaturedWorkout}
                />
              </View>
            ) : (
              <View className="mt-5 bg-white rounded-[28px] overflow-hidden px-4 py-8 items-center border border-gray-100">
                <Image
                  source={require('~/assets/images/onboarding/img_1.png')}
                  contentFit="contain"
                  style={{ width: 220, height: 160 }}
                />
                <Text className="text-[#212B36] text-lg font-bold text-center mt-4">
                  Chưa có kế hoạch nào
                </Text>
                <Text className="text-[#637381] text-sm text-center mt-2 px-2 leading-5">
                  Tạo kế hoạch tập luyện phù hợp với mục tiêu của bạn
                </Text>
                <TouchableOpacity
                  className="mt-6 w-full bg-brandLime rounded-full py-4 items-center"
                  onPress={() => router.push(ERouteTable.PLAN_ONBOARDING)}
                  activeOpacity={0.9}
                >
                  <Text className="text-[#212B36] font-bold text-base">Tạo kế hoạch mới</Text>
                </TouchableOpacity>
              </View>
            )}

            <View className="mt-6 bg-white rounded-[24px] p-4 border border-gray-100 ">
              <View className="flex-row items-center mb-1">
                <View className="w-8 h-8 rounded-full bg-brandLime/30 items-center justify-center mr-2">
                  <Ionicons name="bicycle" size={18} color="#212B36" />
                </View>
                <Text className="text-[#212B36] font-bold text-base">Tuần này</Text>
              </View>
              <View className="flex-row justify-between mt-4">
                <View className="flex-1">
                  <Text className="text-[#637381] text-xs mb-1">Đạp xe</Text>
                  <Text className="text-[#212B36] font-bold text-sm">
                    <Text className="font-bold">{formatKmVi(weekDoneKm)} km</Text>
                    <Text className="text-[#9CA3AF] font-medium"> / {weekTargetKm}km</Text>
                  </Text>
                </View>
                <View className="flex-1 items-center">
                  <Text className="text-[#637381] text-xs mb-1">Thời gian</Text>
                  <Text className="text-[#212B36] font-bold text-sm">{weekDurationLabel}</Text>
                </View>
                <View className="flex-1 items-end">
                  <Text className="text-[#637381] text-xs mb-1">Cường độ</Text>
                  <Text className="text-[#212B36] font-bold text-sm">{intensityWeek}</Text>
                </View>
              </View>
              <WeeklyRideChart values={chartValues} highlightIndex={5} />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <LocationPermissionModal
        visible={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
      />
    </>
  )
}
