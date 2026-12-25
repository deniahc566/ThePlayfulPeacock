import { CAVES, met, type Lode, type Mine } from '../engine/mine';
import type { UI } from '../i18n/ui';
import { INK as C } from '../posters/ink';
import { Gem, Peril } from '../posters/pieces';

/* The mine: a roof, a floor, and the cards turned over in between. What moves is at the end of play.css. */
const W = 58, H = 104, STEP = 65;
const LEAN = [-2, 1.5, -1, 2, -1.5, 1];
const word = (t: string, w: number, max: number) => Math.min(max, w / Math.max(1, [...t].length * 0.5));

const Face = ({ c, t }: { c: Lode; t: UI }) => (
  <>
    <rect width={W} height={H} fill={c.gold ? C.bright : C.red} />
    {c.gold ? <><Gem x={W / 2} y={32} s={32} /><text class="p-big" x={W / 2} y="90" font-size="40" font-weight="900" text-anchor="middle" fill={C.night}>{c.gold}</text></>
      : <><Peril k={c.danger!} x={W / 2} y={42} s={46} fill={C.bright} cut={C.red} /><text class="p-big" x={W / 2} y="93" font-size={word(t.perilShort[c.danger!], 50, 21)} font-weight="900" text-anchor="middle" fill={C.bright}>{t.perilShort[c.danger!].toLocaleUpperCase()}</text></>}
  </>
);
const Back = () => <><rect width={W} height={H} fill={C.night} /><text class="p-big" x={W / 2} y="76" font-size="64" font-weight="900" text-anchor="middle" fill={C.amber}>?</text></>;

export function Cave({ s, t }: { s: Mine; t: UI }) {
  const fell = s.phase === 'caught';
  const last = s.path.length - 1;
  // Two of the same end it, so those two are what is left on the screen.
  const shown = fell ? [s.path.findIndex((c) => c.danger === s.path[last]!.danger), last] : s.path.map((_, i) => i).slice(-5);
  const cards = shown.map((i) => ({ i, c: s.path[i]! }));
  const places = fell ? 2 : Math.min(last + 1, 4) + 1;
  const left = 165 - (places * STEP - (STEP - W)) / 2 - (shown.length === 5 ? STEP : 0);
  const spot = (k: number, i: number) => `translate(${left + k * STEP} ${54 + (i % 2 ? 5 : 0)}) rotate(${LEAN[i % 6]} ${W / 2} ${H / 2})`;
  return (
    <svg class="cave thing" viewBox={`0 0 330 ${fell ? 184 : 206}`} data-fell={fell ? '' : undefined} data-slid={s.path.length > 4 ? '' : undefined} aria-hidden="true">
      <clipPath id="cave"><rect width="330" height="206" /></clipPath>
      <g clip-path="url(#cave)">
        <g class="lode">
          {cards.map(({ i, c }, k) => (
            <g key={i} transform={spot(k, i)}>
              <g class={`stone ${i === last ? 'fresh' : ''} ${shown.length === 5 && k === 0 ? 'gone' : ''}`} style={{ '--i': k }}>
                <g class="front"><Face c={c} t={t} /></g>
                {i === last && <g class="rear"><Back /></g>}
              </g>
            </g>
          ))}
          {!fell && <g transform={spot(shown.length, s.path.length)}><g class="stone coming"><Back /></g></g>}
        </g>
        {!fell && s.path[last]?.gold && s.gain > 0 && <g class="spill">{[0, 1, 2].map((i) => <g key={`${last}${i}`} transform={`translate(${left + (shown.length - 1) * STEP + W / 2 + (i - 1) * 15} 86)`}><g class="drop" style={{ '--i': i }}><Gem s={20} /></g></g>)}</g>}
        <g class="roof"><path d="M0-90H330V44C300 28 286 50 262 40S214 32 190 45 140 34 112 44 60 30 34 45 8 38 0 46Z" fill={C.night} /></g>
        <g class="floor-rock"><path d="M0 330V170c26-14 44 7 74-3s44 9 72-2 52 12 78 2 40 5 60-3 30-2 46 5V330Z" fill={C.night} /></g>
        {fell && <g class="rubble">{[[40, 156, 40], [88, 166, 26], [240, 164, 30], [290, 154, 44]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y})`}><path class="boulder" style={{ '--i': i }} d={`M${-r!} ${r! * 0.5}L${-r! * 0.7} ${-r! * 0.5}L${r! * 0.1} ${-r! * 0.8}L${r! * 0.9} ${-r! * 0.2}L${r! * 0.8} ${r! * 0.6}Z`} fill={C.night} /></g>)}</g>}
        <text class="p-big" x="16" y="27" font-size="21" font-weight="800" fill={C.amber}>{t.mineCave(s.cave, CAVES).toLocaleUpperCase()}</text>
        <text class="p-big" x="314" y="27" font-size="21" font-weight="800" text-anchor="end" fill={C.amber}>{t.mineIn(s.inside.length).toLocaleUpperCase()}</text>
        {!fell && (
          <>
            <g key={`h${s.path.length}`} class="purse" data-up={s.gain ? '' : undefined}><Gem x={27} y={190} s={22} /><text class="p-big" x="44" y="198" font-size={word(t.mineHand(s.hand, s.inside.length), 146, 23)} font-weight="800" fill={C.amber}>{t.mineHand(s.hand, s.inside.length).toLocaleUpperCase()}</text></g>
            {met(s).map((d, i) => <g key={d} transform={`translate(${308 - i * 32} 190)`}><Peril k={d} s={25} fill={C.rose} cut={C.night} /></g>)}
          </>
        )}
      </g>
    </svg>
  );
}

/** The gold is tipped out on the table at the end. */
export const Heap = () => (
  <svg class="heap thing" viewBox="0 0 330 118" aria-hidden="true">
    {([[70, 98], [110, 98], [150, 98], [190, 98], [230, 98], [270, 98], [90, 64], [130, 64], [170, 64], [210, 64], [250, 64], [150, 30], [190, 30]] as const).map(([x, y], i) => <g key={i} transform={`translate(${x - 5} ${y})`}><g class="drop" style={{ '--i': i }}><Gem s={44} fill={i % 4 === 1 ? C.bright : C.amber} /></g></g>)}
  </svg>
);
