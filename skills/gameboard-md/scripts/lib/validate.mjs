// Validate a game document. Zero dependencies: this mirrors schema/gameboard-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { charCount } from './text.mjs';

export const SHAPES = ['loop', 'winding', 'spiral', 'grid'];
export const COLOURS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'grey'];
export const KINDS = ['normal', 'chance'];
export const DICE = [1, 2];
export const LIMITS = {
  title: 80, subtitle: 120, goal: 300, players: 30, time: 30, age: 30,
  label: 40, action: 90, id: 24, linkLabel: 30, rule: 260, cardTitle: 40, cardText: 150, tokenName: 24,
};
export const COUNTS = { spaces: [6, 100], loopMin: 8, rules: 14, cards: 36, tokens: 8, links: 24 };
export const REQUIRED = ['title', 'shape', 'spaces'];
export const FIELDS = [
  '$schema', 'title', 'subtitle', 'lang', 'theme', 'paper', 'sheets', 'shape', 'goal', 'players', 'time', 'age',
  'dice', 'exactFinish', 'tokens', 'spaces', 'shortcuts', 'hazards', 'rules', 'cards',
];
const SPACE_FIELDS = ['id', 'label', 'action', 'colour', 'kind'];
const LINK_FIELDS = ['from', 'to', 'label'];
const CARD_FIELDS = ['title', 'text'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const ID = /^[A-Za-z0-9_-]+$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
export const SHEETS = /^([1-4])\s*[x×]\s*([1-4])$/;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/**
 * Turn the raw document into plain spaces and links. A space may be a bare label.
 * Each space gets n (its position, from 1) and ref (the id or the number as text).
 */
export function normalize(doc) {
  const spaces = (Array.isArray(doc.spaces) ? doc.spaces : []).map((s, i) => {
    const o = isObj(s) ? s : { label: typeof s === 'string' || typeof s === 'number' ? String(s) : '' };
    return { n: i + 1, id: o.id === undefined ? undefined : String(o.id), label: o.label === undefined ? '' : String(o.label), action: o.action === undefined ? '' : String(o.action), colour: o.colour, kind: o.kind || 'normal' };
  });
  const find = (ref) => {
    const text = String(ref ?? '').trim();
    const byId = spaces.find((s) => s.id !== undefined && s.id === text);
    if (byId) return byId.n;
    if (/^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= spaces.length) return Number(text);
    return null;
  };
  const links = (list, type) =>
    (Array.isArray(list) ? list : []).map((l, i) => ({ type, i, from: find(l?.from), to: find(l?.to), label: l?.label === undefined ? '' : String(l.label), raw: l }));
  return { spaces, shortcuts: links(doc.shortcuts, 'shortcut'), hazards: links(doc.hazards, 'hazard'), find };
}

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one map of fields (title, shape, spaces ...)'], warnings };
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of REQUIRED) if (doc[key] === undefined || doc[key] === null) errors.push(`"${key}" is required`);
  const text = (key, v, max, where = '') => {
    if (v === undefined || v === null) return;
    if (typeof v !== 'string' && typeof v !== 'number') return errors.push(`${where}"${key}" must be text`);
    if (charCount(String(v)) > max) errors.push(`${where}"${key}" has ${charCount(String(v))} characters; the limit is ${max}`);
  };
  if (typeof doc.title !== 'string' || !doc.title.trim()) {
    if (doc.title !== undefined && doc.title !== null) errors.push('"title" must be non-empty text');
  }
  for (const [k, max] of [['title', LIMITS.title], ['subtitle', LIMITS.subtitle], ['goal', LIMITS.goal], ['players', LIMITS.players], ['time', LIMITS.time], ['age', LIMITS.age]]) text(k, doc[k], max);
  for (const k of ['$schema', 'theme', 'paper', 'lang', 'shape', 'sheets']) if (doc[k] !== undefined && typeof doc[k] !== 'string') errors.push(`"${k}" must be text`);
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "es" or "pt-BR"`);
  if (typeof doc.shape === 'string' && !SHAPES.includes(doc.shape)) errors.push(`"shape" is "${doc.shape}"; use one of: ${SHAPES.join(', ')}`);
  if (typeof doc.sheets === 'string' && !SHEETS.test(doc.sheets)) errors.push(`"sheets" is "${doc.sheets}"; write columns x rows, from 1x1 to 4x4, such as "3x2"`);
  if (doc.sheets !== undefined && (doc.paper === 'a3' || doc.paper === 'a2')) warnings.push(`"sheets" is ignored on ${doc.paper.toUpperCase()}: the board prints on one sheet`);
  if (doc.dice !== undefined && !DICE.includes(doc.dice)) errors.push('"dice" must be 1 or 2');
  if (doc.exactFinish !== undefined && typeof doc.exactFinish !== 'boolean') errors.push('"exactFinish" must be true or false');
  if (doc.tokens !== undefined) {
    if (Number.isInteger(doc.tokens)) {
      if (doc.tokens < 1 || doc.tokens > COUNTS.tokens) errors.push(`"tokens" is ${doc.tokens}; use a number from 1 to ${COUNTS.tokens} or a list of names`);
    } else if (Array.isArray(doc.tokens)) {
      if (doc.tokens.length < 1 || doc.tokens.length > COUNTS.tokens) errors.push(`"tokens" lists ${doc.tokens.length} names; use from 1 to ${COUNTS.tokens}`);
      doc.tokens.forEach((t, i) => text(`tokens[${i + 1}]`, t, LIMITS.tokenName));
    } else errors.push('"tokens" must be a number or a list of names');
  }

  // Spaces.
  if (doc.spaces !== undefined && !Array.isArray(doc.spaces)) errors.push('"spaces" must be a list');
  else if (Array.isArray(doc.spaces)) {
    const n = doc.spaces.length;
    const min = doc.shape === 'loop' ? COUNTS.loopMin : COUNTS.spaces[0];
    if (n < min) errors.push(`"spaces" lists ${n}; a ${doc.shape && SHAPES.includes(doc.shape) ? doc.shape : 'board'} needs at least ${min}. Add more spaces`);
    if (n > COUNTS.spaces[1]) errors.push(`"spaces" lists ${n}; the limit is ${COUNTS.spaces[1]}`);
    const seen = new Map();
    doc.spaces.forEach((s, i) => {
      const where = `space ${i + 1}: `;
      if (typeof s === 'string' || typeof s === 'number') return text('label', s, LIMITS.label, where);
      if (!isObj(s)) return errors.push(`${where}must be a label or a map with label, action, colour, kind`);
      for (const key of Object.keys(s)) if (!SPACE_FIELDS.includes(key)) errors.push(`${where}unknown field "${key}" (allowed: ${SPACE_FIELDS.join(', ')})`);
      text('label', s.label, LIMITS.label, where);
      text('action', s.action, LIMITS.action, where);
      if (s.label === undefined && i !== 0 && i !== n - 1 && s.kind !== 'chance') warnings.push(`${where}no label; the board shows only its number`);
      if (s.colour !== undefined && !(typeof s.colour === 'string' && (COLOURS.includes(s.colour) || HEX.test(s.colour)))) errors.push(`${where}"colour" is "${s.colour}"; use one of: ${COLOURS.join(', ')} or a hex code such as #3a7bd5`);
      if (s.kind !== undefined && !KINDS.includes(s.kind)) errors.push(`${where}"kind" is "${s.kind}"; use one of: ${KINDS.join(', ')}. The first space is the start and the last is the finish`);
      if (s.id !== undefined) {
        if (!ID.test(String(s.id)) || charCount(String(s.id)) > LIMITS.id) errors.push(`${where}"id" must be letters, digits, "-" or "_", up to ${LIMITS.id} characters`);
        else if (/^\d+$/.test(String(s.id))) errors.push(`${where}"id" cannot be only digits: digits already mean the space number. Use a name such as "pond"`);
        else if (seen.has(String(s.id))) errors.push(`${where}"id" "${s.id}" is already used by space ${seen.get(String(s.id))}`);
        else seen.set(String(s.id), i + 1);
      }
    });
    if (isObj(doc.spaces[0]) && doc.spaces[0].kind === 'chance') warnings.push('space 1 is the start; its kind "chance" is ignored');
    if (n > 1 && isObj(doc.spaces[n - 1]) && doc.spaces[n - 1].kind === 'chance') warnings.push(`space ${n} is the finish; its kind "chance" is ignored`);

    // Links.
    const norm = normalize(doc);
    const origin = new Map();
    const checkLinks = (list, key, forward) => {
      if (doc[key] === undefined) return;
      if (!Array.isArray(doc[key])) return errors.push(`"${key}" must be a list of from/to pairs`);
      if (doc[key].length > COUNTS.links) errors.push(`"${key}" lists ${doc[key].length}; the limit is ${COUNTS.links}`);
      list.forEach((l) => {
        const where = `${key} ${l.i + 1}: `;
        if (!isObj(l.raw)) return errors.push(`${where}must be a map with from and to`);
        for (const k of Object.keys(l.raw)) if (!LINK_FIELDS.includes(k)) errors.push(`${where}unknown field "${k}" (allowed: ${LINK_FIELDS.join(', ')})`);
        text('label', l.raw.label, LIMITS.linkLabel, where);
        let ok = true;
        for (const end of ['from', 'to']) {
          if (l.raw[end] === undefined) {
            errors.push(`${where}"${end}" is required`);
            ok = false;
          } else if (l[end] === null) {
            errors.push(`${where}"${end}" is "${l.raw[end]}", which is not a space. Use a space number from 1 to ${n} or the id of a space`);
            ok = false;
          }
        }
        if (!ok) return;
        if (l.from === l.to) return errors.push(`${where}from and to are the same space (${l.from})`);
        if (forward && l.to < l.from) errors.push(`${where}a shortcut must go forward; ${l.from} to ${l.to} goes back. Move it to "hazards" or swap the ends`);
        if (!forward && l.to > l.from) errors.push(`${where}a hazard must go back; ${l.from} to ${l.to} goes forward. Move it to "shortcuts" or swap the ends`);
        if (l.from === n) errors.push(`${where}the finish (space ${n}) cannot start a ${l.type}`);
        if (origin.has(l.from)) errors.push(`${where}space ${l.from} already starts a ${origin.get(l.from)}; a space can start only one`);
        else origin.set(l.from, l.type);
      });
    };
    checkLinks(norm.shortcuts, 'shortcuts', true);
    checkLinks(norm.hazards, 'hazards', false);
    for (const l of [...norm.shortcuts, ...norm.hazards]) {
      if (l.from && l.to && origin.has(l.to) && l.from !== l.to) errors.push(`${l.type}s ${l.i + 1}: it ends on space ${l.to}, which starts another link. A token would travel twice. End it one space before or after`);
    }
    const special = doc.spaces.filter((s) => isObj(s) && (s.action || s.kind === 'chance')).length;
    if (special > 30) warnings.push(`${special} special spaces will make the rules sheet crowded; the text shrinks to fit`);
  }

  // Rules and cards.
  if (doc.rules !== undefined) {
    if (!Array.isArray(doc.rules)) errors.push('"rules" must be a list of short rules');
    else {
      if (doc.rules.length > COUNTS.rules) errors.push(`"rules" lists ${doc.rules.length}; the limit is ${COUNTS.rules}`);
      doc.rules.forEach((r, i) => text(`rules[${i + 1}]`, r, LIMITS.rule));
    }
  }
  if (doc.cards !== undefined) {
    if (!Array.isArray(doc.cards)) errors.push('"cards" must be a list');
    else {
      if (doc.cards.length > COUNTS.cards) errors.push(`"cards" lists ${doc.cards.length}; the limit is ${COUNTS.cards}`);
      doc.cards.forEach((c, i) => {
        const where = `card ${i + 1}: `;
        if (typeof c === 'string') return text('text', c, LIMITS.cardText, where);
        if (!isObj(c)) return errors.push(`${where}must be text or a map with title and text`);
        for (const k of Object.keys(c)) if (!CARD_FIELDS.includes(k)) errors.push(`${where}unknown field "${k}" (allowed: ${CARD_FIELDS.join(', ')})`);
        if (typeof c.text !== 'string' || !c.text.trim()) errors.push(`${where}"text" is required`);
        text('text', c.text, LIMITS.cardText, where);
        text('title', c.title, LIMITS.cardTitle, where);
      });
    }
    const hasChance = Array.isArray(doc.spaces) && doc.spaces.some((s) => isObj(s) && s.kind === 'chance');
    if (Array.isArray(doc.cards) && doc.cards.length && !hasChance) warnings.push('there are cards but no space has kind "chance"; no player will draw one');
  }
  if (Array.isArray(doc.spaces) && doc.spaces.some((s) => isObj(s) && s.kind === 'chance') && !(Array.isArray(doc.cards) && doc.cards.length)) {
    warnings.push('a space has kind "chance" but there are no cards; add a "cards" list');
  }
  return { errors, warnings };
}
