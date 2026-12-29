import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { SideGlow } from '@/components/SideGlow';
import { colors, PHONE_WIDTH } from '@/constants/theme';

/**
 * Gives laptops and tablets the same NaVi as phones: in a browser every page is a phone-width column,
 * with the logo's dawn-to-sky colours on either side. The phone app itself is left as it is.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') return children;
  return (
    <LinearGradient
      colors={[colors.apricotLight, colors.paper, colors.skyLight]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={styles.around}>
      <SideGlow />
      <View style={styles.phone}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  around: { flex: 1, alignItems: 'center' },
  phone: {
    flex: 1,
    width: '100%',
    maxWidth: PHONE_WIDTH,
    overflow: 'hidden',
    backgroundColor: colors.background,
    boxShadow: '0 0 48px rgba(11, 31, 75, 0.14)',
  },
});
