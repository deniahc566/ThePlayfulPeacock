import './poster.css';
import { Cherries, Lime } from './Garnish';
import { INK as C } from './ink';

/**
 * The slot in the door. The shutter slides aside and shows what is on the bar tonight:
 * lime and cherries at the front door, cherries alone at the Back Room.
 */
export const Slot = ({ look = 'bar', class: cls = '' }: { look?: 'bar' | 'brave' | 'shut'; class?: string }) => (
  <span class={`poster peep ${cls}`} data-look={look} data-paper="amber" aria-hidden="true">
    <svg viewBox="0 0 900 430">
      <rect y="20" width="900" height="390" fill={C.night} />
      <clipPath id="slot"><rect y="62" width="640" height="306" /></clipPath>
      <g clip-path="url(#slot)">
        <rect y="62" width="640" height="306" fill={C.plum} />
        {look === 'brave' ? <g transform="translate(150 66) scale(.7)"><Cherries /></g> : (
          <>
            <rect y="62" width="320" height="306" fill={C.amber} /><g transform="translate(-62 20) scale(.86)"><Lime /></g>
            <g transform="translate(336 72) scale(.65)"><Cherries /></g>
          </>
        )}
      </g>
      <g class="shutter">
        <rect x="640" y="42" width="920" height="346" fill={C.amber} /><rect x="640" y="42" width="14" height="346" fill={C.night} />
        <rect x="690" y="146" width="34" height="138" fill={C.night} />
        {[78, 352].map((y) => [690, 782, 874, 966, 1058, 1150, 1242, 1334, 1426, 1518].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill={C.night} />))}
      </g>
    </svg>
  </span>
);
