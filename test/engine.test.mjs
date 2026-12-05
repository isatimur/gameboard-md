// Engine tests: validation, links, layout (no overlap, tiling), rendering, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, normalize, LIMITS, REQUIRED, FIELDS, COLOURS, SHAPES } from '../skills/gameboard-md/scripts/lib/validate.mjs';
import { renderGame, renderPreview } from '../skills/gameboard-md/scripts/lib/render.mjs';
import { plan, layoutBoard, checkNoOverlap } from '../skills/gameboard-md/scripts/lib/layout.mjs';
import { textDir, langDir, esc, wrapLines, fitText } from '../skills/gameboard-md/scripts/lib/text.mjs';
import { strings, LANGS } from '../skills/gameboard-md/scripts/lib/i18n.mjs';
import { parseYaml } from '../skills/gameboard-md/scripts/lib/yaml.mjs';
import { PAPER_IDS } from '../skills/gameboard-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/gameboard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.yaml'));
const load = (f) => parseYaml(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const spaces = (n) => Array.from({ length: n }, (_, i) => ({ label: `Space ${i + 1}` }));
const base = { title: 'Test game', shape: 'loop', spaces: spaces(12) };

test('there are at least five examples, and every one is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
});

test('validate: required fields, unknown fields, enums, limits', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ shape: 'loop', spaces: spaces(8) }).errors.join(), /"title" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, shape: 'ring' }).errors.join(), /"shape" is "ring"/);
  assert.match(validate({ ...base, theme: 'plain' }).errors.join(), /"theme" is "plain"/);
  assert.match(validate({ ...base, paper: 'a5' }).errors.join(), /"paper" is "a5"/);
  assert.match(validate({ ...base, sheets: '9x9' }).errors.join(), /"sheets"/);
  assert.match(validate({ ...base, dice: 3 }).errors.join(), /"dice" must be 1 or 2/);
  assert.match(validate({ ...base, title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base, spaces: spaces(7) }).errors.join(), /needs at least 8/);
  assert.match(validate({ ...base, shape: 'grid', spaces: spaces(5) }).errors.join(), /needs at least 6/);
  assert.match(validate({ ...base, spaces: spaces(101) }).errors.join(), /limit is 100/);
  assert.match(validate({ ...base, tokens: 9 }).errors.join(), /"tokens"/);
  assert.match(validate([]).errors.join(), /one map/);
  assert.match(validate({ ...base, spaces: [...spaces(11), { label: 'x', colour: 'beige' }] }).errors.join(), /colour/);
  assert.deepEqual(validate({ ...base, spaces: [...spaces(11), { label: 'x', colour: '#a1B2c3' }] }).errors, []);
});

test('validate: links must point at real spaces and go the right way', () => {
  const doc = (extra) => ({ ...base, spaces: [{ label: 'Start' }, { id: 'pond', label: 'Pond' }, ...spaces(10)], ...extra });
  assert.deepEqual(validate(doc({ shortcuts: [{ from: 'pond', to: 9 }] })).errors, []);
  assert.match(validate(doc({ shortcuts: [{ from: 2, to: 99 }] })).errors.join(), /"to" is "99", which is not a space/);
  assert.match(validate(doc({ shortcuts: [{ from: 'lake', to: 9 }] })).errors.join(), /"from" is "lake"/);
  assert.match(validate(doc({ shortcuts: [{ from: 5, to: 3 }] })).errors.join(), /shortcut must go forward/);
  assert.match(validate(doc({ hazards: [{ from: 3, to: 5 }] })).errors.join(), /hazard must go back/);
  assert.match(validate(doc({ hazards: [{ from: 12, to: 5 }] })).errors.join(), /finish.*cannot start/);
  assert.match(validate(doc({ shortcuts: [{ from: 3, to: 6 }, { from: 3, to: 8 }] })).errors.join(), /already starts/);
  assert.match(validate(doc({ shortcuts: [{ from: 3, to: 6 }], hazards: [{ from: 6, to: 2 }] })).errors.join(), /travel twice/);
  assert.match(validate(doc({ shortcuts: [{ from: 3 }] })).errors.join(), /"to" is required/);
  assert.match(validate(doc({ shortcuts: [{ from: 3, to: 3 }] })).errors.join(), /same space/);
  assert.match(validate({ ...base, spaces: [{ id: '5', label: 'x' }, ...spaces(11)] }).errors.join(), /only digits/);
  assert.match(validate({ ...base, spaces: [{ id: 'a', label: 'x' }, { id: 'a', label: 'y' }, ...spaces(10)] }).errors.join(), /already used/);
});

test('validate: warnings for chance spaces and cards that do not match', () => {
  assert.match(validate({ ...base, spaces: [...spaces(5), { kind: 'chance' }, ...spaces(6)] }).warnings.join(), /no cards/);
  assert.match(validate({ ...base, cards: ['Go back'] }).warnings.join(), /no space has kind/);
});

test('normalize resolves ids and numbers', () => {
  const n = normalize({ spaces: [{ label: 'a' }, { id: 'b', label: 'b' }, 'c'], shortcuts: [{ from: 'b', to: '3' }] });
  assert.equal(n.spaces[2].label, 'c');
  assert.deepEqual([n.shortcuts[0].from, n.shortcuts[0].to], [2, 3]);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, subtitle: '🎲'.repeat(120) }).errors, []);
  assert.equal(validate({ ...base, subtitle: '🎲'.repeat(121) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/gameboard-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/gameboard-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/gameboard-md.schema.json to skills/gameboard-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.shape.enum, SHAPES);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties), FIELDS);
  for (const k of ['title', 'subtitle', 'goal']) assert.equal(schema.properties[k].maxLength, LIMITS[k], k);
  const item = schema.properties.spaces.items.oneOf[1].properties;
  assert.equal(item.label.maxLength, LIMITS.label);
  assert.equal(item.action.maxLength, LIMITS.action);
  assert.equal(schema.properties.cards.items.oneOf[1].properties.text.maxLength, LIMITS.cardText);
  assert.ok(COLOURS.length === 9);
});

test('layout: every shape places every space without overlap, at many sizes', () => {
  for (const paper of PAPER_IDS) {
    for (const shape of SHAPES) {
      for (let n = shape === 'loop' ? 8 : 6; n <= 100; n += n < 30 ? 1 : 7) {
        const pl = plan({ spaces: spaces(n) }, { paper });
        const lay = layoutBoard(shape, n, pl);
        assert.equal(lay.cells.length, n, `${shape} ${n} ${paper}`);
        checkNoOverlap(lay.cells);
        for (const c of lay.cells) {
          assert.ok(c.x >= -0.01 && c.y >= -0.01 && c.x + c.w <= pl.W + 0.01 && c.y + c.h <= pl.H + 0.01, `${shape} ${n} ${paper}: a space leaves the board`);
        }
      }
    }
  }
});

test('layout: checkNoOverlap catches a bad layout', () => {
  const a = { kind: 'rect', x: 0, y: 0, w: 10, h: 10 };
  assert.throws(() => checkNoOverlap([a, { ...a, x: 5 }]), /overlaps/);
  const d = { kind: 'disc', cx: 0, cy: 0, r: 5 };
  assert.throws(() => checkNoOverlap([d, { ...d, cx: 8 }]), /overlaps/);
  checkNoOverlap([d, { ...d, cx: 10.5 }]);
});

test('plan: A4 tiles with overlap, A3 and A2 use one sheet, the page count adds up', () => {
  const doc = { spaces: spaces(20), cards: ['a', 'b', 'c'] };
  const a4 = plan(doc, { paper: 'a4' });
  assert.equal(a4.cols * a4.rows, 4);
  assert.equal(a4.pages, 4 + 1 + 1 + 2);
  assert.equal(a4.W, a4.cols * a4.pw - (a4.cols - 1) * a4.ov);
  assert.equal(plan(doc, { paper: 'a3' }).pages, 1 + 2 + 2);
  assert.equal(plan(doc, { paper: 'a2' }).cols, 1);
  assert.equal(plan({ spaces: spaces(20) }, { paper: 'letter', sheets: '3x2' }).cols, 3);
  assert.equal(plan({ spaces: spaces(20) }, { paper: 'a3', sheets: '3x2' }).cols, 1);
  assert.equal(plan({ spaces: spaces(50) }, {}).cols * plan({ spaces: spaces(50) }, {}).rows, 9);
});

test('render: board sheets, alignment marks, rules, tokens and cards', () => {
  const doc = load(examples.find((f) => f.startsWith('sum')));
  const r = renderGame(doc, { webfonts: false });
  assert.equal((r.html.match(/class="sheet board"/g) || []).length, 4);
  assert.equal((r.html.match(/class="sheet handout rules"/g) || []).length, 1);
  assert.equal((r.html.match(/class="sheet handout tokens"/g) || []).length, 1);
  assert.equal((r.html.match(/class="sheet handout cards/g) || []).length, 2);
  assert.match(r.html, /data-sheet="B2"/);
  assert.match(r.html, /Put sheet B1 over this strip/);
  assert.match(r.html, /@page board\{size:297mm 210mm/);
  assert.doesNotMatch(r.html, /fonts\.googleapis/);
  assert.equal(r.pages, 8);
  const one = renderGame(doc, { paper: 'a2', webfonts: false });
  assert.equal((one.html.match(/class="sheet board"/g) || []).length, 1);
  assert.doesNotMatch(one.html, /over this strip/);
});

test('render: options override the document; unknown theme throws', () => {
  const doc = { ...base, theme: 'neon' };
  assert.match(renderGame(doc).html, /class="doc theme-neon"/);
  assert.match(renderGame(doc, { theme: 'jungle' }).html, /class="doc theme-jungle"/);
  assert.throws(() => renderGame(base, { theme: 'plain' }), /unknown theme/);
  assert.match(renderGame(base).html, /fonts\.googleapis/);
});

test('render: no cards means no card pages; chance cards need no extra field', () => {
  assert.equal((renderGame(base, { webfonts: false }).html.match(/sheet handout cards/g) || []).length, 0);
  const doc = { ...base, cards: Array.from({ length: 10 }, (_, i) => `Card ${i + 1}`) };
  assert.equal((renderGame(doc, { webfonts: false }).html.match(/sheet handout cards/g) || []).length, 3);
});

test('preview: one board per theme, with labels', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="pv /g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} · ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['neon'] }).match(/<figure/g) || []).length, 1);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { title: 'لعبة السوق', shape: 'winding', lang: 'ar', goal: 'اجمع الكلمات', spaces: ['البداية', ...Array.from({ length: 8 }, (_, i) => `كلمة ${i + 1}`), 'النهاية'] };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderGame(doc, { webfonts: false }).html;
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 dir="rtl">لعبة السوق<\/h1>/);
  assert.match(html, />كلمة 3<\/text>/);
  const cjk = renderGame({ title: 'すごろく', shape: 'grid', spaces: ['スタート', ...Array.from({ length: 8 }, (_, i) => `マス${i + 1}`), 'ゴール'], tokens: ['赤', '青'] }, { webfonts: false }).html;
  assert.match(cjk, />マス4<\/text>/);
  assert.match(renderGame({ title: 'Привет', shape: 'grid', spaces: spaces(8) }, { webfonts: false }).html, /<title>Привет<\/title>/);
});

test('text helpers: wrapping and fitting', () => {
  assert.deepEqual(wrapLines('aa bb cc', 100), ['aa bb cc']);
  assert.ok(wrapLines('one two three four five', 6).length > 1);
  assert.ok(wrapLines('supercalifragilistic', 5).length > 1, 'a long word breaks');
  const fit = fitText('A very long label that cannot possibly fit', 20, 6, 5, 2.4);
  assert.ok(fit.cut && fit.lines.at(-1).endsWith('…'));
  assert.equal(fitText('', 10, 10, 5, 2).lines.length, 0);
});

test('printed words exist for every built-in language', () => {
  const keys = Object.keys(strings('en'));
  for (const l of LANGS) assert.deepEqual(Object.keys(strings(l)), keys, l);
  assert.equal(strings('xx').start, 'Start');
  assert.equal(strings('es-MX').finish, 'Meta');
});

test('every theme has what the board needs and scoped CSS', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length >= 2, `${id}: a type pairing`);
    for (const c of COLOURS) assert.match(t.pal[c], /^#[0-9a-f]{6}$/i, `${id}.pal.${c}`);
    assert.equal(t.tokenColors.length, 8);
    for (const k of ['paper', 'cellA', 'cellB', 'cellStroke', 'good', 'bad', 'chance', 'start', 'finish', 'numBg', 'numInk', 'accent', 'titleInk']) assert.ok(t.b[k], `${id}.b.${k}`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
