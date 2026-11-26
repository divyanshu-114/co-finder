import type { ComponentProps } from 'react';
import { Pressable, type ColorValue } from 'react-native';
import { router, Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/constants/colors';

type IconName = ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName, focusedName: IconName) {
  return function TabBarIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? focusedName : name} size={size} color={color as string} />;
  };
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: icon('home-outline', 'home'),
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/project/new')}
              accessibilityRole="button"
              accessibilityLabel="Create project"
              hitSlop={10}
              style={{ marginRight: 16 }}
            >
              <Ionicons name="add-circle" size={28} color={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: icon('search-outline', 'search') }} />
      <Tabs.Screen name="swap" options={{ title: 'Skill Swap', tabBarIcon: icon('swap-horizontal-outline', 'swap-horizontal') }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests', tabBarIcon: icon('mail-outline', 'mail') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  );
}
