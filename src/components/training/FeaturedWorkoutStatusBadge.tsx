import React from 'react'
import { Text, View } from 'react-native'
import type { FeaturedWorkoutBadgeStatus } from '@/services/homeTraining.service'

const BADGE_BG: Record<FeaturedWorkoutBadgeStatus, string> = {
  ready: 'bg-[#FFCA28]',
  missed: 'bg-[#F97316]',
  completed: 'bg-[#22C55E]',
}

const BADGE_TEXT: Record<FeaturedWorkoutBadgeStatus, string> = {
  ready: 'text-[#212B36]',
  missed: 'text-white',
  completed: 'text-white',
}

const BADGE_LABEL: Record<FeaturedWorkoutBadgeStatus, string> = {
  ready: 'Sẵn sàng',
  missed: 'Bỏ lỡ',
  completed: 'Hoàn thành',
}

type Props = {
  status: FeaturedWorkoutBadgeStatus
  /** Mặc định: góc dưới ảnh hero card. Truyền `absolute top-36 left-4` cho card home. */
  className?: string
}

export function FeaturedWorkoutStatusBadge({
  status,
  className = 'absolute bottom-4 left-4',
}: Props) {
  return (
    <View className={`${className} px-3 py-1.5 rounded-full ${BADGE_BG[status]}`}>
      <Text className={`text-xs font-bold ${BADGE_TEXT[status]}`}>{BADGE_LABEL[status]}</Text>
    </View>
  )
}
