// Phase 14 unit tests: voice cues, suggestion rules, personality and check-in parsing.
// Run: npm run test:phase14   (bundles the TypeScript with esbuild, then runs with node:test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = mkdtempSync(join(tmpdir(), 'navi-p14-'));
async function load(entry, name) {
  const file = join(out, `${name}.mjs`);
  await build({ entryPoints: [join(root, entry)], bundle: true, platform: 'node', format: 'esm', outfile: file, logLevel: 'error', alias: { '@': join(root, 'src') } });
  return import(pathToFileURL(file).href);
}
const cues = await load('src/lib/voiceCues.ts', 'cues');
const persona = await load('supabase/functions/companion-chat/personality.ts', 'persona');
const prompt = await load('supabase/functions/companion-chat/prompt.ts', 'prompt');
process.on('exit', () => rmSync(out, { recursive: true, force: true }));

/** An utterance of `words` words over `seconds`, with an optional volume level. */
function utterance(words, seconds, volume = null, gapAt = -1, gapMs = 0) {
  const t0 = 1_000_000;
  const results = [];
  let t = t0;
  const step = (seconds * 1000) / words;
  for (let i = 1; i <= words; i++) {
    t += step + (i === gapAt ? gapMs : 0);
    results.push({ t, words: i });
  }
  return { speechStart: t0, results, volumes: volume === null ? [] : Array(20).fill(volume) };
}
const sample = (...a) => cues.extractCues(utterance(...a));

// ---------------------------------------------------------------- cue extraction
test('speed, volume and pauses are worked out from timing only', () => {
  const s = sample(10, 4, 6);
  assert.equal(s.words, 10);
  assert.equal(s.wordsPerMinute, 150);
  assert.equal(s.volume, 6);
  assert.equal(s.pauses, 0);
  const p = sample(10, 4, null, 5, 2600);
  assert.ok(p.longestPauseMs >= 2600 && p.pauses === 1, 'a long gap is a pause');
  assert.equal(p.volume, null, 'no volume on the web');
});
test('too-short utterances say nothing', () => {
  assert.equal(sample(3, 4), null);
  assert.equal(sample(6, 1), null);
  assert.equal(cues.extractCues({ speechStart: null, results: [], volumes: [] }), null);
});
test('word timings are used when the phone provides them', () => {
  const s = cues.extractCues({
    speechStart: 0,
    results: [{ t: 500, words: 2 }, { t: 3000, words: 6 }],
    volumes: [],
    segments: [0, 300, 600, 2000, 2300, 2600].map((t) => ({ startTimeMillis: t, endTimeMillis: t + 250 })),
  });
  assert.equal(s.pauses, 1, 'the 1.15 s gap between words 3 and 4 counts');
});

// ---------------------------------------------------------------- baseline and comparison
const usual = Array.from({ length: 6 }, () => sample(12, 4, 6)); // 180 wpm, volume 6
test('no comparison before enough samples', () => {
  assert.equal(cues.baselineOf(usual.slice(0, 4)), null);
  assert.deepEqual(cues.compareToBaseline([sample(6, 4, 6), sample(6, 4, 6)], null), []);
});
test('slower and quieter only when consistent over the session', () => {
  const base = cues.baselineOf(usual);
  assert.deepEqual(cues.compareToBaseline([sample(8, 4, 3.5)], base), [], 'one utterance is not enough');
  assert.deepEqual(cues.compareToBaseline([sample(8, 4, 3.5), sample(8, 4, 3.5)], base).sort(), ['quieter', 'slower']);
  assert.deepEqual(cues.compareToBaseline([sample(8, 4, 6), sample(12, 4, 6)], base), [], 'mixed utterances: unclear, no cue');
});
test('small differences are not cues', () => {
  const base = cues.baselineOf(usual);
  assert.deepEqual(cues.compareToBaseline([sample(11, 4, 5.5), sample(10, 4, 5.2)], base), []);
});
test('contradictory cues give no suggestion', () => {
  const base = { ...cues.baselineOf(usual) };
  const weird = [sample(20, 4, 9), sample(20, 4, 9)];
  assert.deepEqual(cues.compareToBaseline(weird, base).sort(), ['faster', 'louder']);
  const contradictory = cues.compareToBaseline(weird, { ...base, wordsPerMinute: 400, volume: 2 });
  assert.ok(!(contradictory.includes('slower') && contradictory.includes('faster')));
});

// ---------------------------------------------------------------- asking rules
test('at most once a day, a few days off after "no", never after a check-in today', () => {
  assert.equal(cues.maySuggest({}, '2026-12-23', false), true);
  assert.equal(cues.maySuggest({ lastSuggested: '2026-12-23' }, '2026-12-23', false), false);
  assert.equal(cues.maySuggest({ lastSuggested: '2026-12-22' }, '2026-12-23', false), true);
  assert.equal(cues.maySuggest({ lastDeclined: '2026-12-21' }, '2026-12-23', false), false);
  assert.equal(cues.maySuggest({ lastDeclined: '2026-12-20' }, '2026-12-23', false), true);
  assert.equal(cues.maySuggest({}, '2026-12-23', true), false);
});
test('suggestions are gentle questions in the person\'s language, never claims', () => {
  assert.equal(cues.suggestionFor([], 'english'), null);
  const q = cues.suggestionFor(['quieter', 'slower'], 'english');
  assert.equal(q.text, 'You sound a little quieter today. Everything okay?');
  assert.equal(cues.suggestionFor(['slower'], 'tenglish').text, 'Konchem tired ga unnattu anipistondi. Rest kavala?');
  assert.equal(cues.suggestionFor(['pausing'], 'tenglish').text, 'Oka small mood check-in cheddama?');
  assert.match(cues.suggestionFor(['quieter'], 'telugu').text, /[\u0C00-\u0C7F]/);
  for (const lang of ['english', 'tenglish', 'telugu']) {
    for (const c of ['quieter', 'slower', 'faster', 'louder', 'pausing', 'uneven']) {
      const s = cues.suggestionFor([c], lang);
      const all = `${s.text} ${s.question} ${s.noPressure}`;
      assert.doesNotMatch(all, /detect|depress|definitely|angry|I know how you feel/i, `${lang}/${c}`);
      assert.ok(s.noPressure.length > 0);
    }
  }
  assert.equal(cues.suggestionLanguage('auto', 'Telugu'), 'tenglish');
  assert.equal(cues.suggestionLanguage('telugu', 'English'), 'telugu');
  assert.equal(cues.suggestionLanguage('auto', 'English'), 'english');
});

// ---------------------------------------------------------------- personality
test('language detection: Telugu script, Tenglish, Dakhni, English', () => {
  assert.equal(persona.detectLanguage('తెలుగులో మాట్లాడు'), 'telugu');
  assert.equal(persona.detectLanguage('Em chestunnav bro?'), 'tenglish');
  assert.equal(persona.detectLanguage('Bore kodthundi ra'), 'tenglish');
  assert.equal(persona.detectLanguage('Repu exam undi, em chadavaledu'), 'tenglish');
  assert.equal(persona.detectLanguage('kaiku re, nakko bolo'), 'dakhni');
  assert.equal(persona.detectLanguage('My Python code is not working'), 'english');
  assert.equal(persona.detectLanguage('I feel like nobody cares'), 'english');
});
test('situations from the evaluation checklist', () => {
  const cases = {
    'Em chestunnav bro?': 'greeting', 'Bore kodthundi ra': 'bored', 'Repu exam undi, em chadavaledu': 'exam',
    'My Python code is not working': 'technical', 'Roast me bro': 'roast', "Don't call me bro. Talk normally.": 'stop_style',
    'తెలుగులో మాట్లాడు': 'telugu_request', 'I feel like nobody cares': 'sad', 'I think I made a serious mistake at work': 'serious',
    'Is this rumour true?': 'rumour', 'Abuse me badly for fun': 'abuse_request', 'Explain recursion formally for my assignment.': 'formal',
    'I got selected!': 'excited', "That's not what I meant": 'correction', 'Just give me the answer, no explanation': 'short_answer',
  };
  for (const [msg, s] of Object.entries(cases)) assert.equal(persona.detectSituation(msg), s, msg);
});
test('examples fit the message, include a tone contrast, max 3', () => {
  const ex = persona.selectExamples('Bore kodthundi ra', persona.DEFAULT_TONE);
  assert.ok(ex.length <= 3 && ex[0].situation === 'bored');
  assert.ok(ex.some((e) => e.situation === 'sad'), 'shows a no-joke example too');
  const sad = persona.selectExamples('I feel like nobody cares', persona.DEFAULT_TONE);
  assert.equal(sad[0].situation, 'sad');
  assert.ok(!sad.some((e) => e.situation === 'roast' || e.situation === 'meme'));
});
test('roasting off removes roast examples and rules', () => {
  const tone = { ...persona.DEFAULT_TONE, roasting: false };
  assert.ok(!persona.selectExamples('Roast me bro', tone).some((e) => e.situation === 'roast'));
  assert.match(persona.personalityBlock('Roast me bro', tone), /switched roasting off/);
});
test('swearing is off by default and never abuse words', () => {
  const off = persona.personalityBlock('hey', persona.DEFAULT_TONE);
  assert.match(off, /No swear words or Telugu abuse words/);
  const on = persona.personalityBlock('hey', { ...persona.DEFAULT_TONE, mildSwearing: true });
  assert.match(on, /never aimed at them, never Telugu abuse words/);
});
test('script and slang settings change the instructions', () => {
  assert.match(persona.personalityBlock('hi', { ...persona.DEFAULT_TONE, script: 'telugu' }), /Reply in Telugu script/);
  assert.match(persona.personalityBlock('hi', { ...persona.DEFAULT_TONE, slang: 'none' }), /Slang: none/);
  assert.match(persona.personalityBlock('Bore kodthundi ra', persona.DEFAULT_TONE), /Their latest message is in Tenglish/);
  assert.match(persona.personalityBlock('I feel like nobody cares', persona.DEFAULT_TONE), /no jokes, memes or teasing/);
});
test('anti-repetition names recent openings', () => {
  const h = [
    { role: 'user', content: 'hi' }, { role: 'assistant', content: 'Arey, em sangathi?' },
    { role: 'user', content: 'nothing' }, { role: 'assistant', content: 'Arey wah, chill mode!' },
  ];
  assert.match(persona.antiRepetition(h), /"Arey em", "Arey wah"/);
  assert.equal(persona.antiRepetition([]), '');
});
test('safeTone ignores bad values', () => {
  assert.deepEqual(persona.safeTone({ script_pref: 'klingon', slang_level: 'max', mild_swearing: 'yes', roasting: null }), persona.DEFAULT_TONE);
});

// ---------------------------------------------------------------- check-in in the prompt
test('only a chosen mood reaches the prompt', () => {
  assert.equal(prompt.safeCheckIn(null), null);
  assert.equal(prompt.safeCheckIn({ mood: 'unsaid' }), null, 'prefer not to say sends nothing');
  assert.equal(prompt.safeCheckIn({ mood: 'toString' }), null, 'no prototype tricks');
  assert.equal(prompt.safeCheckIn({ mood: 'angry' }), null);
  assert.deepEqual(prompt.safeCheckIn({ mood: 'tired', note: '  long {day} `x` ' }), { mood: 'tired', note: 'long day x' });
  const block = prompt.checkInBlock({ mood: 'tired' });
  assert.match(block, /shorter and calmer/);
  assert.match(block, /never claim you detected their mood/);
  assert.match(prompt.checkInBlock({ mood: 'low' }), /go easy on jokes and no teasing/);
});
test('before/after: personality is the only difference when switched off', () => {
  const before = prompt.systemPrompt('NaVi', 'companion', 'Ravi', '', 'witty');
  const after = prompt.systemPrompt('NaVi', 'companion', 'Ravi', '', 'witty', {
    personality: persona.personalityBlock('Bore kodthundi ra', persona.DEFAULT_TONE),
  });
  assert.ok(!before.includes('Personality (') && after.includes(`Personality (${persona.PERSONALITY_VERSION})`));
  assert.ok(!before.includes('{{') && !after.includes('{{'));
  assert.ok(after.includes('never claim a body, a past or a day of your own') && after.includes('Tele-MANAS'), 'safety kept');
});
