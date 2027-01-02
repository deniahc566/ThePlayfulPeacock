import { SYMBOLS } from '../src/engine/baucua';
import * as bus from '../src/engine/bus';
import { SUITS } from '../src/engine/decks';
import * as mia from '../src/engine/mia';
import type { Move, Round } from '../src/engine/session';
import type { Ctx, GameId, Player } from '../src/engine/types';

/** A table of four and random moves for every game: what a long night looks like to the tests. */
export const p = (id: string, role: Player['role'] = 'drinks', away = false): Player => ({ id, name: id, role, away });
export const table = (...players: Player[]): Ctx => ({ players, limits: [] });
export const four = table(p('a'), p('b', 'driver'), p('c', 'dry'), p('d'));

export const MOVES: Record<GameId, Move['type'][]> = {
  'red-or-black': ['flip', 'settle', 'skip'],
  'house-dealer': ['draw', 'foul', 'payer', 'settle', 'skip'],
  'ship-captain-crew': ['roll', 'stop', 'next', 'skip', 'settle'],
  'closing-time': ['open', 'pass', 'pass', 'skip', 'close', 'settle'],
  'truth-or-drink': ['answer', 'sip', 'skip'],
  'wheel-of-vice': ['spin', 'done', 'skip'],
  'never-have-i-ever': ['payer', 'settle', 'skip'],
  'most-likely-to': ['payer', 'payer', 'settle', 'skip'],
  'would-you-rather': ['call', 'call', 'call', 'reveal', 'settle', 'skip'],
  'big-or-small': ['call', 'call', 'call', 'roll', 'settle', 'skip'],
  'bau-cua': ['pick', 'pick', 'pass-pick', 'lift', 'settle', 'skip'],
  'number-bomb': ['guess', 'guess', 'guess', 'aim', 'settle', 'skip'],
  'the-informant': ['seen', 'seen', 'seen', 'accuse', 'guessed', 'settle', 'skip'],
  paranoia: ['name', 'flip-coin', 'done', 'skip'],
  'never-after-dark': ['payer', 'settle', 'skip'],
  'spin-the-bottle': ['spin', 'choose', 'done', 'skip'],
  'secret-ballot': ['ballot', 'ballot', 'ballot', 'settle', 'skip'],
  'the-boss': ['order', 'reshuffle', 'done', 'skip'],
  'loaded-dice': ['roll', 'keep', 'reroll', 'lock', 'side', 'side', 'done', 'refuse', 'settle', 'skip'],
  'horse-race': ['back', 'back', 'pass-pick', 'run', 'step', 'step', 'step', 'payer', 'settle', 'skip'],
  'three-man': ['roll', 'roll', 'roll', 'hand', 'settle', 'settle', 'skip'],
  'xi-dach': ['hit', 'hit', 'stand', 'stand', 'stand', 'settle', 'skip'],
  pyramid: ['seen', 'claim', 'hand', 'take', 'call-bluff', 'next-card', 'settle', 'skip'],
  'ride-the-bus': ['answer-card', 'answer-card', 'answer-card', 'next-card', 'board', 'payer', 'settle', 'skip'],
  werewolf: ['narrator', 'extra', 'deal-roles', 'seen', 'point', 'point', 'wake-next', 'vote-out', 'settle', 'skip'],
  mia: ['say', 'say', 'trust', 'doubt', 'fold', 'settle', 'skip'],
  'liars-dice': ['bid', 'bid', 'bid', 'call-bluff', 'settle', 'skip'],
  'kings-cup': ['draw', 'foul', 'payer', 'partner', 'settle', 'skip'],
  'read-me': ['lock', 'swap', 'call', 'call', 'call', 'reveal', 'settle', 'skip'],
  'straight-face': ['payer', 'settle', 'skip'],
  'secret-mission': ['seen', 'seen', 'swap', 'mine', 'shut', 'report', 'settle', 'skip'],
  'on-a-scale': ['swap', 'seen', 'seen', 'aim', 'guess', 'settle', 'skip'],
  'two-letters': ['turn-over', 'payer', 'settle', 'skip'],
  'finger-of-fate': ['turn-over', 'payer', 'settle', 'skip'],
  loto: ['ball', 'ball', 'bonus', 'settle', 'settle', 'skip'],
  ludo: ['roll', 'roll', 'ride', 'ride', 'ride', 'settle', 'skip'],
  'gold-mine': ['leave', 'flip', 'flip', 'flip', 'settle', 'skip'],
  'its-mutual': ['want', 'want', 'want', 'want', 'settle', 'skip'],
  'how-far': ['bet', 'bet', 'bet', 'up', 'up', 'enough', 'settle', 'skip'],
  'just-us-two': ['card', 'card', 'reshuffle', 'done', 'skip'],
  blindfold: ['let', 'let', 'blind', 'blind', 'swap', 'touched', 'finger', 'settle', 'skip'],
  'strip-or-spill': ['over', 'over', 'over', 'more', 'more', 'hand-on', 'bare', 'strip', 'spill', 'done', 'settle', 'skip'],
  'green-light': ['place', 'light', 'light', 'light', 'done', 'skip'],
};
/** Fill in whatever a move needs, from the state it is played on. */
export const dress = (r: Round, t: string, ctx: Ctx, rnd: (n: number) => number): Move => {
  const here = ctx.players.filter((q) => !q.away);
  const player = here[rnd(here.length)]!.id;
  const g = r.game;
  const n = g.id === 'number-bomb' ? g.low + rnd(g.high - g.low + 1) : g.id === 'liars-dice' ? (g.bid?.n ?? 0) + rnd(3) : g.id === 'on-a-scale' ? rnd(10) + 1 : g.id === 'how-far' ? rnd(6) : g.id === 'green-light' ? rnd(3) : 0;
  const value = g.id === 'mia' ? mia.higher(g.said)[rnd(3)] : 0;
  return { type: t, player, home: rnd(2) === 0, side: rnd(2) ? 'a' : 'b', symbol: SYMBOLS[rnd(6)], suit: SUITS[rnd(4)], on: rnd(2) === 0, n, value, face: rnd(6) + 1, pick: g.id === 'ride-the-bus' ? bus.ANSWERS[g.q]![rnd(2)] : '', role: rnd(2) ? 'seer' : 'guard', right: rnd(2) === 0, found: rnd(2) === 0, kind: rnd(2) ? 'truths' : 'dares', horse: rnd(2), yes: [true, false, null][rnd(3)], bet: rnd(6), id: g.id === 'the-boss' ? g.offers[rnd(3)] : g.id === 'just-us-two' ? g.offers[rnd(2)] : '', who: rnd(4) || g.id === 'blindfold' ? player : null, ids: here.filter(() => rnd(4) > 0).map((q) => q.id), high: rnd(2) === 0, die: (['deed', 'spot', 'whom'] as const)[rnd(3)] } as unknown as Move;
};
export const legal = (r: Round, t: string) => {
  const g = r.game;
  if (g.id === 'red-or-black') return t === 'flip' ? g.phase === 'call' : t === 'skip' || g.phase === 'result';
  if (g.id === 'house-dealer') return t === 'draw' ? g.phase === 'back' : t !== 'settle' || g.phase !== 'back';
  if (g.id === 'horse-race') return t !== 'settle' || g.phase === 'won' || g.phase === 'give';
  if (g.id === 'ship-captain-crew') return t === 'settle' ? g.phase === 'result' : t === 'skip' ? g.phase !== 'done' : true;
  if (g.id === 'closing-time') return t === 'settle' ? g.phase === 'closed' : true;
  if (g.id === 'wheel-of-vice') return t === 'spin' ? g.phase === 'idle' : t === 'skip' || g.phase === 'landed';
  if (g.id === 'would-you-rather' || g.id === 'big-or-small' || g.id === 'bau-cua' || g.id === 'the-informant' || g.id === 'secret-ballot') return t !== 'settle' || g.phase === 'result';
  if (g.id === 'read-me' || g.id === 'on-a-scale' || g.id === 'secret-mission' || g.id === 'its-mutual' || g.id === 'how-far') return t !== 'settle' || g.phase === 'result';
  if (g.id === 'two-letters' || g.id === 'finger-of-fate') return t !== 'settle' || g.phase === 'open';
  return true;
};
