import React from 'react'
import type { ImageSourcePropType } from 'react-native'
import { Text, TouchableOpacity, View, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { FeaturedWorkoutBadgeStatus } from '@/services/homeTraining.service'
import { FeaturedWorkoutStatusBadge } from '@/components/training/FeaturedWorkoutStatusBadge'

type Props = {
  heroSource: ImageSourcePropType
  title: string
  distanceLabel: string
  durationLabel: string
  intensityLabel: string
  badgeStatus?: FeaturedWorkoutBadgeStatus | null
  onPress: () => void
  onPressArrow?: () => void
}

export function FeaturedWorkoutHeroCard({
  heroSource,
  title,
  distanceLabel,
  durationLabel,
  intensityLabel,
  badgeStatus,
  onPress,
  onPressArrow,
}: Props) {
  const goArrow = onPressArrow ?? onPress

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      className="rounded-[28px] overflow-hidden bg-white"
      onPress={onPress}
    >
      <View className="h-[200px] w-full relative">
        <Image source={heroSource} className="w-full h-full object-cover" />
        <View className="absolute top-4 left-4 flex-row items-center bg-white/95 px-3 py-1.5 rounded-full">
          <Ionicons name="bicycle" size={18} color="#212B36" />
          <Text className="text-[#212B36] text-xs font-semibold ml-1.5">Luyện tập</Text>
        </View>
        {badgeStatus != null ? (
          <FeaturedWorkoutStatusBadge status={badgeStatus} className="absolute top-36 left-4" />
        ) : null}
      </View>
      <View className="bg-brandLime -mt-6 rounded-[24px] px-5 pt-5 pb-5">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-[#212B36] text-xl font-bold leading-6">{title}</Text>
          </View>
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-[#212B36] items-center justify-center"
            onPress={goArrow}
          >
            <View className="rotate-[-45deg]">
              <Ionicons name="arrow-forward" size={22} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>
        <View className="flex-row mt-5 justify-between">
          <View>
            <Text className="text-[#637381] text-xs mb-1">Đạp xe</Text>
            <Text className="text-[#212B36] font-bold text-base">{distanceLabel}</Text>
          </View>
          <View className="items-center">
            <Text className="text-[#637381] text-xs mb-1">Thời gian</Text>
            <Text className="text-[#212B36] font-bold text-base">{durationLabel}</Text>
          </View>
          <View className="items-end">
            <Text className="text-[#637381] text-xs mb-1">Cường độ</Text>
            <Text className="text-[#212B36] font-bold text-base">{intensityLabel}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  )
}
