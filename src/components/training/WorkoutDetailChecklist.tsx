import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { WORKOUT_CHECKLIST_ITEMS } from '@/constants/workout-detail'

type Props = {
  checked: boolean[]
  checkedCount: number
  total: number
  readOnly?: boolean
  onToggle: (index: number) => void
}

export function WorkoutDetailChecklist({
  checked,
  checkedCount,
  total,
  readOnly = false,
  onToggle,
}: Props) {
  const displayCount = readOnly ? total : checkedCount

  return (
    <View>
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-lg font-bold text-[#212B36]">Checklist</Text>
        <Text className="text-lg font-bold text-[#212B36]">
          {displayCount}/{total}
        </Text>
      </View>

      <View className="gap-y-3">
        {WORKOUT_CHECKLIST_ITEMS.map((item, i) => {
          const isChecked = checked[i] || readOnly
          return (
            <TouchableOpacity
              key={item}
              className="flex-row items-center"
              onPress={() => onToggle(i)}
              activeOpacity={readOnly ? 1 : 0.7}
              disabled={readOnly}
            >
              <View
                className={`w-6 h-6 rounded-[6px] border items-center justify-center mr-3 ${
                  isChecked ? 'bg-brandLime border-brandLime' : 'border-[#9CA3AF] bg-transparent'
                }`}
              >
                {isChecked ? <Ionicons name="checkmark" size={16} color="#212B36" /> : null}
              </View>
              <Text className="text-[#212B36] text-base">{item}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}
