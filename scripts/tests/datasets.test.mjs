// Tests for the human-tone datasets (data/): retrieval of examples, Hindi support, the held-out
// split, the tone rules in the prompt, and the memory privacy rules from 09_memory_personalization.
// Run: npm run test:datasets
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = mkdtempSync(join(tmpdir(), 'navi-data-'));
async function load(entry, name) {
  const file = join(out, `${name}.mjs`);
  await build({ entryPoints: [join(root, entry)], bundle: true, platform: 'node', format: 'esm', outfile: file, logLevel: 'error' });
  return import(pathToFileURL(file).href);
}
const persona = await load('supabase/functions/companion-chat/personality.ts', 'persona');
const memory = await load('supabase/functions/companion-chat/memory.ts', 'memory');
const examples = await load('supabase/functions/companion-chat/examples.ts', 'examples');
process.on('exit', () => rmSync(out, { recursive: true, force: true }));

const jsonl = (p) => readFileSync(p, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const convDir = join(root, 'data/conversations');
const conversations = readdirSync(convDir).filter((f) => f.endsWith('.jsonl')).flatMap((f) => jsonl(join(convDir, f)));
const memRows = jsonl(join(root, 'data/09_memory/09_memory_personalization.jsonl'));
const heldout = JSON.parse(readFileSync(join(root, 'scripts/eval/heldout.json'), 'utf8'));
const tone = persona.DEFAULT_TONE;

test('examples.ts is up to date with the datasets (run npm run examples:build)', () => {
  const pool = examples.DATASET_EXAMPLES;
  assert.equal(pool.length + heldout.length, conversations.length);
  const byId = new Map(conversations.map((r) => [r.id, r]));
  for (const e of pool) assert.equal(e.reply, byId.get(e.id)?.reply, e.id);
});

test('held-out conversations are never sent as examples', () => {
  const poolIds = new Set(examples.DATASET_EXAMPLES.map((e) => e.id));
  assert.ok(heldout.length >= 10);
  for (const h of heldout) assert.ok(!poolIds.has(h.id), h.id);
});

test('Hindi (Devanagari) is detected and answered in Hindi', () => {
  assert.equal(persona.detectLanguage('मुझे सलाह नहीं चाहिए, बस कोई सुन ले।'), 'hindi');
  assert.equal(persona.detectLanguage('చదివినది మర్చిపోతున్నాను'), 'telugu');
  const block = persona.personalityBlock('आज हर छोटी बात पर चिढ़ हो रही है।', tone);
  assert.match(block, /Hindi \(Devanagari\)/);
});

test('retrieval: a held-out message gets examples in its own language and situation', () => {
  let ownLanguage = 0;
  for (const h of heldout) {
    const picked = persona.selectExamples(h.user, tone);
    assert.ok(picked.length >= 1 && picked.length <= 3, h.id);
    const lang = persona.detectLanguage(h.user);
    if (lang !== 'english' && picked.some((e) => e.lang === (lang === 'dakhni' ? 'tenglish' : lang))) ownLanguage++;
  }
  const nonEnglish = heldout.filter((h) => persona.detectLanguage(h.user) !== 'english').length;
  assert.equal(ownLanguage, nonEnglish, 'every non-English message gets an example in its language');
});

test('retrieval prefers the closest example, not just the first one', () => {
  const picked = persona.selectExamples('I keep checking my phone but nobody will message me', tone);
  assert.ok(picked.some((e) => /checking my phone/i.test(e.user)), picked.map((e) => e.user).join(' | '));
});

test('still at most three examples, so the prompt stays short', () => {
  for (const r of conversations) assert.ok(persona.selectExamples(r.user, tone).length <= 3);
});

test('human-tone rules are in the personality', () => {
  const block = persona.personalityBlock('hi', tone);
  for (const rule of [/one specific detail/, /tentatively/, /Mixed feelings/, /Listen before fixing/, /Don't force depth/, /own the miss/]) {
    assert.match(block, rule);
  }
});

test('no example reply claims to be human or detect emotions', () => {
  const bad = /\b(i('m| am) (a )?(human|real person)|i detected|you are definitely|i know (exactly )?how you feel|my emotion detector)\b/i;
  for (const r of [...examples.DATASET_EXAMPLES, ...persona.EXAMPLES]) assert.ok(!bad.test(r.reply), r.user);
});

// ---------------------------------------------------------------- memory dataset (09)
test('memory: sensitive messages are never looked at or kept', () => {
  for (const r of memRows.filter((m) => m.privacy_check === 'sensitive_excluded')) {
    const looked = memory.worthChecking(r.user);
    // Even if the AI suggested something from it, the server filter must drop it.
    const kept = memory.parseMemories(JSON.stringify({ memories: [{ kind: 'other', text: r.user.slice(0, 110) }] }), []);
    assert.ok(!looked && kept.length === 0, `${r.id}: looked=${looked} kept=${kept.length}`);
  }
});

test('memory: allowed messages in every language are considered, and their notes are kept', () => {
  for (const r of memRows.filter((m) => m.expected_action === 'remember')) {
    assert.ok(memory.worthChecking(r.user), `${r.id} (${r.lang}) should be considered`);
    const items = r.expected_memories.map((m) => ({ kind: m.kind, text: m.text }));
    const kept = memory.parseMemories(JSON.stringify({ memories: items }), []);
    assert.deepEqual(kept.map((m) => m.content), r.expected_memories.map((m) => m.text), r.id);
  }
});

test('memory: kinds in the dataset are all valid', () => {
  const kinds = new Set(['hobby', 'work', 'goal', 'stress', 'preference', 'joke', 'other']);
  for (const r of memRows) for (const m of r.expected_memories) assert.ok(kinds.has(m.kind), r.id);
});
