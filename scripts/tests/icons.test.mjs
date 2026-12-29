import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('every icon named in the app is in the website icon font', () => {
  const all = JSON.parse(read('node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json'));
  const kept = new Set([...read('src/constants/iconGlyphs.ts').matchAll(/'([a-z0-9-]+)': \d+/g)].map((m) => m[1]));
  const missing = new Set();
  for (const f of readdirSync(new URL('src', root), { recursive: true }).map((x) => String(x).replaceAll('\\', '/'))) {
    if (!/\.tsx?$/.test(f) || f.endsWith('iconGlyphs.ts')) continue;
    for (const [, word] of read(`src/${f}`).matchAll(/['"]([a-z][a-z0-9-]*)['"]/g)) if (word in all && !kept.has(word)) missing.add(word);
  }
  assert.deepEqual([...missing], [], 'run python3 scripts/make-web-fonts.py');
});
