import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors } from '@/constants/theme';

/** A soft gradient circle with the first letter of the companion's chosen name. */
export function CompanionAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? 'N';
  return (
    <LinearGradient
      colors={[colors.sage, colors.blue]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      accessible={false}>
      <AppText style={{ color: colors.white, fontSize: size * 0.44, lineHeight: size * 0.56, fontWeight: '700' }}>
        {initial}
      </AppText>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
