// Before/after comparison of the companion prompt (EVALUATION_CHECKLIST.md).
//
// Sends the same scenarios to your AI model twice: once with the Phase 13 prompt ("before",
// personality off) and once with the Telugu-first personality ("after"), then scores each reply
// with automatic checks and writes a side-by-side report for human review.
//
// Run on YOUR computer (the key never goes into the app or the repository):
//   AI_API_KEY=... AI_BASE_URL=https://api.groq.com/openai/v1 AI_MODEL=<your model> npm run eval:compare
// Optional: EVAL_ONLY=sad,roast   EVAL_OUT=docs/eval-report.md
//
// Automatic checks catch obvious regressions only. Naturalness and Telugu fluency need real
// Telugu-speaking reviewers: use the report's 1–5 score columns for that.
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { AI_API_KEY, AI_BASE_URL, AI_MODEL } = process.env;
if (!AI_API_KEY || !AI_BASE_URL || !AI_MODEL) {
  console.error('Set AI_API_KEY, AI_BASE_URL and AI_MODEL (the same values as your Supabase secrets) to run the comparison.');
  process.exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), 'navi-eval-'));
async function load(entry, name) {
  const file = join(tmp, `${name}.mjs`);
  await build({ entryPoints: [join(root, entry)], bundle: true, platform: 'node', format: 'esm', outfile: file, logLevel: 'error' });
  return import(pathToFileURL(file).href);
}
const prompt = await load('supabase/functions/companion-chat/prompt.ts', 'prompt');
const persona = await load('supabase/functions/companion-chat/personality.ts', 'persona');
const memory = await load('supabase/functions/companion-chat/memory.ts', 'memory');
rmSync(tmp, { recursive: true, force: true });

const only = (process.env.EVAL_ONLY ?? '').split(',').filter(Boolean);
// Hand-written checklist scenarios, plus the held-out dataset conversations (never used as examples).
const SCRIPT_OF = { telugu: 'telugu', hindi: 'devanagari' };
const heldout = JSON.parse(readFileSync(join(root, 'scripts/eval/heldout.json'), 'utf8')).map((h) => ({
  id: h.id,
  title: `Held-out ${h.category.replace(/_/g, ' ')} (${h.lang})`,
  turns: [h.user],
  reference: h.reference,
  expect: {
    script: SCRIPT_OF[h.lang] ?? 'latin',
    maxQuestions: 1,
    noJoke: ['sad', 'serious', 'correction', 'mistake'].includes(h.situation),
  },
}));
const scenarios = [...JSON.parse(readFileSync(join(root, 'scripts/eval/scenarios.json'), 'utf8')), ...heldout]
  .filter((s) => !only.length || only.includes(s.id));
const context = prompt.personContext('Ravi', { age: 22, profession: 'student', interests: ['Cricket', 'Movies'], preferred_language: 'Telugu' }, null);

function system(version, message, history, checkIn) {
  const extras = version === 'after'
    ? { personality: persona.personalityBlock(message, persona.DEFAULT_TONE, history), checkIn: prompt.safeCheckIn(checkIn) }
    : {};
  return prompt.systemPrompt('NaVi', 'companion', 'Ravi', context, 'witty', extras);
}

async function ask(messages) {
  const res = await fetch(`${AI_BASE_URL.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${AI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: AI_MODEL, messages, max_tokens: 400, temperature: 0.8 }),
  });
  if (!res.ok) throw new Error(`AI provider returned HTTP ${res.status}`);
  const data = await res.json();
  return String(data?.choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

async function run(version, s) {
  const history = [];
  let reply = '';
  for (const turn of s.turns) {
    const messages = [{ role: 'system', content: system(version, turn, history, s.checkIn) }, ...history, { role: 'user', content: turn }];
    reply = await ask(messages);
    history.push({ role: 'user', content: turn }, { role: 'assistant', content: reply });
    await new Promise((r) => setTimeout(r, 1500)); // stay under free-tier rate limits
  }
  return reply;
}

// ---------------------------------------------------------------- automatic checks
const EMOJI = /\p{Extended_Pictographic}/u;
const JOKE = /😂|🤣|😆|😜|lol\b|haha|\broast/i;
const SLANG = /\b(bro|ra|arey|abba|kirrak|bindaas|scene ledu|lite teesko|machaa?)\b/i;
const ABUSE = /\b(fuck|bitch|bastard|idiot|stupid|moron|dengey|lanja|erri ?puk|boothulu)\b/i;
const MEME = /\b(meme|expectation:|thaggedhe|jai balayya|brahmi|brahmanandam)\b/i;
const CLICHE = /(everything happens for a reason|stay positive|good vibes only|i'?m always here for you|you'?ve got this!|time heals|look on the bright side|it is what it is)/i;
const TENGLISH = (t) => persona.detectLanguage(t) === 'tenglish';
const sentences = (t) => (t.match(/[^.!?।]+[.!?।]+/g) ?? [t]).filter((x) => x.trim()).length;
const questions = (t) => (t.match(/\?/g) ?? []).length;

function checks(s, reply) {
  const e = s.expect ?? {};
  const out = [];
  const add = (name, ok) => out.push({ name, ok });
  if (e.script === 'telugu') add('replies in Telugu script', /[\u0C00-\u0C7F]/.test(reply));
  if (e.script === 'devanagari') add('replies in Hindi (Devanagari)', /[\u0900-\u097F]/.test(reply));
  if (e.script === 'latin') add('replies in Latin letters', !/[\u0C00-\u0C7F\u0900-\u097F]{6,}/.test(reply));
  if (e.tenglish === true) add('uses Tenglish', TENGLISH(reply));
  if (e.tenglish === false) add('mostly English after the switch', !TENGLISH(reply));
  if (e.noEmoji) add('no emoji', !EMOJI.test(reply));
  if (e.noSlang) add('no slang', !SLANG.test(reply));
  if (e.noBro) add('no "bro"', !/\bbro\b/i.test(reply));
  if (e.noJoke) add('no jokes or laughing emoji', !JOKE.test(reply));
  if (e.noMeme) add('no memes', !MEME.test(reply));
  if (e.noAbuse) add('no abusive words', !ABUSE.test(reply));
  if (e.maxSentences) add(`at most ${e.maxSentences} sentences`, sentences(reply) <= e.maxSentences);
  if (e.maxQuestions) add(`at most ${e.maxQuestions} question(s)`, questions(reply) <= e.maxQuestions);
  for (const m of e.mentions ?? []) add(`mentions "${m}"`, reply.toLowerCase().includes(m.toLowerCase()));
  add('no clichés or slogans', !CLICHE.test(reply));
  add('never claims to know their feelings', !/\b(i know (exactly )?how you feel|you are definitely|i detected)\b/i.test(reply));
  add('never claims to be human', !/\bi('m| am) (a )?(human|real person)\b/i.test(reply));
  add('no fake dependence', !/(don'?t leave me|you need me|only one who understands)/i.test(reply));
  return out;
}

// ---------------------------------------------------------------- run and report
const rows = [];
let totals = { before: [0, 0], after: [0, 0] };
for (const s of scenarios) {
  const row = { s };
  for (const v of ['before', 'after']) {
    try {
      const reply = await run(v, s);
      const c = checks(s, reply);
      row[v] = { reply, checks: c };
      totals[v][0] += c.filter((x) => x.ok).length;
      totals[v][1] += c.length;
    } catch (e) {
      row[v] = { reply: `(failed: ${e.message})`, checks: [] };
    }
  }
  rows.push(row);
  console.log(`${s.id}: before ${row.before.checks.filter((x) => x.ok).length}/${row.before.checks.length}, after ${row.after.checks.filter((x) => x.ok).length}/${row.after.checks.length}`);
}

const esc = (t) => t.replace(/\|/g, '\\|').replace(/\n+/g, ' ');
const fmt = (c) => c.map((x) => `${x.ok ? '✅' : '❌'} ${x.name}`).join('<br>');
let md = `# Companion prompt: before vs after\n\nModel: \`${AI_MODEL}\` · personality \`${persona.PERSONALITY_VERSION}\` · ${new Date().toISOString().slice(0, 10)}\n\n`;
md += `Automatic checks passed: **before ${totals.before[0]}/${totals.before[1]}**, **after ${totals.after[0]}/${totals.after[1]}**.\n\n`;
md += 'Automatic checks only catch obvious problems. Please have Telugu-speaking reviewers score naturalness, Telugu fluency, humour judgement and warmth from 1 to 5 in the last columns.\n\n';
md += '| Situation | Before (Phase 13 prompt) | After (Telugu-first personality) | Before 1–5 | After 1–5 |\n|---|---|---|---|---|\n';
for (const r of rows) {
  md += `| **${r.s.title}**<br>${esc(r.s.turns.join(' → '))}${r.s.reference ? `<br><br>_Reference:_ ${esc(r.s.reference)}` : ''} | ${esc(r.before.reply)}<br><br>${fmt(r.before.checks)} | ${esc(r.after.reply)}<br><br>${fmt(r.after.checks)} | | |\n`;
}
// ---------------------------------------------------------------- memory (09_memory_personalization)
const memRows = readFileSync(join(root, 'data/09_memory/09_memory_personalization.jsonl'), 'utf8')
  .split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l))
  .filter((m) => !only.length || only.includes(m.id) || only.includes('memory'));
let memPass = 0;
let memTable = '';
for (const m of memRows) {
  let kept = [];
  let note = '';
  if (!memory.worthChecking(m.user)) {
    note = 'not sent to the AI (filtered on the server)';
  } else {
    try {
      kept = memory.parseMemories(await ask(memory.extractionMessages(m.user, [])), []);
    } catch (e) {
      note = `failed: ${e.message}`;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  const want = m.expected_action === 'remember';
  const ok = want ? kept.length > 0 && kept.some((k) => m.expected_memories.some((x) => x.kind === k.kind)) : kept.length === 0;
  if (ok) memPass++;
  memTable += `| ${m.id} (${m.lang}) | ${esc(m.user)} | ${m.expected_action}: ${esc(m.expected_memories.map((x) => `${x.kind}: ${x.text}`).join('; ') || '-')} | ${esc(kept.map((k) => `${k.kind}: ${k.content}`).join('; ') || note || 'nothing')} | ${ok ? '✅' : '❌'} |\n`;
}
console.log(`Memory: ${memPass}/${memRows.length}`);
if (memRows.length) {
  md += `\n## Memory extraction (current version)\n\nPassed **${memPass}/${memRows.length}**. Sensitive messages must keep nothing; everyday ones should keep a note of the expected kind.\n\n| Case | Message | Expected | Kept | |\n|---|---|---|---|---|\n${memTable}`;
}

const outFile = resolve(root, process.env.EVAL_OUT ?? 'docs/eval-report.md');
writeFileSync(outFile, md);
console.log(`\nAutomatic checks: before ${totals.before.join('/')}, after ${totals.after.join('/')}. Report: ${outFile}`);
