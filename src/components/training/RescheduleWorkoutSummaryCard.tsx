import React from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { formatPlannedDistanceKm } from '@/constants/workout-detail'
import { formatWeekdayMonthDayVi } from '@/utils/trainingDates'

type Props = {
  title: string
  scheduledDateISO: string
  distanceKm: number | null
}

export function RescheduleWorkoutSummaryCard({ title, scheduledDateISO, distanceKm }: Props) {
  return (
    <View className="bg-white rounded-[20px] px-4 py-4 flex-row items-center border border-gray-100">
      <View className="w-12 h-12 rounded-full bg-brandLime items-center justify-center mr-3">
        <Ionicons name="bicycle" size={24} color="#212B36" />
      </View>
      <View className="flex-1">
        <Text className="text-[#212B36] font-bold text-base" numberOfLines={1}>
          {title}
        </Text>
        <View className="flex-row justify-between mt-1 pr-1">
          <Text className="text-[#637381] text-sm flex-1 mr-2" numberOfLines={1}>
            {formatWeekdayMonthDayVi(scheduledDateISO)}
          </Text>
          <Text className="text-[#637381] text-sm font-medium">
            {formatPlannedDistanceKm(distanceKm)}
          </Text>
        </View>
      </View>
    </View>
  )
}
