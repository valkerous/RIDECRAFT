import React from 'react'
import { Text, View } from 'react-native'

type StatItem = {
  value: string
  unit: string
  label: string
}

type Props = {
  items: StatItem[]
}

export function PlanCompletionStatsCard({ items }: Props) {
  return (
    <View className="w-full flex-row bg-white rounded-[24px] px-2 py-5">
      {items.map((item, index) => (
        <View key={item.label} className="flex-1 flex-row items-center">
          {index > 0 ? <View className="w-px h-12 bg-gray-200" /> : null}
          <View className="flex-1 items-center px-1">
            <View className="flex-row items-baseline">
              <Text className="text-[#212B36] text-2xl font-bold">{item.value}</Text>
              <Text className="text-[#637381] text-sm ml-0.5">{item.unit}</Text>
            </View>
            <Text className="text-[#637381] text-xs text-center mt-1">{item.label}</Text>
          </View>
        </View>
      ))}
    </View>
  )
}
