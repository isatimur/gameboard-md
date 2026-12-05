// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html   every example in its own theme, all printed pages
//   site/shots/board-<theme>.jpg   the whole board of the example that uses each theme
//   site/shots/sheet-*.jpg         a board sheet, the rules, the tokens and a card page
//   site/sitemap.xml               the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderGame, renderPreview } from '../skills/gameboard-md/scripts/lib/render.mjs';
import { validate } from '../skills/gameboard-md/scripts/lib/validate.mjs';
import { parseYaml } from '../skills/gameboard-md/scripts/lib/yaml.mjs';

const SITE_URL = 'https://isatimur.github.io/gameboard-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
const tmpDir = path.join(root, '.cache', 'site-build');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir, tmpDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.yaml')).sort();
const pages = [];
for (const file of files) {
  const name = path.basename(file, '.yaml');
  const doc = parseYaml(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const out = path.join(exDir, `${name}.html`);
  writeFileSync(out, renderGame(doc, {}).html);
  pages.push({ out, name, doc });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  // The whole board of each example, in its own theme.
  for (const p of pages) {
    const theme = p.doc.theme;
    const file = path.join(tmpDir, `${p.name}-preview.html`);
    writeFileSync(file, renderPreview(p.doc, { themes: [theme] }));
    await openCard(page, file);
    await (await page.$('.pv svg')).screenshot({ path: path.join(shotDir, `board-${theme}.jpg`), type: 'jpeg', quality: 84 });
    console.log(`shot site/shots/board-${theme}.jpg (${p.name})`);
  }
  // The printed pages of one example: sheets, rules, tokens, cards.
  const garden = pages.find((p) => p.name === 'garden-gang');
  await page.setViewportSize({ width: 1700, height: 1200 });
  await openCard(page, garden.out);
  const fit = await page.evaluate(() => document.documentElement.dataset.fit);
  if (fit !== 'ok') throw new Error('garden-gang: the text does not fit its page');
  for (const [sel, name] of [['.sheet.board[data-sheet="B1"]', 'sheet-tile'], ['.sheet.rules', 'sheet-rules'], ['.sheet.tokens', 'sheet-tokens'], ['.sheet.cards', 'sheet-cards']]) {
    await (await page.$(sel)).screenshot({ path: path.join(shotDir, `${name}.jpg`), type: 'jpeg', quality: 86 });
    console.log(`shot site/shots/${name}.jpg`);
  }
  await browser.close();
}
