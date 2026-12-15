import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Disclaimer } from '@/components/Disclaimer';
import { Icon } from '@/components/Icon';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Screen } from '@/components/Screen';
import { CRISIS_GENERAL_GUIDANCE, CRISIS_LIMITATION, CRISIS_RESOURCES } from '@/constants/crisis';
import { colors, spacing } from '@/constants/theme';

/** Always-available crisis support information. Resources are configured in constants/crisis.ts. */
export default function CrisisSupport() {
  return (
    <Screen edges={['bottom']}>
      <AppText variant="heading">You don&apos;t have to go through this alone.</AppText>
      <AppText color={colors.textMuted} style={{ marginTop: spacing.sm }}>
        If you are thinking about harming yourself or you feel unsafe, please reach out for help right
        now.
      </AppText>

      <Card tone="sage" style={{ marginTop: spacing.xl }}>
        {CRISIS_GENERAL_GUIDANCE.map((g) => (
          <View key={g} style={styles.row}>
            <Icon name="heart-outline" size={18} color={colors.forest} />
            <AppText style={{ flex: 1 }}>{g}</AppText>
          </View>
        ))}
      </Card>

      {CRISIS_RESOURCES.length > 0 && (
        <View style={styles.list}>
          {CRISIS_RESOURCES.map((r) => (
            <Card key={r.name}>
              <AppText variant="bodyStrong">{r.name}</AppText>
              <AppText color={colors.textMuted} style={{ marginBottom: spacing.md }}>
                {r.description}
              </AppText>
              <View style={{ gap: spacing.sm }}>
                {r.phone && (
                  <PrimaryButton
                    title={`Call ${r.phone}`}
                    icon="call-outline"
                    onPress={() => Linking.openURL(`tel:${r.phone!.replace(/[^0-9+]/g, '')}`)}
                  />
                )}
                {r.url && (
                  <PrimaryButton
                    title="Visit website"
                    variant="secondary"
                    icon="open-outline"
                    onPress={() => Linking.openURL(r.url!)}
                  />
                )}
              </View>
            </Card>
          ))}
        </View>
      )}

      <View style={{ marginTop: spacing.xl }}>
        <Disclaimer text={CRISIS_LIMITATION} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: spacing.xs },
  list: { gap: spacing.md, marginTop: spacing.xl },
});
