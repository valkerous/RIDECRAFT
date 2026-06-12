import React from 'react'
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

export default function AccountAboutScreen() {
  return (
    <SafeAreaView className="flex-1 bg-neutral">
      <View className="px-4 pb-2 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="w-11 h-11 rounded-full bg-white items-center justify-center">
          <Ionicons name="arrow-back" size={22} color="#1F2937" />
        </TouchableOpacity>
        <Text className="text-[#1F2937] font-semibold text-lg">Giới thiệu</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View className="px-4 mt-4">
          <Text className="text-[#1F2937] font-medium">
            {`Cyber Safety Training Game là một ứng dụng học tập tương tác giúp học sinh hiểu và rèn luyện kỹ năng an toàn trên không gian số thông qua các tình huống thực tế và trò chơi trắc nghiệm.

1. Bạn sẽ học được gì?
• Cách tạo mật khẩu mạnh và bảo vệ tài khoản.
• Nhận diện email lừa đảo và website giả.
• Bảo vệ quyền riêng tư trên mạng xã hội.
• Sử dụng Internet an toàn, đặc biệt với Wi-Fi công cộng.
• Bảo vệ dữ liệu cá nhân khỏi các rủi ro.

2. Tại sao nên sử dụng?
• Học thông qua trải nghiệm thực tế.
• Nội dung dễ hiểu, phù hợp với học sinh.
• Thiết kế dạng game hấp dẫn, có điểm số và phần thưởng.
• Giúp tạo thói quen sử dụng Internet an toàn.

3. Thông điệp
Học cách sử dụng Internet thông minh – An toàn – Có trách nhiệm.`}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
