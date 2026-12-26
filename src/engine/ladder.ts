import { after, matched, mayPair, present, seated } from './house';
import { agreed, allowed, near } from './decks';
import { Rng } from './rng';
import type { Ctx, Heat, OptIn, Outcome, Prompt } from './types';

/** How bold each step is, from the bottom up. */
export const STEPS: Heat[] = [1, 2, 2, 3, 3];

/** Two people go up a ladder of dares. Everybody else has said where they will stop. Stopping costs the two of them nothing. */
export interface Ladder {
  id: 'how-far';
  seed: number;
  turn: string;
  partner: string;
  phase: 'bet' | 'climb' | 'result';
  rungs: string[];
  /** Whose guess it is. */
  asking: string;
  /** Who has been asked, whether or not they wanted to guess. */
  asked: string[];
  bets: Record<string, number>;
  /** Steps done. */
  at: number;
  used: string[];
  payers: string[];
}
export type LadderMove = { type: 'bet'; n: number | null } | { type: 'up' } | { type: 'enough' } | { type: 'settle' } | { type: 'skip' };

const OPTS: OptIn[] = ['grope', 'kiss', 'strip'];
/** How many of the bold things both of them said yes to. */
const shared = (ctx: Ctx, a: string, b: string) => OPTS.filter((o) => agreed(ctx, { needs: [o] }, [a, b])).length;

/** Whose turn it is and who with: somebody who said yes to the same things, if there is anybody. The two who have just been up get a rest, unless there is nobody else. */
function couple(ctx: Ctx, id: string, last: string[], rng: Rng): [string, string] {
  let first: [string, string] | undefined;
  let from = id;
  for (let i = 0; i < present(ctx.players).length; i++) {
    const [who, any] = matched(ctx, from, rng);
    const fit = present(ctx.players).filter((p) => mayPair(ctx, who, p.id) && shared(ctx, who, p.id)).map((p) => p.id);
    const fresh = (fit.length ? fit : present(ctx.players).map((p) => p.id).filter((x) => mayPair(ctx, who, x))).filter((x) => !(last.includes(who) && last.includes(x)));
    if (fresh.length) return [who, fresh[rng.int(fresh.length)]!];
    first ??= [who, fit.length ? fit[rng.int(fit.length)]! : any];
    from = after(ctx.players, who);
  }
  return first!;
}

/** One card for every step, never the same twice. The boldest steps are ones they both had to say yes to, where there are any. */
function build(ctx: Ctx, pair: string[], used: string[], deck: Prompt[], rng: Rng): string[] {
  const pool = allowed(deck.filter((c) => agreed(ctx, c, pair)), ctx.limits);
  const rungs: string[] = [];
  for (const heat of STEPS) {
    const free = pool.filter((c) => !rungs.includes(c.id));
    let left = free.filter((c) => !used.includes(c.id) && c.heat === heat);
    if (!left.length) left = free.filter((c) => c.heat === heat);
    if (!left.length) left = near(free, heat, rng);
    const top = heat === 3 ? left.filter((c) => c.needs) : [];
    if (top.length) left = top;
    rungs.push(left[rng.int(left.length)]!.id);
  }
  // The deck itself runs from mild to bold, so the ladder never goes down a step.
  return rungs.sort((a, b) => deck.findIndex((c) => c.id === a) - deck.findIndex((c) => c.id === b));
}

function set(seed: number, used: string[], turn: string, ctx: Ctx, deck: Prompt[], last: string[] = []): Ladder {
  const rng = new Rng(seed);
  const [who, partner] = couple(ctx, turn, last, rng);
  const rungs = build(ctx, [who, partner], used, deck, rng);
  // Once most of the deck has been up, the oldest cards may come back.
  const seen = [...used.filter((id) => !rungs.includes(id)), ...rungs].slice(-Math.floor(deck.length / 2));
  const bets = present(ctx.players).some((p) => p.id !== who && p.id !== partner);
  return { id: 'how-far', seed: rng.seed, turn: who, partner, phase: bets ? 'bet' : 'climb', rungs, asking: after(ctx.players, who, [who, partner]), asked: [], bets: {}, at: 0, used: seen, payers: [] };
}
export const init = (ctx: Ctx, seed: number, deck: Prompt[]): Ladder => set(seed, [], present(ctx.players)[0]!.id, ctx, deck);

const stop = (s: Ladder, at: number): Ladder => ({ ...s, phase: 'result', at, payers: Object.keys(s.bets).filter((id) => s.bets[id] !== at) });
/** On to the next guess, or up the ladder once everybody has been asked. */
const ask = (s: Ladder, ctx: Ctx): Ladder => {
  const done = [s.turn, s.partner, ...s.asked];
  return present(ctx.players).some((p) => !done.includes(p.id)) ? { ...s, asking: after(ctx.players, s.asking, done) } : { ...s, phase: 'climb' };
};

export function move(s: Ladder, m: LadderMove, ctx: Ctx, deck: Prompt[]): Outcome<Ladder> {
  switch (m.type) {
    case 'bet':
      if (s.phase !== 'bet' || (m.n !== null && (m.n < 0 || m.n > s.rungs.length))) return { state: s };
      return { state: ask({ ...s, asked: [...s.asked, s.asking], bets: m.n === null ? s.bets : { ...s.bets, [s.asking]: m.n } }, ctx) };
    case 'up':
      if (s.phase !== 'climb') return { state: s };
      return { state: s.at + 1 === s.rungs.length ? stop(s, s.at + 1) : { ...s, at: s.at + 1 } };
    case 'enough':
      return { state: s.phase === 'climb' ? stop(s, s.at) : s };
    case 'settle':
    case 'skip':
      if (m.type === 'settle' && s.phase !== 'result') return { state: s };
      return { state: set(s.seed, s.used, after(ctx.players, s.turn), ctx, deck, [s.turn, s.partner]), paid: m.type === 'settle' ? s.payers : [], between: true };
  }
}

/** The two of them have to be here and still up for every step that is left. */
export const reseat = (s: Ladder, ctx: Ctx, deck: Prompt[]): Ladder => {
  const here = present(ctx.players).map((p) => p.id);
  const pair = [s.turn, s.partner];
  const cards = allowed(deck.filter((c) => agreed(ctx, c, pair)), ctx.limits).map((c) => c.id);
  if (!pair.every((id) => here.includes(id)) || !mayPair(ctx, s.turn, s.partner) || !s.rungs.every((id) => cards.includes(id))) return set(s.seed, s.used, seated(ctx.players, s.turn), ctx, deck);
  const next = { ...s, payers: s.payers.filter((id) => here.includes(id)), bets: Object.fromEntries(Object.entries(s.bets).filter(([id]) => here.includes(id))) };
  return s.phase === 'bet' && !here.includes(s.asking) ? ask(next, ctx) : next;
};
