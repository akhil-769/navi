import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, radius, spacing, tapArea } from '@/constants/theme';

type Props = { companion: string; items: string[]; onManage: () => void };

/** A quiet, honest note under a reply: what the companion will remember from it, with a way to change it. */
export function RememberedNote({ companion, items, onManage }: Props) {
  return (
    <View style={styles.note} accessibilityRole="summary">
      <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
        {companion} will remember: {items.join(' · ')}
      </AppText>
      <Pressable onPress={onManage} accessibilityRole="link" hitSlop={8} style={tapArea(10)}>
        <AppText variant="caption" color={colors.ink} style={styles.link}>
          Manage
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    maxWidth: '88%',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    backgroundColor: colors.skySoft,
  },
  link: { textDecorationLine: 'underline' },
});
