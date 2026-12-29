/**
 * Prepares the logo for the website's animation: splits assets/brand/logo.svg into its parts and works out
 * the ball's journey along the arc.   node scripts/make-logo-motion.mjs   (downloads svgo the first time)
 * Writes src/components/logo/parts.ts and src/components/logo/journey.css.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync(new URL('../assets/brand/logo.svg', import.meta.url), 'utf8');
const paths = [...svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g)].map((m) => ({ fill: m[1], d: m[2] }));
const find = (fill, nth = 0) => paths.filter((p) => p.fill === fill)[nth].d;
const blue = find('url(#n)').match(/M[^M]*/g); // a, the hole in the a, i
const parts = { n: find('url(#r)', 1), a: blue[0] + blue[1], v: find('url(#r)', 0), i: blue[2], arc: find('url(#c)') + find('#2B8CFF') };

const shrink = (d) => {
  const out = execFileSync('npx', ['--yes', 'svgo@4', '--precision', '1', '-i', '-', '-o', '-'], {
    input: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 888 348"><path d="${d}"/></svg>`,
  }).toString();
  return out.match(/ d="([^"]+)"/)[1];
};
const dir = new URL('../src/components/logo/', import.meta.url);
mkdirSync(dir, { recursive: true });

// The middle of the arc, measured from the artwork, ending where the ball sits on the i.
const points = [[380, 93], [420, 75], [458, 59], [496, 45], [534, 34.5], [572, 27], [610, 23], [648, 21.5], [686, 24], [724, 31.5], [762, 47], [795, 68], [820, 98], [841, 146]];
const lengths = points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
const total = lengths.reduce((a, b) => a + b);
let gone = 0;
const steps = points.map(([x, y], i) => {
  gone += lengths[i];
  const f = gone / total;
  // Slow, quick, slow: the time at which an ease-in-out journey has covered the fraction f.
  const t = f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2);
  return { at: +(t * 100).toFixed(1), x: x - 841, y: y - 146, left: +(1 - f).toFixed(3), size: +(0.45 + 0.55 * f).toFixed(2) };
});

writeFileSync(
  new URL('parts.ts', dir),
  `// Made by scripts/make-logo-motion.mjs from assets/brand/logo.svg. Do not edit by hand.\n` +
    `export const ARC_LINE = 'M${points.map((p) => p.join(' ')).join('L')}';\n` +
    `export const PARTS = {\n${Object.entries(parts).map(([k, d]) => `  ${k}: '${shrink(d)}',`).join('\n')}\n};\n`,
);
writeFileSync(
  new URL('journey.css', dir),
  `/* Made by scripts/make-logo-motion.mjs. Do not edit by hand. */\n@keyframes navi-ball {\n${steps
    .map((s) => `  ${s.at}% { transform: translate(${s.x}px, ${s.y}px) scale(${s.size}); }`)
    .join('\n')}\n}\n@keyframes navi-arc {\n${steps.map((s) => `  ${s.at}% { stroke-dashoffset: ${s.left}; }`).join('\n')}\n}\n`,
);
