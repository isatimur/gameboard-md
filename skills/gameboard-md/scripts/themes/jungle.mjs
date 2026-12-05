// Jungle: a kids' adventure. Bright leaf green, a wooden title sign, chunky rounded
// spaces with solid shadows, Fredoka and Nunito. Loud, friendly, easy to read.

const DK = '#1f5a2a';
const r = (v) => Math.round(v * 100) / 100;

export default {
  id: 'jungle',
  label: 'Jungle adventure',
  mood: 'Leaf green, a wooden sign, chunky rounded spaces. Made for small hands.',
  fonts: ['Fredoka:wght@500;600;700', 'Nunito:wght@700;800;900'],
  pal: { red: '#ef5b4f', orange: '#ff9a2e', yellow: '#ffd93d', green: '#4cc15a', teal: '#1fbfae', blue: '#4a95ff', purple: '#9a6be0', pink: '#ff77b0', grey: '#b3bcb6' },
  tokenColors: ['#ef5b4f', '#4a95ff', '#ffd93d', '#9a6be0', '#ff9a2e', '#1fbfae', '#ff77b0', '#6d4c2a'],
  b: {
    paper: '#c4e8a8', cellA: '#fffbe3', cellB: '#ffe9a6', cellStroke: DK, strokeW: 0.95, radius: 0.3, shadow: '#2c7a38',
    road: '#f6df9d', roadEdge: '#a8782f', good: '#0f8a3d', bad: '#d6342c', chance: '#ffb22e', start: '#4cc15a', finish: '#ff7a45',
    filler: '#2f8f48', fillerOpacity: 0.3, titleInk: '#fff6cf', titleSub: '#ffe9a3', legendInk: DK, titleMax: 0.52, titleWide: 1.08,
    numBg: DK, numInk: '#fff6cf', badge: 'circle', accent: '#ff7a45', textDark: '#173d1f', textLight: '#ffffff',
  },
  defs: (id) =>
    `<pattern id="${id}-leaf" width="52" height="52" patternUnits="userSpaceOnUse"><g fill="#acdb8c"><ellipse cx="13" cy="13" rx="10" ry="4.4" transform="rotate(35 13 13)"/><ellipse cx="38" cy="34" rx="11" ry="4.6" transform="rotate(-30 38 34)"/></g><g fill="#9bd07a"><circle cx="42" cy="9" r="2.4"/><circle cx="7" cy="40" r="2"/><circle cx="26" cy="24" r="1.4"/></g></pattern>` +
    `<pattern id="${id}-wood" width="40" height="10" patternUnits="userSpaceOnUse"><rect width="40" height="10" fill="#8a5a2b"/><path d="M0 2.5Q10 1 20 2.5T40 2.5M0 6Q12 7.5 24 6T40 6.5M0 9Q8 8 16 9T40 9" stroke="#6b431c" stroke-width=".5" fill="none"/></pattern>`,
  back: (W, H, id) => {
    let s = `<rect width="${r(W)}" height="${r(H)}" fill="url(#${id}-leaf)"/>`;
    // Big leaves in the corners.
    for (const [x, y, a] of [[0, 0, 40], [W, 0, 140], [0, H, -40], [W, H, -140]]) {
      for (const [k, len] of [[-14, 46], [8, 52], [30, 38]]) {
        s += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${len}" ry="9" transform="rotate(${a + k} ${r(x)} ${r(y)}) translate(${len * 0.62} 0)" fill="#3c9a4a" opacity=".5"/>`;
      }
    }
    return s;
  },
  frame: (W, H) =>
    `<rect x="3" y="3" width="${r(W - 6)}" height="${r(H - 6)}" rx="9" fill="none" stroke="${DK}" stroke-width="3.2"/><rect x="7.6" y="7.6" width="${r(W - 15.2)}" height="${r(H - 15.2)}" rx="6" fill="none" stroke="#ffd93d" stroke-width="1.1" stroke-dasharray="3.2 2.6" stroke-linecap="round"/>`,
  band: (W, H, R) => {
    const x = R.pad * 0.9;
    const y = R.pad + R.band * 0.04;
    const w = W * 0.58;
    const h = R.band * 0.94;
    return `<rect x="${r(x + 1.1)}" y="${r(y + 1.4)}" width="${r(w)}" height="${r(h)}" rx="5" fill="#2c7a38"/><rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="5" fill="url(#gbjungle-wood)" stroke="#4a2f14" stroke-width="1.3"/><circle cx="${r(x + 4)}" cy="${r(y + 4)}" r="1.1" fill="#3a230d"/><circle cx="${r(x + w - 4)}" cy="${r(y + 4)}" r="1.1" fill="#3a230d"/><circle cx="${r(x + 4)}" cy="${r(y + h - 4)}" r="1.1" fill="#3a230d"/><circle cx="${r(x + w - 4)}" cy="${r(y + h - 4)}" r="1.1" fill="#3a230d"/>`;
  },
  css: `
.theme-jungle{--paper:#f5f9e4;--ink:#173d1f;--mute:#3f6b49;--accent:#ff7a45;--accent-ink:#fff;--hfont:"Fredoka","Trebuchet MS",sans-serif;--bfont:"Nunito","Trebuchet MS",sans-serif;--hweight:700;--h1:32pt;--chip-bg:#fff3b8;--chip-ink:#1f5a2a;--chip-r:6mm;--card-bg:#fffbe3;--card-ink:#173d1f;--back-bg:#2f8f48;--back-ink:#fff6cf;--back-disc:#ffb22e;--nfont:"Fredoka",sans-serif;
  --back-pattern:radial-gradient(circle at 25% 25%,rgba(255,255,255,.18) 0 1.4mm,transparent 1.5mm),radial-gradient(circle at 75% 75%,rgba(255,255,255,.14) 0 1.8mm,transparent 1.9mm);--back-size:9mm 9mm}
.theme-jungle .gb-title{font-family:"Fredoka",sans-serif;font-weight:700;paint-order:stroke;stroke:#3a230d;stroke-width:.9;stroke-linejoin:round}
.theme-jungle .gb-sub{font-family:"Nunito",sans-serif;font-weight:900}
.theme-jungle .gb-label{font-family:"Fredoka",sans-serif;font-weight:600}
.theme-jungle .gb-action{font-family:"Nunito",sans-serif;font-weight:800}
.theme-jungle .gb-num{font-family:"Fredoka",sans-serif;font-weight:700}
.theme-jungle .gb-tag{font-family:"Nunito",sans-serif;font-weight:900}
.theme-jungle .ho-body{--base:10.4pt;font-weight:600}
.theme-jungle .ho-head{background:#2f8f48;color:#fff6cf;margin:-13mm -14mm 0;padding:13mm 14mm 5mm;border-bottom:2.2mm solid #ffd93d}
.theme-jungle .ho-head .ho-sub{color:#eaffd6}
.theme-jungle .ho-kicker{color:#ffd93d}
.theme-jungle .blk h2{color:#1f7a37}
.theme-jungle .blk h2::before{content:"";display:inline-block;width:.7em;height:.7em;border-radius:50% 0 50% 0;background:#4cc15a;margin-inline-end:.4em}
.theme-jungle .gcard{border-radius:4mm;outline:none;border:.3mm dashed #9aa}
.theme-jungle .gc-text{font-family:"Fredoka",sans-serif;font-weight:500;--base:13.5pt}
.theme-jungle .gc-top{color:#ff7a45}
.theme-jungle .gback{background-size:var(--back-size)}
`,
};
