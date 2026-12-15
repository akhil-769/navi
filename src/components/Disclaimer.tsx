import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/constants/theme';

export function Disclaimer({ text }: { text: string }) {
  return (
    <View style={styles.box}>
      <Icon name="information-circle-outline" size={18} color={colors.textMuted} />
      <AppText variant="caption" color={colors.textMuted} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.creamDeep,
  },
  text: { flex: 1 },
});
