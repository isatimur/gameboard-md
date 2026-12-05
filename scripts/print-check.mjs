// Prove the print layout: render every example in every theme on every paper,
// print each to PDF in Chromium, and require the expected page count with text that fits.
// The expected count comes from the layout plan: board sheets + rules + tokens + cards + card backs.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderGame } from '../skills/gameboard-md/scripts/lib/render.mjs';
import { validate } from '../skills/gameboard-md/scripts/lib/validate.mjs';
import { parseYaml } from '../skills/gameboard-md/scripts/lib/yaml.mjs';
import { PAPER_IDS } from '../skills/gameboard-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/gameboard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Below this the fit script has shrunk the text too far to read.
const MIN_SCALE = 0.7;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.yaml')).sort();
if (!examples.length) throw new Error('no examples/*.yaml to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const doc = parseYaml(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const name = `${path.basename(file, '.yaml')}-${theme}-${paper}`;
      if (process.env.PRINT_CHECK_ONLY && !new RegExp(process.env.PRINT_CHECK_ONLY).test(name)) continue; // narrow a rerun: PRINT_CHECK_ONLY=parlour
      const html = path.join(outDir, `${name}.html`);
      const r = renderGame(doc, { theme, paper });
      writeFileSync(html, r.html);
      // Web fonts load from Google Fonts; a slow network is not a layout fault, so try again.
      for (let attempt = 1; ; attempt++) {
        try {
          await openCard(page, html);
          break;
        } catch (e) {
          if (attempt === 3) throw e;
        }
      }
      await page.emulateMedia({ media: 'print' });
      const fit = await page.evaluate(() => ({ fit: document.documentElement.dataset.fit, scale: Number(document.documentElement.dataset.scale || 0) }));
      const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
      await page.emulateMedia({ media: 'screen' });
      const pages = countPdfPages(pdf);
      const ok = pages === r.pages && fit.fit === 'ok' && fit.scale >= MIN_SCALE;
      total++;
      if (!ok) failures++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} of ${r.pages} pages, fit=${fit.fit}, scale=${fit.scale}`);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print on the expected pages at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
