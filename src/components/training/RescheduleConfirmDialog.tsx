import React from 'react'
import { ActivityIndicator, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native'

type Props = {
  visible: boolean
  saving?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function RescheduleConfirmDialog({ visible, saving = false, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable className="flex-1 bg-black/50 items-center justify-center px-8" onPress={onCancel}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View className="bg-white rounded-[24px] px-6 py-6 w-full max-w-sm items-center">
            <Text className="text-[#212B36] font-bold text-lg mb-2">Dời lịch</Text>
            <Text className="text-[#637381] text-center text-base mb-6">
              Bạn có chắc chắn muốn dời lịch?
            </Text>
            <TouchableOpacity
              className="w-max bg-brandLime rounded-full py-4 px-4 items-center"
              onPress={onConfirm}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#212B36" />
              ) : (
                <Text className="text-[#212B36] font-bold text-base">Xác nhận</Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
