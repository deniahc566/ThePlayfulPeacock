import './poster.css';
import { INK as C } from './ink';

/**
 * The slot in the door. The shutter slides aside and the peacock looks out to see who is knocking.
 * It checks ages at the front door and asks each person in private before the Back Room.
 */
export const Slot = ({ look = 'watch', class: cls = '' }: { look?: 'watch' | 'wink' | 'shut'; class?: string }) => (
  <span class={`poster ${cls}`} data-paper="amber" aria-hidden="true">
    <svg viewBox="0 -26 900 446">
      <rect y="30" width="900" height="370" fill={C.night} />
      {look !== 'shut' && <rect y="78" width="612" height="274" fill={C.red} />}
      <g transform={look === 'shut' ? 'translate(-630)' : undefined}>
        <rect x="612" y="56" width="920" height="318" fill={C.amber} /><rect x="612" y="56" width="14" height="318" fill={C.night} />
        <rect x="664" y="150" width="34" height="130" fill={C.night} />
        {[90, 340].map((y) => [664, 760, 856, 952, 1048, 1144, 1240, 1336, 1432].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill={C.night} />))}
      </g>
      {look !== 'shut' && <>
      {/* Crest: six feathers, one for each card in the tail of the sign. */}
      {[-62, -42, -22, -2, 18, 38].map((a) => (
        <g key={a} transform={`rotate(${a} 262 210)`}><path d="M262 130V34" stroke={C.night} stroke-width="8" /><path d="M262-14L286 24L262 62L238 24Z" fill={C.teal} stroke={C.night} stroke-width="8" /></g>
      ))}
      <path d="M70 352C96 300 118 262 130 226C150 150 214 112 286 118C356 124 404 168 414 222L560 284C520 300 466 306 412 298C392 326 366 342 344 352Z" fill={C.teal} />
      <path d="M404 206L566 284C520 304 462 308 404 298Z" fill={C.amber} stroke={C.night} stroke-width="8" /><path d="M414 258L536 282" stroke={C.night} stroke-width="8" />
      <path d="M196 208C236 150 334 146 384 206C336 184 252 184 196 208Z" fill={C.bright} /><path d="M210 262C250 312 334 314 384 268C330 288 262 286 210 262Z" fill={C.bright} />
      {look === 'wink' ? <path d="M250 244C276 214 334 214 362 248" fill="none" stroke={C.night} stroke-width="16" /> : (
        <><circle cx="306" cy="234" r="42" fill={C.bright} /><circle cx="318" cy="244" r="27" fill={C.night} /><circle cx="328" cy="234" r="7" fill={C.bright} /><path d="M258 232C262 178 350 178 354 226Z" fill={C.night} /></>
      )}
      </>}
    </svg>
  </span>
);
