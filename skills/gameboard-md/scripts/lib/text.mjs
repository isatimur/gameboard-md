// Text helpers: HTML escaping, text direction, and a width estimate for wrapping
// labels inside the board. Every piece of user text goes through esc() before it
// reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

const WIDE = /[ᄀ-ᇿ⺀-鿿가-힯豈-﫿＀-￯\u{20000}-\u{3ffff}]/u;
const NARROW = new Set([...'ilI1jt.,;:!|\'’ ']);

/** Width of one character in em units. A cautious estimate: labels must never overflow. */
export function charWidth(ch) {
  if (WIDE.test(ch)) return 1.02;
  if (NARROW.has(ch)) return 0.34;
  if (/[A-ZÀ-ÖØ-Þ]/.test(ch)) return 0.7;
  if (/[mwMW@%]/.test(ch)) return 0.86;
  if (/\d/.test(ch)) return 0.6;
  return 0.56;
}

/** Width of a string in em units. */
export const textWidth = (s) => [...String(s)].reduce((w, c) => w + charWidth(c), 0);

/** Break text into lines no wider than maxWidth em. Breaks at spaces; long words and CJK break anywhere. */
export function wrapLines(text, maxWidth) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  const push = () => {
    if (line) lines.push(line);
    line = '';
  };
  for (const word of words) {
    const joined = line ? `${line} ${word}` : word;
    if (textWidth(joined) <= maxWidth) {
      line = joined;
      continue;
    }
    push();
    if (textWidth(word) <= maxWidth) {
      line = word;
      continue;
    }
    for (const ch of word) {
      if (textWidth(line + ch) > maxWidth && line) push();
      line += ch;
    }
  }
  push();
  return lines;
}

/**
 * Fit text into a box. Tries font sizes from max down to min (mm).
 * Returns { size, lines, cut } where cut is true when the text was shortened with an ellipsis.
 */
export function fitText(text, boxW, boxH, maxSize, minSize, lineHeight = 1.16) {
  const t = String(text ?? '').trim();
  if (!t) return { size: minSize, lines: [], cut: false };
  // First choice: a size where no word breaks in the middle. Second choice: allow a break.
  const longest = Math.max(...t.split(/\s+/).map((w) => (WIDE.test(w) ? 0 : textWidth(w))));
  for (const allowBreak of [false, true]) {
    for (let s = maxSize; s >= minSize - 1e-6; s -= maxSize * 0.04) {
      if (!allowBreak && longest * s > boxW) continue;
      const lines = wrapLines(t, boxW / s);
      if (lines.length * s * lineHeight <= boxH) return { size: s, lines, cut: false };
    }
  }
  const s = minSize;
  let lines = wrapLines(t, boxW / s);
  const keep = Math.max(1, Math.floor(boxH / (s * lineHeight)));
  lines = lines.slice(0, keep);
  let last = lines[keep - 1] || '';
  while (last && textWidth(last + '…') > boxW / s) last = [...last].slice(0, -1).join('');
  lines[lines.length - 1] = `${last.trimEnd()}…`;
  return { size: s, lines, cut: true };
}
