import { useLayoutEffect, useRef } from 'preact/hooks';
import { HOME, LAP, YARD, colourOf, options, square, type Ludo, type Option } from '../engine/ludo';
import { INK as C } from '../posters/ink';
import { Knight } from '../posters/pieces';
import { LAND, hopMs } from './motion';

/* The board for Ludo: forty squares round a cross, ten to a colour, and a lane home for each. */
const CELL = 30;
type XY = [number, number];
/** The shared track, clockwise, starting at red's gate. Every quarter is the one before it, turned. */
const TRACK: XY[] = [];
for (let k = 0, q: XY[] = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0]]; k < 4; k++, q = q.map(([x, y]) => [10 - y, x])) TRACK.push(...q);
const LANE: XY[][] = [[1, 5], [5, 1], [9, 5], [5, 9]].map(([x, y]) => [0, 1, 2, 3].map((i) => [x! + Math.sign(5 - x!) * i, y! + Math.sign(5 - y!) * i] as XY));
const YARDS: XY[] = [[0, 0], [7, 0], [7, 7], [0, 7]];
export const COLOUR = [{ on: C.red, ink: C.bright }, { on: C.teal, ink: C.bright }, { on: C.amber, ink: C.night }, { on: C.night, ink: C.bright }];
const mid = ([x, y]: XY): XY => [(x + 0.5) * CELL, (y + 0.5) * CELL];
const HOUSE = mid([5, 5]);
const slot = (colour: number, horse: number): XY => [(YARDS[colour]![0] + 2) * CELL + (horse ? 22 : -22), (YARDS[colour]![1] + 2) * CELL + 22];
const place = (colour: number, horse: number, at: number): XY => (at === YARD ? slot(colour, horse) : at >= HOME ? HOUSE : mid(at >= LAP ? LANE[colour]![at - LAP]! : TRACK[square(colour, at)!]!));
/** Every square a horse sets foot on, the one it leaves included. */
const walk = (colour: number, o: Option): XY[] => [
  place(colour, o.horse, o.from),
  ...(o.from === YARD ? [place(colour, o.horse, 0)] : Array.from({ length: o.to - o.from }, (_, i) => place(colour, o.horse, o.from + i + 1))),
];

const Tag = ({ n, x, y }: { n: number; x: number; y: number }) => <g class="tag-n"><circle cx={x} cy={y} r="8.500" fill={C.night} stroke={C.bright} stroke-width="1.500" /><text class="p-big" x={x} y={y + 4.5} font-size="13" font-weight="900" text-anchor="middle" fill={C.bright}>{n}</text></g>;
export const Token = ({ colour }: { colour: number }) => <svg class="token" viewBox="0 0 30 30" aria-hidden="true"><Knight x={15} y={15} on={COLOUR[colour]!.on} ink={COLOUR[colour]!.ink} /></svg>;

export function Course({ s, label }: { s: Ludo; label: (id: string) => string }) {
  const at = useRef<SVGSVGElement>(null);
  // Only a move that has just been made is ridden. Undo and coming back to the game put the horses where they stand.
  useLayoutEffect(() => {
    const thing = at.current?.closest<HTMLElement>('.stage')?.dataset.thing;
    const ride = s.last?.ride;
    if (!at.current || !thing || !ride) return;
    const horse = (c: number, h: number) => at.current!.querySelector<SVGGElement>(`[data-horse='${c}${h}']`);
    const steps = walk(s.last!.colour, ride);
    const each = hopMs(steps.length - 1, ride.to >= HOME ? LAND.home : LAND.hop);
    const wait = thing === 'dice' ? LAND.dice : 0;
    const put = ([x, y]: XY, up = 0, more = '') => ({ transform: `translate(${x}px, ${y - up}px)${more}` });
    horse(s.last!.colour, ride.horse)?.animate(
      steps.slice(1).flatMap((to, i) => {
        const from = steps[i]!;
        return [{ ...put(from), easing: 'cubic-bezier(.2,.6,.5,1)' }, { ...put([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], 13, ' scale(1.12)'), easing: 'cubic-bezier(.5,0,.8,.5)' }];
      }).concat([{ ...put(steps.at(-1)!), easing: 'linear' }]),
      { duration: each * (steps.length - 1), delay: wait, fill: 'backwards' },
    );
    if (!ride.hit) return;
    // The one it lands on goes up, over and back to its yard.
    const from = steps.at(-1)!;
    const to = slot(ride.hit.colour, ride.hit.horse);
    horse(ride.hit.colour, ride.hit.horse)?.animate(
      [{ ...put(from, 0, ' rotate(0deg)'), easing: 'cubic-bezier(.2,.6,.6,1)' }, { ...put([(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 26], 0, ' rotate(-250deg) scale(1.5)'), easing: 'cubic-bezier(.5,0,.8,.5)', offset: 0.5 }, put(to, 0, ' rotate(-360deg)')],
      { duration: LAND.kick - LAND.hop, delay: each * (steps.length - 1) - 40, fill: 'backwards' },
    );
  }, [s.last]);

  const can = s.phase === 'pick' ? options(s) : [];
  const mine = colourOf(s);
  const cell = ([x, y]: XY, fill: string, k: string) => <rect key={k} x={x * CELL + 2} y={y * CELL + 2} width={CELL - 4} height={CELL - 4} fill={fill} />;
  return (
    <svg ref={at} class="course thing" viewBox="0 0 330 330" aria-hidden="true">
      {YARDS.map(([x, y], c) => {
        const crew = s.crews[c]!;
        const names = crew.map(label);
        const size = Math.min(24, 212 / Math.max(4, ...names.map((n) => [...n].length)), names.length > 1 ? 19 : 99);
        return (
          <g key={c} class="yard" data-on={s.phase !== 'end' && c === mine ? '' : undefined} data-empty={crew.length ? undefined : ''}>
            <rect x={x * CELL} y={y * CELL} width={CELL * 4} height={CELL * 4} fill={COLOUR[c]!.on} />
            {names.map((n, i) => <text key={n} class="p-big" x={(x + 2) * CELL} y={y * CELL + (names.length > 1 ? 25 + i * 21 : 36)} font-size={size} font-weight="900" text-anchor="middle" fill={COLOUR[c]!.ink}>{n.toLocaleUpperCase()}</text>)}
            {crew.length > 0 && [0, 1].map((h) => <circle key={h} cx={slot(c, h)[0]} cy={slot(c, h)[1]} r="15" fill="none" stroke={COLOUR[c]!.ink} stroke-width="2.500" stroke-dasharray="4 5" />)}
          </g>
        );
      })}
      {TRACK.map((xy, i) => cell(xy, i % 10 ? C.bright : COLOUR[i / 10]!.on, `t${i}`))}
      {LANE.flatMap((lane, c) => lane.map((xy, i) => cell(xy, COLOUR[c]!.on, `l${c}${i}`)))}
      <rect x="151" y="151" width="28" height="28" fill={C.night} /><path d="M156 173v-9l9-8 9 8v9z" fill={C.amber} />
      {can.map((o) => {
        const steps = walk(mine, o);
        const [x, y] = steps.at(-1)!;
        return (
          <g key={`w${o.horse}`} class="way" data-hit={o.hit ? '' : undefined}>
            {/* Edged in white, or it can't be seen on the lane of its own colour. */}
            {[C.bright, COLOUR[mine]!.on].map((ink, k) => <path key={ink} pathLength="1" d={`M${steps.map((q) => q.join(' ')).join('L')}`} fill="none" stroke={ink} stroke-width={k ? 5 : 9} stroke-linejoin="round" />)}
            {[C.bright, COLOUR[mine]!.on].map((ink, k) => <circle key={ink} cx={x} cy={y} r="16.500" fill="none" stroke={ink} stroke-width={k ? 3.5 : 7} />)}
          </g>
        );
      })}
      {s.at.flatMap((pair, c) => (s.crews[c]!.length ? pair.map((v, h) => {
        const [x, y] = place(c, h, v);
        const home = v === YARD;
        const n = can.length > 1 && c === mine ? can.findIndex((o) => o.horse === h) + 1 : 0;
        return (
          <g key={`${c}${h}`} data-horse={`${c}${h}`} data-can={c === mine && s.phase === 'pick' && can.some((o) => o.horse === h) ? '' : undefined} style={{ transform: `translate(${x}px, ${y}px)` }}>
            <Knight on={home ? COLOUR[c]!.ink : COLOUR[c]!.on} ink={home ? COLOUR[c]!.on : COLOUR[c]!.ink} />
            {!home && <circle r="15" fill="none" stroke={COLOUR[c]!.ink} stroke-width="1.500" />}
            {n > 0 && <Tag n={n} x={11} y={-11} />}
          </g>
        );
      }) : []))}
      {/* Where each of them would stand, over the horses, with the number on its button. */}
      {can.length > 1 && can.map((o, i) => { const [x, y] = place(mine, o.horse, o.to); return <Tag key={o.horse} n={i + 1} x={x + 11} y={y - 11} />; })}
    </svg>
  );
}
