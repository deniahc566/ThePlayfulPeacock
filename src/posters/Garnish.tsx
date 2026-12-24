import './poster.css';
import { INK as C } from './ink';

/** What goes on the glass: a slice of lime for an easy night, two cherries for a brave one. */
const wedge = (i: number) => {
  // Eight pieces of flesh, each a little short of its share, so the pith shows between them.
  const p = (r: number, deg: number) => `${(r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
  const mid = i * 45 + 14;
  return `M${p(26, mid)}L${p(160, mid - 17.5)}Q${p(186, mid)} ${p(160, mid + 17.5)}Z`;
};
export const Lime = () => (
  <g transform="translate(220 220)">
    <circle r="210" fill={C.teal} /><circle r="186" fill={C.bright} />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={wedge(i)} fill={C.teal} stroke={C.teal} stroke-width="10" stroke-linejoin="round" />)}
    {[20, 110, 200, 290].map((a) => <path key={a} d="M74 -7Q92 0 74 7Q58 0 74 -7ZM112 13Q130 20 112 27Q96 20 112 13Z" fill={C.amber} transform={`rotate(${a})`} />)}
  </g>
);

const Cherry = ({ at }: { at: string }) => (
  <g transform={at}>
    <path d="M0 -76C-24 -100 -102 -90 -102 -4C-102 62 -52 100 0 100C52 100 102 62 102 -4C102 -90 24 -100 0 -76Z" fill={C.red} />
    <path d="M84 -58C96 -44 102 -26 102 -4C102 62 52 100 0 100C-36 100 -70 82 -88 48C-30 84 74 66 84 -58Z" fill={C.night} opacity=".34" />
    <path d="M-34 -62C-14 -50 14 -50 34 -62C18 -36 -18 -36 -34 -62Z" fill={C.night} opacity=".5" />
    <path d="M-74 14C-82 -20 -68 -50 -44 -60C-32 -64 -28 -52 -38 -45C-54 -34 -60 -14 -56 8C-54 22 -70 26 -74 14Z" fill={C.rose} />
  </g>
);
export const Cherries = () => (
  <>
    <Cherry at="translate(306 286) rotate(-8) scale(.94)" /><path d="M244 44C282 92 316 150 304 238" fill="none" stroke={C.sage} stroke-width="13" />
    <path d="M244 48C284 -6 366 -8 432 46C380 100 298 104 244 48Z" fill={C.sage} /><path d="M262 48C312 40 356 40 408 46" fill="none" stroke={C.plum} stroke-width="6" />
    <Cherry at="translate(126 326) rotate(8)" /><path d="M252 40C196 92 146 164 132 276" fill="none" stroke={C.sage} stroke-width="13" />
    <path d="M226 26L262 22L268 58L234 64Z" fill={C.sage} />
  </>
);

/** The drawing beside each way in on the home page. */
export const Garnish = ({ of }: { of: 'easy' | 'brave' }) => (
  <span class="poster garnish" data-paper={of === 'brave' ? 'plum' : 'amber'} aria-hidden="true"><svg viewBox="0 0 440 440">{of === 'brave' ? <Cherries /> : <Lime />}</svg></span>
);
