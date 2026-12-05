// Parlour: a Victorian parlour game. Aged parchment, an oxblood and gold double frame,
// Playfair Display capitals and Cormorant Garamond text. Quiet, grown-up, a little grand.

const OX = '#6b1e24';
const GOLD = '#b8892b';
const PAPER = '#efe0bd';
const r = (v) => Math.round(v * 100) / 100;

export default {
  id: 'parlour',
  label: 'Vintage parlour',
  mood: 'Aged parchment, an oxblood and gold frame, Playfair capitals. A grand evening game.',
  fonts: ['Playfair+Display:ital,wght@0,700;0,900;1,700', 'Cormorant+Garamond:ital,wght@0,500;0,700;1,500'],
  pal: { red: '#a8322d', orange: '#c9702a', yellow: '#d9a935', green: '#3f6b3a', teal: '#2f6f6b', blue: '#2c4c7c', purple: '#5d3a6b', pink: '#b5586f', grey: '#8a8272' },
  tokenColors: ['#7c1f26', '#2f5d3a', '#24407a', '#c79a2e', '#5d3a6b', '#2f6f6b', '#c9702a', '#3a3a3a'],
  b: {
    paper: PAPER, cellA: '#f9efd3', cellB: '#ecd9a8', cellStroke: OX, strokeW: 0.55, radius: 0.12, shadow: 'rgba(80,40,10,.22)',
    road: '#e8d29b', roadEdge: OX, good: '#2c6e3a', bad: '#a32424', chance: '#e3bd55', start: '#3f6b3a', finish: OX,
    filler: '#b8892b', fillerOpacity: 0.28, titleInk: OX, titleSub: '#6b5646', legendInk: '#4a2a1a', titleWide: 1.12,
    numBg: OX, numInk: '#f3dc9a', badge: 'circle', accent: OX, textDark: '#2a1a14', textLight: '#fbf1d6',
  },
  defs: (id) =>
    `<pattern id="${id}-lat" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H12M0 0V12" stroke="#b9985a" stroke-width=".16" opacity=".55"/><circle cx="6" cy="6" r=".6" fill="#b9985a" opacity=".5"/></pattern>` +
    `<radialGradient id="${id}-vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#8a5a1c" stop-opacity="0"/><stop offset="1" stop-color="#7a4a14" stop-opacity=".34"/></radialGradient>`,
  back: (W, H, id) => `<rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-lat)"/><rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-vig)"/>`,
  frame: (W, H) => {
    let s = `<rect x="3" y="3" width="${r(W - 6)}" height="${r(H - 6)}" fill="none" stroke="${OX}" stroke-width="1.6"/>`;
    s += `<rect x="6" y="6" width="${r(W - 12)}" height="${r(H - 12)}" fill="none" stroke="${GOLD}" stroke-width=".6"/>`;
    for (const [x, y] of [[6, 6], [W - 6, 6], [6, H - 6], [W - 6, H - 6]]) {
      s += `<g transform="translate(${r(x)} ${r(y)}) rotate(45)"><rect x="-3.2" y="-3.2" width="6.4" height="6.4" fill="${OX}" stroke="${GOLD}" stroke-width=".6"/><rect x="-1.2" y="-1.2" width="2.4" height="2.4" fill="${GOLD}"/></g>`;
    }
    return s;
  },
  band: (W, H, R) => {
    const y = R.pad + R.band - 1.5;
    const x1 = R.pad * 1.2;
    const x2 = W - R.pad * 1.2;
    return `<path d="M${r(x1)} ${r(y)}H${r(x2)}" stroke="${OX}" stroke-width=".9"/><path d="M${r(x1)} ${r(y + 1.6)}H${r(x2)}" stroke="${GOLD}" stroke-width=".35"/><g transform="translate(${r(W / 2)} ${r(y + 0.8)}) rotate(45)"><rect x="-2" y="-2" width="4" height="4" fill="${PAPER}" stroke="${OX}" stroke-width=".7"/></g>`;
  },
  css: `
.theme-parlour{--paper:#f6ecd2;--ink:#2a1a14;--mute:#6b5646;--accent:${OX};--accent-ink:#f7e7bd;--hfont:"Playfair Display",Georgia,"Noto Serif",serif;--bfont:"Cormorant Garamond",Georgia,"Noto Serif",serif;--hweight:900;--h1:31pt;--h2case:uppercase;--h2ls:.14em;--chip-bg:#e8d6a8;--chip-ink:#4a2a1a;--chip-r:.8mm;--card-bg:#f8eed2;--card-ink:#2a1a14;--back-bg:${OX};--back-ink:#e2c26b;--nfont:"Playfair Display",Georgia,serif;
  --back-pattern:repeating-linear-gradient(45deg,rgba(226,194,107,.2) 0 .35mm,transparent .35mm 3mm),repeating-linear-gradient(-45deg,rgba(226,194,107,.2) 0 .35mm,transparent .35mm 3mm)}
.theme-parlour .gb-title{font-family:"Playfair Display",Georgia,serif;font-weight:900}
.theme-parlour .gb-sub{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:700}
.theme-parlour .gb-label{font-family:"Playfair Display",Georgia,serif;font-weight:700}
.theme-parlour .gb-action{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700}
.theme-parlour .gb-num{font-family:"Playfair Display",Georgia,serif;font-weight:700}
.theme-parlour .gb-tag{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700}
.theme-parlour .ho-body{--base:10.4pt;line-height:1.26}
.theme-parlour .ho::before{content:"";position:absolute;inset:5.5mm;border:.5mm double ${OX};pointer-events:none}
.theme-parlour .ho{padding:16mm 17mm 14mm}
.theme-parlour .ho-head{text-align:center;border-bottom:.3mm solid ${GOLD};padding-bottom:3.5mm}
.theme-parlour .ho h1{font-style:italic}
.theme-parlour .chips{justify-content:center}
.theme-parlour .ho-kicker{letter-spacing:.3em}
.theme-parlour .blk h2{border-bottom:.25mm solid ${GOLD};padding-bottom:.8mm}
.theme-parlour .gc-top{color:${OX}}
.theme-parlour .gc-text{font-family:"Cormorant Garamond",Georgia,serif;--base:14pt;font-weight:700}
.theme-parlour .gcard{box-shadow:inset 0 0 0 1.2mm #f8eed2,inset 0 0 0 1.6mm ${OX}}
.theme-parlour .gback{box-shadow:inset 0 0 0 1.4mm ${OX},inset 0 0 0 1.8mm #e2c26b}
`,
};
