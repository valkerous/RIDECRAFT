import React from 'react'
import { Pressable, Text, View } from 'react-native'
import type { PlanCalendarDotKind } from '@/services/homeTraining.service'

export type PlanDayCell = {
  dateISO: string
  shortLabel: string
  dateNum: string
  selected: boolean
  isToday: boolean
  dot: PlanCalendarDotKind
}

type Props = {
  days: PlanDayCell[]
  onSelectDate: (dateISO: string) => void
}

export function PlanDayCalendarStrip({ days, onSelectDate }: Props) {
  return (
    <View className="flex-row justify-between pt-2 pb-1">
      {days.map((d) => (
        <Pressable key={d.dateISO} onPress={() => onSelectDate(d.dateISO)} className="flex-1 items-center">
          <Text
            className={`text-[10px] font-semibold mb-1 ${
              d.selected ? 'text-white' : d.isToday ? 'text-[#212B36]' : 'text-[#637381]'
            }`}
          >
            {d.shortLabel}
          </Text>
          <View
            className={`w-9 h-9 rounded-full items-center justify-center border-2 ${
              d.selected
                ? 'bg-brandLime border-brandLime'
                : d.isToday
                  ? 'bg-white border-brandLime'
                  : 'bg-white border-transparent'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                d.selected ? 'text-[#212B36]' : d.isToday ? 'text-[#212B36]' : 'text-[#212B36]'
              }`}
            >
              {d.dateNum}
            </Text>
          </View>
          <View className="h-2 mt-1 justify-end">
            {d.dot === 'done' ? (
              <View className="w-1.5 h-1.5 rounded-full bg-[#22C55E] self-center" />
            ) : d.dot === 'upcoming' ? (
              <View className="w-1.5 h-1.5 rounded-full bg-[#FFCA28] self-center" />
            ) : null}
          </View>
        </Pressable>
      ))}
    </View>
  )
}
