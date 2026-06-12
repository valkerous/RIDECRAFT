import React, { useCallback, useEffect, useState, type ComponentProps } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/context/auth-provider'
import { fetchPlanSummaryStats, type PlanSummaryStats } from '@/services/planCompletion.service'
import { PlanFeedbackPicker, type PlanFeedbackKey } from '@/components/training/PlanFeedbackPicker'
import { formatDurationHm, formatKmDecimal } from '@/utils/planFormat'
import { ERouteTable } from '@/constants/route-table'

export default function PlanSummaryScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ planId: string | string[] }>()
  const planId = Array.isArray(params.planId) ? params.planId[0] : params.planId
  const { user } = useAuth()
  const userId = user?.id

  const [stats, setStats] = useState<PlanSummaryStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<PlanFeedbackKey | null>('just_right')

  useEffect(() => {
    if (!planId || !userId) return
    void fetchPlanSummaryStats(userId, planId).then((s) => {
      setStats(s)
      setLoading(false)
    })
  }, [planId, userId])

  const openNewPlan = useCallback(() => {
    router.replace(ERouteTable.PLAN_ONBOARDING as never)
  }, [router])

  if (!planId) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <Text className="text-[#637381]">Thiếu mã kế hoạch</Text>
      </SafeAreaView>
    )
  }

  if (loading || !stats) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center">
        <ActivityIndicator size="large" color="#C1F800" />
      </SafeAreaView>
    )
  }

  const plannedKm =
    stats.plannedDistanceKm > 0
      ? Math.round(stats.plannedDistanceKm)
      : Math.round(stats.totalDistanceKm * 1.1) || 1

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3">
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} className="w-10">
          <Ionicons name="chevron-back" size={26} color="#212B36" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-lg font-bold text-[#212B36] mr-10">
          Tổng kết kế hoạch
        </Text>
      </View>

      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        <View className="flex-row justify-between mb-4">
          <Text className="text-[#637381] text-sm">
            Thời gian:{' '}
            <Text className="text-[#212B36] font-bold">{stats.durationWeeks} tuần</Text>
          </Text>
          <Text className="text-[#637381] text-sm">{stats.dateRangeLabel}</Text>
        </View>

        <View className="flex-row items-center bg-white rounded-[24px] p-5 mb-4 border border-gray-100">
          <View className="w-24 h-24 rounded-full border-[10px] border-brandLime items-center justify-center mr-4">
            <Text className="text-[#212B36] text-xl font-bold">{stats.progressPercent}%</Text>
          </View>
          <View className="flex-1">
            <Text className="text-[#637381] text-sm mb-2">Hoàn thành kế hoạch</Text>
            <Text className="text-[#212B36] font-bold text-base mb-1">
              {stats.totalSessions} /{stats.plannedSessions} buổi
            </Text>
            <Text className="text-[#212B36] font-bold text-base">
              {formatKmDecimal(stats.totalDistanceKm)} /{plannedKm} km
            </Text>
          </View>
        </View>

        <View className="bg-white rounded-[24px] px-4 py-2 mb-4 border border-gray-100">
          <Text className="text-[#212B36] font-bold text-base py-3">Hiệu suất của bạn</Text>
          <PerformanceRow
            icon="stats-chart"
            iconColor="#3B82F6"
            label="Tổng quãng đường"
            value={`${formatKmDecimal(stats.totalDistanceKm)}km`}
          />
          <View className="h-px bg-gray-100" />
          <PerformanceRow
            icon="time-outline"
            iconColor="#FFCA28"
            label="Tổng thời gian"
            value={formatDurationHm(stats.totalDurationSeconds)}
          />
          <View className="h-px bg-gray-100" />
          <PerformanceRow
            icon="bar-chart-outline"
            iconColor="#FF5630"
            label="Số buổi hoàn thành"
            value={`${stats.totalSessions} buổi`}
          />
        </View>

        <View className="bg-white rounded-[24px] px-4 py-4 mb-8 border border-gray-100">
          <Text className="text-[#212B36] font-bold text-base">Bạn cảm thấy kế hoạch này:</Text>
          <PlanFeedbackPicker value={feedback} onChange={setFeedback} />
        </View>
      </ScrollView>

      <View className="px-4 pb-8 pt-2">
        <TouchableOpacity
          className="bg-brandLime rounded-full py-4 items-center"
          onPress={openNewPlan}
        >
          <Text className="text-[#212B36] font-bold text-base">Kế hoạch mới</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

function PerformanceRow({
  icon,
  iconColor,
  label,
  value,
}: {
  icon: ComponentProps<typeof Ionicons>['name']
  iconColor: string
  label: string
  value: string
}) {
  return (
    <View className="flex-row items-center py-3">
      <View className="w-10 h-10 rounded-xl bg-[#F5F5F7] items-center justify-center mr-3">
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <Text className="flex-1 text-[#637381] text-base">{label}</Text>
      <Text className="text-[#212B36] font-bold text-base">{value}</Text>
    </View>
  )
}
