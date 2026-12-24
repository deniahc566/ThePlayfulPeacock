import { after, before, present, seated } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

/** The hat moves on after this many hits, and the game ends once this many people have worn it. */
export const HAT_HITS = 3;
export const HAT_WEARERS = 3;

export type Why = 'three' | 'seven' | 'eleven' | 'double' | 'broke';
export interface ThreeMan {
  id: 'three-man';
  seed: number;
  turn: string;
  /**
   * hat: one die each until somebody rolls a 3. roll: two dice. result: what the roll did. pass: a double, choose who
   * rolls it off. double: they roll. off: how that went. hand: Three Man gives the hat away. end: the third wearer is done.
   */
  phase: 'hat' | 'hatted' | 'roll' | 'result' | 'pass' | 'double' | 'off' | 'hand' | 'end';
  dice: number[];
  man?: string;
  hits: number;
  moves: number;
  /** Who the double went to. */
  mark?: string;
  /** Who pays for this roll, and for what. */
  why: { id: string; for: Why }[];
  payers: string[];
}
export type ThreeManMove = { type: 'roll' } | { type: 'hand'; player: string } | { type: 'settle' } | { type: 'skip' };

export const init = (ctx: Ctx, seed: number): ThreeMan => ({
  id: 'three-man', seed, turn: present(ctx.players)[0]!.id, phase: 'hat', dice: [], hits: 0, moves: 0, why: [], payers: [],
});

export const isThree = (d: number[]) => d.includes(3) || d[0]! + d[1]! === 3;
const isDouble = (d: number[]) => d.length === 2 && d[0] === d[1];

/** What two dice do. Turns go to the left, so 7 is the next person and 11 the one before. */
export function read(dice: number[], turn: string, man: string, ctx: Ctx): ThreeMan['why'] {
  const sum = dice[0]! + dice[1]!;
  const why: ThreeMan['why'] = [];
  if (isThree(dice)) why.push({ id: man, for: 'three' });
  if (sum === 7) why.push({ id: after(ctx.players, turn), for: 'seven' });
  if (sum === 11) why.push({ id: before(ctx.players, turn), for: 'eleven' });
  return why;
}
const ids = (why: ThreeMan['why']) => [...new Set(why.map((w) => w.id))];

/** The hat is due to move: Three Man rolled a three, or has been hit three times. */
const due = (s: ThreeMan) => s.hits >= HAT_HITS || (s.turn === s.man && isThree(s.dice));

/** After a roll has been paid for. The dice stay with whoever rolled for as long as the roll did something. */
function onward(s: ThreeMan, ctx: Ctx): ThreeMan {
  const clear = { why: [], payers: [], mark: undefined };
  if (s.phase === 'result' && isDouble(s.dice)) return { ...s, ...clear, phase: 'pass' };
  // The last one to wear it has nobody left to give it to.
  if (due(s)) return { ...s, ...clear, phase: s.moves + 1 >= HAT_WEARERS ? 'end' : 'hand' };
  const again = s.phase !== 'result' || s.why.length > 0;
  return { ...s, ...clear, dice: [], phase: 'roll', turn: again ? s.turn : after(ctx.players, s.turn) };
}

export function move(s: ThreeMan, m: ThreeManMove, ctx: Ctx): Outcome<ThreeMan> {
  switch (m.type) {
    case 'roll': {
      const rng = new Rng(s.seed);
      const throwDice = (n: number) => Array.from({ length: n }, () => rng.int(6) + 1);
      if (s.phase === 'hat') {
        // Somebody rolled and missed: the same tap passes the die on and rolls for the next person.
        const turn = s.dice.length ? after(ctx.players, s.turn) : s.turn;
        const dice = throwDice(1);
        return { state: { ...s, seed: rng.seed, dice, turn, ...(dice[0] === 3 ? { phase: 'hatted' as const, man: turn } : {}) } };
      }
      if (s.phase === 'roll') {
        const dice = throwDice(2);
        const why = read(dice, s.turn, s.man!, ctx);
        const payers = ids(why);
        return { state: { ...s, seed: rng.seed, phase: 'result', dice, why, payers, hits: s.hits + (payers.includes(s.man!) ? 1 : 0) } };
      }
      if (s.phase === 'double') {
        const roll = throwDice(2);
        const id = isDouble(roll) ? s.turn : s.mark!;
        // The hat follows the roller's own dice, so what the other person threw is kept apart from them.
        return { state: { ...s, seed: rng.seed, phase: 'off', dice: [...s.dice.slice(0, 2), ...roll], why: [{ id, for: isDouble(roll) ? 'broke' : 'double' }], payers: [id], hits: s.hits + (id === s.man ? 1 : 0) } };
      }
      return { state: s };
    }
    case 'hand': {
      if (s.phase === 'pass' && m.player !== s.turn) return { state: { ...s, phase: 'double', mark: m.player } };
      if (s.phase !== 'hand' || m.player === s.man) return { state: s };
      return { state: { ...s, man: m.player, hits: 0, moves: s.moves + 1, dice: [], phase: 'roll' }, between: true };
    }
    case 'settle':
    case 'skip': {
      const paid = m.type === 'settle' ? s.payers : [];
      // After a miss the phone is already with the next person, so they are the one stepping aside.
      if (s.phase === 'hat') return { state: { ...s, dice: [], turn: after(ctx.players, s.dice.length ? after(ctx.players, s.turn) : s.turn) } };
      if (s.phase === 'hatted') return { state: { ...s, dice: [], phase: 'roll' } };
      if (s.phase === 'roll') return { state: { ...s, turn: after(ctx.players, s.turn) }, between: true };
      // Nobody takes the double, or whoever got it would rather not: it costs nothing.
      if (s.phase === 'pass' || s.phase === 'double') return { state: onward({ ...s, phase: 'off', dice: s.dice.slice(0, 2) }, ctx) };
      if (s.phase !== 'result' && s.phase !== 'off') return { state: s };
      const state = onward({ ...s, dice: s.dice.slice(0, 2) }, ctx);
      return { state, paid, between: state.phase === 'roll' };
    }
  }
}

export function reseat(s: ThreeMan, ctx: Ctx): ThreeMan {
  const here = new Set(present(ctx.players).map((p) => p.id));
  const turn = seated(ctx.players, s.turn);
  const man = s.man && seated(ctx.players, s.man);
  const base = { ...s, turn, man, why: s.why.filter((w) => here.has(w.id)), payers: s.payers.filter((id) => here.has(id)) };
  // The dice belonged to somebody who left: whoever sits next starts a roll of their own.
  if (turn !== s.turn && !['hat', 'end'].includes(s.phase)) return { ...base, phase: 'roll', dice: [], why: [], payers: [], mark: undefined };
  if (man !== s.man) return { ...base, hits: 0, phase: s.phase === 'hand' || s.phase === 'hatted' ? 'roll' : base.phase };
  return s.phase === 'double' && !here.has(s.mark!) ? { ...base, phase: 'pass', mark: undefined } : base;
}
