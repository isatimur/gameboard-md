// Draw the whole board as one SVG, in millimetres on the assembled board.
// The same drawing is cut into sheets (see sheets.mjs) or shown whole in the preview.
// Every user string goes through esc(); colours are checked names or #rrggbb codes.

import { esc, fitText } from './text.mjs';
import { fill } from './i18n.mjs';
import { layoutBoard, region } from './layout.mjs';

const r2 = (v) => Math.round(v * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Pick black or white text for a #rrggbb fill. */
export function inkOn(hex, dark = '#14161a', light = '#ffffff') {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return dark;
  const v = parseInt(m[1], 16);
  const lum = (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
  return lum > 0.6 ? dark : light;
}

/** One SVG text element. */
function text(x, y, s, size, { cls = 'gb-label', fillColor, anchor = 'middle', halo = '' } = {}) {
  // A halo in the colour behind the text keeps it readable where an arrow crosses it.
  const h = halo ? ` stroke="${halo}" stroke-width="${r2(size * 0.3)}" stroke-linejoin="round" paint-order="stroke"` : '';
  return `<text x="${r2(x)}" y="${r2(y)}" font-size="${r2(size)}" text-anchor="${anchor}" class="${cls}" fill="${fillColor}"${h}>${esc(s)}</text>`;
}

/** Lines of text centred on (cx, cy). */
function block(lines, cx, cy, size, color, { cls = 'gb-label', lh = 1.16, anchor = 'middle', halo = '' } = {}) {
  const h = lines.length * size * lh;
  return lines.map((l, k) => text(cx, cy - h / 2 + (k + 0.5) * size * lh + size * 0.34, l, size, { cls, fillColor: color, anchor, halo })).join('');
}

/** Where a straight line from the centre of a cell toward (tx, ty) leaves the cell. */
function edgePoint(c, tx, ty, pad = 0) {
  const dx = tx - c.cx;
  const dy = ty - c.cy;
  const len = Math.hypot(dx, dy) || 1;
  if (c.kind === 'disc') return { x: c.cx + (dx / len) * (c.r + pad), y: c.cy + (dy / len) * (c.r + pad) };
  const t = Math.min(Math.abs(dx) < 1e-9 ? Infinity : c.w / 2 / Math.abs(dx), Math.abs(dy) < 1e-9 ? Infinity : c.h / 2 / Math.abs(dy));
  return { x: c.cx + dx * t + (dx / len) * pad, y: c.cy + dy * t + (dy / len) * pad };
}

function arrowHead(tip, from, size, color) {
  const a = Math.atan2(tip.y - from.y, tip.x - from.x);
  const p = (ang, d) => `${r2(tip.x - Math.cos(a + ang) * d)},${r2(tip.y - Math.sin(a + ang) * d)}`;
  return `<polygon points="${r2(tip.x)},${r2(tip.y)} ${p(0.42, size)} ${p(-0.42, size)}" fill="${color}" stroke="#fff" stroke-width="${r2(size * 0.14)}" stroke-linejoin="round" paint-order="stroke"/>`;
}

/** A curved arrow from one space to another. Shortcuts are solid, hazards dashed. */
function link(l, cells, b, T, centre, width) {
  const A = cells[l.from - 1];
  const B = cells[l.to - 1];
  const good = l.type === 'shortcut';
  const color = good ? b.good : b.bad;
  const dx = B.cx - A.cx;
  const dy = B.cy - A.cy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bulge = len * 0.2;
  const mid = { x: (A.cx + B.cx) / 2, y: (A.cy + B.cy) / 2 };
  let sign = good ? 1 : -1;
  if (centre) {
    const d1 = Math.hypot(mid.x + nx - centre.x, mid.y + ny - centre.y);
    const d2 = Math.hypot(mid.x - nx - centre.x, mid.y - ny - centre.y);
    sign = d1 <= d2 ? 1 : -1;
  }
  const ctrl = { x: mid.x + nx * bulge * sign, y: mid.y + ny * bulge * sign };
  const p0 = edgePoint(A, ctrl.x, ctrl.y, 0);
  const head = width * 3.6;
  const p2 = edgePoint(B, ctrl.x, ctrl.y, 0);
  const dash = good ? '' : ` stroke-dasharray="${r2(width * 2.6)} ${r2(width * 1.7)}"`;
  const path = `M${r2(p0.x)} ${r2(p0.y)} Q${r2(ctrl.x)} ${r2(ctrl.y)} ${r2(p2.x)} ${r2(p2.y)}`;
  let svg = `<path d="${path}" fill="none" stroke="#fff" stroke-width="${r2(width * 2.1)}" stroke-linecap="round" opacity=".92"/>`;
  svg += `<path d="${path}" fill="none" stroke="${color}" stroke-width="${r2(width)}" stroke-linecap="round"${dash}/>`;
  svg += `<circle cx="${r2(p0.x)}" cy="${r2(p0.y)}" r="${r2(width * 1.5)}" fill="${color}" stroke="#fff" stroke-width="${r2(width * 0.35)}"/>`;
  svg += arrowHead(p2, ctrl, head, color);
  if (l.label) {
    const q = { x: 0.25 * p0.x + 0.5 * ctrl.x + 0.25 * p2.x, y: 0.25 * p0.y + 0.5 * ctrl.y + 0.25 * p2.y };
    const size = clamp(width * 2.7, 2.4, 4.4);
    const fit = fitText(l.label, size * 14, size * 1.2, size, size * 0.8, 1);
    const w = Math.max(...fit.lines.map((s) => [...s].length)) * size * 0.56 + size * 1.1;
    svg += `<rect x="${r2(q.x - w / 2)}" y="${r2(q.y - size * 0.8)}" width="${r2(w)}" height="${r2(size * 1.6)}" rx="${r2(size * 0.8)}" fill="${color}" stroke="#fff" stroke-width="${r2(width * 0.4)}"/>`;
    svg += text(q.x, q.y + size * 0.34, fit.lines[0] || '', fit.size, { cls: 'gb-tag', fillColor: inkOn(color) });
  }
  return svg;
}

/** The title, the subtitle and the key to the arrows, in the band at the top. */
function band(game, T, pl, R, ids) {
  const { doc, S } = game;
  const b = T.b;
  const pad = R.pad;
  let svg = T.band ? T.band(pl.W, pl.H, R, ids) : '';
  const maxW = pl.W * (b.titleMax || (game.hasLegend ? 0.56 : 0.8));
  const hasSub = Boolean(doc.subtitle);
  const tSize = R.band * (hasSub ? 0.5 : 0.62);
  const t = fitText(doc.title, maxW / (b.titleWide || 1), tSize * 1.25, tSize, tSize * 0.5, 1.05);
  const tx = pad * 1.6;
  const ty = pad + R.band * (hasSub ? 0.45 : 0.55);
  svg += block(t.lines.slice(0, 1), tx, ty, t.size, b.titleInk, { cls: 'gb-title', anchor: 'start' });
  if (hasSub) {
    const s = fitText(doc.subtitle, maxW, R.band * 0.3, R.band * 0.26, R.band * 0.16, 1.05);
    svg += block(s.lines.slice(0, 1), tx, pad + R.band * 0.79, s.size, b.titleSub || b.titleInk, { cls: 'gb-sub', anchor: 'start' });
  }
  // Key to the arrows and the chance mark.
  const items = [];
  if (game.shortcuts.length) items.push(['shortcut', S.shortcut]);
  if (game.hazards.length) items.push(['hazard', S.hazard]);
  if (game.hasChance) items.push(['chance', S.chance]);
  let x = pl.W - pad * 1.6;
  const size = clamp(R.band * 0.2, 3, 5.2);
  const cy = pad + R.band * 0.52;
  for (const [kind, label] of items.reverse()) {
    const w = [...label].length * size * 0.56;
    const ink = b.legendInk || b.titleInk;
    svg += text(x, cy + size * 0.34, label, size, { cls: 'gb-sub', fillColor: ink, anchor: 'end' });
    x -= w + size * 0.8;
    if (kind === 'chance') {
      svg += `<rect x="${r2(x - size * 1.5)}" y="${r2(cy - size * 0.75)}" width="${r2(size * 1.5)}" height="${r2(size * 1.5)}" rx="${r2(size * 0.4)}" fill="${b.chance}" stroke="${b.cellStroke}" stroke-width="${r2(size * 0.1)}"/>`;
      svg += text(x - size * 0.75, cy + size * 0.5, '?', size * 1.2, { cls: 'gb-label', fillColor: inkOn(b.chance) });
    } else {
      const col = kind === 'shortcut' ? b.good : b.bad;
      const dash = kind === 'shortcut' ? '' : ` stroke-dasharray="${r2(size * 0.5)} ${r2(size * 0.35)}"`;
      svg += `<line x1="${r2(x - size * 3)}" y1="${r2(cy)}" x2="${r2(x - size * 0.3)}" y2="${r2(cy)}" stroke="${col}" stroke-width="${r2(size * 0.34)}" stroke-linecap="round"${dash}/>`;
      svg += arrowHead({ x: x, y: cy }, { x: x - size, y: cy }, size * 1.1, col);
      x -= size * 0.3;
    }
    x -= size * (kind === 'chance' ? 2.4 : 3.2);
  }
  return svg;
}

function colourOf(name, pal) {
  if (!name) return null;
  return pal[name] || (/^#[0-9a-f]{6}$/i.test(name) ? name : null);
}

/** The fill, the label and the action of one space. */
function cell(sp, i, n, c, game, T, warnings) {
  const b = T.b;
  const S = game.S;
  const first = i === 0;
  const last = i === n - 1;
  const chance = sp.kind === 'chance' && !first && !last;
  let fillc = colourOf(sp.colour, T.pal);
  if (!fillc) fillc = first ? b.start : last ? b.finish : chance ? b.chance : i % 2 ? b.cellB : b.cellA;
  const ink = inkOn(fillc, b.textDark || '#14161a', b.textLight || '#ffffff');
  const m = Math.min(c.w, c.h);
  const sw = b.strokeW;
  let svg = '';
  const rad = c.kind === 'disc' ? c.r : m * b.radius;
  const shape = (x, y, w, h, extra) =>
    c.kind === 'disc'
      ? `<circle cx="${r2(c.cx)}" cy="${r2(c.cy)}" r="${r2(c.r)}" ${extra}/>`
      : `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rad)}" ${extra}/>`;
  if (b.shadow) {
    const o = m * 0.045;
    svg += c.kind === 'disc'
      ? `<circle cx="${r2(c.cx + o)}" cy="${r2(c.cy + o)}" r="${r2(c.r)}" fill="${b.shadow}"/>`
      : `<rect x="${r2(c.x + o)}" y="${r2(c.y + o)}" width="${r2(c.w)}" height="${r2(c.h)}" rx="${r2(rad)}" fill="${b.shadow}"/>`;
  }
  if (b.glow) svg += shape(c.x, c.y, c.w, c.h, `fill="none" stroke="${b.glow}" stroke-width="${r2(sw * 5)}" opacity=".28"`);
  svg += shape(c.x, c.y, c.w, c.h, `fill="${fillc}" stroke="${b.cellStroke}" stroke-width="${r2(sw)}"`);

  // Everything from here on is drawn above the arrows, so a crossing arrow never hides a number or a word.
  const body = svg;
  svg = '';
  const bs = clamp(m * 0.27, 4.4, 11);
  let bx;
  let by;
  if (c.kind === 'disc') {
    bx = c.cx;
    by = c.cy - c.r * 0.56;
  } else {
    bx = c.x + bs * 0.72;
    by = c.y + bs * 0.72;
  }
  const num = String(sp.n);
  if (b.badge === 'circle') {
    svg += `<circle cx="${r2(bx)}" cy="${r2(by)}" r="${r2(bs * 0.5)}" fill="${b.numBg}"/>`;
    svg += text(bx, by + bs * 0.2, num, bs * (num.length > 2 ? 0.46 : 0.58), { cls: 'gb-num', fillColor: b.numInk, halo: b.numBg });
  } else {
    const plain = b.plainInk && ink === (b.textDark || '#14161a') ? b.plainInk : ink;
    if (c.kind === 'disc') svg += text(bx, by + bs * 0.3, num, bs * 0.8, { cls: 'gb-num', fillColor: plain, halo: fillc });
    else svg += text(c.x + bs * 0.3, c.y + bs * 0.92, num, bs * 0.86, { cls: 'gb-num', fillColor: plain, anchor: 'start', halo: fillc });
  }

  // Marks: the start arrow, the finish flag, the chance mark.
  const mk = bs * 0.8;
  const mx = c.kind === 'disc' ? c.cx + c.r * 0.5 : c.x + c.w - mk * 0.9;
  const my = c.kind === 'disc' ? c.cy - c.r * 0.62 : c.y + mk * 0.9;
  if (first) {
    svg += `<polygon points="${r2(mx - mk * 0.4)},${r2(my - mk * 0.55)} ${r2(mx + mk * 0.6)},${r2(my)} ${r2(mx - mk * 0.4)},${r2(my + mk * 0.55)}" fill="${ink}"/>`;
  } else if (last) {
    const q = mk * 0.4;
    for (let a = 0; a < 3; a++) for (let k = 0; k < 2; k++) svg += `<rect x="${r2(mx - q * 1.5 + a * q)}" y="${r2(my - q + k * q)}" width="${r2(q)}" height="${r2(q)}" fill="${(a + k) % 2 ? '#ffffff' : '#14161a'}"/>`;
    svg += `<rect x="${r2(mx - q * 1.5)}" y="${r2(my - q)}" width="${r2(q * 3)}" height="${r2(q * 2)}" fill="none" stroke="#14161a" stroke-width="${r2(q * 0.1)}"/>`;
  } else if (chance) {
    svg += `<circle cx="${r2(mx)}" cy="${r2(my)}" r="${r2(mk * 0.5)}" fill="${ink}"/>`;
    svg += text(mx, my + mk * 0.2, '?', mk * 0.72, { cls: 'gb-label', fillColor: fillc });
  }

  // The words.
  const label = sp.label || (first ? S.start : last ? S.finish : chance ? S.chance : '');
  const action = sp.action || '';
  let box;
  if (c.kind === 'disc') box = { x: c.cx, y: c.cy + c.r * 0.12, w: c.r * 1.55, h: c.r * 0.98 };
  else box = { x: c.cx, y: (c.y + bs * 1.5 + c.y + c.h - m * 0.05) / 2, w: c.w * 0.88, h: c.h - bs * 1.5 - m * 0.05 };
  const maxLabel = clamp(m * 0.22, 2.6, 8);
  const minLabel = 2.4;
  if (label || action) {
    let lf = label ? fitText(label, box.w, box.h * (action ? 0.58 : 1), maxLabel, minLabel) : { lines: [], size: 0 };
    let af = null;
    if (action) {
      const room = box.h - lf.lines.length * lf.size * 1.16;
      const tryA = fitText(action, box.w, room, Math.min(maxLabel * 0.8, lf.size * 0.86 || maxLabel * 0.8), 2.1);
      if (!tryA.cut && room > 2.6) af = tryA;
      else if (!label) af = fitText(action, box.w, box.h, maxLabel * 0.8, 2.1);
    }
    if (lf.cut || (action && !af)) warnings.add(`space ${sp.n}: some text is shortened on the board (the rules sheet lists it in full)`);
    const lh = 1.16;
    const lHeight = lf.lines.length * lf.size * lh;
    const aHeight = af ? af.lines.length * af.size * lh : 0;
    const gap = af && lf.lines.length ? box.h * 0.04 : 0;
    const top = box.y - (lHeight + aHeight + gap) / 2;
    if (lf.lines.length) svg += block(lf.lines, box.x, top + lHeight / 2, lf.size, ink, { cls: 'gb-label', halo: fillc });
    if (af) svg += block(af.lines, box.x, top + lHeight + gap + aHeight / 2, af.size, ink, { cls: 'gb-action', halo: fillc });
  }
  return { body, up: svg };
}

/** The facts (players, time, age) and the chance-card pile in the middle of a loop. */
function middle(inner, game, T) {
  const b = T.b;
  const { S, doc } = game;
  const cx = inner.x + inner.w / 2;
  const facts = [[S.players, doc.players], [S.time, doc.time], [S.age, doc.age]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const withPile = Boolean(game.hasChance && game.cardCount);
  const w = clamp(Math.min(inner.w * 0.22, 46), 26, 46);
  const h = w * 1.4;
  const roomPile = withPile && inner.h >= h + 6 && inner.w >= w * 1.5;
  let svg = '';
  if (facts.length && inner.h >= 40) {
    const size = clamp(inner.h * 0.06, 3.6, 7);
    const cy = roomPile ? inner.y + (inner.h - h) / 4 : inner.y + inner.h / 2;
    const fit = facts.map((f) => fitText(f, inner.w * 0.8, size * 1.2, size, size * 0.6, 1).lines[0]);
    svg += block(fit, cx, cy, size, b.titleSub || b.titleInk, { cls: 'gb-sub', lh: 1.5, halo: b.paper });
  }
  if (!roomPile) return svg;
  const cy = inner.y + inner.h / 2 + (facts.length && inner.h >= 40 ? h * 0.12 : 0);
  for (const [rot, tone] of [[-5, b.cellB], [3, b.cellA], [-1, b.chance]]) {
    svg += `<rect x="${r2(cx - w / 2)}" y="${r2(cy - h / 2)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(w * 0.07)}" fill="${tone}" stroke="${b.cellStroke}" stroke-width="${r2(b.strokeW)}" transform="rotate(${rot} ${r2(cx)} ${r2(cy)})"/>`;
  }
  svg += text(cx, cy + w * 0.2, '?', w * 0.62, { cls: 'gb-label', fillColor: inkOn(b.chance) });
  const t = fitText(game.S.chance, w * 0.8, w * 0.18, w * 0.15, w * 0.1, 1);
  svg += text(cx, cy + h / 2 - w * 0.13, t.lines[0], t.size, { cls: 'gb-label', fillColor: inkOn(b.chance) });
  return svg;
}

/**
 * The whole board as SVG content (no outer <svg>). ids prefixes every defined id.
 * Returns { svg, warnings }.
 */
export function drawBoard(game, T, pl, ids) {
  const warnings = new Set();
  const n = game.spaces.length;
  const lay = layoutBoard(game.doc.shape, n, pl);
  const R = { ...lay.region, ...region(pl) };
  const b = T.b;
  let svg = `<defs>${T.defs ? T.defs(ids, pl.W, pl.H) : ''}</defs>`;
  svg += `<rect width="${r2(pl.W)}" height="${r2(pl.H)}" fill="${b.paper}"/>`;
  if (T.back) svg += T.back(pl.W, pl.H, ids);
  if (T.frame) svg += T.frame(pl.W, pl.H, ids);
  game.hasLegend = game.shortcuts.length + game.hazards.length > 0 || game.hasChance;
  svg += band(game, T, pl, R, ids);
  if (lay.road) {
    svg += `<path d="${lay.road}" fill="none" stroke="${b.roadEdge}" stroke-width="${r2(lay.roadWidth + b.strokeW * 3)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += `<path d="${lay.road}" fill="none" stroke="${b.road}" stroke-width="${r2(lay.roadWidth)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  for (const f of lay.filler || []) {
    svg += `<rect x="${r2(f.x)}" y="${r2(f.y)}" width="${r2(f.w)}" height="${r2(f.h)}" rx="${r2(Math.min(f.w, f.h) * b.radius)}" fill="${b.filler}" opacity="${b.fillerOpacity ?? 0.5}"/>`;
  }
  const drawn = game.spaces.map((sp, i) => cell(sp, i, n, lay.cells[i], game, T, warnings));
  for (const d of drawn) svg += d.body;
  const minCell = Math.min(...lay.cells.map((c) => Math.min(c.w, c.h)));
  const width = clamp(minCell * 0.055, 0.8, 1.7);
  const centre = lay.inner ? { x: lay.inner.x + lay.inner.w / 2, y: lay.inner.y + lay.inner.h / 2 } : null;
  for (const l of [...game.shortcuts, ...game.hazards]) svg += link(l, lay.cells, b, T, centre, width);
  if (lay.inner) svg += middle(lay.inner, game, T);
  for (const d of drawn) svg += d.up;
  if (minCell < 12) warnings.add(`the spaces are small (${r2(minCell)} mm). Use more sheets or fewer spaces so the text stays readable`);
  return { svg, warnings: [...warnings], lay, fill };
}
