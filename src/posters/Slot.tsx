import './poster.css';
import { INK as C } from './ink';

/** Long lashes, sweeping out from the outer corner. Drawn root to tip, so each one ends in a point. */
const LASHES = 'M-138 -44C-164 -58 -186 -82 -194 -112C-174 -88 -150 -72 -122 -60ZM-112 -52C-134 -74 -146 -98 -146 -126C-132 -100 -114 -82 -94 -68ZM-82 -58C-98 -80 -104 -104 -100 -130C-92 -104 -80 -86 -64 -70ZM-48 -60C-58 -80 -60 -100 -54 -122C-50 -100 -42 -84 -30 -68Z';

/** One eye, outer corner on the left. The other one is its mirror, so the look and the catchlight are set per eye. The lids are heavy and the look goes sideways. */
const Eye = ({ x, flip, shut }: { x: number; flip?: boolean; shut?: boolean }) => {
  const id = flip ? 'eye-b' : 'eye-a';
  const side = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} 248) scale(${0.84 * side} .84)`}>
      <path d="M120 -122C60 -146 -40 -194 -112 -174C-152 -162 -184 -136 -208 -102C-178 -130 -148 -146 -112 -154C-40 -168 50 -128 112 -100C122 -102 126 -114 120 -122Z" fill={C.night} />
      {shut ? (
        <>
          <path d="M-152 -14C-112 -112 52 -112 122 14C60 66 -84 70 -152 -14Z" fill={C.plum} />
          <path d="M122 12C54 52 -76 56 -140 -14C-166 -18 -190 -30 -210 -54C-202 -18 -178 6 -150 18C-160 40 -178 56 -200 64C-168 66 -142 56 -122 40C-126 62 -138 80 -154 94C-124 88 -100 74 -86 56C-84 76 -90 94 -100 110C-72 96 -54 80 -46 64C-38 80 -38 96 -42 110C-20 94 -10 78 -6 64C48 60 94 42 122 12Z" fill={C.night} />
        </>
      ) : (
        <g class="lids">
          <path d="M-158 -30C-112 -124 54 -118 122 18C40 -30 -80 -36 -158 -30Z" fill={C.plum} />
          <clipPath id={id}><path d="M-140 -18C-90 -38 40 -42 118 14C64 62 -70 64 -140 -18Z" /></clipPath>
          <g clip-path={`url(#${id})`}>
            <rect x="-150" y="-90" width="290" height="170" fill={C.bright} />
            <circle cx={28 * side - 8} cy="4" r="59" fill={C.teal} /><circle cx={28 * side - 8} cy="4" r="59" fill="none" stroke={C.night} stroke-width="9" />
            <circle cx={28 * side - 8} cy="4" r="30" fill={C.night} /><circle cx={28 * side - 8 + side * 22} cy="-8" r="11" fill={C.bright} />
          </g>
          <path d="M124 20C42 -36 -84 -34 -138 -12C-166 -18 -194 -40 -212 -76C-184 -58 -162 -54 -142 -54C-82 -70 46 -62 124 20Z" fill={C.night} />
          <path d={LASHES} transform="translate(5 9)" fill={C.night} />
          <path d="M-138 -14C-76 66 58 66 116 16C54 54 -64 52 -138 -14Z" fill={C.night} />
        </g>
      )}
    </g>
  );
};

/**
 * The slot in the door. The shutter slides aside and somebody looks out to see who is knocking.
 * They check ages at the front door and ask each person in private before the Back Room.
 */
export const Slot = ({ look = 'watch', still, class: cls = '' }: { look?: 'watch' | 'wink' | 'shut'; /** Already opened tonight: it stands open and nothing moves. */ still?: boolean; class?: string }) => (
  <span class={`poster peep ${cls}`} data-look={look} data-still={still ? '' : undefined} data-paper="amber" aria-hidden="true">
    <svg viewBox="0 0 900 430">
      <rect y="20" width="900" height="390" fill={C.night} />
      <g>
        <rect y="62" width="640" height="306" fill={C.red} />
        <Eye x={178} /><Eye x={462} flip shut={look === 'wink'} />
        <path d="M306 236C312 284 306 330 292 368H312C322 326 324 282 306 236Z" fill={C.plum} />
        <circle cx="64" cy="334" r="8" fill={C.night} />
      </g>
      <g class="shutter">
        <rect x="640" y="42" width="920" height="346" fill={C.amber} /><rect x="640" y="42" width="14" height="346" fill={C.night} />
        <rect x="690" y="146" width="34" height="138" fill={C.night} />
        {[78, 352].map((y) => [690, 782, 874, 966, 1058, 1150, 1242, 1334, 1426, 1518].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill={C.night} />))}
      </g>
    </svg>
  </span>
);
