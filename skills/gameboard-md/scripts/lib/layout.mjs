// Layout: how many sheets, how big the board is, and where every space sits.
// All numbers are millimetres on the assembled board. Every shape puts each space
// in its own cell or its own disc, so the path can never cross or overlap itself.
// Each layout is checked: no two spaces may touch (see checkNoOverlap).

import { PAPERS, DEFAULT_PAPER, OVERLAP, handoutPaper } from './papers.mjs';
import { SHEETS } from './validate.mjs';

/** Work out the sheets and the board size. */
export function plan(doc, { paper, sheets } = {}) {
  const id = paper || doc.paper || DEFAULT_PAPER;
  const p = PAPERS[id];
  const n = Array.isArray(doc.spaces) ? doc.spaces.length : 0;
  const cards = Array.isArray(doc.cards) ? doc.cards.length : 0;
  let cols = 1;
  let rows = 1;
  let landscape = true;
  if (p.tiled) {
    const given = SHEETS.exec(String(sheets || doc.sheets || ''));
    if (given) [cols, rows] = [Number(given[1]), Number(given[2])];
    else [cols, rows] = n <= 24 ? [2, 2] : n <= 48 ? [3, 2] : [3, 3];
    // Pick the sheet direction that gives the board the shape closest to 4:3.
    const aspect = (land) => {
      const [sw, sh] = land ? [p.h, p.w] : [p.w, p.h];
      return ((sw - 2 * p.margin) * cols - OVERLAP * (cols - 1)) / ((sh - 2 * p.margin) * rows - OVERLAP * (rows - 1));
    };
    landscape = Math.abs(Math.log(aspect(true) / 1.4)) <= Math.abs(Math.log(aspect(false) / 1.4));
  }
  const [sw, sh] = landscape ? [p.h, p.w] : [p.w, p.h];
  const m = p.margin;
  const ov = p.tiled ? OVERLAP : 0;
  const pw = sw - 2 * m;
  const ph = sh - 2 * m;
  const W = cols * pw - (cols - 1) * ov;
  const H = rows * ph - (rows - 1) * ov;
  const hp = handoutPaper(id);
  const cardPages = cards ? Math.ceil(cards / 9) + 1 : 0;
  return {
    paper: id, label: p.label, tiled: p.tiled, cols, rows, sw, sh, m, ov, pw, ph, W, H, unit: p.unit,
    handout: { w: hp.w, h: hp.h, label: hp.label },
    cardPages,
    pages: cols * rows + 2 + cardPages,
  };
}

const sheetCode = (i, j) => `${String.fromCharCode(65 + i)}${j + 1}`;
export { sheetCode };

const ln = Math.log;

function cellRect(x, y, w, h, gap) {
  const g = gap / 2;
  return { kind: 'rect', x: x + g, y: y + g, w: w - gap, h: h - gap, cx: x + w / 2, cy: y + h / 2 };
}

function loop(n, R) {
  const M = n % 2 === 0 ? n : n + 1;
  const sum = M / 2 + 2;
  let best = null;
  for (let c = 3; c <= sum - 3; c++) {
    const r = sum - c;
    if (M !== n && r < 4) continue;
    const score = Math.abs(ln(R.w / c / (R.h / r)));
    if (!best || score < best.score) best = { c, r, score };
  }
  if (!best) throw new Error(`cannot lay ${n} spaces on a loop; use a different shape`);
  const { c, r } = best;
  const cw = R.w / c;
  const ch = R.h / r;
  const gap = Math.min(cw, ch) * 0.07;
  const ring = [];
  for (let j = 0; j < c; j++) ring.push([j, 0]);
  for (let i = 1; i < r; i++) ring.push([c - 1, i]);
  for (let j = c - 2; j >= 0; j--) ring.push([j, r - 1]);
  for (let i = r - 2; i >= 1; i--) ring.push([0, i]);
  const cells = ring.map(([j, i]) => cellRect(R.x + j * cw, R.y + i * ch, cw, ch, gap));
  if (M !== n) {
    // An odd count: the finish takes the last two cells and becomes a wide "home" space.
    const a = cells[M - 2];
    const b = cells[M - 1];
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const merged = { kind: 'rect', x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
    merged.cx = x + merged.w / 2;
    merged.cy = y + merged.h / 2;
    cells.splice(M - 2, 2, merged);
  }
  return { cells, inner: { x: R.x + cw, y: R.y + ch, w: R.w - 2 * cw, h: R.h - 2 * ch }, cols: c, rows: r };
}

function pickGrid(n, R, wastePenalty) {
  let best = null;
  for (let c = 2; c <= 14; c++) {
    const r = Math.ceil(n / c);
    if (r < 2) continue;
    const score = Math.abs(ln(R.w / c / (R.h / r))) + (wastePenalty * (c * r - n)) / (c * r);
    if (!best || score < best.score) best = { c, r, score };
  }
  return best;
}

function grid(n, R) {
  const { c, r } = pickGrid(n, R, 1.2);
  const cw = R.w / c;
  const ch = R.h / r;
  const gap = Math.min(cw, ch) * 0.05;
  const cells = [];
  for (let i = 0; cells.length < n; i++) {
    for (let k = 0; k < c && cells.length < n; k++) {
      const j = i % 2 === 0 ? k : c - 1 - k;
      cells.push(cellRect(R.x + j * cw, R.y + (r - 1 - i) * ch, cw, ch, gap));
    }
  }
  return { cells, cols: c, rows: r };
}

function spiral(n, R) {
  const { c, r } = pickGrid(n, R, 2.4);
  const cw = R.w / c;
  const ch = R.h / r;
  const gap = Math.min(cw, ch) * 0.07;
  const order = [];
  let top = 0;
  let left = 0;
  let bottom = r - 1;
  let right = c - 1;
  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j++) order.push([j, top]);
    for (let i = top + 1; i <= bottom; i++) order.push([right, i]);
    if (top < bottom) for (let j = right - 1; j >= left; j--) order.push([j, bottom]);
    if (left < right) for (let i = bottom - 1; i > top; i--) order.push([left, i]);
    top++;
    left++;
    bottom--;
    right--;
  }
  const at = ([j, i]) => cellRect(R.x + j * cw, R.y + i * ch, cw, ch, gap);
  return { cells: order.slice(0, n).map(at), filler: order.slice(n).map(at), cols: c, rows: r };
}

/** Points along a road that runs in rows with half-circle turns at the ends. */
function windingPoints(n, R, k) {
  const gapY = R.h / k;
  const rad = gapY / 2;
  const inset = gapY * 0.5; // room for the discs and the road at the turns
  const xL = R.x + rad + inset;
  const xR = R.x + R.w - rad - inset;
  const straight = xR - xL;
  if (straight < gapY) return null;
  const segs = [];
  for (let i = 0; i < k; i++) {
    const y = R.y + gapY * (i + 0.5);
    const dir = i % 2 === 0 ? 1 : -1;
    segs.push({ type: 'line', len: straight, x0: dir > 0 ? xL : xR, y0: y, dx: dir });
    if (i < k - 1) segs.push({ type: 'arc', len: Math.PI * rad, cx: dir > 0 ? xR : xL, cy: y + rad, dir });
  }
  const total = segs.reduce((s, g) => s + g.len, 0);
  const step = total / (n - 1);
  const pts = [];
  for (let q = 0; q < n; q++) {
    let s = Math.min(q * step, total - 1e-9);
    for (const g of segs) {
      if (s <= g.len) {
        if (g.type === 'line') pts.push({ x: g.x0 + g.dx * s, y: g.y0 });
        else {
          // A half circle from the row above to the row below, bulging outward.
          const a = (s / g.len) * Math.PI;
          pts.push({ x: g.cx + g.dir * rad * Math.sin(a), y: g.cy - rad * Math.cos(a) });
        }
        break;
      }
      s -= g.len;
    }
  }
  let min = Infinity;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) min = Math.min(min, Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y));
  return { pts, min, gapY, rad, xL, xR, k };
}

function winding(n, R) {
  let best = null;
  for (let k = 2; k <= 10; k++) {
    const w = windingPoints(n, R, k);
    if (w && (!best || w.min > best.min)) best = w;
  }
  if (!best) throw new Error('the board is too small for a winding path; use more sheets or a bigger paper');
  const d = Math.min(best.min * 0.9, best.gapY * 0.88);
  const cells = best.pts.map((p) => ({ kind: 'disc', cx: p.x, cy: p.y, r: d / 2, x: p.x - d / 2, y: p.y - d / 2, w: d, h: d }));
  let road = `M${best.xL} ${R.y + best.gapY / 2}`;
  for (let i = 0; i < best.k; i++) {
    const y = R.y + best.gapY * (i + 0.5);
    const toRight = i % 2 === 0;
    road += ` L${toRight ? best.xR : best.xL} ${y}`;
    if (i < best.k - 1) road += ` A${best.rad} ${best.rad} 0 0 ${toRight ? 1 : 0} ${toRight ? best.xR : best.xL} ${y + best.gapY}`;
  }
  return { cells, road, roadWidth: Math.min(d * 1.2, best.gapY * 0.94), rows: best.k };
}

/** Throw when two spaces touch. A layout bug must never reach a printed board. */
export function checkNoOverlap(cells) {
  const near = (a, b) => {
    if (a.kind === 'disc' && b.kind === 'disc') return Math.hypot(a.cx - b.cx, a.cy - b.cy) < a.r + b.r - 1e-6;
    return a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
  };
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      if (near(cells[i], cells[j])) throw new Error(`layout error: space ${i + 1} overlaps space ${j + 1}`);
    }
  }
}

/** The free area for spaces: the board minus the margin and the title band. */
export function region(pl) {
  const pad = Math.max(8, Math.min(pl.W, pl.H) * 0.035);
  const band = Math.max(22, Math.min(46, pl.H * 0.115));
  return { pad, band, x: pad, y: pad + band, w: pl.W - 2 * pad, h: pl.H - 2 * pad - band };
}

/** Place every space for a shape. */
export function layoutBoard(shape, n, pl) {
  const R = region(pl);
  const fn = { loop, winding, spiral, grid }[shape];
  if (!fn) throw new Error(`unknown shape "${shape}"`);
  const out = fn(n, R);
  checkNoOverlap(out.cells);
  if (out.cells.length !== n) throw new Error(`layout error: ${out.cells.length} cells for ${n} spaces`);
  return { ...out, region: R };
}
