import React from 'react'
import { Text, TouchableOpacity, View, Image } from 'react-native'
import { images } from '@/constants'

type Props = {
  headline: string
  description: string
  onAddPress: () => void
}

export function PlanEmptyDayCard({ headline, description, onAddPress }: Props) {
  return (
    <View className="bg-white rounded-[28px] border border-gray-100 px-6 py-8 items-center">
      <Image
        source={images.noDayWork}
        className="w-52 h-36"
      />
      <Text className="text-[#212B36] text-lg font-bold text-center mt-4">{headline}</Text>
      <Text className="text-[#637381] text-sm text-center mt-2 leading-5 px-1">{description}</Text>
      <TouchableOpacity
        className="mt-6 w-full bg-gray-100 rounded-full py-3.5 items-center"
        onPress={onAddPress}
        activeOpacity={0.85}
      >
        <Text className="text-[#212B36] font-semibold text-sm">Thêm buổi tập</Text>
      </TouchableOpacity>
    </View>
  )
}
