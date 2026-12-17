import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, radius, spacing } from '@/constants/theme';

/** Shown under a reply when the server detected possible crisis language. */
export function CrisisCard({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.card} accessibilityRole="alert">
      <View style={styles.row}>
        <Icon name="heart" size={18} color={colors.danger} />
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          If you are in danger, please call 112 now. For free support any time, call Tele-MANAS on 14416.
        </AppText>
      </View>
      <PrimaryButton title="Get help now" icon="medkit-outline" onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    marginVertical: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.dangerLight,
  },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
