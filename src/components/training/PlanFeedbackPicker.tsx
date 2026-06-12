import React from 'react'
import { Pressable, Text, View } from 'react-native'

export type PlanFeedbackKey = 'too_easy' | 'just_right' | 'bit_hard' | 'overloaded'

const OPTIONS: { key: PlanFeedbackKey; emoji: string; label: string }[] = [
  { key: 'too_easy', emoji: '😄', label: 'Quá dễ' },
  { key: 'just_right', emoji: '🙂', label: 'Vừa sức' },
  { key: 'bit_hard', emoji: '😐', label: 'Hơi khó' },
  { key: 'overloaded', emoji: '😓', label: 'Quá tải' },
]

type Props = {
  value: PlanFeedbackKey | null
  onChange: (key: PlanFeedbackKey) => void
}

export function PlanFeedbackPicker({ value, onChange }: Props) {
  return (
    <View className="flex-row justify-between mt-4">
      {OPTIONS.map((opt) => {
        const selected = value === opt.key
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            className="items-center flex-1"
          >
            <View
              className={`w-14 h-14 rounded-full items-center justify-center mb-2 ${
                selected ? 'bg-brandLime' : 'bg-[#F5F5F7]'
              }`}
            >
              <Text className="text-2xl">{opt.emoji}</Text>
            </View>
            <Text
              className={`text-xs text-center ${selected ? 'text-[#212B36] font-bold' : 'text-[#637381]'}`}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
