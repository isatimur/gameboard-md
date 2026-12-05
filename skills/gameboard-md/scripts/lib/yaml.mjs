// A small YAML reader for guide files. Zero dependencies.
// It reads the part of YAML that notes need: maps, lists, quoted and plain text,
// numbers, true/false/null, [a, b] and {a: 1} one-liners, and | or > text blocks.
// Anchors, tags, multi-line plain text and several documents in one file are not supported.
// Errors name the line, so a person can fix the file.

export class YamlError extends Error {}

/** Cut a trailing "# comment" that sits outside quotes. */
function stripComment(s) {
  let q = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '\\' && q === '"') i++;
      else if (c === q) q = '';
    } else if (c === '"' || c === "'") {
      if (i === 0 || /[\s[{,:]/.test(s[i - 1])) q = c;
    } else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i);
  }
  return s;
}

const KEY = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^\s'"[\]{}#,&*!|>%@`-][^:]*?)\s*:(?:\s+(.*))?$/;

function splitKey(text) {
  const m = KEY.exec(text);
  if (!m) return null;
  let key = m[1];
  if (key[0] === '"') key = JSON.parse(key);
  else if (key[0] === "'") key = key.slice(1, -1);
  return [key, (m[2] ?? '').trim()];
}

export function parseYaml(source) {
  const raw = String(source).replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
  const items = [];
  raw.forEach((line, idx) => {
    if (line.trim() === '' || line.trim().startsWith('#')) return;
    const m = /^( *)(.*)$/.exec(line);
    if (/^\s*\t/.test(line)) throw new YamlError(`line ${idx + 1}: use spaces, not tabs, to indent`);
    const text = stripComment(m[2]).trimEnd();
    if (text) items.push({ idx, line: idx + 1, indent: m[1].length, text });
  });
  if (!items.length) return null;
  let p = 0;
  const fail = (it, msg) => {
    throw new YamlError(`line ${it.line}: ${msg}`);
  };
  const isDash = (t) => /^-(\s|$)/.test(t);

  function block(indent) {
    return isDash(items[p].text) ? list(indent) : map(indent);
  }

  function list(indent) {
    const out = [];
    while (p < items.length && items[p].indent === indent && isDash(items[p].text)) {
      const it = items[p];
      const rest = it.text.slice(1).trim();
      if (rest === '') {
        p++;
        out.push(p < items.length && items[p].indent > indent ? block(items[p].indent) : null);
      } else if (isDash(rest)) {
        fail(it, 'a list inside a list item is not supported; put it under a key');
      } else if (splitKey(rest)) {
        const off = it.text.length - it.text.slice(1).trimStart().length;
        it.indent = indent + off;
        it.text = rest;
        out.push(map(indent + off));
      } else {
        p++;
        out.push(scalar(rest, it));
      }
    }
    return out;
  }

  function map(indent) {
    const out = {};
    while (p < items.length && items[p].indent === indent && !isDash(items[p].text)) {
      const it = items[p];
      const kv = splitKey(it.text);
      if (!kv) fail(it, `expected "key: value" but found "${it.text.slice(0, 40)}"`);
      const [key, val] = kv;
      if (Object.hasOwn(out, key)) fail(it, `the key "${key}" appears twice`);
      p++;
      let v;
      if (val === '') {
        const nx = items[p];
        if (nx && nx.indent > indent) v = block(nx.indent);
        else if (nx && nx.indent === indent && isDash(nx.text)) v = list(indent);
        else v = null;
      } else if (/^[|>][+-]?$/.test(val)) v = blockScalar(val, it, indent);
      else v = scalar(val, it);
      Object.defineProperty(out, key, { value: v, enumerable: true, writable: true, configurable: true });
    }
    if (p < items.length && items[p].indent > indent) fail(items[p], 'this line is indented more than the lines above it');
    return out;
  }

  function blockScalar(head, it, indent) {
    const lines = [];
    let last = it.idx;
    for (let i = it.idx + 1; i < raw.length; i++) {
      const l = raw[i];
      if (l.trim() === '') {
        lines.push('');
        continue;
      }
      if (/^ */.exec(l)[0].length <= indent) break;
      lines.push(l);
      last = i;
    }
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    const used = lines.filter((l) => l !== '');
    const pad = used.length ? Math.min(...used.map((l) => /^ */.exec(l)[0].length)) : 0;
    const text = lines.map((l) => l.slice(pad));
    while (p < items.length && items[p].idx <= last) p++;
    if (head[0] === '|') return text.join('\n');
    // Folded: single line breaks become spaces, blank lines stay as paragraph breaks.
    return text
      .join('\n')
      .split(/\n{2,}/)
      .map((para) => para.split('\n').join(' '))
      .join('\n\n');
  }

  function scalar(s, it) {
    if (s[0] === '[' || s[0] === '{') {
      const r = flow(s, 0, it);
      if (s.slice(r.i).trim() !== '') fail(it, `unexpected text after "${s.slice(0, r.i)}"`);
      return r.v;
    }
    return atom(s, it);
  }

  function atom(s, it) {
    if (s[0] === '"') {
      try {
        return JSON.parse(s);
      } catch {
        return fail(it, `the quoted text ${s.slice(0, 30)} is not closed or has a bad escape`);
      }
    }
    if (s[0] === "'") {
      if (!/^'(?:[^']|'')*'$/.test(s)) fail(it, `the quoted text ${s.slice(0, 30)} is not closed`);
      return s.slice(1, -1).replace(/''/g, "'");
    }
    if (s === 'null' || s === '~') return null;
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    return s;
  }

  function flow(s, i, it) {
    const ws = () => {
      while (s[i] === ' ') i++;
    };
    const item = (stops) => {
      ws();
      if (s[i] === '[' || s[i] === '{') {
        const r = flow(s, i, it);
        i = r.i;
        return r.v;
      }
      if (s[i] === '"' || s[i] === "'") {
        const q = s[i];
        let j = i + 1;
        while (j < s.length && (s[j] !== q || (q === '"' && s[j - 1] === '\\'))) j++;
        if (j >= s.length) fail(it, 'a quoted item is not closed');
        const text = s.slice(i, j + 1);
        i = j + 1;
        return atom(text, it);
      }
      let j = i;
      while (j < s.length && !stops.includes(s[j])) j++;
      const text = s.slice(i, j).trim();
      i = j;
      return text === '' ? null : atom(text, it);
    };
    if (s[i] === '[') {
      i++;
      const out = [];
      ws();
      if (s[i] === ']') return { v: out, i: i + 1 };
      for (;;) {
        out.push(item([',', ']']));
        ws();
        if (s[i] === ',') {
          i++;
          ws();
          if (s[i] === ']') return { v: out, i: i + 1 };
        } else if (s[i] === ']') return { v: out, i: i + 1 };
        else return fail(it, 'a [list] is missing a comma or a closing bracket');
      }
    }
    i++;
    const out = {};
    ws();
    if (s[i] === '}') return { v: out, i: i + 1 };
    for (;;) {
      const k = item([':', ',', '}']);
      ws();
      if (s[i] !== ':') return fail(it, 'a {map} item needs "key: value"');
      i++;
      out[String(k)] = item([',', '}']);
      ws();
      if (s[i] === ',') i++;
      else if (s[i] === '}') return { v: out, i: i + 1 };
      else return fail(it, 'a {map} is missing a comma or a closing brace');
    }
  }

  const doc = block(items[0].indent);
  if (p < items.length) fail(items[p], 'unexpected indentation');
  return doc;
}
