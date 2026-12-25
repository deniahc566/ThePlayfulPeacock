import { present } from './house';
import { Rng } from './rng';
import type { Ctx, Outcome } from './types';

/** Once round the board, ten squares to a side. */
export const LAP = 40;
/** Then four squares of its own colour, where nobody can reach it, and the house. The first horse there wins. */
export const HOME = LAP + 4;
export const YARD = -1;
/** These bring a horse out and give another roll, as they do in Vietnam. */
export const lucky = (v?: number): boolean => v === 1 || v === 6;

/** One thing the roll allows: which horse, where it ends up, and whose horse is standing there. */
export interface Option { horse: number; from: number; to: number; hit?: { colour: number; horse: number } }
export interface Last { who: string; colour: number; die: number; did: 'out' | 'ran' | 'home' | 'kick' | 'stuck' | 'sat'; ride?: Option; /** Only one horse could move, so nobody was asked. */ alone?: boolean }

export interface Ludo {
  id: 'ludo';
  seed: number;
  turn: string;
  phase: 'roll' | 'pick' | 'kick' | 'end';
  /** Who rides for each of the four colours. With more than four people they ride in twos, taking turns. */
  crews: string[][];
  /** Whose turn it is within each crew. */
  next: number[];
  /** Steps each horse has walked from its own gate. YARD: not out. LAP and on: its own lane. HOME: there. */
  at: [number, number][];
  die?: number;
  last?: Last;
  /** Rolls made, so that the same number twice is still thrown twice. */
  rolls: number;
  payers: string[];
}
export type LudoMove = { type: 'roll' } | { type: 'ride'; horse: number } | { type: 'settle' } | { type: 'skip' };

/** Where a horse stands on the shared track, or undefined when it is in the yard, in its own lane or home. */
export const square = (colour: number, at: number): number | undefined => (at === YARD || at >= LAP ? undefined : (colour * 10 + at) % LAP);
/** The colour of whoever's turn it is. */
export const colourOf = (s: Ludo, id = s.turn): number => s.crews.findIndex((c) => c.includes(id));

const standing = (s: Ludo, sq: number) => {
  for (let colour = 0; colour < 4; colour++) for (let horse = 0; horse < 2; horse++) if (square(colour, s.at[colour]![horse]!) === sq) return { colour, horse };
  return undefined;
};

export function options(s: Ludo, v: number | undefined = s.die): Option[] {
  const colour = colourOf(s);
  if (!v || colour < 0) return [];
  const out: Option[] = [];
  s.at[colour]!.forEach((from, horse) => {
    // Two horses in the yard are the same choice.
    if (from === YARD && (!lucky(v) || (horse === 1 && s.at[colour]![0] === YARD))) return;
    const to = from === YARD ? 0 : Math.min(HOME, from + v);
    if (s.at[colour]![1 - horse] === to) return;
    const there = to < LAP ? standing(s, square(colour, to)!) : undefined;
    out.push({ horse, from, to, hit: there });
  });
  return out;
}

function line(ctx: Ctx, seed: number): Ludo {
  const here = present(ctx.players).map((p) => p.id);
  const crews: string[][] = [[], [], [], []];
  // Two people sit across from each other.
  here.forEach((id, i) => crews[here.length === 2 ? i * 2 : i % 4]!.push(id));
  // Both horses are out from the start, one at the gate and one further along than a single roll, so nobody sits there waiting for a six and the first roll is a choice.
  return { id: 'ludo', seed, turn: here[0]!, phase: 'roll', crews, next: [0, 0, 0, 0], at: crews.map((c) => (c.length ? [0, 7] : [YARD, YARD])), rolls: 0, payers: [] };
}
export const init = (ctx: Ctx, seed: number): Ludo => line(ctx, new Rng(seed).seed);

/** On to the next colour, and to the next rider of it. */
function pass(s: Ludo): Ludo {
  const c = colourOf(s);
  const next = s.next.map((n, i) => (i === c ? (n + 1) % Math.max(1, s.crews[i]!.length) : n));
  let to = c;
  do to = (to + 1) % 4;
  while (!s.crews[to]!.length);
  return { ...s, next, turn: s.crews[to]![next[to]!]!, phase: 'roll', payers: [] };
}
const onward = (s: Ludo): Ludo => (lucky(s.die) ? { ...s, phase: 'roll', payers: [] } : pass(s));

function ride(s: Ludo, o: Option): Ludo {
  const colour = colourOf(s);
  const at = s.at.map((pair, c) => pair.map((v, h) => (c === colour && h === o.horse ? o.to : o.hit && c === o.hit.colour && h === o.hit.horse ? YARD : v)) as [number, number]);
  const last: Last = { who: s.turn, colour, die: s.die!, did: o.hit ? 'kick' : o.to >= HOME ? 'home' : o.from === YARD ? 'out' : 'ran', ride: o };
  const moved: Ludo = { ...s, at, last };
  if (o.to >= HOME) return { ...moved, phase: 'end' };
  return o.hit ? { ...moved, phase: 'kick', payers: [s.turn] } : onward(moved);
}

export function move(s: Ludo, m: LudoMove): Outcome<Ludo> {
  const between = (state: Ludo): Outcome<Ludo> => ({ state, between: state.turn !== s.turn });
  switch (m.type) {
    case 'roll': {
      if (s.phase !== 'roll') return { state: s };
      const rng = new Rng(s.seed);
      const die = rng.int(6) + 1;
      const rolled: Ludo = { ...s, seed: rng.seed, die, rolls: s.rolls + 1, last: undefined };
      const can = options(rolled);
      if (!can.length) return between(onward({ ...rolled, last: { who: s.turn, colour: colourOf(s), die, did: 'stuck' } }));
      // Nothing to choose: the horse goes by itself. Somebody still gets to bring the winner home.
      if (can.length > 1 || can[0]!.hit || can[0]!.to >= HOME) return { state: { ...rolled, phase: 'pick' } };
      const gone = ride(rolled, can[0]!);
      return between({ ...gone, last: { ...gone.last!, alone: true } });
    }
    case 'ride': {
      const o = s.phase === 'pick' ? options(s).find((x) => x.horse === m.horse) : undefined;
      return o ? between(ride(s, o)) : { state: s };
    }
    case 'settle':
    case 'skip':
      if (s.phase === 'kick') return { state: onward(s), paid: m.type === 'settle' ? s.payers : [], between: true };
      if (m.type === 'settle' || s.phase === 'end') return { state: s };
      return { state: pass({ ...s, last: { who: s.turn, colour: colourOf(s), die: s.phase === 'pick' ? s.die! : 0, did: 'sat' } }), between: true };
  }
}

/** Somebody who leaves hands the reins to the rest of their crew. A colour nobody rides for leaves the board. Newcomers join the smallest crew, or get a colour of their own when nobody has rolled yet. */
export function reseat(s: Ludo, ctx: Ctx): Ludo {
  const here = present(ctx.players).map((p) => p.id);
  const crews = s.crews.map((c) => c.filter((id) => here.includes(id)));
  const more = here.some((id) => !crews.flat().includes(id));
  if ((more && !s.rolls) || crews.filter((c) => c.length).length < 2) return line(ctx, s.seed);
  for (const id of here) if (!crews.flat().includes(id)) crews.filter((c) => c.length).reduce((a, b) => (b.length < a.length ? b : a)).push(id);
  if (crews.every((c, i) => c.join() === s.crews[i]!.join())) return s;
  const next = s.next.map((n, i) => (crews[i]!.length ? n % crews[i]!.length : 0));
  const kept: Ludo = { ...s, crews, next, at: s.at.map((pair, i) => (crews[i]!.length ? pair : [YARD, YARD])) };
  if (s.phase === 'end' || here.includes(s.turn)) return { ...kept, payers: s.payers.filter((id) => here.includes(id)) };
  // It was their turn: their partner takes over, or the next colour.
  let c = colourOf(s);
  while (!crews[c]!.length) c = (c + 1) % 4;
  return { ...kept, turn: crews[c]![next[c]!]!, phase: 'roll', payers: [], last: undefined };
}
