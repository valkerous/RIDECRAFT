import React from 'react'
import { Tabs } from 'expo-router'
import { View } from 'react-native'
import { Profile, Home, Stickynote, Activity } from 'iconsax-react-native'

const icons = {
  home: Home,
  user: Profile,
  stats: Activity,
  story: Stickynote,
}

type TabIconProps = {
  Icon: React.ElementType
  focused: boolean
}

const TabIcon = ({ Icon, focused }: TabIconProps) => {
  return (
    <View
      style={
        focused
          ? {
              paddingHorizontal: 12,
              paddingVertical: 12,
              borderRadius: 100,
              backgroundColor: '#B3F00B',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 4,
              height: 56,
              marginTop: 30,
              width: 56,
            }
          : {
              paddingHorizontal: 12,
              paddingVertical: 12,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 30,
              width: 56,
              height: 56,
              backgroundColor: '#FFFFFF',
              borderRadius: 100,
            }
      }
    >
      <Icon
        size={24}
        color={focused ? '#212B36' : '#212B36'}
        variant={focused ? 'Bold' :'Outline'}
      />
    </View>
  )
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }: { route: { name: string } }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 20,
          left: 20,
          right: 20,
          height: 70,
          borderRadius: 999,
          backgroundColor: '#212B36',
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          paddingHorizontal: 0,
          marginHorizontal: 75,
        },
        tabBarItemStyle: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarIcon: ({ focused }: { focused: boolean }) => {
          const Icon = icons[route.name as keyof typeof icons]
          return <TabIcon Icon={Icon} focused={focused} />
        },
      })}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="story" options={{ title: 'Story' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
      <Tabs.Screen name="user" options={{ title: 'User' }} />
    </Tabs>
  )
}
