/* Captures de présentation — 390 × 844, DPR 2, thèmes clair et sombre. */
const { chromium } = require('C:/Users/nassi/Desktop/Tako/Kuzushi/node_modules/playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://127.0.0.1:8793/maquette-tako-fiche/';
const OUT = path.join(__dirname, 'shots');
const NAMES = {
  light: ['01-clair-haut', '02-clair-sequence', '03-clair-pratique', '04-clair-feuille'],
  dark: ['05-sombre-haut', '06-sombre-sequence', '07-sombre-pratique', '08-sombre-feuille'],
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      colorScheme: theme,
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.error(`[${theme}]`, e.message));
    await page.goto(`${BASE}?theme=${theme}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);

    const [top, sequence, practice, sheet] = NAMES[theme];
    await page.screenshot({ path: path.join(OUT, `${top}.png`) });

    await page.evaluate(() => maquette.scrollToId('sequence', false));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `${sequence}.png`) });

    await page.evaluate(() => maquette.scrollToId('pratique', false));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `${practice}.png`) });

    await page.evaluate(() => { maquette.scrollToId('sequence', false); maquette.sheetAdjust(); });
    await page.waitForTimeout(450);
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(OUT, `${sheet}.png`) });

    const audit = await page.evaluate(() => {
      const doc = document.documentElement;
      const targets = [...document.querySelectorAll('button, a[href], [role="button"]')]
        .filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
        })
        .map(el => {
          const r = el.getBoundingClientRect();
          return { txt: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter(t => t.w < 44 || t.h < 44);
      return { overflowX: doc.scrollWidth > doc.clientWidth, scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, small: targets };
    });
    console.log(theme, JSON.stringify(audit, null, 2));
    await ctx.close();
  }
  await browser.close();
  console.log('Captures écrites dans', OUT);
})().catch(err => { console.error(err); process.exit(1); });
