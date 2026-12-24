import './poster.css';
import { INK as C } from './ink';

/** One eye, outer corner on the left. The other one is its mirror, so the look and the catchlight are set per eye. */
const Eye = ({ x, flip, shut, lift = 0 }: { x: number; flip?: boolean; shut?: boolean; lift?: number }) => {
  const id = flip ? 'eye-b' : 'eye-a';
  const side = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} 236) scale(${side} 1)`}>
      <path d="M132 -76C130 -98 124 -112 112 -120C26 -146 -84 -164 -172 -104C-88 -124 20 -104 132 -76Z" fill={C.night} transform={lift ? `translate(0 ${-lift}) rotate(${lift / 5})` : undefined} />
      {shut ? (
        <>
          <path d="M-146 -8C-104 -92 34 -96 126 24C40 62 -78 62 -146 -8Z" fill={C.plum} />
          <path d="M126 20C44 58 -70 56 -138 -8L-184 -20C-152 20 -112 50 -62 64L-70 92L-40 70C-14 74 12 74 36 70L42 98L62 62C86 54 108 42 126 20Z" fill={C.night} />
        </>
      ) : (
        <g class="lids">
          <path d="M-150 -30C-108 -104 34 -112 126 18C30 -70 -84 -72 -128 -8Z" fill={C.plum} />
          <clipPath id={id}><path d="M-128 -8C-84 -72 26 -76 124 30C66 60 -66 66 -128 -8Z" /></clipPath>
          <g clip-path={`url(#${id})`}>
            <rect x="-140" y="-90" width="280" height="170" fill={C.bright} />
            <circle cx={6 * side} cy="0" r="54" fill={C.teal} /><circle cx={6 * side} cy="0" r="54" fill="none" stroke={C.night} stroke-width="9" />
            <circle cx={6 * side} cy="0" r="25" fill={C.night} /><circle cx={side * 6 + side * 20} cy="-18" r="10" fill={C.bright} />
          </g>
          <path d="M126 32C32 -68 -82 -66 -126 -4C-146 -10 -168 -26 -186 -52C-164 -46 -148 -48 -136 -56C-94 -98 36 -98 126 32Z" fill={C.night} />
          <path d="M-112 14C-58 66 52 64 112 34" fill="none" stroke={C.night} stroke-width="7" stroke-linecap="round" />
        </g>
      )}
    </g>
  );
};

/**
 * The slot in the door. The shutter slides aside and somebody looks out to see who is knocking.
 * They check ages at the front door and ask each person in private before the Back Room.
 */
export const Slot = ({ look = 'watch', class: cls = '' }: { look?: 'watch' | 'wink' | 'shut'; class?: string }) => (
  <span class={`poster peep ${cls}`} data-look={look} data-paper="amber" aria-hidden="true">
    <svg viewBox="0 0 900 430">
      <rect y="20" width="900" height="390" fill={C.night} />
      <g>
        <rect y="62" width="640" height="306" fill={C.red} />
        <Eye x={152} /><Eye x={484} flip lift={look === 'wink' ? 0 : 18} shut={look === 'wink'} />
        <path d="M296 208C300 262 288 314 272 368H300C316 312 318 262 296 208Z" fill={C.plum} />
        <circle cx="588" cy="334" r="8" fill={C.night} />
      </g>
      <g class="shutter">
        <rect x="640" y="42" width="920" height="346" fill={C.amber} /><rect x="640" y="42" width="14" height="346" fill={C.night} />
        <rect x="690" y="146" width="34" height="138" fill={C.night} />
        {[78, 352].map((y) => [690, 782, 874, 966, 1058, 1150, 1242, 1334, 1426, 1518].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill={C.night} />))}
      </g>
    </svg>
  </span>
);
