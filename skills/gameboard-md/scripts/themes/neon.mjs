// Neon: a space race. Deep navy sky with stars, cyan and magenta light lines,
// Orbitron headings and Exo 2 text. The board is dark; the rules sheets stay light to save ink.

const CY = '#2ef2ff';
const MG = '#ff3df2';
const r = (v) => Math.round(v * 100) / 100;

export default {
  id: 'neon',
  label: 'Space race neon',
  mood: 'A navy night sky, cyan and magenta light lines, Orbitron headings. Fast and bright.',
  fonts: ['Orbitron:wght@600;800', 'Exo+2:wght@500;700;800'],
  pal: { red: '#ff4d6d', orange: '#ff9f1c', yellow: '#ffe66d', green: '#39ff88', teal: '#2ef2ff', blue: '#5b86ff', purple: '#a45bff', pink: '#ff3df2', grey: '#8d97c4' },
  tokenColors: ['#2ef2ff', '#ff3df2', '#39ff88', '#ffe66d', '#ff9f1c', '#a45bff', '#ff4d6d', '#e8f0ff'],
  b: {
    paper: '#080d28', cellA: '#111945', cellB: '#19225e', cellStroke: CY, strokeW: 0.5, radius: 0.2, glow: CY,
    road: '#141c52', roadEdge: '#2a3a9c', good: '#39ff88', bad: '#ff3d6e', chance: MG, start: '#39ff88', finish: '#ffe66d',
    filler: '#2a1c6e', fillerOpacity: 0.6, titleInk: '#eaf2ff', titleSub: '#7fd8ff', legendInk: '#c9d6ff', titleWide: 1.32,
    numBg: CY, numInk: '#06102e', badge: 'circle', accent: CY, textDark: '#06102e', textLight: '#eaf2ff',
  },
  defs: (id) => {
    const stars = [[8, 12, 0.5], [31, 40, 0.35], [57, 9, 0.4], [76, 31, 0.6], [19, 63, 0.4], [48, 71, 0.5], [88, 66, 0.35], [66, 54, 0.3], [3, 82, 0.4], [93, 90, 0.5], [38, 92, 0.3]];
    return (
      `<pattern id="${id}-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#1a2670" stroke-width=".22"/></pattern>` +
      `<pattern id="${id}-stars" width="100" height="100" patternUnits="userSpaceOnUse">${stars.map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#dbe6ff" opacity="${s > 0.45 ? 0.9 : 0.55}"/>`).join('')}</pattern>` +
      `<radialGradient id="${id}-glow" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#3a1f8f" stop-opacity=".75"/><stop offset="1" stop-color="#080d28" stop-opacity="0"/></radialGradient>`
    );
  },
  back: (W, H, id) => `<rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-glow)"/><rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-grid)"/><rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-stars)"/>`,
  frame: (W, H) => {
    let s = `<rect x="4" y="4" width="${r(W - 8)}" height="${r(H - 8)}" rx="3" fill="none" stroke="${CY}" stroke-width="5" opacity=".18"/><rect x="4" y="4" width="${r(W - 8)}" height="${r(H - 8)}" rx="3" fill="none" stroke="${CY}" stroke-width="1"/>`;
    s += `<rect x="8" y="8" width="${r(W - 16)}" height="${r(H - 16)}" rx="2" fill="none" stroke="${MG}" stroke-width=".45" opacity=".85"/>`;
    for (const [x, y, sx, sy] of [[4, 4, 1, 1], [W - 4, 4, -1, 1], [4, H - 4, 1, -1], [W - 4, H - 4, -1, -1]]) {
      s += `<path d="M${r(x)} ${r(y + sy * 14)}V${r(y)}H${r(x + sx * 14)}" fill="none" stroke="${MG}" stroke-width="2" stroke-linecap="square"/>`;
    }
    return s;
  },
  band: (W, H, R) => {
    const y = R.pad + R.band - 1;
    const x1 = R.pad * 1.4;
    const x2 = W - R.pad * 1.4;
    return `<path d="M${r(x1)} ${r(y)}H${r(x2)}" stroke="${CY}" stroke-width="3.6" opacity=".18"/><path d="M${r(x1)} ${r(y)}H${r(x2)}" stroke="${CY}" stroke-width=".8"/><path d="M${r(x1)} ${r(y)}H${r(x1 + (x2 - x1) * 0.14)}" stroke="${MG}" stroke-width="1.6"/>`;
  },
  css: `
.theme-neon{--paper:#f4f6ff;--ink:#0a0f2c;--mute:#4a5488;--accent:#5a2ee6;--accent-ink:#fff;--hfont:Orbitron,"Eurostile","Arial Narrow",sans-serif;--bfont:"Exo 2","Segoe UI",Arial,sans-serif;--hweight:800;--h1:25pt;--hcase:uppercase;--hls:.04em;--h2case:uppercase;--h2ls:.1em;--chip-bg:#0a0f2c;--chip-ink:#2ef2ff;--chip-r:.6mm;--card-bg:#0b1033;--card-ink:#eaf2ff;--back-bg:#0b1033;--back-ink:${CY};--nfont:Orbitron,sans-serif;
  --back-pattern:linear-gradient(rgba(46,242,255,.16) .25mm,transparent .25mm),linear-gradient(90deg,rgba(46,242,255,.16) .25mm,transparent .25mm);--back-size:6mm 6mm}
.theme-neon .gb-title{font-family:Orbitron,Arial,sans-serif;font-weight:800;letter-spacing:.04em;paint-order:stroke;stroke:${MG};stroke-width:1.3;stroke-opacity:.4;stroke-linejoin:round}
.theme-neon .gb-sub{font-family:"Exo 2",Arial,sans-serif;font-weight:700;letter-spacing:.06em}
.theme-neon .gb-label{font-family:"Exo 2",Arial,sans-serif;font-weight:800}
.theme-neon .gb-action{font-family:"Exo 2",Arial,sans-serif;font-weight:500}
.theme-neon .gb-num{font-family:Orbitron,Arial,sans-serif;font-weight:800}
.theme-neon .gb-tag{font-family:"Exo 2",Arial,sans-serif;font-weight:800}
.theme-neon .ho-body{--base:10pt}
.theme-neon .ho-head{background:#0a0f2c;color:#eaf2ff;margin:-13mm -14mm 0;padding:13mm 14mm 5mm;border-bottom:1.6mm solid ${CY};box-shadow:0 1.6mm 0 ${MG}}
.theme-neon .ho-head .ho-sub{color:#9fb2ff}
.theme-neon .ho-kicker{color:${CY}}
.theme-neon .ho{gap:7mm}
.theme-neon .chips li{border:.3mm solid ${CY}}
.theme-neon .gcard{border-radius:3mm;outline:none;border:.3mm dashed #667}
.theme-neon .gc-top{color:${CY}}
.theme-neon .gc-title{color:${MG}}
.theme-neon .gc-text{font-weight:700;--base:13pt}
.theme-neon .gback{background-size:var(--back-size);border-radius:3mm}
.theme-neon .gb-ring{box-shadow:0 0 0 .6mm ${MG}}
`,
};
