import React from 'react'
import { Image, Text, View } from 'react-native'
import type { LeaderboardProfile } from '@/services/cyberSafetyGame.service'
import { getAvatarSource } from '@/utils/avatar'

type TopPodiumProps = {
  profiles: LeaderboardProfile[]
}

function PodiumSpot({
  index,
  profile,
}: {
  index: 0 | 1 | 2
  profile: LeaderboardProfile
}) {
  const medalColor = index === 0 ? '#F59E0B' : index === 1 ? '#A78BFA' : '#6B7280'
  const height = index === 0 ? 118 : index === 1 ? 98 : 92

  return (
    <View className="items-center" style={{ height }}>
      <View
        style={{
          width: 74,
          height: 74,
          borderRadius: 37,
          backgroundColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: medalColor,
        }}
      >
        <Image
          source={getAvatarSource(
            profile.avatar_url ?? null,
            profile.username ?? 'Player'
          )}
          style={{ width: 62, height: 62, borderRadius: 31 }}
        />
      </View>
      <Text className="text-[12px] font-bold text-gray-900 mt-2 text-center">
        {profile.username ?? 'Player'}
      </Text>
      <View
        style={{
          marginTop: 6,
          paddingHorizontal: 10,
          paddingVertical: 4,
          backgroundColor: '#F3F4F6',
          borderRadius: 999,
        }}
      >
        <Text className="text-[12px] font-semibold text-gray-700">
          {profile.total_points ?? 0} pts
        </Text>
      </View>
    </View>
  )
}

export default function TopPodium({ profiles }: TopPodiumProps) {
  const top3 = profiles.slice(0, 3)
  const [p1, p2, p3] = top3

  if (!p1 && !p2 && !p3) return null

  return (
    <View className="flex-row items-end justify-between px-4 mt-3">
      {p2 ? <PodiumSpot index={1} profile={p2} /> : <View style={{ height: 98 }} />}
      {p1 ? <PodiumSpot index={0} profile={p1} /> : <View style={{ height: 118 }} />}
      {p3 ? <PodiumSpot index={2} profile={p3} /> : <View style={{ height: 92 }} />}
    </View>
  )
}

