// The small YAML reader: what it reads, and the line numbers in its errors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseYaml } from '../skills/gameboard-md/scripts/lib/yaml.mjs';

test('maps, lists, scalars and comments', () => {
  const doc = parseYaml(`# top comment
title: Trees # trailing comment
n: 12
f: 1.5
yes: true
none: null
quoted: "a: b # not a comment"
single: 'it''s'
plain: Smooth, white bark
list:
  - one
  - two
inline: [a, "b, c", 3]
map: {x: 1, y: two}
nested:
  deep:
    - name: A
      size: 4-5 cm
    - name: B
`);
  assert.deepEqual(doc, {
    title: 'Trees', n: 12, f: 1.5, yes: true, none: null, quoted: 'a: b # not a comment', single: "it's", plain: 'Smooth, white bark',
    list: ['one', 'two'], inline: ['a', 'b, c', 3], map: { x: 1, y: 'two' },
    nested: { deep: [{ name: 'A', size: '4-5 cm' }, { name: 'B' }] },
  });
});

test('a list may sit at the same indent as its key', () => {
  assert.deepEqual(parseYaml('a:\n- x\n- y\nb: 1\n'), { a: ['x', 'y'], b: 1 });
});

test('text blocks: literal and folded', () => {
  const doc = parseYaml('lit: |\n  one\n  two\n\n  - item # kept\nfold: >\n  a\n  b\n\n  c\nnext: ok\n');
  assert.equal(doc.lit, 'one\ntwo\n\n- item # kept');
  assert.equal(doc.fold, 'a b\n\nc');
  assert.equal(doc.next, 'ok');
});

test('non-Latin keys and values', () => {
  assert.deepEqual(parseYaml('season:\n  花: mar-may\n  "綿毛": apr\n'), { season: { 花: 'mar-may', 綿毛: 'apr' } });
});

test('errors name the line', () => {
  assert.throws(() => parseYaml('a: 1\na: 2\n'), /line 2: the key "a" appears twice/);
  assert.throws(() => parseYaml('a:\n\tb: 1\n'), /line 2: use spaces/);
  assert.throws(() => parseYaml('a: "open\n'), /line 1: the quoted text/);
  assert.throws(() => parseYaml('a: [1, 2\n'), /line 1: a \[list\]/);
  assert.throws(() => parseYaml('just text\n'), /line 1: expected "key: value"/);
  assert.throws(() => parseYaml('a: 1\n  b: 2\n'), /line 2/);
});

test('prototype-polluting keys stay plain data', () => {
  const doc = parseYaml('__proto__: 1\nx: 2\n');
  assert.equal(Object.getPrototypeOf(doc), Object.prototype);
  assert.equal({}.polluted, undefined);
});
