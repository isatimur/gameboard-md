// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/gameboard-md/scripts/gameboard-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'gameboard-md.mjs');
const ENGINE = path.join(root, 'skills', 'gameboard-md', 'scripts', 'gameboard-md.mjs');
const example = path.join(root, 'examples', 'sum-sprint.yaml');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gameboard-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const GAME = 'title: Tiny\nshape: grid\nspaces: [Start, a, b, c, d, End]\n';

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem with a fix', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(24 spaces, grid; prints on 8 pages\)/);
  const bad = run(['validate', write('bad.yaml', 'title: X\nshape: loop\nspaces: [a, b, c]\nshortcuts:\n  - from: 1\n    to: 99\n')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /2 problems/);
  assert.match(bad.stderr, /needs at least 8\. Add more spaces/);
  assert.match(bad.stderr, /not a space\. Use a space number from 1 to 3/);
  const broken = run(['validate', write('broken.yaml', 'title: "open\n')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not a valid game file: line 1/);
  assert.match(run(['validate', 'missing.yaml']).stderr, /no such file/);
  const json = write('g.json', { title: 'J', shape: 'grid', spaces: ['a', 'b', 'c', 'd', 'e', 'f'] });
  assert.equal(run(['validate', json]).status, 0);
  const bom = run(['validate', write('bom.yaml', String.fromCharCode(0xfeff) + GAME)]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes one HTML file; theme, paper and sheets flags apply', () => {
  const out = path.join(tmp, 'out', 'game.html');
  const r = run(['render', example, '--theme', 'neon', '--paper', 'letter', '--sheets', '3x1', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme neon, US Letter, 3x1 sheets, 7 pages/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="doc theme-neon"/);
  assert.match(html, /@page board\{size:215.9mm 279.4mm/);
  assert.equal((html.match(/class="sheet board"/g) || []).length, 3);
});

test('render defaults the output next to the input file, and warns on stderr', () => {
  const input = write('tiny.yaml', GAME + 'cards: [Go back]\n');
  const r = run(['render', input]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /warning: there are cards but no space has kind "chance"/);
  assert.ok(fs.existsSync(path.join(tmp, 'tiny.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'neon,minimal,jungle', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'plain']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--sheets', '9x9']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon,plain']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
