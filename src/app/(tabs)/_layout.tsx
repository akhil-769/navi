import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { Icon, type IconName } from '@/components/Icon';
import { useAppWidth, useWide } from '@/hooks/useAppWidth';
import { useReminderSync } from '@/hooks/useReminderSync';
import { ActivitiesProvider } from '@/providers/ActivitiesProvider';
import { MoodProvider } from '@/providers/MoodProvider';
import { colors, MAX_CONTENT, radius, SIDEBAR_WIDTH, spacing, typography } from '@/constants/theme';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'home', title: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'companion', title: 'Companion', icon: 'chatbubble-ellipses-outline', iconActive: 'chatbubble-ellipses' },
  { name: 'mood', title: 'Mood', icon: 'happy-outline', iconActive: 'happy' },
  { name: 'activities', title: 'Growth', icon: 'leaf-outline', iconActive: 'leaf' },
  { name: 'profile', title: 'Profile', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

/** On laptops the tabs become a side menu under the logo. */
const sideMenu = {
  tabBarPosition: 'left',
  tabBarLabelPosition: 'beside-icon',
  tabBarActiveBackgroundColor: colors.skySoft,
  tabBarLabelStyle: { ...typography.bodyStrong, marginLeft: spacing.md },
  tabBarItemStyle: { height: 52, borderRadius: radius.lg, marginVertical: 3, paddingHorizontal: spacing.md },
  tabBarStyle: {
    width: SIDEBAR_WIDTH,
    minWidth: SIDEBAR_WIDTH,
    paddingTop: 116,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.white,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  tabBarBackground: () => (
    <View style={{ paddingTop: spacing.xxl, paddingLeft: spacing.xl }}>
      <Logo size={56} />
    </View>
  ),
} as const;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const width = useAppWidth();
  const wide = useWide();
  useReminderSync();
  // Mood and activity data are shared by several tabs, and cleared when the user logs out.
  return (
    <MoodProvider>
      <ActivitiesProvider>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { ...typography.label, fontSize: width < 340 ? 10 : width < 360 ? 11 : 12, lineHeight: 16 },
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          // Explicit height so labels are never clipped; includes the system gesture-bar inset.
          height: 70 + insets.bottom,
          paddingTop: 6,
          // On wide screens the tabs line up with the content instead of stretching edge to edge.
          paddingHorizontal: Math.max(0, (width - MAX_CONTENT) / 2),
          paddingBottom: 8 + insets.bottom,
        },
        tabBarHideOnKeyboard: true,
        ...(wide ? sideMenu : null),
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
