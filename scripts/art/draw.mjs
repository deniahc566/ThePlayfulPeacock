// The house artwork: roof sign, logo mark and app icons. Run after changing anything here: node scripts/art/draw.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(p, import.meta.url);
const letters = JSON.parse(readFileSync(at('./letters.json'), 'utf8'));
const save = (name, svg) => writeFileSync(at(`../../${name.startsWith('art/') ? 'src/assets' : 'public'}/${name}`), svg.replace(/>\s+</g, '><').trim());
const n = (x) => +x.toFixed(1);
const polar = (cx, cy, r, deg) => [n(cx + r * Math.sin((deg * Math.PI) / 180)), n(cy - r * Math.cos((deg * Math.PI) / 180))];

/* ---------- The neon sign ---------- */
export const TEAL = ['#36d6bd', '#dffff6'];
export const AMBER = ['#ffab3d', '#fff3d6'];
export const ROSE = ['#ff6d72', '#ffe9e4'];

export function neon() {
  const glow = [];
  const glass = [];
  const defs = [];
  const tube = (d, [c, core], w, tf = '') => {
    const id = `t${defs.length}`;
    defs.push(`<path id="${id}" d="${d}"/>`);
    const use = (extra) => `<use href="#${id}"${tf ? ` transform="${tf}"` : ''} ${extra}/>`;
    glow.push(use(`stroke="${c}" stroke-width="${n(w * 2.8)}"`));
    glass.push(use(`stroke="${c}" stroke-width="${n(w)}"`), use(`stroke="${core}" stroke-width="${n(w * 0.42)}"`));
  };
  // Four tiers of eyes. Each stem leaves the back a little further along.
  for (const [count, R, from, to, k, tier] of [[7, 905, -19, 11.5, 1.08, 0], [6, 735, -17, 9, 0.94, 1], [5, 575, -17.5, 8.5, 0.8, 2], [4, 425, -15, 7.5, 0.66, 3]]) {
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const th = ((from + (to - from) * u) * Math.PI) / 180;
      const [x, y] = [180 + R * Math.cos(th), 236 + R * Math.sin(th) + (tier % 2 ? 6 : 0)];
      const [sx, sy] = [150 + u * 74, 206 + u * 30];
      const [cx, cy] = [x - R * 0.26, y - Math.sin(th) * R * 0.1 + 6];
      tube(`M${n(sx)} ${n(sy)}C${n(sx + R * 0.3)} ${n(sy + 34 + u * 24)} ${n(cx)} ${n(cy)} ${n(x)} ${n(y)}`, TEAL, 3.4);
      const tf = `translate(${n(x)} ${n(y)}) rotate(${n((Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90)}) scale(${k})`;
      tube('M0 2C-24 -8-34 -28-31 -48C-28 -66-14 -76 0 -76C14 -76 28 -66 31 -48C34 -28 24 -8 0 2Z', AMBER, 6.2 / Math.sqrt(k), tf);
      tube('M0 -20C-11 -26-15 -35-13 -45C-11 -54-6 -57 0 -57C6 -57 11 -54 13 -45C15 -35 11 -26 0 -20Z', TEAL, 5.4 / Math.sqrt(k), tf);
    }
  }
  tube('M4 212C18 268 98 294 176 246M34 204C52 246 112 262 168 230M66 198C82 226 120 234 156 216', TEAL, 5);
  tube('M58 316L52 404M34 410L52 404L70 410M104 312L110 404M92 410L110 404L128 410', AMBER, 5);
  tube('M-24 4C-35 4-46 8-57 18C-46 17-34 17-24 20C-10 27-8 46-13 72C-22 124-60 160-64 214C-66 276-8 312 66 314C134 314 190 290 226 232M-24 4C-20 -13 0 -21 13 -10C27 2 25 26 20 48C11 98 26 142 76 174C122 202 176 214 226 232', TEAL, 7.4);
  for (const a of [-50, -27, -4, 19, 42]) {
    const [x, y] = polar(1, -14, 50, a);
    const [bx, by] = polar(1, -14, 60, a);
    tube(`M1 -16L${x} ${y}`, TEAL, 3.6);
    tube(`M${n(bx - 6.5)} ${by}a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0`, AMBER, 4.4);
  }
  return { defs: defs.join(''), glow: glow.join(''), glass: glass.join('') };
}
/** Channel letters: a dark can, a lit rim. `scale` is against the 100-unit outlines. */
const word = (id, w, cx, y, size, [c, core], rim) => {
  const s = size / 100;
  const tf = `translate(${n(cx - (w.w * s) / 2)} ${y}) scale(${s})`;
  const line = (stroke, width, more = '') => `<use href="#${id}" transform="${tf}" stroke="${stroke}" stroke-width="${n(width / s)}" ${more}/>`;
  return {
    def: `<path id="${id}" d="${w.d}"/>`,
    glow: line(c, rim * 2.6),
    glass: `${line('#4e4652', rim * 2.6, 'fill="#160d18"')}<use href="#${id}" transform="${tf}" fill="${c}" fill-opacity=".3"/>${line(c, rim)}${line(core, rim * 0.4)}`,
  };
};
export const VIEW = '140 30 1380 990';
const TUBES = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const bird = neon();
const playful = word('w1', letters.thePlayful, 818, 668, 96, ROSE, 3.8);
const peacock = word('w2', letters.peacock, 800, 850, 216, AMBER, 6.4);
export const sign = `<defs><filter id="blur" filterUnits="userSpaceOnUse" x="-400" y="-300" width="2400" height="1600"><feGaussianBlur stdDeviation="9"/></filter>${bird.defs}${playful.def}${peacock.def}</defs>
<g ${TUBES}><g transform="translate(300 142)"><g opacity=".55" filter="url(#blur)">${bird.glow}</g>${bird.glass}</g><g opacity=".5" filter="url(#blur)">${playful.glow}${peacock.glow}</g>${playful.glass}${peacock.glass}</g>`;

/* ---------- The roof it stands on ---------- */
let steel = 'M236 556H1364M236 706H1364M470 440L610 556M610 440L470 556M760 330L910 556M910 330L760 556M1060 330L1210 556M1210 330L1060 556M610 440L760 556M910 440L1060 556M760 330H1210';
for (let x = 236; x <= 1364; x += 94) steel += `M${x} 556V866${x < 1364 ? `M${x} 866L${x + 94} 556M${x} 556L${x + 94} 866` : ''}`;
for (const x of [470, 610, 760, 910, 1060, 1210]) steel += `M${x} 556V${x < 640 ? 440 : 330}`;
let seed = 41;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let dark = '';
let lit = '';
for (let y = 908; y < 1520; y += 38) for (let x = 214; x < 1380; x += 33) if (rand() < 0.12) lit += `M${x} ${y}h13v24h-13z`; else dark += `M${x} ${y}h13v24h-13z`;
export const roof = `<defs><linearGradient id="steel" x1="0" y1="300" x2="0" y2="870" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b4a4c"/><stop offset=".5" stop-color="#6d4b35"/><stop offset="1" stop-color="#2a1c25"/></linearGradient>
<linearGradient id="wall" x1="0" y1="872" x2="0" y2="1300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4d3230"/><stop offset=".2" stop-color="#24161f"/><stop offset="1" stop-color="#120b14"/></linearGradient>
<radialGradient id="sea"><stop offset="0" stop-color="#2fae9d" stop-opacity=".4"/><stop offset="1" stop-color="#2fae9d" stop-opacity="0"/></radialGradient><radialGradient id="warm"><stop offset="0" stop-color="#f09a3c" stop-opacity=".42"/><stop offset="1" stop-color="#f09a3c" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="830" cy="340" rx="688" ry="308" fill="url(#sea)"/><ellipse cx="830" cy="740" rx="688" ry="300" fill="url(#warm)"/>
<g fill="none"><path d="${steel}" stroke="#0d0811" stroke-width="9"/><path d="${steel}" stroke="url(#steel)" stroke-width="4.5" opacity=".62"/></g>
<path d="M150 1600V892H190V872H1410V892H1450V1600Z" fill="url(#wall)"/><path d="M150 892H190V872H1410V892H1450" fill="none" stroke="#e0a05a" stroke-opacity=".75" stroke-width="3"/><path d="${dark}" fill="#0a060c"/><path d="${lit}" fill="#f2b45c" opacity=".85"/>`;

/* ---------- The mark: six cards for a tail, one bird holding them ---------- */
const P = [32, 43.5];
const fan = (gap, k = 1) => {
  const cards = [];
  const eyes = [];
  const [ri, ro, c] = [11.5, 31.4, 1.7];
  for (const a of [-75, -45, -15, 15, 45, 75]) {
    const t = (a * Math.PI) / 180;
    const er = Math.abs(a) < 20 ? 25.1 : 23.2;
    const loc = (x, r) => `${+(P[0] + r * Math.sin(t) + x * Math.cos(t)).toFixed(2)} ${+(P[1] - r * Math.cos(t) + x * Math.sin(t)).toFixed(2)}`;
    const w = (r) => r * Math.tan(Math.PI / 12) - gap / 2;
    cards.push(`M${loc(-w(ri), ri)}L${loc(-w(ro - c), ro - c)}Q${loc(-w(ro), ro)} ${loc(-w(ro) + c, ro)}L${loc(w(ro) - c, ro)}Q${loc(w(ro), ro)} ${loc(w(ro - c), ro - c)}L${loc(w(ri), ri)}Z`);
    const e = (x, y) => loc(x * k, er + y * k);
    eyes.push(`M${e(0, -5.4)}C${e(2.6, -3)} ${e(3.9, -1)} ${e(3.6, 1.2)}C${e(3.3, 3.4)} ${e(1.8, 4.4)} ${e(0, 4.4)}C${e(-1.8, 4.4)} ${e(-3.3, 3.4)} ${e(-3.6, 1.2)}C${e(-3.9, -1)} ${e(-2.6, -3)} ${e(0, -5.4)}Z`);
  }
  return { cards, eyes };
};
const body = 'M40 54C41.8 47.4 40 42.4 37.3 38.6C35.3 35.7 35.3 33.4 35.5 30.8C35.7 27.7 33.9 26 31.4 26C29.5 26 28.2 27 27.6 28.5L23.3 31.2L27.9 31.7C29.4 32.8 29.3 34.3 28.3 36.5C26.1 41.2 23 45 24.2 54Z';
const cut = (w) => `<mask id="b"><path d="M0 0h64v64H0z" fill="#fff"/><path d="${body}" stroke="#000" stroke-width="${w}" stroke-linejoin="round"/></mask>`;
const oneColour = (gap, k, w, fat) => {
  const f = fan(gap, k);
  return `${cut(w)}<path mask="url(#b)" fill-rule="evenodd" d="${f.cards.map((c, i) => c + f.eyes[i]).join('')}"/><path d="${body}"${fat ? ` stroke="currentColor" stroke-width="${fat}"` : ''}/>`;
};
const full = fan(1.8, 1.1);
export const colour = `${cut(3.6)}<g mask="url(#b)"><path d="${full.cards.join('')}" fill="#efe6d2"/><path d="${full.eyes.join('')}" fill="#17706b" stroke="#c98d3c" stroke-width="1.3"/></g><path d="${body}" fill="#36a797"/><path d="M27.6 28.5L23.3 31.2L27.9 31.7C28.4 30.6 28.2 29.5 27.6 28.5Z" fill="#f2b45c"/><circle cx="30.8" cy="29.5" r="1.1" fill="#1a1220"/>`;

const open = (view, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}"${more}>`;
if (process.argv[1]?.endsWith('draw.mjs')) {
  save('art/sign.svg', `${open(VIEW)}${sign}</svg>`);
  // The building runs on below the sign, so a tall screen never shows its feet.
  save('art/roof.svg', `${open('140 30 1380 1500')}${roof}</svg>`);
  // Cropped to the drawing, so it lines up with the words beside it.
  save('art/mark.svg', `${open('0 11 64 44', ' fill="#efe6d2" color="#efe6d2"')}${oneColour(3, 1.02, 5.4, 0.6)}</svg>`);
  // The tab icon follows the browser: ivory on dark tabs, eggplant on light ones.
  save('favicon.svg', `${open('0 0 64 64', ' class="i"')}<style>.i{fill:#1a1220;color:#1a1220}@media(prefers-color-scheme:dark){.i{fill:#efe6d2;color:#efe6d2}}</style>${oneColour(3.6, 1.05, 6.4, 1)}</svg>`);
  const tile = (pad, r) => `${open('0 0 64 64')}<rect width="64" height="64" rx="${r}" fill="#33203c"/><g transform="translate(${pad} ${pad - 0.6}) scale(${n(1 - pad / 32) || 1})">${colour}</g></svg>`;
  save('icon.svg', tile(6.4, 0));
  // icon-*.png and apple-touch-icon.png are this tile at their own sizes; the maskable one has a wider margin (tile(11, 0)).
}
