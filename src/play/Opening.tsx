import { useEffect } from 'preact/hooks';
import type { Paper } from '../posters/ink';
import { FAN } from './motion';
import { perform } from './sound/engine';

/** The six cards of the logo, one at a time, on the paper of the game that is about to start. The same shapes as in scripts/art/draw.mjs. */
const CARD = 'M-1.68 32L-7.06 13.8Q-7.51 12.1-5.8 12.1L5.8 12.1Q7.51 12.1 7.06 13.8L1.68 32Z';
const EYE = 'M0 13C2.7 15.4 4 17.4 3.7 19.6C3.4 21.8 1.8 22.8 0 22.8C-1.8 22.8 -3.4 21.8 -3.7 19.6C-4 17.4 -2.7 15.4 0 13Z';
const BIRD = 'M40 54C41.8 47.4 40 42.4 37.3 38.6C35.3 35.7 35.3 33.4 35.5 30.8C35.7 27.7 33.9 26 31.4 26C29.5 26 28.2 27 27.6 28.5L23.3 31.2L27.9 31.7C29.4 32.8 29.3 34.3 28.3 36.5C26.1 41.2 23 45 24.2 54Z';

/** The peacock opens its tail and the game is on the table. It lies over the first sheet, and a tap ends it at once, so nobody taps a button they can't see. */
export function Opening({ paper, onDone }: { paper: Paper; onDone: () => void }) {
  useEffect(() => {
    perform([{ sound: 'fan', at: 0 }]);
    const id = setTimeout(onDone, FAN.ms + 240);
    return () => clearTimeout(id);
  }, []);
  return (
    <div class="opening paper" data-paper={paper} aria-hidden="true" onClick={onDone}>
      <svg viewBox="-8 2 80 60">
        {[-75, -45, -15, 15, 45, 75].map((a, i) => (
          <g key={a} style={{ '--turn': `${a}deg`, '--wait': `${i * FAN.each}ms` }}><path d={CARD + EYE} fill="var(--ink)" fill-rule="evenodd" transform="translate(32 0)" /></g>
        ))}
        <path d={BIRD} fill="var(--ink)" stroke="var(--sheet)" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round" />
      </svg>
    </div>
  );
}
