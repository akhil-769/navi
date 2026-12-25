/**
 * Draws the app icons and splash image from the logo in assets/brand (needs Playwright's Chromium):
 *   node scripts/make-icons.js
 * The browser-tab icon (favicon.png) is not drawn here: it is a crop of brand/hands.webp.
 */
const { readFileSync } = require('fs');
const { join } = require('path');
const { chromium } = require('playwright');

const assets = join(__dirname, '..', 'assets');
const FILES = [
  ['icon', 'icon', 1024],
  ['fg', 'android-icon-foreground', 1024],
  ['mono', 'android-icon-monochrome', 1024],
  ['bg', 'android-icon-background', 1024],
  ['splash', 'splash-icon', 1024],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [from, to, size] of FILES) {
    await page.setViewportSize({ width: size, height: size });
    const svg = readFileSync(join(assets, 'brand', `${from}.svg`), 'utf8');
    await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
    await page.screenshot({ path: join(assets, `${to}.png`), omitBackground: from !== 'icon' });
  }
  await browser.close();
})();
