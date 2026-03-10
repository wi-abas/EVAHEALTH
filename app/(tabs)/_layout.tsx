import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FontFamily } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export default function TabLayout() {
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: p.tabIconSelected,
        tabBarInactiveTintColor: p.tabIconDefault,
        // Poppins has tall ascenders; an explicit line height and a little
        // extra bar height stop labels being clipped (seen on web).
        tabBarLabelStyle: { fontFamily: FontFamily.medium, fontSize: 11, lineHeight: 14 },
        tabBarItemStyle: { paddingVertical: 4 },
        tabBarStyle: {
          borderTopColor: p.border,
          backgroundColor: p.background,
          ...(Platform.OS === 'web' ? { height: 64 } : null),
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <IconSymbol size={24} name="house.fill" color={color} /> }}
      />
      <Tabs.Screen
        name="cycle"
        options={{ title: 'Cycle', tabBarIcon: ({ color }) => <IconSymbol size={24} name="drop.fill" color={color} /> }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="chart.line.uptrend.xyaxis" color={color} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{ title: 'Eva', tabBarIcon: ({ color }) => <IconSymbol size={24} name="sparkles" color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="person.crop.circle.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}
