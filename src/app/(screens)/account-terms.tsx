import React from 'react'
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

export default function AccountTermsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-neutral">
      <View className="px-4 pb-2 flex-row items-center justify-between">
        <TouchableOpacity onPress={() => router.back()} className="w-11 h-11 rounded-full bg-white items-center justify-center">
          <Ionicons name="arrow-back" size={22} color="#1F2937" />
        </TouchableOpacity>
        <Text className="text-[#1F2937] font-semibold text-lg">Điều khoản & Điều kiện</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View className="px-4 mt-4">
          <Text className="text-[#1F2937] font-medium">
            {`Cyber Safety Training Game là ứng dụng giáo dục giúp người dùng học về an toàn trên không gian số thông qua các bài học và trò chơi tương tác.

1. Đối tượng sử dụng
• Ứng dụng phù hợp cho học sinh từ 12 tuổi trở lên.
• Người dưới 18 tuổi nên có sự đồng ý của phụ huynh.

2. Mục đích sử dụng
• Cung cấp kiến thức về an toàn mạng.
• Nâng cao nhận thức và kỹ năng bảo vệ bản thân trên Internet.
• Ứng dụng không hướng dẫn tấn công mạng hoặc hacking.

3. Tài khoản người dùng
• Cung cấp thông tin chính xác khi đăng ký.
• Bảo mật tài khoản và mật khẩu.
• Không chia sẻ tài khoản với người khác.

4. Quy định sử dụng
• Không sử dụng ứng dụng cho mục đích gây hại.
• Không phát tán nội dung không phù hợp.
• Không can thiệp vào hệ thống hoặc dữ liệu của ứng dụng.

5. Nội dung và bản quyền
• Tất cả nội dung thuộc quyền sở hữu của Cyber Safety Training Game.
• Không được sao chép hoặc sử dụng lại khi chưa có sự cho phép.`}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
