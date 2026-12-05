// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every text field, theme and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderGame, renderPreview } from '../skills/gameboard-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/gameboard-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/gameboard-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><script>alert(1)</script>',
  '&lt;script&gt; already escaped &amp; stays text',
];

/** The only <script> in a page is the fit script; no tag carries an on* handler or an injected element. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""'); // quoted values hold escaped text; look at the attribute names only
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in a tag`);
  }
  assert.doesNotMatch(html, /<(img|iframe|object|embed)\b/i, `${label}: injected tag`);
}

const spaces = (extra) => ['Start', ...Array.from({ length: 8 }, (_, i) => ({ label: `S${i + 2}`, ...(i === 1 ? extra : {}) })), 'End'];
const docWith = (attack) => ({
  title: attack,
  subtitle: attack,
  goal: attack,
  players: attack,
  time: attack,
  age: attack,
  shape: 'winding',
  tokens: [attack, attack],
  rules: [attack],
  spaces: spaces({ label: attack, action: attack, kind: 'chance' }),
  shortcuts: [{ from: 2, to: 6, label: attack }],
  hazards: [{ from: 8, to: 4, label: attack }],
  cards: [{ title: attack, text: attack }, attack],
});

test('attack strings in every text field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    const doc = docWith(attack);
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) assertSafe(renderGame(doc, { theme, paper, webfonts: false }).html, `${theme}/${paper}: ${attack}`);
    }
  }
});

test('every shape escapes labels', () => {
  for (const shape of ['loop', 'winding', 'spiral', 'grid']) {
    const doc = { ...docWith(ATTACKS[1]), shape, spaces: Array.from({ length: 10 }, () => ({ label: ATTACKS[0], action: ATTACKS[2] })) };
    doc.shortcuts = [];
    doc.hazards = [];
    assertSafe(renderGame(doc, { webfonts: false }).html, shape);
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderGame({ ...docWith('x'), lang: 'en" onload="alert(1)' }).html;
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('colour and id values cannot carry markup', () => {
  const html = renderGame({ ...docWith('x'), spaces: spaces({ colour: '#12345g"><script>alert(1)</script>' }) }).html;
  assertSafe(html, 'colour');
  assert.doesNotMatch(html, /12345g/);
});

test('preview escapes too', () => {
  assertSafe(renderPreview(docWith(ATTACKS[0])), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261204;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(10), subtitle: text(8), goal: text(20), shape: ['loop', 'winding', 'spiral', 'grid'][i % 4],
      spaces: Array.from({ length: 10 }, () => ({ label: text(5), action: text(12) })),
      rules: [text(12)], cards: [{ title: text(4), text: text(14) }], tokens: [text(3)],
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderGame(doc, { theme, webfonts: false }).html, `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
