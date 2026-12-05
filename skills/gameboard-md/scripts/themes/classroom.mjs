// Classroom: a revision game on graph paper. Blue squares, a red margin line,
// highlighter-yellow spaces, handwriting type (Caveat Brush and Patrick Hand).

const NAVY = '#1d3557';
const r = (v) => Math.round(v * 100) / 100;

export default {
  id: 'classroom',
  label: 'Classroom graph paper',
  mood: 'Graph paper, a red margin line, highlighter spaces and handwriting. Like a good revision page.',
  fonts: ['Caveat+Brush', 'Patrick+Hand'],
  pal: { red: '#ff9a9a', orange: '#ffbf80', yellow: '#fff176', green: '#a8eb8e', teal: '#86e6d6', blue: '#9acbff', purple: '#cfb0ff', pink: '#ffb0d8', grey: '#d3d9de' },
  tokenColors: ['#e5484d', '#2f6fed', '#f5b400', '#2fa84f', '#8f5bd6', '#ff7a1a', '#14a3a3', '#333a45'],
  b: {
    paper: '#fcfdf9', cellA: '#ffffff', cellB: '#fff9c4', cellStroke: NAVY, strokeW: 0.55, radius: 0.1, shadow: '#d5dce4',
    road: '#ffffff', roadEdge: NAVY, good: '#17913f', bad: '#e0342f', chance: '#ffc9e3', start: '#b6efaa', finish: '#ffd08a',
    filler: '#bcd9f1', fillerOpacity: 0.55, titleInk: NAVY, titleSub: '#4a5d7a', legendInk: NAVY,
    numBg: '#e0342f', numInk: '#ffffff', badge: 'plain', plainInk: '#d92d2a', accent: '#d92d2a', textDark: NAVY, textLight: '#ffffff',
  },
  defs: (id) =>
    `<pattern id="${id}-g5" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#cfe3f3" stroke-width=".18"/></pattern>` +
    `<pattern id="${id}-g25" width="25" height="25" patternUnits="userSpaceOnUse"><rect width="25" height="25" fill="url(#${id}-g5)"/><path d="M25 0H0V25" fill="none" stroke="#a9cbe6" stroke-width=".32"/></pattern>`,
  back: (W, H, id) => {
    let s = `<rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-g25)"/>`;
    s += `<path d="M${r(W * 0.012 + 11)} 0V${r(H)}" stroke="#ee6b6b" stroke-width=".5"/>`;
    for (const k of [0.18, 0.5, 0.82]) s += `<circle cx="5.5" cy="${r(H * k)}" r="2.4" fill="#d6dadf" stroke="#aeb5bd" stroke-width=".3"/>`;
    return s;
  },
  frame: (W, H) =>
    `<rect x="2.6" y="2.6" width="${r(W - 5.2)}" height="${r(H - 5.2)}" fill="none" stroke="${NAVY}" stroke-width=".7"/><rect x="3.4" y="3.2" width="${r(W - 6.6)}" height="${r(H - 6.2)}" fill="none" stroke="${NAVY}" stroke-width=".3" opacity=".6" transform="rotate(.15 ${r(W / 2)} ${r(H / 2)})"/>`,
  band: (W, H, R) => {
    const x = R.pad * 1.3;
    const y = R.pad + R.band * 0.4;
    return `<path d="M${r(x)} ${r(y + R.band * 0.28)}Q${r(x + W * 0.2)} ${r(y + R.band * 0.2)} ${r(x + W * 0.46)} ${r(y + R.band * 0.3)}L${r(x + W * 0.46)} ${r(y + R.band * 0.02)}Q${r(x + W * 0.2)} ${r(y - R.band * 0.04)} ${r(x)} ${r(y + R.band * 0.04)}Z" fill="#fff176" opacity=".9"/><path d="M${r(x)} ${r(R.pad + R.band * 0.93)}Q${r(x + W * 0.12)} ${r(R.pad + R.band * 0.99)} ${r(x + W * 0.24)} ${r(R.pad + R.band * 0.93)}T${r(x + W * 0.48)} ${r(R.pad + R.band * 0.94)}" fill="none" stroke="#d92d2a" stroke-width=".9" stroke-linecap="round"/>`;
  },
  css: `
.theme-classroom{--paper:#fcfdf9;--ink:#1d3557;--mute:#4a5d7a;--accent:#d92d2a;--accent-ink:#fff;--hfont:"Caveat Brush","Comic Sans MS",cursive;--bfont:"Patrick Hand","Comic Sans MS",sans-serif;--hweight:400;--h1:36pt;--chip-bg:#fff176;--chip-ink:#1d3557;--chip-r:1.2mm;--card-bg:#ffffff;--card-ink:#1d3557;--back-bg:#2f6fed;--back-ink:#fff;--nfont:"Caveat Brush",cursive;
  --back-pattern:linear-gradient(rgba(255,255,255,.28) .2mm,transparent .2mm),linear-gradient(90deg,rgba(255,255,255,.28) .2mm,transparent .2mm);--back-size:5mm 5mm}
.theme-classroom .gb-title{font-family:"Caveat Brush","Comic Sans MS",cursive;font-weight:400}
.theme-classroom .gb-sub{font-family:"Patrick Hand","Comic Sans MS",sans-serif}
.theme-classroom .gb-label{font-family:"Patrick Hand","Comic Sans MS",sans-serif;font-weight:400}
.theme-classroom .gb-action{font-family:"Patrick Hand","Comic Sans MS",sans-serif}
.theme-classroom .gb-num{font-family:"Caveat Brush","Comic Sans MS",cursive;font-weight:400}
.theme-classroom .gb-tag{font-family:"Patrick Hand","Comic Sans MS",sans-serif;font-weight:400}
.theme-classroom .sheet.handout{background-image:repeating-linear-gradient(transparent 0 6.9mm,#d6e7f6 6.9mm 7.1mm)}
.theme-classroom .ho::before{content:"";position:absolute;left:11mm;top:0;bottom:0;border-left:.35mm solid #ee6b6b}
.theme-classroom .ho{padding-left:20mm}
.theme-classroom .ho-body{--base:10.6pt;line-height:1.42}
.theme-classroom .ho-head{background:#fcfdf9;padding-bottom:2mm}
.theme-classroom .ho h1{color:#1d3557}
.theme-classroom .ho-kicker{color:#d92d2a;letter-spacing:.2em}
.theme-classroom .blk h2{font-size:1.5em;color:#d92d2a;text-decoration:underline wavy #ffd54a;text-underline-offset:.18em;text-decoration-thickness:.35mm}
.theme-classroom .blk{background:#fcfdf9}
.theme-classroom .gcard{outline:.3mm dashed #8a96a8}
.theme-classroom .gc-title{color:#d92d2a;font-size:17pt}
.theme-classroom .gc-text{font-family:"Patrick Hand",cursive;--base:14.5pt}
.theme-classroom .gc-top{color:#d92d2a}
.theme-classroom .gback{background-size:var(--back-size)}
`,
};
