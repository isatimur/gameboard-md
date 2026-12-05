// Render a game document to one self-contained HTML file.
// The file holds every printed page: the board sheets, the rules, the tokens and
// the chance cards. @page sizes match the paper, and a small script shrinks any
// text that does not fit its box (data-fit="ok" on <html> when everything fits).

import { esc, langDir } from './text.mjs';
import { strings } from './i18n.mjs';
import { normalize } from './validate.mjs';
import { plan } from './layout.mjs';
import { drawBoard } from './board.mjs';
import { boardSheets, rulesSheet, tokensSheet, cardSheets } from './sheets.mjs';
import { DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d8d3;padding:24px 12px 40px;display:flex;flex-direction:column;align-items:center;gap:22px;min-height:100vh}
.doc{display:contents}
.primer{position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;opacity:0;pointer-events:none}
.sheet{position:relative;flex:none;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 12px 32px rgba(0,0,0,.18);zoom:var(--z,1)}
.sheet.board svg{display:block}
.gb-print{font-family:"Helvetica Neue",Arial,"Noto Sans",sans-serif}
text{unicode-bidi:plaintext;white-space:pre}
.fit{font-size:calc(var(--base,10pt)*var(--s,1))}
.sheet.handout{background:var(--paper,#fff);color:var(--ink,#111);font-family:var(--bfont,system-ui,sans-serif)}
.ho{position:absolute;inset:0;padding:13mm 14mm 11mm;display:flex;flex-direction:column;gap:5mm;overflow:hidden}
.ho-head{flex:none}
.ho-kicker{font-family:var(--kfont,var(--bfont));font-size:8.5pt;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);font-weight:700;margin-bottom:1.5mm}
.ho h1{font-family:var(--hfont);font-weight:var(--hweight,700);font-size:var(--h1,30pt);line-height:1.02;text-transform:var(--hcase,none);letter-spacing:var(--hls,0);overflow-wrap:anywhere}
.ho-sub{font-size:10.5pt;line-height:1.35;color:var(--mute);margin-top:1.6mm}
.chips{list-style:none;display:flex;flex-wrap:wrap;gap:2mm 2.5mm;margin-top:3.2mm}
.chips li{background:var(--chip-bg);color:var(--chip-ink);padding:.9mm 3mm;border-radius:var(--chip-r,2mm);font-size:9pt;line-height:1.3}
.chips b{font-weight:700;margin-inline-end:.6mm}
.ho-body{flex:1 1 auto;min-height:0;overflow:hidden;--base:9.6pt;line-height:1.38}
.cols{column-count:2;column-gap:9mm;column-fill:balance}
.blk{break-inside:avoid;margin-bottom:4.4mm}
.blk h2{font-family:var(--hfont);font-weight:var(--hweight,700);font-size:1.28em;line-height:1.1;margin-bottom:1.6mm;text-transform:var(--h2case,none);letter-spacing:var(--h2ls,0);color:var(--h2ink,var(--ink))}
.blk ol,.blk ul{padding-inline-start:1.35em}
.blk li{margin-bottom:.9mm}
.blk ul.facts{list-style:none;padding:0}
.facts li{padding-inline-start:0}
.blk em{font-style:normal;font-weight:700}
.no{display:inline-block;min-width:1.9em;text-align:center;background:var(--accent);color:var(--accent-ink,#fff);border-radius:var(--chip-r,2mm);padding:0 .35em;font-family:var(--nfont,var(--bfont));font-weight:700;font-size:.92em}
.assembly{display:block;width:100%;max-width:78mm;margin-top:2.6mm}
.tokgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm 5mm;align-content:start}
.tk{display:grid;grid-template-columns:auto auto;justify-content:center;gap:2.5mm;text-align:center}
.tk figcaption{grid-column:1/-1;font-size:9pt;font-weight:700}
.tok{display:block}
.ho-die{flex:none;display:flex;flex-direction:column;gap:2mm;--base:9.6pt}
.die{display:block}
.cardgrid{position:absolute;display:grid;grid-template-columns:repeat(3,63mm);grid-auto-rows:88mm}
.gcard{position:relative;width:63mm;height:88mm;padding:5.2mm 5mm 5mm;display:flex;flex-direction:column;background:var(--card-bg,#fff);color:var(--card-ink,#111);outline:.25mm dashed #9a9a9a;outline-offset:-.12mm;overflow:hidden}
.gc-top{display:flex;justify-content:space-between;font-size:7pt;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:var(--accent);flex:none}
.gc-title{font-family:var(--hfont);font-weight:var(--hweight,700);font-size:14pt;line-height:1.08;margin-top:4mm;text-align:center;flex:none;text-transform:var(--hcase,none);letter-spacing:var(--hls,0)}
.gc-text{--base:12.5pt;flex:1 1 auto;min-height:0;overflow:hidden;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.28;margin-top:3mm;padding:0 1mm}
.gc-text p{overflow-wrap:anywhere}
.gback{align-items:center;justify-content:center;gap:4mm;background-color:var(--back-bg,#222);background-image:var(--back-pattern,none);color:var(--back-ink,#fff)}
.gb-ring{width:26mm;height:26mm;border-radius:50%;border:.8mm solid currentColor;display:grid;place-items:center;font-family:var(--hfont);font-weight:var(--hweight,700);font-size:30pt;line-height:1;background:var(--back-disc,transparent)}
.gb-name{font-family:var(--hfont);font-weight:var(--hweight,700);font-size:10pt;letter-spacing:.18em;text-transform:uppercase}
.pv-wrap{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,560px),1fr));gap:30px;width:min(1500px,100%)}
.pv{display:flex;flex-direction:column;gap:10px;margin:0}
.pv svg{display:block;width:100%;height:auto;box-shadow:0 1px 2px rgba(0,0,0,.1),0 12px 30px rgba(0,0,0,.18);background:#fff}
.pv figcaption{font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.pv figcaption span{display:block;color:#5f6368;font-weight:400}
@media print{
  html,body{background:#fff}
  body{display:block;padding:0;min-height:0}
  .sheet{box-shadow:none;zoom:1!important;break-after:page;break-inside:avoid;margin:0}
  .sheet:last-child{break-after:auto}
  .sheet.board{page:board}
  .sheet.handout{page:handout}
}`;

// Shrink any text that does not fit its box, in small steps (never below half size).
const FIT_SCRIPT = `(function(){function over(e){return e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1}
function fit(){var worst=1,bad=0;document.querySelectorAll('.fit').forEach(function(e){var s=1;e.style.setProperty('--s','1');while(over(e)&&s>0.5){s=Math.round((s-0.03)*100)/100;e.style.setProperty('--s',String(s))}e.setAttribute('data-scale',String(s));if(s<worst)worst=s;if(over(e))bad++});
document.documentElement.setAttribute('data-scale',String(worst));document.documentElement.setAttribute('data-fit',bad?'overflow':'ok')}
var w=0;document.querySelectorAll('.sheet').forEach(function(s){w=Math.max(w,s.offsetWidth)});
function zoom(){if(w)document.documentElement.style.setProperty('--z',String(Math.min(1,(innerWidth-24)/w)))}
zoom();addEventListener('resize',zoom);fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit)})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Everything the pages need, from the raw document. */
export function buildGame(doc, T, opts = {}) {
  const norm = normalize(doc);
  const n = norm.spaces.length;
  const S = strings(doc.lang);
  const ok = (l) => l.from && l.to;
  const cards = (Array.isArray(doc.cards) ? doc.cards : []).map((c) => (typeof c === 'string' ? { title: '', text: c } : { title: String(c.title ?? ''), text: String(c.text ?? '') }));
  const spaces = norm.spaces.map((s, i) => ({ ...s, kind: i === 0 || i === n - 1 ? 'normal' : s.kind }));
  const tokenSpec = doc.tokens === undefined ? 4 : doc.tokens;
  const names = Array.isArray(tokenSpec) ? tokenSpec.map(String) : Array.from({ length: tokenSpec }, (_, i) => `${S.player} ${i + 1}`);
  const tokens = names.map((name, i) => ({ name, color: T.tokenColors[i % T.tokenColors.length], glyph: i }));
  return {
    doc, S, spaces, tokens, cards, cardCount: cards.length,
    shortcuts: norm.shortcuts.filter(ok), hazards: norm.hazards.filter(ok),
    hasChance: spaces.some((s) => s.kind === 'chance'),
  };
}

function page({ doc, themes, body, pl, webfonts, pages = 0 }) {
  const lang = doc.lang || 'en';
  const sheetH = (h) => r(h);
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending" data-pages="${pages}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page board{size:${r(pl.sw)}mm ${r(pl.sh)}mm;margin:0}
@page handout{size:${r(pl.handout.w)}mm ${r(pl.handout.h)}mm;margin:0}
@page{size:${r(pl.sw)}mm ${r(pl.sh)}mm;margin:0}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
  function r(v) {
    return Math.round(v * 100) / 100;
  }
}

/**
 * Render the whole game: board sheets, rules, tokens and cards.
 * Returns { html, warnings, pages }. Options override the document's theme, paper and sheets.
 */
export function renderGame(doc, { theme, paper, sheets, webfonts = true } = {}) {
  const T = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const pl = plan(doc, { paper: paper || doc.paper || DEFAULT_PAPER, sheets });
  const game = buildGame(doc, T);
  const ids = `gb${T.id}`;
  const { svg, warnings } = drawBoard(game, T, pl, ids);
  const boardId = `${ids}-board`;
  const symbol = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="${boardId}" viewBox="0 0 ${Math.round(pl.W * 100) / 100} ${Math.round(pl.H * 100) / 100}" overflow="hidden">${svg}</symbol></defs></svg>`;
  const { defs, sheets: boardHtml } = boardSheets(game, T, pl, boardId);
  const parts = [symbol, defs, boardHtml, rulesSheet(game, T, pl), tokensSheet(game, T, pl)];
  if (game.cardCount) parts.push(cardSheets(game, T, pl));
  // The board lives in a <symbol>, which the browser never lays out, so it never asks for the web fonts.
  // These hidden spans make it load every font the board uses.
  const primer = `<div class="primer" aria-hidden="true">${['title', 'sub', 'label', 'action', 'num', 'tag'].map((c) => `<span class="gb-${c}">Aa 1 ?</span>`).join('')}</div>`;
  const body = `<div class="doc theme-${T.id}">\n${primer}\n${parts.join('\n')}\n</div>`;
  // Copies drawn from a <symbol> do not see rules that need an ancestor class, so the board text rules are repeated without it.
  const flat = T.css.split('\n').filter((l) => l.startsWith(`.theme-${T.id} .gb-`)).map((l) => l.replace(`.theme-${T.id} `, '')).join('\n');
  const themed = { ...T, css: `${T.css}\n${flat}` };
  return { html: page({ doc, themes: [themed], body, pl, webfonts, pages: pl.pages }), warnings, pages: pl.pages, plan: pl };
}

/** Render the whole board in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, paper, sheets, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  const pl = plan(doc, { paper: paper || doc.paper || DEFAULT_PAPER, sheets });
  const figs = list.map((T) => {
    const game = buildGame(doc, T);
    const { svg } = drawBoard(game, T, pl, `gb${T.id}`);
    return `<figure class="pv theme-${T.id}"><svg viewBox="0 0 ${Math.round(pl.W * 100) / 100} ${Math.round(pl.H * 100) / 100}" role="img" aria-label="${esc(`${doc.title}: ${T.label}`)}">${svg}</svg><figcaption>${esc(T.id)} · ${esc(T.label)}<span>${esc(T.mood)}</span></figcaption></figure>`;
  });
  return page({ doc, themes: list, body: `<div class="pv-wrap">\n${figs.join('\n')}\n</div>`, pl, webfonts });
}
