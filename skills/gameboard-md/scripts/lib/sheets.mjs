// The printed pages: board sheets (cut from one big board), the rules sheet,
// the token sheet and the card sheets. Each function returns HTML.

import { esc, textDir } from './text.mjs';
import { fill } from './i18n.mjs';
import { sheetCode } from './layout.mjs';
import { inkOn } from './board.mjs';

const r2 = (v) => Math.round(v * 100) / 100;
const dirAttr = (s) => `dir="${textDir(s)}"`;

/** Board sheets. The board is drawn once in a <symbol>; every sheet shows one window of it. */
export function boardSheets(game, T, pl, boardId) {
  const { S, doc } = game;
  const { cols, rows, sw, sh, m, ov, pw, ph, W, H, unit } = pl;
  const fs = 2.7 * unit;
  const out = [];
  const xs = new Set();
  const ys = new Set();
  for (let i = 0; i < cols; i++) [i * (pw - ov), i * (pw - ov) + pw].forEach((v) => xs.add(r2(v)));
  for (let j = 0; j < rows; j++) [j * (ph - ov), j * (ph - ov) + ph].forEach((v) => ys.add(r2(v)));
  const inner = (v, max) => v > 0.01 && v < max - 0.01;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x0 = i * (pw - ov);
      const y0 = j * (ph - ov);
      const sx = (bx) => m + bx - x0;
      const sy = (by) => m + by - y0;
      const code = sheetCode(i, j);
      let o = `<rect width="${sw}" height="${sh}" fill="#fff"/>`;
      o += `<svg x="${m}" y="${m}" width="${pw}" height="${ph}" viewBox="${r2(x0)} ${r2(y0)} ${pw} ${ph}"><use href="#${boardId}" width="${r2(W)}" height="${r2(H)}"/></svg>`;
      // Strips that the next sheet covers.
      if (i < cols - 1) {
        const x = sx(x0 + pw - ov);
        o += `<rect x="${r2(x)}" y="${m}" width="${ov}" height="${ph}" fill="url(#gbhatch)"/>`;
        o += `<rect x="${r2(x)}" y="${m}" width="${ov}" height="${ph}" fill="none" stroke="#000" stroke-width=".25" stroke-dasharray="1.6 1.2"/>`;
        const cy = m + ph / 2;
        const label = fill(S.overlap, { sheet: sheetCode(i + 1, j) });
        o += `<g transform="translate(${r2(x + ov / 2)} ${r2(cy)}) rotate(-90)"><rect x="${r2(-fs * 11)}" y="${r2(-fs * 0.95)}" width="${r2(fs * 22)}" height="${r2(fs * 1.9)}" rx="${r2(fs * 0.95)}" fill="#fff" stroke="#000" stroke-width=".25"/><text y="${r2(fs * 0.34)}" font-size="${r2(fs)}" text-anchor="middle" class="gb-print" fill="#000">${esc(label)}</text></g>`;
      }
      if (j < rows - 1) {
        const y = sy(y0 + ph - ov);
        o += `<rect x="${m}" y="${r2(y)}" width="${pw}" height="${ov}" fill="url(#gbhatch)"/>`;
        o += `<rect x="${m}" y="${r2(y)}" width="${pw}" height="${ov}" fill="none" stroke="#000" stroke-width=".25" stroke-dasharray="1.6 1.2"/>`;
        const label = fill(S.overlap, { sheet: sheetCode(i, j + 1) });
        o += `<g transform="translate(${r2(m + pw / 2)} ${r2(y + ov / 2)})"><rect x="${r2(-fs * 11)}" y="${r2(-fs * 0.95)}" width="${r2(fs * 22)}" height="${r2(fs * 1.9)}" rx="${r2(fs * 0.95)}" fill="#fff" stroke="#000" stroke-width=".25"/><text y="${r2(fs * 0.34)}" font-size="${r2(fs)}" text-anchor="middle" class="gb-print" fill="#000">${esc(label)}</text></g>`;
      }
      // Register crosses where the strips meet.
      for (const bx of xs) {
        for (const by of ys) {
          if (!(inner(bx, W) || inner(by, H))) continue;
          if (bx < x0 - 0.01 || bx > x0 + pw + 0.01 || by < y0 - 0.01 || by > y0 + ph + 0.01) continue;
          const cx = sx(bx);
          const cy = sy(by);
          const k = 3.4;
          for (const [stroke, w] of [['#fff', 1.1], ['#000', 0.3]]) {
            o += `<path d="M${r2(cx - k)} ${r2(cy)}H${r2(cx + k)}M${r2(cx)} ${r2(cy - k)}V${r2(cy + k)}" stroke="${stroke}" stroke-width="${w}" fill="none"/><circle cx="${r2(cx)}" cy="${r2(cy)}" r="2" stroke="${stroke}" stroke-width="${w}" fill="none"/>`;
          }
        }
      }
      // Crop marks in the margin: top and left always; right and bottom where the board ends.
      const tick = (x1, y1, x2, y2) => `M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}`;
      const t0 = m * 0.18;
      const t1 = m * 0.82;
      let crop = '';
      const hTick = (y) => (crop += tick(t0, y, t1, y) + tick(sw - t1, y, sw - t0, y));
      const vTick = (x) => (crop += tick(x, t0, x, t1) + tick(x, sh - t1, x, sh - t0));
      hTick(m);
      vTick(m);
      if (i === cols - 1) vTick(sw - m);
      if (j === rows - 1) hTick(sh - m);
      o += `<path d="${crop}" stroke="#000" stroke-width=".3" fill="none"/>`;
      const head = `${doc.title} · ${S.sheet} ${code} · ${S.col} ${i + 1} ${S.of} ${cols}, ${S.row} ${j + 1} ${S.of} ${rows} · ${S.printAt}`;
      o += `<text x="${m + fs * 2}" y="${r2(m * 0.62 + fs * 0.3)}" font-size="${r2(fs)}" class="gb-print" fill="#444">${esc(head)}</text>`;
      out.push(`<section class="sheet board" data-sheet="${code}" style="width:${sw}mm;height:${sh}mm"><svg viewBox="0 0 ${sw} ${sh}" width="${sw}mm" height="${sh}mm" xmlns="http://www.w3.org/2000/svg">${o}</svg></section>`);
    }
  }
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="gbhatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="2.4" fill="#fff"/><rect width=".7" height="2.4" fill="#000" opacity=".16"/></pattern></defs></svg>`;
  return { defs, sheets: out.join('\n') };
}

const NUM_ARROW = '→';

/** A tiny picture of how the sheets overlap. */
function assemblyDiagram(pl, S) {
  const { cols, rows } = pl;
  const cw = 42;
  const ch = 30;
  const o = 5;
  const W = cols * (cw - o) + o;
  const H = rows * (ch - o) + o;
  let g = '';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * (cw - o);
      const y = j * (ch - o);
      g += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="#fff" stroke="#222" stroke-width=".8"/>`;
      g += `<text x="${x + (cw - o) / 2}" y="${y + (ch - o) / 2 + 3.4}" font-size="9" text-anchor="middle" class="gb-print" fill="#222" font-weight="700">${sheetCode(i, j)}</text>`;
    }
  }
  // The shaded strips are where one sheet lies over its neighbour. Draw them last so they show.
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * (cw - o);
      const y = j * (ch - o);
      if (i < cols - 1) g += `<rect x="${x + cw - o}" y="${y}" width="${o}" height="${ch}" fill="#e9a900" opacity=".45"/>`;
      if (j < rows - 1) g += `<rect x="${x}" y="${y + ch - o}" width="${cw}" height="${o}" fill="#e9a900" opacity=".45"/>`;
    }
  }
  return `<svg class="assembly" viewBox="-1 -1 ${W + 2} ${H + 2}" role="img" aria-label="${esc(S.buildTitle)}">${g}</svg>`;
}

function chip(label, value) {
  return value ? `<li><b>${esc(label)}</b> <span ${dirAttr(value)}>${esc(value)}</span></li>` : '';
}

/** Special spaces, shortcuts and hazards as plain facts on the rules sheet. */
function rulesBody(game, pl) {
  const { doc, S, spaces, shortcuts, hazards, cardCount } = game;
  const n = spaces.length;
  const startName = spaces[0].label || S.start;
  const finishName = spaces[n - 1].label || S.finish;
  const vars = { start: startName, finish: finishName };
  const li = (t) => `<li ${dirAttr(t)}>${esc(t)}</li>`;
  const block = (title, inner) => (inner ? `<section class="blk"><h2>${esc(title)}</h2>${inner}</section>` : '');
  let html = '';
  if (doc.goal) html += block(S.goal, `<p ${dirAttr(doc.goal)}>${esc(doc.goal)}</p>`);
  const setup = [S.setupBoard, fill(S.setupTokens, vars), cardCount ? S.setupCards : ''].filter(Boolean);
  html += block(S.setup, `<ol>${setup.map(li).join('')}</ol>`);
  const turn = [(doc.dice || 1) === 2 ? S.turn2 : S.turn1, S.landAction];
  if (shortcuts.length) turn.push(S.landShortcut);
  if (hazards.length) turn.push(S.landHazard);
  if (game.hasChance && cardCount) turn.push(S.landChance);
  turn.push(fill(doc.exactFinish ? S.winExact : S.winAny, vars));
  html += block(S.turn, `<ol>${turn.map(li).join('')}</ol>`);
  if (Array.isArray(doc.rules) && doc.rules.length) html += block(S.rules, `<ul>${doc.rules.map((r) => li(String(r))).join('')}</ul>`);
  const rows = [];
  const chanceAt = [];
  spaces.forEach((s, i) => {
    const first = i === 0;
    const last = i === n - 1;
    if (s.kind === 'chance' && !first && !last) chanceAt.push(s.n);
    if (s.action) rows.push(`<li><b class="no">${s.n}</b> <span ${dirAttr(s.label || s.action)}>${s.label ? `<em>${esc(s.label)}:</em> ` : ''}${esc(s.action)}</span></li>`);
  });
  if (chanceAt.length) rows.push(`<li><b class="no q">?</b> <span><em>${esc(S.chance)}</em> <span dir="ltr">${chanceAt.join(', ')}</span></span></li>`);
  html += block(S.special, rows.length ? `<ul class="facts">${rows.join('')}</ul>` : '');
  const linkRows = (list) => list.map((l) => `<li><span dir="ltr"><b class="no">${l.from}</b> ${NUM_ARROW} <b class="no">${l.to}</b></span>${l.label ? ` <em ${dirAttr(l.label)}>${esc(l.label)}</em>` : ''}</li>`).join('');
  if (shortcuts.length) html += block(S.shortcuts, `<ul class="facts">${linkRows(shortcuts)}</ul>`);
  if (hazards.length) html += block(S.hazards, `<ul class="facts">${linkRows(hazards)}</ul>`);
  const steps = pl.tiled ? S.buildTiled : S.buildSingle;
  html += block(S.buildTitle, `<ol>${steps.map(li).join('')}</ol>${pl.tiled ? assemblyDiagram(pl, S) : ''}`);
  return html;
}

export function rulesSheet(game, T, pl) {
  const { doc, S } = game;
  const h = pl.handout;
  const diceText = (doc.dice || 1) === 2 ? S.two : S.one;
  const chips = [chip(S.players, doc.players && String(doc.players)), chip(S.time, doc.time && String(doc.time)), chip(S.age, doc.age && String(doc.age)), chip(S.dice, diceText)].join('');
  return `<section class="sheet handout rules" style="width:${h.w}mm;height:${h.h}mm"><div class="ho">
<header class="ho-head"><p class="ho-kicker">${esc(S.rules)}</p><h1 ${dirAttr(doc.title)}>${esc(doc.title)}</h1>${doc.subtitle ? `<p class="ho-sub" ${dirAttr(doc.subtitle)}>${esc(doc.subtitle)}</p>` : ''}<ul class="chips">${chips}</ul></header>
<div class="ho-body fit cols">${rulesBody(game, pl)}</div>
</div></section>`;
}

const GLYPHS = [
  (r) => `<circle r="${r * 0.55}"/>`,
  (r) => `<polygon points="0,${-r * 0.7} ${r * 0.65},${r * 0.5} ${-r * 0.65},${r * 0.5}"/>`,
  (r) => `<rect x="${-r * 0.5}" y="${-r * 0.5}" width="${r}" height="${r}"/>`,
  (r) => `<polygon points="0,${-r * 0.75} ${r * 0.6},0 0,${r * 0.75} ${-r * 0.6},0"/>`,
  (r) => {
    const pts = Array.from({ length: 10 }, (_, k) => {
      const a = (Math.PI / 5) * k - Math.PI / 2;
      const d = k % 2 ? r * 0.3 : r * 0.72;
      return `${r2(Math.cos(a) * d)},${r2(Math.sin(a) * d)}`;
    });
    return `<polygon points="${pts.join(' ')}"/>`;
  },
  (r) => `<polygon points="${Array.from({ length: 6 }, (_, k) => `${r2(Math.cos((Math.PI / 3) * k) * r * 0.65)},${r2(Math.sin((Math.PI / 3) * k) * r * 0.65)}`).join(' ')}"/>`,
  (r) => `<path d="M${-r * 0.65} ${-r * 0.2}h${r * 0.5}v${-r * 0.5}h${r * 0.3}v${r * 0.5}h${r * 0.5}v${r * 0.3}h${-r * 0.5}v${r * 0.5}h${-r * 0.3}v${-r * 0.5}h${-r * 0.5}z"/>`,
  (r) => `<path d="M${r * 0.3} ${-r * 0.7}A${r * 0.7} ${r * 0.7} 0 1 0 ${r * 0.3} ${r * 0.7}A${r * 0.52} ${r * 0.52} 0 1 1 ${r * 0.3} ${-r * 0.7}z"/>`,
];

function tokenSvg(t, T) {
  const r = 12;
  const ink = inkOn(t.color);
  return `<svg class="tok" viewBox="-14 -14 28 28" width="24mm" height="24mm" role="img" aria-label="${esc(t.name)}"><circle r="${r + 0.9}" fill="none" stroke="#000" stroke-width=".25" stroke-dasharray="1.4 1"/><circle r="${r}" fill="${t.color}" stroke="${T.b.cellStroke}" stroke-width=".7"/><circle r="${r - 2.4}" fill="none" stroke="${ink}" stroke-width=".5" opacity=".8"/><g fill="${ink}">${GLYPHS[t.glyph % GLYPHS.length](r - 3)}</g></svg>`;
}

function dieNet(T) {
  const s = 20;
  const pips = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
    5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  };
  // Cross net: a row of four faces with one face above and one below the second.
  const faces = [[0, 1, 2], [1, 1, 1], [2, 1, 5], [3, 1, 6], [1, 0, 3], [1, 2, 4]];
  const ox = 5;
  const oy = 5;
  let g = '';
  for (const [c, rw, v] of faces) {
    const x = ox + c * s;
    const y = oy + rw * s;
    g += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#fff" stroke="#000" stroke-width=".4"/>`;
    for (const [px, py] of pips[v]) g += `<circle cx="${x + s * (0.2 + px * 0.3)}" cy="${y + s * (0.2 + py * 0.3)}" r="${s * 0.075}" fill="${v === 1 ? T.b.accent : '#111'}"/>`;
  }
  // A glue tab on a horizontal edge sticks out up (top edges) or down (bottom edges); the one on the right edge sticks out right.
  const tab = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const out = dx !== 0 ? (y1 === oy + s ? -1 : 1) : 1;
    const t = 4;
    const k = 0.22;
    const ax = dx !== 0 ? [x1 + dx * k, y1 + out * t, x2 - dx * k, y2 + out * t] : [x1 + out * t, y1 + dy * k, x2 + out * t, y2 - dy * k];
    return `<polygon points="${x1},${y1} ${ax[0]},${ax[1]} ${ax[2]},${ax[3]} ${x2},${y2}" fill="#eee" stroke="#000" stroke-width=".4" stroke-dasharray="1 .8"/>`;
  };
  // Seven glue tabs.
  g += tab(ox, oy + s, ox + s, oy + s); // A top
  g += tab(ox, oy + 2 * s, ox + s, oy + 2 * s); // A bottom
  g += tab(ox + 2 * s, oy + s, ox + 3 * s, oy + s); // C top
  g += tab(ox + 2 * s, oy + 2 * s, ox + 3 * s, oy + 2 * s); // C bottom
  g += tab(ox + 3 * s, oy + s, ox + 4 * s, oy + s); // D top
  g += tab(ox + 3 * s, oy + 2 * s, ox + 4 * s, oy + 2 * s); // D bottom
  g += tab(ox + 4 * s, oy + s, ox + 4 * s, oy + 2 * s); // D right
  return `<svg class="die" viewBox="0 0 ${ox * 2 + 4 * s} ${oy * 2 + 3 * s}" width="${ox * 2 + 4 * s}mm" height="${oy * 2 + 3 * s}mm" role="img" aria-label="die">${g}</svg>`;
}

export function tokensSheet(game, T, pl) {
  const { doc, S } = game;
  const h = pl.handout;
  const toks = game.tokens
    .map((t) => `<figure class="tk">${tokenSvg(t, T)}${tokenSvg(t, T)}<figcaption ${dirAttr(t.name)}>${esc(t.name)}</figcaption></figure>`)
    .join('');
  return `<section class="sheet handout tokens" style="width:${h.w}mm;height:${h.h}mm"><div class="ho">
<header class="ho-head"><p class="ho-kicker">${esc(doc.title)}</p><h1>${esc(S.tokensTitle)}</h1><p class="ho-sub">${esc(S.tokensHelp)}</p></header>
<div class="ho-body fit tokgrid">${toks}</div>
<div class="ho-die fit"><p class="ho-sub">${esc(S.dieHelp)}</p>${dieNet(T)}</div>
</div></section>`;
}

export function cardSheets(game, T, pl) {
  const { S } = game;
  const h = pl.handout;
  const cards = game.cards;
  const pages = [];
  const left = (h.w - 189) / 2;
  const top = (h.h - 264) / 2;
  const style = `width:${h.w}mm;height:${h.h}mm`;
  for (let p = 0; p * 9 < cards.length; p++) {
    const slice = cards.slice(p * 9, p * 9 + 9);
    const body = slice
      .map((c, k) => `<article class="gcard"><p class="gc-top"><span>${esc(S.chance)}</span><span dir="ltr">${p * 9 + k + 1}/${cards.length}</span></p>${c.title ? `<h3 class="gc-title" ${dirAttr(c.title)}>${esc(c.title)}</h3>` : ''}<div class="gc-text fit" ${dirAttr(c.text)}><p>${esc(c.text)}</p></div></article>`)
      .join('');
    pages.push(`<section class="sheet handout cards" style="${style}"><div class="cardgrid" style="left:${left}mm;top:${top}mm">${body}</div></section>`);
  }
  const backs = Array.from({ length: 9 }, () => `<article class="gcard gback"><div class="gb-ring"><span>?</span></div><p class="gb-name">${esc(S.chance)}</p></article>`).join('');
  pages.push(`<section class="sheet handout cards backs" style="${style}"><div class="cardgrid" style="left:${left}mm;top:${top}mm">${backs}</div></section>`);
  return pages.join('\n');
}
