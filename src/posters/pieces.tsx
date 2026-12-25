import { INK as C } from './ink';
import type { Danger } from '../engine/mine';

/* Pieces that stand on a board and on its poster alike. */

/** A riding piece: a horse's head on a round of wood. `x` and `y` are its middle, `s` how wide it is. */
export const Knight = ({ x = 0, y = 0, s = 30, on, ink }: { x?: number; y?: number; s?: number; on: string; ink: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s / 30}) translate(-15 -15)`}>
    <circle cx="15" cy="15" r="14.500" fill={on} />
    <path d="M9 25c0-5 1-8 4-11l-3 .6-2.600 2.400-3-3L10 6.500 15 4l1 2.200c5 1.300 7.500 5.800 7.500 10.800 0 3-.5 5.500-1 8z" fill={ink} /><circle cx="13.200" cy="10" r="1.300" fill={on} />
  </g>
);
export const Gem = ({ x = 0, y = 0, s = 24, fill = C.amber, cut = C.night }: { x?: number; y?: number; s?: number; fill?: string; cut?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s / 24}) translate(-12 -12)`}><path d="M6 3h12l5 7-11 12L1 10z" fill={fill} /><path d="M1 10h22M9 10l3 12 3-12-3-7z" fill="none" stroke={cut} stroke-width="1.400" /></g>
);
/** What waits in the mine. Each is drawn in a 60 x 60 box round its middle. */
export const Peril = ({ k, x = 0, y = 0, s = 60, fill, cut }: { k: Danger; x?: number; y?: number; s?: number; fill: string; cut: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s / 60}) translate(-30 -30)`}>
    {k === 'bat' && <path d="M30 18l4-6 3 7c6-1 12-6 22-7-3 6-2 10 1 15-6-1-9 1-11 5-5-2-8 0-11 6l-8 9-8-9c-3-6-6-8-11-6-2-4-5-6-11-5 3-5 4-9 1-15 10 1 16 6 22 7l3-7z" fill={fill} />}
    {k === 'snake' && <><path d="M8 50H44A8 8 0 0 0 44 34H20A8 8 0 0 1 20 18H34" fill="none" stroke={fill} stroke-width="10" /><path d="M30 9H46L56 16L46 27H30Z" fill={fill} /><circle cx="44" cy="15.500" r="2.300" fill={cut} /><path d="M55 17L62 14M55 17L62 21" stroke={fill} stroke-width="2.400" /></>}
    {k === 'rock' && <><path d="M4 54L12 30L27 21L42 31L46 54Z" fill={fill} /><path d="M40 54L46 40L56 41L59 54Z" fill={fill} /><path d="M38 17L46 6L57 10L55 22L44 25Z" fill={fill} /><path d="M12 30L25 37L42 31M25 37L22 54" fill="none" stroke={cut} stroke-width="3" /></>}
    {k === 'flood' && [16, 31, 46].map((v, i) => <path key={v} d={`M${i % 2 ? 0 : 3} ${v}q7-10 14 0t14 0 14 0 14 0`} fill="none" stroke={fill} stroke-width="7" />)}
  </g>
);
/** A numbered piece out of the bag. */
export const Peg = ({ x = 0, y = 0, s = 100, n }: { x?: number; y?: number; s?: number; n?: number | string }) => (
  <g transform={`translate(${x} ${y}) scale(${s / 100})`}>
    <circle r="49" fill={C.amber} /><circle r="38" fill="none" stroke={C.night} stroke-width="3.500" />
    {n !== undefined && <text class="p-big" y="20" font-size="56" font-weight="900" text-anchor="middle" fill={C.night}>{n}</text>}
  </g>
);
