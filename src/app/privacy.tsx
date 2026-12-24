import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { colors, spacing } from '@/constants/theme';

const SECTIONS = [
  {
    title: 'What we store',
    body: 'Your email and login details, the profile details you give us (the name NaVi calls you, age, occupation, your goals and interests, and any optional details you chose to add, such as your full name, gender, city, language and answers about your work or studies), your daily check-ins (mood, and any energy, sleep, stress, notes and answers you add), your daily activities, the small things your companion remembers (which you can see and delete), your conversations with NaVi, your jokes of the day and weekly reflections, your humour setting and your reminder preferences.',
  },
  {
    title: 'Why we store it',
    body: 'Only to run NaVi for you: to personalise greetings, daily steps and questions, help your companion understand you, show your progress, and keep your conversation history. Every detail beyond your name and age is optional, and you can change or remove it any time in Profile › Edit profile.',
  },
  {
    title: 'What stays on your phone',
    body: "Your login session (in secure storage) and a short copy of the last few days of activities, so ticks work offline. Mood notes and conversations are not kept on the phone. Logging out removes your session and permanently deletes the chats you had since you last logged in (what your companion remembers, your check-ins and your weekly reflections stay until you delete them). Closing the app without logging out keeps your chats. If the chats can't be deleted, for example because you are offline, NaVi tells you. Deleting your account also clears the activity copy.",
  },
  {
    title: 'Who can see it',
    body: 'Your data is private to your account. Database rules ensure each person can only access their own records. We do not sell your data and NaVi has no advertising trackers.',
  },
  {
    title: 'AI conversations',
    body: "To generate a reply, your first name, the name and style you chose for your companion, and the most recent messages of that conversation (up to 20) are sent securely from our server to an AI provider. To help it understand you, a short background is also sent: your occupation and the non-identifying answers about it (for example your year of study or field, what feels hardest and your goal), your goals and interests in NaVi, your humour setting, your country and preferred language, and today's mood, energy, sleep and stress if you checked in. Your full name, gender, city, school or company name, grades, marital status, who you live with, your notes and your answers to daily questions are never sent. If memory is on, the small things your companion remembers are sent too, and your message is briefly checked for new everyday things to remember (never health, trauma, loss, religion, money or other sensitive topics; messages about those are not checked at all). Messages that suggest you may be in danger are not sent to the AI: NaVi answers them with a fixed message pointing you to real help. The AI provider's terms apply to how it processes that data.",
  },
  {
    title: 'Joke of the day and weekly reflection',
    body: "Once a day, our server asks the AI to write a joke for you from your first name, occupation, interests, goals, language and humour setting. Your weekly reflection on Home is written from this week's check-ins (mood, stress and sleep) and how many small steps you completed, and, only if memory is on, from the messages you wrote to your companion this week (up to 40, shortened). Both are saved so they are made at most once a day, are visible only to you, and are deleted with your account. Switch memory off if you prefer the reflection to use your check-ins only.",
  },
  {
    title: 'Voice typing and voice check-ins',
    body: "Voice typing and Talk out loud use your phone's speech recognition; NaVi only receives the words, never audio. If you switch on voice check-in suggestions (Profile › Voice check-ins), NaVi also works out a few numbers while you speak (speaking speed, volume level, pauses and rhythm) and compares them with your usual numbers, which are stored only on your phone. No audio and no emotional profile is kept, and NaVi never claims to know how you feel: it may only ask, at most once a day, whether you want to check in. A mood you choose is used for that conversation only. It is saved to your check-in history only if you switch on \"Save\" for that check-in, and you can delete saved check-ins at any time. Switching the feature off forgets your usual numbers straight away.",
  },
  {
    title: 'How your companion talks',
    body: 'Your language and script, slang, roasting and mild-swearing settings (Profile › How your companion talks) are stored with your profile and sent to the AI with each message so it can talk the way you like. Only your broad life stage (for example 18–24) is used, never your exact age.',
  },
  {
    title: 'What your companion remembers',
    body: 'Your companion can remember small, everyday things you mention, such as a hobby, your studies, a goal or what stresses you at work, and tells you under the reply when it does. Everything it remembers is listed in Profile › What your companion remembers, where you can edit or delete any item, forget everything, or switch memory off. Sensitive topics are filtered out and never stored.',
  },
  {
    title: 'Talking out loud',
    body: "When you use voice, your phone's own speech service turns what you say into text, and your phone's voice reads replies aloud. On many Android phones the speech service is Google's, which may process the audio on its servers under Google's terms; NaVi uses on-device recognition whenever your phone offers it. NaVi itself never records or stores audio. Only the recognised text is sent and saved, exactly like a typed message. The microphone is only used while the circle shows it is listening, and only after you allow it.",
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
    body: 'You can delete your account from Profile › Delete account. Our server then permanently removes your login, profile, mood check-ins, activities, memories, conversations and reminder settings from our database. It is not just hidden, and it cannot be undone.',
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
