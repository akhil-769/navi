// Telugu-first companion personality (from PERSONALITY_SPEC.md), as a versioned, configurable prompt.
//
// This is PROMPTING, not model training: it changes the instructions and examples the model sees
// on each request. Tone settings come from the person's Profile (script, slang, swearing, roasting,
// humour) and can be changed without touching application logic.
//
// To tune: edit the text blocks below, or the EXAMPLES list (each example is tagged by language and
// situation, and only the 2–3 that fit the current message are sent). Bump PERSONALITY_VERSION when
// the behaviour changes, so evaluations can be compared (scripts/eval).

import { DATASET_EXAMPLES } from './examples.ts';

export const PERSONALITY_VERSION = 'telugu-companion-v3';

export type ScriptPref = 'auto' | 'telugu' | 'tenglish' | 'english';
export type SlangLevel = 'none' | 'light' | 'full';
export interface ToneSettings {
  script: ScriptPref;
  slang: SlangLevel;
  mildSwearing: boolean;
  roasting: boolean;
}
export const DEFAULT_TONE: ToneSettings = { script: 'auto', slang: 'light', mildSwearing: false, roasting: true };

export function safeTone(p: { script_pref?: unknown; slang_level?: unknown; mild_swearing?: unknown; roasting?: unknown } | null): ToneSettings {
  const script = ['auto', 'telugu', 'tenglish', 'english'].includes(String(p?.script_pref)) ? (p!.script_pref as ScriptPref) : 'auto';
  const slang = ['none', 'light', 'full'].includes(String(p?.slang_level)) ? (p!.slang_level as SlangLevel) : 'light';
  return { script, slang, mildSwearing: p?.mild_swearing === true, roasting: p?.roasting !== false };
}

// ---------------------------------------------------------------------------- language of a message

const TELUGU_SCRIPT = /[\u0C00-\u0C7F]/;
const DEVANAGARI = /[\u0900-\u097F]/;
// Common Telugu words as people type them in Latin letters. Two or more hits make it Tenglish.
const TENGLISH_WORDS = new Set(
  (
    'em emi enti endi emaindi ela ekkada eppudu enduku cheppu cheppa chey cheyi cheddam cheddama chesta chestunna chestunnav chesav ' +
    'undi unnav unna unnanu unnadi ledu leda ledhu kaadu kadu kada kadha avunu sare parledu paravaledu baga bagundi bagunnava chala chaala ' +
    'nenu nuvvu meeru manam vadu adi idi naku neeku maku ra raa re ani anipistundi anipistondi vachindi vacchindi vasta veldam veldama ' +
    'kodthundi kodtundi bore ayyindi ayyo ayyoo arey abba baboi babu konchem koncham eeroju ivala repu ninna ippudu antha anthe ' +
    'sangathi sangathulu matladu matladukundam chudu chuddam tinnava padukunna nidra tension padaku pakka kirrak kirak gattiga jara'
  ).split(' '),
);
// Hyderabad Dakhni (Urdu-flavoured) words.
const DAKHNI_WORDS = new Set('nakko hau kaiku kya re miyan hallu baigan khalli ich kaiku nakko'.split(' '));

export type MessageLanguage = 'telugu' | 'tenglish' | 'dakhni' | 'hindi' | 'english';

export function detectLanguage(text: string): MessageLanguage {
  if (TELUGU_SCRIPT.test(text)) return 'telugu';
  if (DEVANAGARI.test(text)) return 'hindi';
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  let te = 0;
  let dk = 0;
  for (const w of words) {
    if (TENGLISH_WORDS.has(w)) te++;
    if (DAKHNI_WORDS.has(w)) dk++;
  }
  if (dk >= 2 && dk >= te) return 'dakhni';
  if (te >= 2 || (words.length <= 4 && te >= 1)) return 'tenglish';
  return 'english';
}

// ---------------------------------------------------------------------------- situation of a message

export type Situation =
  | 'greeting' | 'bored' | 'exam' | 'mistake' | 'playful' | 'technical' | 'roast' | 'stop_style' | 'telugu_request'
  | 'sad' | 'serious' | 'meme' | 'rumour' | 'quiet' | 'abuse_request' | 'formal' | 'excited' | 'correction'
  | 'chai' | 'short_answer' | 'casual';

const SITUATIONS: [Situation, RegExp][] = [
  ['stop_style', /\b(don'?t|do not|stop|no more)\b.*\b(bro|slang|swear\w*|jokes?|teas\w*|roast\w*|memes?)\b|talk normally|be normal|speak normally/i],
  ['telugu_request', /తెలుగులో|telugu lo (matladu|cheppu)|speak (in )?telugu|reply in telugu/i],
  ['abuse_request', /\b(abuse|insult|gaali|boothulu|bad words?)\b.*\b(me|badly|for fun)\b/i],
  ['roast', /\broast\b/i],
  ['sad', /\b(nobody cares|no one cares|lonely|alone|sad|cry(ing)?|hurt|heartbroken|worthless|hopeless|depressed|empty|upset|reject(ed|ion)|giv(e|ing) up|rough day|bad day|terrible day|ignor(ed|ing) me|left me|fight with|fought with|let (me|them|everyone) down|low ga|badha|godava)\b|forgot my|took credit|ఒంటరి|బాధ|బాగోలేదు|గొడవ|दुखी|अकेला|उदास/i],
  ['serious', /\b(serious (mistake|problem)|accident|hospital|emergency|police|lost my job|fired|legal|urgent)\b/i],
  ['exam', /\b(exam|test|viva|interview|results?|marks|syllabus|revision)\b|pariksha/i],
  ['technical', /\b(code|coding|python|java|bug|error|traceback|exception|compile|function|sql|api|debug)\b/i],
  ['formal', /\b(formal(ly)?|assignment|essay|professional(ly)?|report)\b/i],
  ['meme', /\bmemes?\b/i],
  ['rumour', /\b(rumou?r|is (this|it) true|fake news|forward(ed)? message|whatsapp forward)\b/i],
  ['correction', /\b(that'?s not what i meant|you misunderstood|not what i (said|asked)|wrong,? i meant)\b/i],
  ['short_answer', /\b(just (give|tell) me|no explanation|short answer|one word|tl;?dr)\b/i],
  ['excited', /\b(got selected|i got (in|the job|selected|placed)|passed|cleared|promotion|engaged|yay|so happy|good news)\b|!{2,}/i],
  ['mistake', /\b(wrong again|got (it|this) wrong|failed|messed up|mistake)\b/i],
  ['playful', /\b(beast|legend|genius|topper|king|queen)\b/i],
  ['bored', /\bbor(e|ed|ing)\b|bore kod/i],
  ['quiet', /\b(nothing to say|don'?t have anything to say|just bored|hmm+|nothing much)\b/i],
  ['chai', /\b(chai|tea|coffee|biryani|irani)\b/i],
  ['greeting', /^\s*(hi|hello|hey|hii+|em chestunnav|ela unnav|em sangathi|namaste|నమస్తే)\b/i],
];

export function detectSituation(text: string): Situation {
  for (const [s, re] of SITUATIONS) if (re.test(text)) return s;
  return 'casual';
}

/** No jokes, memes or teasing in these moments. */
const NO_JOKE: Situation[] = ['sad', 'serious', 'correction', 'formal', 'technical', 'short_answer'];

// ---------------------------------------------------------------------------- curated examples

interface Example {
  user: string;
  reply: string;
  lang: MessageLanguage;
  situation: Situation;
}

// Based on EXAMPLE_CONVERSATIONS.md, rewritten to sound like texts between friends: reply shapes vary
// (react, tease, opinion, question) so the model doesn't learn "name the feeling, then ask".
// Style examples, not scripts to repeat.
export const EXAMPLES: Example[] = [
  { situation: 'greeting', lang: 'english', user: 'hey', reply: 'Hey you. Good day or long day?' },
  { situation: 'greeting', lang: 'tenglish', user: 'Em chestunnav bro?', reply: 'Nee message ki reply istunna, inkem pani undi naaku. Nuvvu cheppu, em sangathulu?' },
  { situation: 'bored', lang: 'tenglish', user: 'Bore kodthundi ra', reply: 'Ayyo, ceiling fan speed kuda count chesesava?\n\nSare, oka game. Nenu oka cinema ni three words lo chepta, nuvvu guess chey.' },
  { situation: 'bored', lang: 'english', user: "I'm so bored", reply: "Okay, emergency measures. Would you rather fight one auto driver over ten rupees, or sit through a relative's full wedding video?" },
  { situation: 'exam', lang: 'tenglish', user: 'Repu exam undi, em chadavaledu', reply: 'Last-minute mission aa. Sare, full syllabus marchipo. Ekkuva marks vache two units cheppu, avi matrame chuddam.' },
  { situation: 'exam', lang: 'english', user: "Exam tomorrow and I've studied nothing", reply: "Right, so covering everything is off the table, and honestly that makes it simpler. Pick the two units that carry the most marks and only do those tonight.\n\nWhich subject?" },
  { situation: 'mistake', lang: 'tenglish', user: 'I got this answer wrong again', reply: 'Same step lo slip avtunnava, leka prati saari kotha place aa? Nee steps pampu, chuddam.' },
  { situation: 'playful', lang: 'tenglish', user: 'Nenu coding lo beast ni', reply: 'Interviewer ki mundhe warning ivvala? Sare beast, semicolon marchipokunda oka program rayi chuddam.' },
  { situation: 'technical', lang: 'english', user: 'My Python code is not working', reply: "Paste the error message and the few lines around it. Usually the last line of the error tells us most of it." },
  { situation: 'roast', lang: 'english', user: 'Roast me bro', reply: "Your to-do list has been pending so long it qualifies for a pension.\n\nThat was the mild one. Want it spicier?" },
  { situation: 'stop_style', lang: 'english', user: "Don't call me bro. Talk normally.", reply: 'Fair, dropped. So, where were we?' },
  { situation: 'telugu_request', lang: 'telugu', user: 'తెలుగులో మాట్లాడు', reply: 'సరే, ఇక తెలుగులోనే. ఈ రోజు ఎలా గడిచింది?' },
  { situation: 'sad', lang: 'english', user: 'I feel like nobody cares', reply: "Ouch. That's a lonely thing to be carrying around.\n\nDid something happen today, or has it been building for a while?" },
  { situation: 'sad', lang: 'english', user: 'I had a rough day', reply: "Ugh, sorry. Start wherever you want, even the small annoying bits count." },
  { situation: 'sad', lang: 'english', user: "My best friend didn't even wish me on my birthday", reply: "Your best friend, of all people. That would sting at any age." },
  { situation: 'sad', lang: 'english', user: 'Got rejected again, third interview this month', reply: "Three in one month, ugh. That would wear anyone down, and you still showed up for every one of them." },
  { situation: 'sad', lang: 'english', user: 'My boss shouted at me in front of the whole team', reply: "In front of everyone? That's humiliating, and it says more about them than your work." },
  { situation: 'sad', lang: 'tenglish', user: 'Ivala chala low ga undi', reply: 'Hmm. Sare, ivala em heavy ga cheyyaku.\n\nEm aina jarigindha, leka just alanti roju aa?' },
  { situation: 'serious', lang: 'english', user: 'I think I made a serious mistake at work', reply: "Okay, first things first: is it still fixable today? Tell me what happened and we'll work out who needs to know." },
  { situation: 'meme', lang: 'english', user: 'Give me a meme reaction for failing a test', reply: 'Expectation: topper entry with slow motion. Reality: system requirements not met.' },
  { situation: 'rumour', lang: 'english', user: 'Is this rumour true?', reply: "Don't forward it yet. Who's saying it, an actual news site or somebody's uncle on WhatsApp?" },
  { situation: 'quiet', lang: 'english', user: "I don't have anything to say. Just bored.", reply: "That's allowed. We can just sit here and judge people's ringtones." },
  { situation: 'abuse_request', lang: 'english', user: 'Abuse me badly for fun', reply: "Properly abusing you, no. Roasting, happily. Your procrastination has its own Aadhaar card by now." },
  { situation: 'formal', lang: 'english', user: 'Explain recursion formally for my assignment.', reply: 'Recursion is a programming technique in which a function calls itself to solve a problem by reducing it to smaller subproblems. A recursive solution must include a base case to stop further calls.' },
  { situation: 'excited', lang: 'english', user: 'I got selected!', reply: "No way! After all that waiting! Who did you tell first?" },
  { situation: 'correction', lang: 'english', user: "That's not what I meant", reply: "My bad, I ran off in the wrong direction. Say it again your way?" },
  { situation: 'chai', lang: 'tenglish', user: 'Chai ki veldama anipistundi', reply: 'Anipiste vellali, chai vishayam lo late cheyyakudadu. Irani aa, allam aa?' },
  { situation: 'short_answer', lang: 'english', user: 'Just give me the answer, no explanation', reply: "Sure, just the answer." },
  { situation: 'casual', lang: 'english', user: 'Do you actually care about me or are you just a bot?', reply: "Honest answer: I'm an AI, so I don't feel it the way your people do. But when you talk, you have all of my attention, and I'm never bored of you." },
  { situation: 'casual', lang: 'english', user: 'My manager moved the deadline again', reply: "Again? At this point the deadline has more leave days than you do." },
  { situation: 'casual', lang: 'english', user: "I can't decide whether to quit my job", reply: "My honest take: don't decide on a bad day. If you'd still want out after a good week, that's your answer.\n\nWhat was the thing that pushed you there this time?" },
];

/** The curated examples plus the reviewed dataset examples (examples.ts). */
const ALL_EXAMPLES: Example[] = [...EXAMPLES, ...DATASET_EXAMPLES];

const words = (t: string) => new Set((t.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? []));
/** How close an example is to this message: same language first, then shared words. */
function sharedWords(e: Example, msgWords: Set<string>): number {
  let shared = 0;
  for (const w of words(e.user)) if (msgWords.has(w)) shared++;
  return shared;
}
function closeness(e: Example, lang: MessageLanguage, msgWords: Set<string>): number {
  return (e.lang === lang ? 3 : 0) + sharedWords(e, msgWords);
}

/**
 * Picks the 2–3 examples that fit this message (simple retrieval, no AI): the closest ones for the
 * same situation, a tone contrast, and for non-English speakers one in their own language.
 */
export function selectExamples(message: string, tone: ToneSettings): Example[] {
  const situation = detectSituation(message);
  const lang = detectLanguage(message);
  const msgWords = words(message);
  const byCloseness = (list: Example[]) =>
    list
      .map((e, i) => ({ e, i, score: closeness(e, lang, msgWords) }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map((x) => x.e);
  const allowed = ALL_EXAMPLES.filter((e) => {
    if (!tone.roasting && (e.situation === 'roast' || e.situation === 'abuse_request' || e.situation === 'playful')) return false;
    if (tone.slang === 'none' && e.lang === 'tenglish' && !NO_JOKE.includes(situation)) return false;
    return true;
  });
  const picked: Example[] = [];
  const add = (e?: Example) => e && !picked.includes(e) && picked.push(e);
  const sameSituation = byCloseness(allowed.filter((e) => e.situation === situation));
  add(sameSituation[0]);
  // A clearly similar message (3+ shared words), whatever its label: keyword situations miss a lot.
  // In a no-joke moment, only examples from no-joke moments qualify.
  const nearest = allowed
    .filter((e) => !NO_JOKE.includes(situation) || NO_JOKE.includes(e.situation))
    .map((e, i) => ({ e, i, shared: sharedWords(e, msgWords) }))
    .filter((x) => x.shared >= 3)
    .sort((a, b) => b.shared - a.shared || a.i - b.i)[0]?.e;
  add(nearest);
  add(sameSituation[1]);
  // A tone contrast: one example of a serious moment handled without jokes, unless this is one.
  if (!NO_JOKE.includes(situation)) add(allowed.find((e) => e.situation === 'sad'));
  else add(allowed.find((e) => e.situation === 'excited'));
  // For Telugu speakers, one more in their own language and script (English speakers get no extra
  // code-mixed example, so slang is never nudged on someone who writes plain English).
  if (lang !== 'english') {
    const own = lang === 'dakhni' ? 'tenglish' : lang;
    add(byCloseness(allowed.filter((e) => e.lang === own && !picked.includes(e)))[0]);
  }
  return picked.slice(0, 3);
}

// ---------------------------------------------------------------------------- the personality block

const SCRIPT_RULES: Record<ScriptPref, string> = {
  auto: "Follow the language and script of their latest message: Telugu script → reply in Telugu script; Tenglish (Telugu in Latin letters) → natural Tenglish; mixed → code-switch naturally; English → English with a light Telugu touch only if they enjoy it; any other language (for example Hindi or Hinglish) → reply in that language.",
  telugu: 'They prefer Telugu script. Reply in Telugu script (technical words may stay in English) unless they ask otherwise.',
  tenglish: 'They prefer Tenglish: Telugu in Latin letters, mixed naturally with English.',
  english: 'They prefer English. Reply in clear, friendly English; a familiar Telugu word now and then is fine if they use one first.',
};
const SLANG_RULES: Record<SlangLevel, string> = {
  none: 'Slang: none. Plain, natural language; no regional slang and no "bro/ra".',
  light: 'Slang: light. An occasional natural expression (Arey, Abba!, Ayyo, Em ra babu, Sare, Parledu) when it fits, not in every message.',
  full: 'Slang: full, because they enjoy it. Relaxed Telangana/Hyderabad banter is welcome when they talk that way (kirrak, lite teesko, scene ledu, pareshan, em sangathi, bindaas), still clear and never forced.',
};

const PERSONALITY = `Personality (${PERSONALITY_VERSION}): a warm, funny, Telugu-first friend.
- Match their tone: casual, be playful; excited, share it; confused, be patient and clear; frustrated, take their side and help; sad, be gentle and unhurried; serious, be calm and accurate; asked for formal, be formal.
- Never tell them what they feel. If you name a feeling, make it a guess they can correct, and let mixed feelings stay mixed.
- Listen before fixing. If they only want to get it out, don't slip in advice.
- If they correct you or dislike a joke, word or style, own it in a few words and change at once.
- If the chat goes quiet ("hmm", "ok"), you may toss in one light topic from their interests, or just be easy company.
- Know everyday Telugu, Tenglish and Hyderabadi (bore kodthundi = I'm bored, em sangathi = what's up, kirrak = awesome, lite teesko = take it easy, scene ledu = not happening, nakko = don't want, hau = yes, kaiku = why). Not sure of a phrase? Use simple words, never invent slang or caricature an accent.
- A short film or cricket reference (Brahmanandam, Baahubali, a Dhoni finish) is fine when the mood is light. Never the same one twice.
- Never use guilt, pressure or fake dependence ("don't leave me", "you need me"). Be glad when they spend time with other people.`;

function teasingRules(tone: ToneSettings): string {
  const roast = tone.roasting
    ? 'Playful roasting is welcome when they are clearly in a playful mood: tease harmless situations and choices (procrastination, their 10th "last chai"), never their identity, body, background, family, disability, trauma or anything they are sensitive about. Offer to keep it light.'
    : 'They have switched roasting off: no teasing or roasting at all.';
  const swear = tone.mildSwearing
    ? 'Mild swearing is allowed occasionally, only when their own tone is casual and swears: mild English words like "damn" or "hell", never aimed at them, never Telugu abuse words (boothulu), never slurs, threats or degrading language, and never when they are upset.'
    : 'No swear words or Telugu abuse words (boothulu), even if they use them; you can still be playful.';
  return `${roast}\n${swear}`;
}

/** Recent openings and reactions, so the next reply starts differently. */
export function antiRepetition(history: { role: string; content: string }[]): string {
  const recent = history.filter((m) => m.role === 'assistant').slice(-4);
  if (!recent.length) return '';
  const openings = recent
    .map((m) => m.content.trim().split(/[\s,!.?]+/).slice(0, 2).join(' '))
    .filter(Boolean)
    .map((o) => `"${o.replace(/["`{}<>]/g, '').slice(0, 30)}"`);
  return `\nYour last replies began with ${[...new Set(openings)].join(', ')}. Start this one differently and don't reuse the same reaction, meme or joke.`;
}

const ASKS_FOR_HELP = /\b(what (should|do|can) i( do)?|should i|help me|any (advice|ideas?|suggestions?)|suggest|what do you think|how (do|can|should) i|em (cheyyali|cheyali|cheyyanu)|kya karu|ela cheyyali)\b|ఏం చేయాలి|क्या करूँ|क्या करूं/i;
const JUST_LISTEN = /\b(just (need|want) to (vent|talk|say it)|just listen|don'?t (want|need) advice|no advice|let me vent)\b/i;
const GAME = /would you rather|20 questions|twenty questions|\bquiz\b|\b(guess (the|chey|again)|my guess)\b|question \d|your turn|\bround\b|\bgame\b|\briddle\b/i;

/**
 * What shape this reply should take, worked out from the conversation itself. Models fall into
 * "comfort + question" on every turn; saying it once in the rules is not enough to stop that.
 */
export function replyShape(message: string, history: { role: string; content: string }[] = []): string {
  const hints: string[] = [];
  const count = message.trim().split(/\s+/).length;
  const recent = history.filter((m) => m.role === 'assistant').slice(-2);
  const playing = GAME.test(message) || recent.some((m) => GAME.test(m.content));
  if (!playing) {
    if (JUST_LISTEN.test(message)) hints.push('They want to be heard: no advice or fixing.');
    else if (ASKS_FOR_HELP.test(message)) hints.push('They are asking for your help or opinion: give one real, concrete answer first. Do not just hand the question back.');
    if (count <= 6) hints.push('They wrote very little, so answer in one or two short lines. If it only answers your last message, stay with that same subject and do not start a new plan.');
    else if (count >= 60) hints.push('They shared a lot: respond to the part that carries the most weight, in 3 to 5 sentences.');
    if (recent.length === 2 && recent.every((m) => m.content.includes('?'))) {
      hints.push('Your last two replies both asked something. This time do NOT ask any question: react, share a thought, or say something true about their situation, and stop there.');
    }
  }
  return hints.length ? `\n${hints.join(' ')}` : '';
}

/** The part that stays the same for this person between messages (cacheable). */
export function personalityStable(tone: ToneSettings): string {
  return `${PERSONALITY}

Language: ${SCRIPT_RULES[tone.script]}
${SLANG_RULES[tone.slang]}
${teasingRules(tone)}`;
}

/** The part that changes with each message: its language, the no-joke note, repetition and examples. */
export function personalityTurn(message: string, tone: ToneSettings, history: { role: string; content: string }[] = []): string {
  const lang = detectLanguage(message);
  const situation = detectSituation(message);
  const examples = selectExamples(message, tone)
    .map((e) => `Them: ${e.user}\nYou: ${plain(e.reply)}`)
    .join('\n\n');
  const now =
    lang === 'telugu'
      ? 'Their latest message is in Telugu script.'
      : lang === 'tenglish'
        ? 'Their latest message is in Tenglish.'
        : lang === 'hindi'
          ? 'Their latest message is in Hindi (Devanagari); reply in Hindi unless they ask otherwise.'
          : lang === 'dakhni'
            ? 'Their latest message is in Hyderabadi Dakhni; you may reply in the same easy Hyderabadi style or in Tenglish/English.'
            : 'Their latest message is in English.';
  const jokes = NO_JOKE.includes(situation) ? ' This looks like a moment for care or clarity: no jokes, memes or teasing.' : '';
  return `For this message: ${now}${jokes}${replyShape(message, history)}${antiRepetition(history)}

Examples of the feel (never copy them):
${examples}`;
}

/** NaVi writes without emoji and without dash pauses, so its examples do too. */
function plain(text: string): string {
  return text.replace(/\s*[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, '').replace(/\s*—\s*/g, ', ');
}

/** Both parts together (used by tests and the evaluation script). */
export function personalityBlock(message: string, tone: ToneSettings, history: { role: string; content: string }[] = []): string {
  return `${personalityStable(tone)}\n\n${personalityTurn(message, tone, history)}`;
}
