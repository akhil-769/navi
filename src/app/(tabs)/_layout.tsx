import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { useReminderSync } from '@/hooks/useReminderSync';
import { ActivitiesProvider } from '@/providers/ActivitiesProvider';
import { MoodProvider } from '@/providers/MoodProvider';
import { colors, typography } from '@/constants/theme';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'home', title: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'companion', title: 'Companion', icon: 'chatbubble-ellipses-outline', iconActive: 'chatbubble-ellipses' },
  { name: 'mood', title: 'Mood', icon: 'happy-outline', iconActive: 'happy' },
  { name: 'activities', title: 'Activities', icon: 'checkmark-circle-outline', iconActive: 'checkmark-circle' },
  { name: 'profile', title: 'Profile', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  useReminderSync();
  // Mood and activity data are shared by several tabs, and cleared when the user logs out.
  return (
    <MoodProvider>
      <ActivitiesProvider>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontFamily: typography.label.fontFamily, fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          // Explicit height so labels are never clipped; includes the system gesture-bar inset.
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: 8 + insets.bottom,
        },
        tabBarHideOnKeyboard: true,
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? t.iconActive : t.icon} size={24} color={String(color)} />
            ),
          }}
        />
      ))}
    </Tabs>
      </ActivitiesProvider>
    </MoodProvider>
  );
}
