import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withoutEmoji } from '../../src/lib/text.ts';

const cases = [
  ['Oho, last-minute mission aa 😅 Panic avvaku.', 'Oho, last-minute mission aa. Panic avvaku.'],
  ['Look at you! 😄 How did it feel?', 'Look at you! How did it feel?'],
  ['"Reality: requirements not met." 😭😂 Want a caption too?', '"Reality: requirements not met." Want a caption too?'],
  ['నవ్వొచ్చింది 😂 ఇంకా చెప్పు', 'నవ్వొచ్చింది. ఇంకా చెప్పు'],
  ['I love this 😄 so much 🎉', 'I love this so much'],
  ['Nice 👍🏽! Go 🇮🇳 👨‍👩‍👧', 'Nice! Go'],
  ['Family ❤️\n\nNext line ☕', 'Family\n\nNext line'],
  ['Call 112 or 14416. 3 * 4 # done (c)', 'Call 112 or 14416. 3 * 4 # done (c)'],
  ['క్షమించు, नमस्ते, it’s fine…', 'క్షమించు, नमस्ते, it’s fine…'],
  ['🎉', ''],
];
for (const [from, to] of cases) test(JSON.stringify(from), () => assert.equal(withoutEmoji(from), to));
