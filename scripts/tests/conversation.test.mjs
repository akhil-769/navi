// How replies are asked for and shown: varied shapes, short instructions, friend-style bubbles.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { build } from 'esbuild';

import { needsTimeMark, timeMark } from '../../src/lib/chatTime.ts';
import { replyBubbles } from '../../src/lib/text.ts';

const dir = mkdtempSync(join(tmpdir(), 'navi-conv-'));
async function load(name) {
  const outfile = join(dir, `${name}.mjs`);
  await build({ entryPoints: [`supabase/functions/companion-chat/${name}.ts`], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error' });
  return import(pathToFileURL(outfile).href);
}
const persona = await load('personality');
const prompt = await load('prompt');
rmSync(dir, { recursive: true, force: true });

const said = (...replies) => replies.flatMap((r) => [{ role: 'user', content: 'ok then' }, { role: 'assistant', content: r }]);

test('after two questions in a row, the next reply asks nothing', () => {
  assert.match(persona.replyShape('it went fine I guess, nothing special', said('How was it?', 'Who came?')), /do NOT ask any question/);
  assert.doesNotMatch(persona.replyShape('it went fine I guess, nothing special', said('How was it?', 'Nice one.')), /do NOT ask/);
});
test('games may keep asking', () => {
  assert.doesNotMatch(persona.replyShape('tea', said('Would you rather tea or coffee?', 'Would you rather rain or sun?')), /do NOT ask|very little/);
});
test('short messages get short replies, long ones get room', () => {
  assert.match(persona.replyShape('yeah maybe'), /one or two short lines/);
  assert.match(persona.replyShape('word '.repeat(80)), /3 to 5 sentences/);
});
test('asking for help gets an answer; asking to vent gets none', () => {
  assert.match(persona.replyShape('My roommate never cleans, what should I do about it?'), /concrete answer first/);
  assert.match(persona.replyShape('I just need to vent about my roommate, what should I do'), /no advice or fixing/);
});
test('instructions stay small enough for a free per-minute limit', () => {
  const context = prompt.personContext('Ravi', { age: 22, profession: 'student', interests: ['Cricket', 'Movies'], goals: ['stress'] }, null);
  for (const message of ['hey', 'Bore kodthundi ra', 'I feel like nobody cares about me']) {
    const text = prompt.systemPrompt('NaVi', 'companion', 'Ravi', context, 'witty', {
      personality: persona.personalityStable(persona.DEFAULT_TONE),
      turn: persona.personalityTurn(message, persona.DEFAULT_TONE, said('How was it?', 'Who came?')),
    });
    assert.ok(text.length < 11_000, `${message}: ${text.length} characters`);
    assert.ok(!text.includes('{{'));
    assert.ok(text.includes('14416') && text.includes('112') && text.includes('Never diagnose'), 'safety kept');
  }
});
test('examples show no emoji and no banned openings', () => {
  for (const m of ['hey', 'I got selected!', 'I feel so alone', 'Bore kodthundi ra']) {
    const examples = persona.personalityTurn(m, persona.DEFAULT_TONE).split('Examples of the feel')[1];
    assert.doesNotMatch(examples, /\p{Extended_Pictographic}|You: (That sounds|It sounds like|I hear you)/u);
  }
});
test('separate thoughts become separate bubbles, at most three', () => {
  assert.deepEqual(replyBubbles('Ouch.\n\nDid he say sorry?'), ['Ouch.', 'Did he say sorry?']);
  assert.equal(replyBubbles('a\n\nb\n\nc\n\nd').length, 3);
  assert.deepEqual(replyBubbles('🎉'), []);
  assert.deepEqual(replyBubbles('That is **so** good \u2014 really'), ['That is so good, really']);
  assert.deepEqual(replyBubbles('x = 2**3 # cube, __init__'), ['x = 2**3 # cube, __init__']);
});
test('time marks appear at the start and after a long pause', () => {
  assert.equal(needsTimeMark(undefined, '2026-12-30T10:00:00Z'), true);
  assert.equal(needsTimeMark('2026-12-30T10:00:00Z', '2026-12-30T10:20:00Z'), false);
  assert.equal(needsTimeMark('2026-12-30T10:00:00Z', '2026-12-30T12:00:00Z'), true);
  const now = new Date(2026, 11, 30, 18, 0);
  assert.equal(timeMark(new Date(2026, 11, 30, 0, 5).toISOString(), now), 'Today, 12:05 am');
  assert.equal(timeMark(new Date(2026, 11, 29, 21, 2).toISOString(), now), 'Yesterday, 9:02 pm');
  assert.equal(timeMark(new Date(2026, 11, 12, 9, 40).toISOString(), now), '12 Dec, 9:40 am');
});
