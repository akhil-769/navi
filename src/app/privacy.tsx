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
    title: 'What stays on your phone',
    body: 'Your login session (in secure storage) and a short copy of the last few days of activities, so ticks work offline. Mood notes and conversations are not kept on the phone. Logging out removes your session; deleting your account also clears the activity copy.',
  },
  {
    title: 'Who can see it',
    body: 'Your data is private to your account. Database rules ensure each person can only access their own records. We do not sell your data and NaVi has no advertising trackers.',
  },
  {
    title: 'AI conversations',
    body: "To generate a reply, your first name, the name and style you chose for your companion, and the most recent messages of that conversation (up to 20) are sent securely from our server to an AI provider. Nothing else from your profile or mood history is sent. Messages that suggest you may be in danger are not sent to the AI: NaVi answers them with a fixed message pointing you to real help. The AI provider's terms apply to how it processes that data.",
  },
  {
    title: 'Reminders',
    body: 'Reminders are scheduled on your phone itself, so no push service or notification token is involved. We only store which reminders (morning, evening) are on and the times you chose. You can turn them off at any time in Profile, or block notifications in your phone settings.',
  },
  {
    title: 'Reporting replies',
    body: 'If you report a reply, the reason you chose and any note are saved with that reply so the NaVi team can review it and make NaVi safer. Reports are deleted together with the conversation or your account.',
  },
  {
    title: 'Privacy lock',
    body: 'You can lock NaVi with your fingerprint or phone PIN, and hide it from screenshots and the recent-apps screen (Profile › Privacy lock). NaVi never sees your fingerprint or PIN; your phone checks them.',
  },
  {
    title: 'Deleting your data',
    body: 'You can delete your account from Profile › Delete account. Our server then permanently removes your login, profile, mood check-ins, activities, conversations and reminder settings from our database. It is not just hidden, and it cannot be undone.',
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
