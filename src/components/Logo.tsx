import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors } from '@/constants/theme';

/** Simple NaVi mark: two soft overlapping circles ("listening") with the wordmark. */
export function Logo({ size = 88, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  return (
    <View style={styles.wrapper} accessibilityRole="image" accessibilityLabel="NaVi logo">
      <View style={{ width: size * 1.35, height: size }}>
        <LinearGradient
          colors={[colors.sage, colors.sageLight]}
          style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
        />
        <LinearGradient
          colors={[colors.blue, colors.blueLight]}
          style={[
            styles.circle,
            { width: size * 0.72, height: size * 0.72, borderRadius: size, left: size * 0.6, top: size * 0.14, opacity: 0.85 },
          ]}
        />
      </View>
      {showWordmark && (
        <AppText variant="display" color={colors.forest} style={{ marginTop: 12 }}>
          NaVi
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center' },
  circle: { position: 'absolute' },
});
