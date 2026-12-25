/** Words on the landing page. Everything here must stay true of the app as it is today. */

/** What "I'm fine" can stand for, in the languages NaVi listens in. */
export const UNDERNEATH = [
  { text: 'I haven’t slept properly in days.', lang: 'en' },
  { text: 'నాకు ఒంటరిగా అనిపిస్తోంది.', lang: 'te' },
  { text: 'Everyone seems to be ahead of me.', lang: 'en' },
  { text: 'Intlo cheppalante bayam vestondi.', lang: 'te-Latn' },
  { text: 'बस कोई सुन ले।', lang: 'hi' },
  { text: 'I got what I wanted and feel nothing.', lang: 'en' },
];

export const PASSING_THOUGHTS = [
  { text: 'I just need to vent', lang: 'en' },
  { text: 'ఈరోజు చాలా అలసిపోయాను', lang: 'te' },
  { text: 'Bore kodthundi ra', lang: 'te-Latn' },
  { text: 'Something good happened today', lang: 'en' },
  { text: 'समझ नहीं आ रहा, कहाँ से शुरू करूँ', lang: 'hi' },
  { text: 'Repu exam undi, em chadavaledu', lang: 'te-Latn' },
  { text: "I can't switch off my thoughts", lang: 'en' },
];

/**
 * Example exchanges, taken from NaVi's own reviewed example set (data/conversations; ids kept here), without emoji.
 * The page says they are examples: they are not real people's chats and not live AI replies.
 */
export const EXAMPLES = [
  {
    id: 'conv_003',
    lang: 'en',
    label: 'Just listen',
    said: "I don't want advice. I just want someone to listen.",
    reply:
      "Okay. No fixing, no lecture. I'm here with you in this conversation. Tell it in whatever order it comes; it doesn't have to make sense yet.",
  },
  {
    id: 'emo_012',
    lang: 'te',
    label: 'తెలుగులో',
    said: 'నేను అందరితో నవ్వుతాను. కానీ ఒంటరిగా ఉన్నప్పుడు బాధగా ఉంటుంది.',
    reply:
      'అందరి మధ్య నవ్వగలగడం, ఒంటరిగా ఉన్నప్పుడు బాధగా అనిపించడం—ఈ రెండూ ఒకేసారి నిజం కావచ్చు. నీకు ఇక్కడ బాగున్నట్టు నటించాల్సిన అవసరం లేదు. ఈ మధ్య నీలో ఎక్కువగా పేరుకుపోయింది ఏమిటి?',
  },
  {
    id: 'personality/exam',
    lang: 'te-Latn',
    label: 'Exam panic',
    said: 'Repu exam undi, em chadavaledu',
    reply:
      'Oho, last-minute mission aa Panic avvaku. Syllabus or topics pampu—important parts first sort chesi, realistic revision plan cheddam.',
  },
  {
    id: 'emo_007',
    lang: 'hi',
    label: 'हिन्दी में',
    said: 'आज हर छोटी बात पर चिढ़ हो रही है।',
    reply:
      'ऐसे दिन आते हैं जब मन की ऊर्जा बहुत कम बचती है और छोटी बातें भी भारी लगती हैं। खुद को इसके लिए बुरा मत कहो। आज आराम और अपने लिए थोड़ा समय मिल पाया?',
  },
  {
    id: 'conv_008',
    lang: 'en',
    label: 'That quote didn’t help',
    said: "You keep giving me motivational quotes. That's not helping.",
    reply:
      "You're right to call that out. A quote can feel empty when you're dealing with something real. Let me slow down and understand what is actually happening instead of trying to cheer you up.",
  },
];

export const PROMISE =
  'You don’t need the right words. Start with one small piece of your day, in whichever language it comes. NaVi is made to stay with that before it suggests anything.';

export const EVERYDAY = [
  { title: 'Type it, or say it out loud', text: 'Talk hands-free when typing feels like too much. Your device’s speech service turns it into text, and NaVi never gets the recording.' },
  { title: 'One mood check-in a day', text: 'Pick a face, add a note if you like, and look back over your week.' },
  { title: 'Three small steps', text: 'Things like a five-minute break or a call to a friend. Skip any of them, no streaks to protect.' },
  { title: 'Humour that knows when to stop', text: 'Choose gentle, witty or dark. When the day is heavy, NaVi is told to leave the jokes out.' },
];

export const HONEST = [
  { title: 'It is an AI, and it says so.', text: 'NaVi is not a therapist or a doctor. It does not diagnose, and it does not replace the people in your life.' },
  { title: 'It asks how you feel. It isn’t meant to guess.', text: 'You choose your mood yourself, and you can always say it got you wrong.' },
  { title: 'You decide what it remembers.', text: 'Read, edit or delete each memory, or switch memory off. Logging out deletes that session’s chats. Deleting your account deletes everything.' },
];
