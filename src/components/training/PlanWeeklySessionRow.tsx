import React from 'react'
import { Text, View } from 'react-native'

type Props = {
  weekdayLabel: string
  title: string
  subtitle: string
  tone: 'done' | 'upcoming'
}

export function PlanWeeklySessionRow({ weekdayLabel, title, subtitle, tone }: Props) {
  const dayColor = tone === 'done' ? 'text-[#22C55E]' : 'text-[#F97316]'
  const dotClass = tone === 'done' ? 'bg-[#22C55E]' : 'bg-[#FFCA28]'

  return (
    <View className="flex-row items-center py-3 border-b border-gray-100 last:border-b-0">
      <Text className={`w-20 text-sm font-semibold ${dayColor}`}>{weekdayLabel}</Text>
      <View className="flex-1 pr-2">
        <Text className="text-[#212B36] font-bold text-sm">{title}</Text>
        <Text className="text-[#637381] text-xs mt-0.5">{subtitle}</Text>
      </View>
      <View className={`w-2 h-2 rounded-full ${dotClass}`} />
    </View>
  )
}
