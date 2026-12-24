import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { CompanionAvatar } from '@/components/CompanionAvatar';
import { ListeningRings } from '@/components/ListeningRings';
import { COMPANION_WELCOME, startersFor } from '@/constants/content';
import { colors, radius, spacing } from '@/constants/theme';
import type { CompanionStyle, Profession } from '@/types';

/**
 * Shown on an empty conversation: a personal hello and one-tap conversation starters.
 * This is app text, not an AI message, and nothing is saved until the user sends something.
 */
export function ChatWelcome({
  companion,
  firstName,
  companionStyle,
  onPick,
  disabled,
  profession,
  age,
}: {
  companion: string;
  firstName: string;
  /** Not named `style`: FlatList overwrites a `style` prop on its empty component. */
  companionStyle: CompanionStyle;
  onPick: (text: string) => void;
  disabled?: boolean;
  /** Used only to suggest starters that fit their life. */
  profession?: Profession | null;
  age?: number | null;
}) {
  return (
    <View style={styles.wrap}>
      <ListeningRings size={60} rings={3} gap={13}>
        <CompanionAvatar name={companion} size={60} breathing />
      </ListeningRings>
      <AppText variant="title" center style={{ marginTop: 13 * 3 + spacing.md }}>
        {firstName ? `Hi ${firstName}, I'm ${companion}.` : `Hi, I'm ${companion}.`}
      </AppText>
      <AppText color={colors.textMuted} center style={styles.welcome}>
        {COMPANION_WELCOME[companionStyle]}
      </AppText>
      <AppText variant="label" color={colors.textMuted} style={{ marginTop: spacing.lg }}>
        Not sure where to start?
      </AppText>
      <View style={styles.starters}>
        {startersFor(profession, age).map((s) => (
          <Pressable
            key={s}
            onPress={() => onPick(s)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Say: ${s}`}
            style={({ pressed }) => [styles.starter, pressed && { backgroundColor: colors.sageSoft }]}>
            <AppText variant="label" color={colors.forest}>
              {s}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 13 * 3, paddingBottom: spacing.xs },
  welcome: { marginTop: spacing.sm, maxWidth: 320 },
  starters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    maxWidth: 360,
  },
  starter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.sageLight,
    backgroundColor: colors.white,
    minHeight: 44,
    justifyContent: 'center',
  },
});
