import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator, ImageBackground,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useAuth } from '@/context/auth-provider'
import {
  fetchPlanSummaryStats,
  markTrainingPlanCompleted,
  type PlanSummaryStats,
} from '@/services/planCompletion.service'
import { PlanCompletionStatsCard } from '@/components/training/PlanCompletionStatsCard'
import { formatKmInt } from '@/utils/planFormat'
import { ERouteTable, planSummaryPath } from '@/constants/route-table'
import { images } from '@/constants'

export default function PlanCompletedCelebrationScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ planId: string | string[] }>()
  const planId = Array.isArray(params.planId) ? params.planId[0] : params.planId
  const { user } = useAuth()
  const userId = user?.id

  const [stats, setStats] = useState<PlanSummaryStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!planId || !userId) return

    let cancelled = false

    void (async () => {
      const s = await fetchPlanSummaryStats(userId, planId)
      if (cancelled) return
      if (s) {
        await markTrainingPlanCompleted(planId, userId)
        setStats(s)
      }
      setLoading(false)
    })()

    return () => {
      cancelled = true
    }
  }, [planId, userId])

  const openSummary = useCallback(() => {
    if (!planId) return
    router.push(planSummaryPath(planId) as never)
  }, [planId, router])

  const openNewPlan = useCallback(() => {
    router.replace(ERouteTable.PLAN_ONBOARDING as never)
  }, [router])

  if (!planId) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center" style={{ backgroundColor: '#001E0A' }}>
        <Text className="text-white">Thiếu mã kế hoạch</Text>
      </SafeAreaView>
    )
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center" style={{ backgroundColor: '#001E0A' }}>
        <ActivityIndicator color="#C1F800" size="large" />
      </SafeAreaView>
    )
  }

  if (!stats) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-6" style={{ backgroundColor: '#001E0A' }}>
        <Text className="text-white text-center mb-4">Không tải được dữ liệu kế hoạch</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-brandLime font-semibold">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const planTitle = stats.planName.includes('tuần')
    ? stats.planName
    : `Kế hoạch ${stats.durationWeeks} tuần`

  return (
    <ImageBackground source={images.bgSuccess} className="flex-1">
      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <View className="flex-1 px-6 pt-8">
          <Text className="text-white text-3xl font-bold text-center">Xin chúc mừng!</Text>
          <Text className="text-white text-lg text-center mt-2">Bạn đã hoàn thành</Text>
          <Text className="text-white text-lg font-bold text-center mt-1">{planTitle}</Text>

          <View className="h-80 mt-6 mb-6" />

          <PlanCompletionStatsCard
            items={[
              {
                value: formatKmInt(stats.totalDistanceKm),
                unit: 'km',
                label: 'Tổng quãng đường',
              },
              {
                value: String(stats.totalSessions),
                unit: 'buổi',
                label: 'Tổng số buổi',
              },
              {
                value: String(stats.longestStreakDays),
                unit: 'ngày',
                label: 'Chuỗi dài nhất',
              },
            ]}
          />

          <Text className="text-white text-xl font-bold text-center mt-8">
            Bạn thật tuyệt vời! 👏
          </Text>
          <Text className="text-white/90 text-base text-center mt-3 leading-6 px-2">
            Hãy cùng xem lại hành trình của bạn và tiếp tục chinh phục thử thách mới
          </Text>
        </View>

        <View className="px-6 pb-4 gap-3">
          <TouchableOpacity
            className="bg-brandLime rounded-full py-4 items-center"
            onPress={openSummary}
          >
            <Text className="text-[#212B36] font-bold text-base">Xem tổng kết</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="rounded-full py-4 items-center border border-brandLime/60"
            onPress={openNewPlan}
          >
            <Text className="text-brandLime font-semibold text-base">Tiếp tục kế hoạch mới</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </ImageBackground>
  )
}
