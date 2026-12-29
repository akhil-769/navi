/**
 * Finishes a website build:  npx expo export --platform web --output-dir <folder> && node scripts/finish-web.mjs <folder>
 * Adds what GitHub Pages needs, and lets the front page fetch its pictures and letters at the same time as
 * its code instead of one after the other.
 */
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('Say which folder the website was built into.');
const files = readdirSync(dir, { recursive: true }).map((f) => String(f).replaceAll('\\', '/'));
const page = join(dir, 'index.html');
const html = readFileSync(page, 'utf8');
const base = html.match(/src="(.*?)\/_expo\//)[1];
const one = (what, test) => {
  const found = files.filter(test);
  if (found.length !== 1) throw new Error(`Expected one ${what}, found ${found.length}.`);
  return `${base}/${found[0]}`;
};
const scripts = files.filter((f) => f.endsWith('.js'));
const has = (text) => (f) => scripts.includes(f) && readFileSync(join(dir, f), 'utf8').includes(text);
const early = [
  ['script', one('front page script', has('navi-hand-human'))],
  ...['hands-back.', 'hand-human.', 'hand-robot.'].map((n) => ['image', one(n, (f) => f.includes(`/${n}`) && f.endsWith('.webp'))]),
  ...['NaViRound-Bold-latin.', 'NaViRound-SemiBold-latin.'].map((n) => ['font', one(n, (f) => f.includes(`/${n}`))]),
];
// Only on the front page, and only for people who are not logged in: everyone else goes straight past it.
const inline = `<script>if(location.pathname.replace(/\\/$/,'')===${JSON.stringify(base)}&&!Object.keys(localStorage).some(function(k){return/^sb-/.test(k)}))${JSON.stringify(early)}.forEach(function(e){var l=document.createElement('link');l.rel='preload';l.as=e[0];l.href=e[1];if(e[0]==='font')l.crossOrigin='';document.head.appendChild(l)})</script>`;
writeFileSync(page, html.replace('</head>', () => `${inline}</head>`));
copyFileSync(page, join(dir, '404.html')); // GitHub Pages shows this for every address, so links to any page work
writeFileSync(join(dir, '.nojekyll'), '');
console.log('Website ready in', dir);
