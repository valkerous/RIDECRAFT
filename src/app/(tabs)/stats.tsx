import React, { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { LineChart, PieChart } from 'react-native-gifted-charts'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/context/auth-provider'
import { useNotificationCount } from '@/hooks/useNotificationCount'
import { AppHeader } from '@/components/common/AppHeader'
import {
  fetchClassificationForRange,
  fetchDistanceChartSeries,
  fetchStatsSummary,
  fetchWeekPlanProgress,
  type StatsRangeKey,
} from '@/services/statsTraining.service'

const RANGE_TABS: { key: StatsRangeKey; label: string }[] = [
  { key: 'week', label: 'Tuần' },
  { key: 'month', label: 'Tháng' },
  { key: '3months', label: '3 tháng' },
  { key: 'all', label: 'Tất cả' },
]

function formatKmVi(n: number) {
  return n.toFixed(1).replace('.', ',')
}

function formatDurationVi(total: number) {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  if (h <= 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h${m}m`
}

export default function StatsScreen() {
  const { width } = useWindowDimensions()
  const { user } = useAuth()
  const userId = user?.id
  const [range, setRange] = useState<StatsRangeKey>('week')
  const { unreadCount } = useNotificationCount()

  const chartWidth = Math.max(280, width - 40)

  const summaryQuery = useQuery({
    queryKey: ['stats-summary', userId, range],
    queryFn: () => fetchStatsSummary(userId!, range),
    enabled: !!userId,
  })

  const chartQuery = useQuery({
    queryKey: ['stats-chart', userId, range],
    queryFn: () => fetchDistanceChartSeries(userId!, range),
    enabled: !!userId,
  })

  const classificationQuery = useQuery({
    queryKey: ['stats-classification', userId, range],
    queryFn: () => fetchClassificationForRange(userId!, range),
    enabled: !!userId,
  })

  const planProgressQuery = useQuery({
    queryKey: ['stats-plan-progress', userId],
    queryFn: () => fetchWeekPlanProgress(userId!),
    enabled: !!userId,
  })

  const lineData = useMemo(() => {
    const raw = chartQuery.data ?? []
    if (raw.length === 0) {
      return [{ value: 0, label: '' }]
    }
    return raw.map((p) => ({
      value: p.value,
      label: p.label,
    }))
  }, [chartQuery.data])

  const lineSpacing = useMemo(() => {
    const n = Math.max(2, lineData.length)
    return (chartWidth - 56) / (n - 1)
  }, [chartWidth, lineData.length])

  const lineMax = useMemo(() => {
    const m = Math.max(1, ...lineData.map((d) => d.value))
    return Math.ceil(m / 5) * 5
  }, [lineData])

  const pieData = useMemo(() => {
    const slices = classificationQuery.data ?? []
    if (slices.length === 0) {
      return [{ value: 1, color: '#E8EAED', text: '' }]
    }
    return slices.map((s) => ({
      value: s.value,
      color: s.color,
      text: `${s.percent}%`,
    }))
  }, [classificationQuery.data])

  const openNotifications = useCallback(() => {
    router.push('/(screens)/notifications' as never)
  }, [])

  if (!userId) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F7] items-center justify-center" edges={['top']}>
        <Text className="text-[#637381]">Đăng nhập để xem thống kê</Text>
      </SafeAreaView>
    )
  }

  const summary = summaryQuery.data
  const planProgress = planProgressQuery.data
  const loading =
    summaryQuery.isLoading || chartQuery.isLoading || classificationQuery.isLoading

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F7]" edges={['top']}>
      <AppHeader title="Thống kê" unreadCount={unreadCount} />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-4 pb-28">

        <View className="flex-row rounded-full bg-white p-1 mb-6 border border-gray-100">
          {RANGE_TABS.map((tab) => {
            const active = range === tab.key
            return (
              <Pressable
                key={tab.key}
                onPress={() => setRange(tab.key)}
                className={`flex-1 py-2.5 rounded-full items-center ${
                  active ? 'bg-brandLime' : ''
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active ? 'text-[#212B36]' : 'text-[#637381]'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {loading ? (
          <View className="py-16 items-center">
            <ActivityIndicator size="large" color="#C1F800" />
          </View>
        ) : (
          <>
            <View className="flex-row flex-wrap justify-between mb-6">
              <View className="w-[48%] bg-white rounded-3xl p-4 mb-3 border border-gray-100">
                <View className="w-9 h-9 rounded-full bg-emerald-100 items-center justify-center mb-3">
                  <Ionicons name="location" size={18} color="#22C55E" />
                </View>
                <Text className="text-[#637381] text-xs mb-1">Tổng quãng đường</Text>
                <Text className="text-[#22C55E] text-xl font-bold">
                  {formatKmVi(summary?.totalDistanceKm ?? 0)} km
                </Text>
              </View>
              <View className="w-[48%] bg-white rounded-3xl p-4 mb-3 border border-gray-100">
                <View className="w-9 h-9 rounded-full bg-orange-100 items-center justify-center mb-3">
                  <Ionicons name="time-outline" size={18} color="#F97316" />
                </View>
                <Text className="text-[#637381] text-xs mb-1">Tổng thời gian</Text>
                <Text className="text-[#F97316] text-xl font-bold">
                  {formatDurationVi(summary?.totalDurationSeconds ?? 0)}
                </Text>
              </View>
              <View className="w-[48%] bg-white rounded-3xl p-4 border border-gray-100">
                <View className="w-9 h-9 rounded-full bg-blue-100 items-center justify-center mb-3">
                  <Ionicons name="checkmark-circle" size={18} color="#3B82F6" />
                </View>
                <Text className="text-[#637381] text-xs mb-1">Hoàn thành</Text>
                <Text className="text-[#3B82F6] text-xl font-bold">
                  {summary?.completedSessions ?? 0} buổi
                </Text>
              </View>
              <View className="w-[48%] bg-white rounded-3xl p-4 border border-gray-100">
                <View className="w-9 h-9 rounded-full bg-red-100 items-center justify-center mb-3">
                  <Ionicons name="flame" size={18} color="#EF4444" />
                </View>
                <Text className="text-[#637381] text-xs mb-1">Chuỗi hiện tại</Text>
                <Text className="text-[#EF4444] text-xl font-bold">
                  {summary?.streakDays ?? 0} ngày
                </Text>
              </View>
            </View>

            <View className="bg-white rounded-3xl p-4 mb-6 border border-gray-100 overflow-hidden">
              <Text className="text-[#212B36] font-bold text-base mb-1">
                Quãng đường theo ngày
              </Text>
              <Text className="text-[#637381] text-xs mb-2">
                {range === 'week'
                  ? 'Tuần này (T2 – CN)'
                  : range === 'month'
                    ? '30 ngày gần nhất'
                    : range === '3months'
                      ? 'Gom theo tuần'
                      : 'Theo tháng'}
              </Text>
              <View className="items-center -ml-2">
                <LineChart
                  areaChart
                  curved
                  data={lineData}
                  width={chartWidth}
                  height={200}
                  spacing={range === 'all' ? Math.min(lineSpacing, 32) : lineSpacing}
                  initialSpacing={12}
                  endSpacing={12}
                  color="#C1F800"
                  thickness={3}
                  startFillColor="#C1F800"
                  endFillColor="#C1F800"
                  startOpacity={0.35}
                  endOpacity={0.05}
                  hideDataPoints={lineData.length > 14}
                  dataPointsColor="#212B36"
                  dataPointsRadius={3}
                  maxValue={lineMax}
                  yAxisThickness={0}
                  xAxisThickness={0}
                  rulesType="solid"
                  rulesColor="#F0F2F5"
                  yAxisTextStyle={{ color: '#637381', fontSize: 10 }}
                  xAxisLabelTextStyle={{ color: '#637381', fontSize: 10 }}
                  pointerConfig={{
                    pointerStripColor: '#C1F800',
                    pointerStripWidth: 2,
                    pointerColor: '#212B36',
                    radius: 5,
                    pointerLabelWidth: 100,
                    pointerLabelHeight: 28,
                    activatePointersOnLongPress: false,
                    autoAdjustPointerLabelPosition: true,
                    pointerLabelComponent: (items: { value: number }[]) => (
                      <View className="bg-[#212B36] px-2 py-1 rounded-lg">
                        <Text className="text-white text-xs font-semibold">
                          {formatKmVi(items[0]?.value ?? 0)} km
                        </Text>
                      </View>
                    ),
                  }}
                />
              </View>
            </View>

            {planProgress ? (
              <View className="bg-white rounded-3xl p-4 mb-6 border border-gray-100">
                <Text className="text-[#212B36] font-bold text-base mb-4">Tiến độ kế hoạch</Text>
                <View className="flex-row items-center">
                  <View className="mr-4">
                    <PieChart
                      donut
                      innerRadius={38}
                      radius={52}
                      data={[
                        {
                          value: Math.max(0.01, planProgress.progressPercent),
                          color: '#22C55E',
                        },
                        {
                          value: Math.max(0.01, 100 - planProgress.progressPercent),
                          color: '#E8EAED',
                        },
                      ]}
                      isAnimated
                      centerLabelComponent={() => (
                        <Text className="text-[#212B36] text-lg font-bold">
                          {planProgress.progressPercent}%
                        </Text>
                      )}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[#212B36] font-semibold text-base mb-1">
                      {formatKmVi(planProgress.doneKm)} km / {formatKmVi(planProgress.targetKm)} km
                    </Text>
                    <Text className="text-[#637381] text-sm">
                      {planProgress.completedSessions}/{Math.max(1, planProgress.plannedSessions)}{' '}
                      buổi trong tuần
                    </Text>
                  </View>
                </View>
                <View
                  className={`mt-4 rounded-2xl px-3 py-3 flex-row items-start ${
                    planProgress.onTrack ? 'bg-emerald-50' : 'bg-amber-50'
                  }`}
                >
                  <View className="mr-2 mt-0.5">
                    <Ionicons
                      name={planProgress.onTrack ? 'checkmark-circle' : 'alert-circle'}
                      size={20}
                      color={planProgress.onTrack ? '#22C55E' : '#D97706'}
                    />
                  </View>
                  <Text
                    className={`flex-1 text-sm leading-5 ${
                      planProgress.onTrack ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    {planProgress.onTrack
                      ? 'Bạn đang theo đúng kế hoạch! Cố gắng duy trì nhé.'
                      : 'Cố gắng hoàn thành thêm buổi hoặc km để bám sát mục tiêu tuần này.'}
                  </Text>
                </View>
              </View>
            ) : null}

            <View className="bg-white rounded-3xl p-4 mb-4 border border-gray-100">
              <Text className="text-[#212B36] font-bold text-base mb-4">Phân loại</Text>
              {(classificationQuery.data?.length ?? 0) === 0 ? (
                <Text className="text-[#637381] text-sm text-center py-6">
                  Chưa có buổi hoàn thành trong khoảng thời gian này.
                </Text>
              ) : (
                <View className="flex-row items-center">
                  <View className="mr-2">
                    <PieChart
                      donut
                      innerRadius={40}
                      radius={56}
                      data={pieData}
                      isAnimated
                    />
                  </View>
                  <View className="flex-1 pl-1">
                    {(classificationQuery.data ?? []).map((s) => (
                      <View key={s.label} className="flex-row items-center mb-3 last:mb-0">
                        <View
                          className="w-3 h-3 rounded-full mr-2"
                          style={{ backgroundColor: s.color }}
                        />
                        <Text className="text-[#212B36] text-sm flex-1">{s.label}</Text>
                        <Text className="text-[#212B36] font-bold text-sm">{s.percent}%</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </>
        )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
