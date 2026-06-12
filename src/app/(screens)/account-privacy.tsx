import React from 'react'
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

export default function AccountPrivacyScreen() {
  return (
    <SafeAreaView className="flex-1 bg-neutral">
      <View className="px-4 pb-2 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="w-11 h-11 rounded-full bg-white items-center justify-center">
          <Ionicons name="arrow-back" size={22} color="#1F2937" />
        </TouchableOpacity>
        <Text className="text-[#1F2937] font-semibold text-lg">Chính sách bảo mật</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View className="px-4 mt-4">
          <Text className="text-[#1F2937] font-medium">
            {`1. Chấp nhận điều khoản
Bằng việc truy cập và sử dụng ứng dụng này, bạn đồng ý tuân thủ các điều khoản và điều kiện được nêu dưới đây.

2. Tuyên bố từ chối trách nhiệm
Nội dung trên ứng dụng chỉ mang tính chất giáo dục và tham khảo.

3. Dữ liệu người dùng và quyền riêng tư
• Chúng tôi chỉ thu thập dữ liệu cần thiết để vận hành tính năng.
• Chúng tôi cam kết bảo mật thông tin cá nhân.
• Dữ liệu được ẩn danh khi phân tích tổng hợp.

4. Quyền sở hữu trí tuệ
Mọi nội dung, hình ảnh, mã nguồn và thiết kế giao diện đều thuộc quyền sở hữu của dự án.

5. Giới hạn trách nhiệm
Chúng tôi nỗ lực đảm bảo hệ thống ổn định; tuy nhiên không chịu trách nhiệm cho sự cố đến từ thiết bị hoặc mạng của người dùng.

6. Thay đổi điều khoản
Chính sách có thể cập nhật theo quá trình phát triển; thay đổi có hiệu lực ngay khi được đăng tải trên ứng dụng.`}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
