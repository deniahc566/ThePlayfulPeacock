import type { GameState, Move } from '../engine/session';
import { SEGMENTS } from '../engine/wheel';
import type { Cue, Sound } from './sound';

/** The spin in play.css: cubic-bezier(.12, .72, .12, 1) over SPIN_MS. The clicks of the wheel follow it. */
const EASE = [0.12, 0.72, 0.12, 1] as const;
/** The wheel or bottle has stopped and the result is on screen. */
const REST_MS = 250;
/** Long enough to see the card or the dice before hearing what they mean. */
const AFTER_CARD = 450;
const AFTER_DICE = 750;

const one = (sound: Sound, at?: number, volume?: number): Cue[] => [{ sound, at, volume }];
/** Somebody owes a sip, or everybody got away with it. */
const verdict = (payers: string[], at: number): Cue[] => one(payers.length ? 'wrong' : 'right', at);

/** When each edge between two segments passes the arrow, in milliseconds. */
export function clicks(from: number, to: number, spinMs: number): number[] {
  const slice = 360 / SEGMENTS.length;
  const [x1, y1, x2, y2] = EASE;
  const curve = (s: number, a: number, b: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
  const out: number[] = [];
  let edge = Math.floor((from + slice / 2) / slice) + 1;
  for (let i = 1; i <= 1000; i++) {
    const s = i / 1000;
    const passed = from + (to - from) * curve(s, y1, y2);
    for (; edge * slice - slice / 2 <= passed; edge++) out.push(curve(s, x1, x2) * spinMs);
  }
  return out;
}

/** Taps that only mark a name or move a dial. They show on the button itself. */
const QUIET: Move['type'][] = ['call', 'payer', 'rule', 'partner', 'aim', 'suspect', 'point', 'narrator', 'extra', 'pass'];

/**
 * What a move sounds like. Two things it must never do: tell the table something the screen keeps private,
 * and make a sip sound better than a skip. `settle` and `skip` are the same sheet of paper.
 */
export function cuesFor(before: GameState, m: Move, now: GameState, spin: { ms: number; still: boolean }): Cue[] {
  if (QUIET.includes(m.type)) return [];
  const sheet = one('stamp');
  const turned = 'phase' in now && 'phase' in before && now.phase !== before.phase;

  switch (now.id) {
    case 'red-or-black':
      return m.type === 'flip' ? [...one('card'), ...(Object.keys(now.calls).length ? verdict(now.payers, AFTER_CARD) : [])] : sheet;
    case 'house-dealer':
    case 'kings-cup':
      return m.type === 'draw' ? [...one('card'), ...(now.kings === 4 ? one('bell', AFTER_CARD) : [])] : sheet;
    case 'ship-captain-crew':
      if (m.type === 'roll') return [...one('dice'), ...(now.phase === 'done' ? one(now.aboard === 3 ? 'right' : 'wrong', AFTER_DICE) : [])];
      return turned && now.phase === 'result' ? one('bell') : sheet;
    case 'horse-race':
      if (m.type === 'run') return before.id === now.id && before.phase === 'pick' ? one('bell') : [];
      if (m.type === 'step') return [...one('hoof'), ...(now.phase === 'won' ? one('cheer', 250) : [])];
      return sheet;
    case 'three-man':
      if (m.type !== 'roll') return sheet;
      return [...one('dice'), ...(now.phase === 'hatted' ? one('bell', AFTER_DICE) : now.payers.length ? one('wrong', AFTER_DICE) : [])];
    case 'mia':
      // The cup is shaken whenever somebody is about to look under it.
      return now.phase === 'open' ? [...one('dice'), ...one('wrong', AFTER_DICE)] : now.phase === 'claim' ? one('cup') : sheet;
    case 'liars-dice':
      if (m.type === 'call-bluff') return [...one('dice'), ...one('wrong', AFTER_DICE)];
      return before.id === now.id && before.phase === 'open' ? one('cup') : sheet;
    case 'xi-dach':
      return m.type === 'hit' || m.type === 'stand' ? one('card') : sheet;
    case 'pyramid':
      return m.type === 'next-card' || m.type === 'call-bluff' || m.type === 'claim' ? one('card') : sheet;
    case 'ride-the-bus':
      if (m.type === 'answer-card') return [...one('card'), ...one(now.right ? 'right' : 'wrong', AFTER_CARD)];
      return m.type === 'board' ? one('horn') : m.type === 'next-card' ? one('card') : sheet;
    case 'werewolf':
      if (turned && now.phase === 'night') return one('howl');
      if (turned && now.phase === 'dawn') return one('rooster');
      return m.type === 'vote-out' || (turned && now.phase === 'end') ? one('bell') : m.type === 'wake-next' ? one('lamp') : sheet;
    case 'closing-time':
      // The bell in the dark, then the lamp that finds whoever holds the phone.
      return m.type === 'open' ? one('lamp') : m.type === 'close' ? [...one('bell'), ...one('lamp', 900)] : sheet;
    case 'wheel-of-vice': {
      if (m.type !== 'spin') return sheet;
      const landed = one(SEGMENTS[now.segment!] === 'toast' ? 'clink' : 'stamp', spin.still ? 0 : spin.ms + REST_MS);
      const from = before.id === now.id ? before.angle : 0;
      return spin.still ? landed : [...clicks(from, now.angle, spin.ms).map((at): Cue => ({ sound: 'tick', at, volume: 0.6 })), ...landed];
    }
    case 'spin-the-bottle':
      if (m.type === 'spin') return spin.still ? sheet : [...one('bottle'), ...one('stamp', spin.ms + REST_MS)];
      return m.type === 'choose' ? one('card') : sheet;
    case 'would-you-rather':
    case 'big-or-small':
      if (m.type === 'reveal') return [...one('card'), ...verdict(now.payers, AFTER_CARD)];
      if (m.type === 'roll') return [...one('dice'), ...(now.outcome === 'triple' ? one('clink', AFTER_DICE) : verdict(now.payers, AFTER_DICE))];
      return sheet;
    case 'bau-cua':
      return m.type === 'lift' ? [...one('dice'), ...verdict(now.payers, AFTER_DICE)] : sheet;
    case 'number-bomb':
      if (m.type === 'guess') return one(now.phase === 'boom' ? 'boom' : 'tick');
      return turned && now.phase === 'boom' ? one('right') : sheet;
    case 'the-informant':
      if (m.type === 'accuse') return [...one('bell'), ...one(now.phase === 'caught' ? 'right' : 'wrong', 700)];
      return m.type === 'guessed' ? verdict(now.payers, 0) : sheet;
    case 'paranoia':
      return m.type === 'flip-coin' ? one('coin') : sheet;
    case 'secret-ballot':
      return m.type === 'ballot' ? one(now.phase === 'result' ? 'bell' : 'card') : sheet;
    case 'the-boss':
      return m.type === 'order' ? one('bell') : m.type === 'reshuffle' ? one('card') : sheet;
    case 'loaded-dice':
      return m.type === 'roll' || m.type === 'reroll' ? one('dice') : sheet;
    default:
      return sheet;
  }
}
