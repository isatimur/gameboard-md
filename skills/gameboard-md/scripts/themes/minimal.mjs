// Minimal: a modern board. Cool white paper, a dot grid, hairline black rules,
// one vermilion accent, Syne headings and IBM Plex text. Calm and exact.

const INK = '#111111';
const VERM = '#ff3b1f';
const r = (v) => Math.round(v * 100) / 100;

export default {
  id: 'minimal',
  label: 'Minimal modern',
  mood: 'Cool white, a dot grid, hairline rules and one vermilion accent. Syne and Plex.',
  fonts: ['Syne:wght@600;800', 'IBM+Plex+Sans:wght@400;500;600', 'IBM+Plex+Mono:wght@500;600'],
  pal: { red: '#ff6b57', orange: '#ffa23d', yellow: '#ffd84a', green: '#4fc98a', teal: '#35b6c5', blue: '#5b86ff', purple: '#8f74ff', pink: '#ff82b8', grey: '#cfd1d6' },
  tokenColors: ['#ff3b1f', '#111111', '#5b86ff', '#ffd84a', '#4fc98a', '#8f74ff', '#ff82b8', '#35b6c5'],
  b: {
    paper: '#f5f6f8', cellA: '#ffffff', cellB: '#ebecf0', cellStroke: INK, strokeW: 0.35, radius: 0.04, shadow: null,
    road: '#ffffff', roadEdge: INK, good: INK, bad: VERM, chance: '#ffe14d', start: INK, finish: VERM,
    filler: '#dfe2e8', fillerOpacity: 0.7, titleInk: INK, titleSub: '#565a63', legendInk: INK, titleWide: 1.38,
    numBg: INK, numInk: '#ffffff', badge: 'plain', plainInk: INK, accent: VERM, textDark: INK, textLight: '#ffffff',
  },
  defs: (id) => `<pattern id="${id}-dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r=".28" fill="#a9aeb8"/></pattern>`,
  back: (W, H, id) => `<rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-dots)"/>`,
  frame: (W, H) => {
    let s = `<rect x="4" y="4" width="${r(W - 8)}" height="${r(H - 8)}" fill="none" stroke="${INK}" stroke-width=".45"/>`;
    for (const [x, y] of [[4, 4], [W - 4, 4], [4, H - 4], [W - 4, H - 4]]) s += `<path d="M${r(x - 2.2)} ${r(y)}h4.4M${r(x)} ${r(y - 2.2)}v4.4" stroke="${INK}" stroke-width=".45"/>`;
    return s;
  },
  band: (W, H, R) => {
    const y = R.pad + R.band - 1;
    const x1 = R.pad * 1.3;
    const x2 = W - R.pad * 1.3;
    return `<path d="M${r(x1)} ${r(y)}H${r(x2)}" stroke="${INK}" stroke-width="1"/><rect x="${r(x1)}" y="${r(y - 1.7)}" width="${r(R.band * 0.2)}" height="3.4" fill="${VERM}"/>`;
  },
  css: `
.theme-minimal{--paper:#ffffff;--ink:#111111;--mute:#565a63;--accent:${VERM};--accent-ink:#fff;--hfont:Syne,"Helvetica Neue",Arial,sans-serif;--bfont:"IBM Plex Sans","Helvetica Neue",Arial,sans-serif;--hweight:800;--h1:30pt;--hcase:none;--hls:-.01em;--h2case:uppercase;--h2ls:.12em;--chip-bg:#f1f2f5;--chip-ink:#111;--chip-r:0;--card-bg:#ffffff;--card-ink:#111;--back-bg:#111;--back-ink:#fff;--back-disc:${VERM};--nfont:"IBM Plex Mono",monospace;
  --back-pattern:radial-gradient(circle,rgba(255,255,255,.35) .22mm,transparent .26mm);--back-size:4mm 4mm}
.theme-minimal .gb-title{font-family:Syne,"Helvetica Neue",Arial,sans-serif;font-weight:800;letter-spacing:-.01em}
.theme-minimal .gb-sub{font-family:"IBM Plex Sans","Helvetica Neue",Arial,sans-serif;font-weight:500}
.theme-minimal .gb-label{font-family:"IBM Plex Sans","Helvetica Neue",Arial,sans-serif;font-weight:600}
.theme-minimal .gb-action{font-family:"IBM Plex Sans","Helvetica Neue",Arial,sans-serif;font-weight:400}
.theme-minimal .gb-num{font-family:"IBM Plex Mono",ui-monospace,monospace;font-weight:600}
.theme-minimal .gb-tag{font-family:"IBM Plex Mono",ui-monospace,monospace;font-weight:600}
.theme-minimal .ho-body{--base:9.8pt}
.theme-minimal .ho-head{border-bottom:.8mm solid #111;padding-bottom:4mm;position:relative}
.theme-minimal .ho-head::after{content:"";position:absolute;left:0;bottom:-.8mm;width:16mm;height:.8mm;background:${VERM}}
.theme-minimal .ho-kicker{color:${VERM};font-family:"IBM Plex Mono",monospace;letter-spacing:.2em}
.theme-minimal .no{border-radius:0;font-family:"IBM Plex Mono",monospace;background:#111}
.theme-minimal .gcard{outline:.25mm dashed #888}
.theme-minimal .gc-text{font-weight:500;--base:13pt}
.theme-minimal .gc-top{color:${VERM};font-family:"IBM Plex Mono",monospace}
.theme-minimal .gback{background-size:var(--back-size)}
.theme-minimal .gb-ring{border-radius:0}
`,
};
