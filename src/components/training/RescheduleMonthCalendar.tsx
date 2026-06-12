import React, { useMemo } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  formatMonthYearVi,
  localDateISO,
  monthCalendarGrid,
  parseLocalDate,
} from '@/utils/trainingDates'

export type RescheduleDayDot = 'done' | 'upcoming' | 'missed' | null

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

type Props = {
  year: number
  month: number
  selectedDateISO: string
  currentWorkoutDateISO: string
  dotsByDate: Record<string, RescheduleDayDot>
  minDateISO?: string
  onPrevMonth: () => void
  onNextMonth: () => void
  onSelectDate: (dateISO: string) => void
}

export function RescheduleMonthCalendar({
  year,
  month,
  selectedDateISO,
  currentWorkoutDateISO,
  dotsByDate,
  minDateISO,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: Props) {
  const todayISO = localDateISO(new Date())
  const cells = useMemo(() => monthCalendarGrid(year, month), [year, month])

  return (
    <View className="bg-white rounded-[20px] border border-gray-100 px-3 pt-4 pb-3">
      <View className="flex-row items-center justify-between px-1 mb-4">
        <View className="flex-row items-center">
          <Text className="text-[#212B36] font-bold text-base">{formatMonthYearVi(year, month)}</Text>
          <Ionicons name="chevron-down" size={18} color="#212B36" style={{ marginLeft: 4 }} />
        </View>
        <View className="flex-row">
          <Pressable
            onPress={onPrevMonth}
            className="w-9 h-9 rounded-full items-center justify-center"
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={20} color="#212B36" />
          </Pressable>
          <Pressable
            onPress={onNextMonth}
            className="w-9 h-9 rounded-full items-center justify-center"
            hitSlop={8}
          >
            <Ionicons name="chevron-forward" size={20} color="#212B36" />
          </Pressable>
        </View>
      </View>

      <View className="flex-row mb-2">
        {WEEKDAY_LABELS.map((label) => (
          <View key={label} className="flex-1 items-center">
            <Text className="text-[#637381] text-xs font-semibold">{label}</Text>
          </View>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {cells.map((cell) => {
          const { dateISO, inCurrentMonth } = cell
          const dayNum = parseLocalDate(dateISO).getDate()
          const isSelected = dateISO === selectedDateISO
          const isCurrent = dateISO === currentWorkoutDateISO
          const isToday = dateISO === todayISO
          const disabled = minDateISO != null && dateISO < minDateISO
          const dot = inCurrentMonth ? dotsByDate[dateISO] ?? null : null

          return (
            <Pressable
              key={dateISO}
              onPress={() => !disabled && onSelectDate(dateISO)}
              disabled={disabled}
              className="w-[14.28%] h-11 items-center justify-center"
            >
              <View
                className={`w-9 h-9 rounded-full items-center justify-center border-2 ${
                  isSelected
                    ? 'bg-brandLime border-brandLime'
                    : isCurrent
                      ? 'bg-white border-[#D1D5DB]'
                      : isToday
                        ? 'bg-white border-brandLime/50'
                        : 'border-transparent'
                } ${disabled ? 'opacity-30' : ''}`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    inCurrentMonth ? 'text-[#212B36]' : 'text-[#C4CDD5]'
                  } ${isSelected ? 'text-[#212B36]' : ''}`}
                >
                  {dayNum}
                </Text>
              </View>
              <View className="h-2 mt-0.5 justify-end">
                {dot === 'done' ? (
                  <View className="w-1.5 h-1.5 rounded-full bg-[#22C55E] self-center" />
                ) : dot === 'upcoming' ? (
                  <View className="w-1.5 h-1.5 rounded-full bg-[#FFCA28] self-center" />
                ) : dot === 'missed' ? (
                  <View className="w-1.5 h-1.5 rounded-full bg-[#EF4444] self-center" />
                ) : null}
              </View>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
