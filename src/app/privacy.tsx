import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { colors, spacing } from '@/constants/theme';

const SECTIONS = [
  {
    title: 'What we store',
    body: 'Your email and login details, the profile details you give us (name, age, profession, optional qualification or designation, interests), your mood check-ins and notes, your daily activities, your conversations with NaVi and your reminder preferences.',
  },
  {
    title: 'Why we store it',
    body: 'Only to run NaVi for you: to personalise greetings and activities, show your progress, and keep your conversation history.',
  },
  {
    title: 'Who can see it',
    body: 'Your data is private to your account. Database rules ensure each person can only access their own records. We do not sell your data and NaVi has no advertising trackers.',
  },
  {
    title: 'AI conversations',
    body: "To generate replies, your recent messages in a conversation and your first name are sent securely from our server to an AI provider. The provider's terms apply to how that data is processed.",
  },
  {
    title: 'Reminders',
    body: 'Reminders are scheduled on your phone. You can turn them off at any time.',
  },
  {
    title: 'Deleting your data',
    body: 'You can delete your account from Profile. This permanently removes your account and all associated data from our database.',
  },
  {
    title: 'Age',
    body: 'NaVi is currently only for adults aged 18 and over.',
  },
  {
    title: 'Not a medical service',
    body: 'NaVi is a supportive companion. It is not a therapist, doctor or diagnostic tool, and it cannot provide emergency help.',
  },
];

export default function Privacy() {
  return (
    <Screen edges={['bottom']}>
      <AppText color={colors.textMuted}>
        We keep this short and clear. If anything here is unclear, please contact the NaVi team.
      </AppText>
      <View style={styles.list}>
        {SECTIONS.map((s) => (
          <Card key={s.title}>
            <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
              {s.title}
            </AppText>
            <AppText color={colors.textMuted}>{s.body}</AppText>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, marginTop: spacing.lg },
});
