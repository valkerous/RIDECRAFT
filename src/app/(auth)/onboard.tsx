import { ImageBackground, SafeAreaView, StatusBar, Text, View } from 'react-native'
import React, { useState } from 'react'
import { images } from '@/constants'
import AppButton from '@/components/common/AppButton'
import { useRouter } from 'expo-router'
import { ERouteTable } from '@/constants/route-table'

type Props = {}

type OnboardSlide = {
  title: string
  subtitle: string
  buttonLabel: string
  img: string
}

const SLIDES: OnboardSlide[] = [
  {
    title: `Kế hoạch đạp xe
được thiết kế cho bạn`,
    subtitle: 'Luyện tập thông minh hơn,\n' +
      'không chỉ đạp nhiều hơn.',
    buttonLabel: 'Tiếp theo',
    img: images.ob1
  },
  {
    title: 'Mỗi buổi tập đều có mục tiêu rõ ràng',
    subtitle: 'Giảm rủi ro chấn thương\n' +
      'tăng hiệu quả luyện tập.',
    buttonLabel: 'Tiếp theo',
    img: images.ob2
  },
  {
    title: 'Biết bạn đang tiến bộ ra sao sau từng buổi',
    subtitle: 'Vượt qua giới hạn hôm qua, trở thành\n' +
      'phiên bản tốt hơn hôm nay.',
    buttonLabel: 'Bắt đầu ngay!',
    img: images.ob3
  },
]

const OnboardScreen = ({}: Props) => {
  const router = useRouter()
  const [currentIndex, setCurrentIndex] = useState(0)

  const handleNext = () => {
    const isLast = currentIndex === SLIDES.length - 1
    if (isLast) {
      router.push(ERouteTable.SIGIN_IN)
      return
    }
    setCurrentIndex((prev) => Math.min(prev + 1, SLIDES.length - 1))
  }

  const slide = SLIDES[currentIndex]

  return (
    <ImageBackground source={slide.img} className="flex-1">
      <SafeAreaView className="flex-1" style={{ paddingTop: StatusBar.currentHeight }}>
        <View className="flex-1 w-full px-8 pb-8 justify-end">
          {/* Text block */}
          <View className="mb-10">
            <Text className="text-3xl leading-3xl font-bold text-white text-left">
              {slide.title}
            </Text>
            <Text className="text-base text-white text-left mt-2">
              {slide.subtitle}
            </Text>
          </View>

          {/* Pagination dots */}
          <View className="flex-row items-center space-x-2 mb-6">
            {SLIDES.map((_, index) => {
              const isActive = index === currentIndex
              return (
                <View
                  key={index}
                  className={`ml-1 rounded-full ${
                    isActive ? 'bg-primary-main w-2 h-2' : 'bg-[#FFFFFFA3] w-2 h-2'
                  }`}
                />
              )
            })}
          </View>

          {/* Action button */}
          <AppButton
            title={slide.buttonLabel}
            onPress={handleNext}
            className="mt-2 h-14"
          />
        </View>
      </SafeAreaView>
    </ImageBackground>
  )
}

export default OnboardScreen
