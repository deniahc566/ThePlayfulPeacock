import { decks } from '../data/decks';
import * as ballot from './ballot';
import * as baucua from './baucua';
import * as blindfold from './blindfold';
import * as bomb from './bomb';
import * as boss from './boss';
import * as bottle from './bottle';
import * as bus from './bus';
import * as call from './call';
import * as closing from './closing';
import * as dealer from './dealer';
import * as duo from './duo';
import * as face from './face';
import * as green from './green';
import * as horse from './horse';
import * as informant from './informant';
import * as kings from './kings';
import * as ladder from './ladder';
import * as liar from './liar';
import * as loaded from './loaded';
import * as loto from './loto';
import * as ludo from './ludo';
import * as mia from './mia';
import * as mine from './mine';
import * as mission from './mission';
import * as mutual from './mutual';
import * as paranoia from './paranoia';
import * as pyramid from './pyramid';
import * as readme from './readme';
import * as redblack from './redblack';
import * as scale from './scale';
import * as ship from './ship';
import * as spill from './spill';
import * as split from './split';
import * as tap from './tap';
import * as threeman from './threeman';
import * as truth from './truth';
import * as werewolf from './werewolf';
import * as wheel from './wheel';
import * as xidach from './xidach';
import { settle, waterDue } from './house';
import type { Ctx, GameId, Outcome, Payment } from './types';

export type GameState =
  | redblack.RedBlack | dealer.Dealer | ship.Ship | closing.Closing | truth.Truth | wheel.Wheel
  | tap.Tap | split.Split | baucua.BauCua | bomb.Bomb | informant.Informant
  | paranoia.Paranoia | bottle.Bottle | ballot.Ballot | boss.Boss | loaded.Loaded
  | horse.Horse | threeman.ThreeMan | kings.Kings | mia.Mia | liar.Liar
  | xidach.XiDach | pyramid.Pyramid | bus.Bus | werewolf.Werewolf
  | readme.ReadMe | face.Face | mission.Mission | scale.Scale | call.Call
  | loto.Loto | ludo.Ludo | mine.Mine
  | mutual.Mutual | ladder.Ladder | duo.Duo
  | blindfold.Blindfold | spill.Spill | green.Green;

/** Everything undo can take back. Players and settings live outside it. */
export interface Round {
  game: GameState;
  ledger: Payment[];
  waterAt: number;
  water: boolean;
}

/** Cards that have come up in one game, the latest last, deck by deck. */
export type Seen = Record<string, string[]>;
/** What the phone should remember, so that the next round of the same game starts with other cards. */
export function seenIn(g: GameState): Seen {
  if ('heard' in g) return { all: g.heard.map(String) };
  if (!('used' in g)) return {};
  return Array.isArray(g.used) ? { all: g.used } : g.used;
}

export function start(id: GameId, ctx: Ctx, seed: number, now: number, ledger: Payment[] = [], waterAt = now, seen: Seen = {}): Round {
  const used = seen.all ?? [];
  const make = {
    'red-or-black': () => redblack.init(ctx, seed),
    'house-dealer': () => dealer.init(ctx, seed, decks.dealer, seen),
    'ship-captain-crew': () => ship.init(ctx, seed),
    'horse-race': () => horse.init(ctx, seed),
    'three-man': () => threeman.init(ctx, seed),
    'kings-cup': () => kings.init(ctx, seed),
    mia: () => mia.init(ctx, seed),
    'liars-dice': () => liar.init(ctx, seed),
    'xi-dach': () => xidach.init(ctx, seed),
    pyramid: () => pyramid.init(ctx, seed),
    'ride-the-bus': () => bus.init(ctx, seed),
    werewolf: () => werewolf.init(ctx, seed),
    'closing-time': () => closing.init(ctx, seed, decks.topics, used),
    'truth-or-drink': () => truth.init(ctx, seed, decks.questions, used),
    'wheel-of-vice': () => wheel.init(ctx, seed, seen),
    'never-have-i-ever': () => tap.init('never-have-i-ever', ctx, seed, decks.never, used),
    'most-likely-to': () => tap.init('most-likely-to', ctx, seed, decks.likely, used),
    'would-you-rather': () => split.init('would-you-rather', ctx, seed, decks.rather, used),
    'big-or-small': () => split.init('big-or-small', ctx, seed, []),
    'bau-cua': () => baucua.init(ctx, seed),
    'number-bomb': () => bomb.init(ctx, seed),
    'the-informant': () => informant.init(ctx, seed, decks.words, used),
    paranoia: () => paranoia.init(ctx, seed, decks.paranoia, used),
    'never-after-dark': () => tap.init('never-after-dark', ctx, seed, decks.neverDark, used),
    'spin-the-bottle': () => bottle.init(ctx, seed, seen),
    'secret-ballot': () => ballot.init(ctx, seed, decks.ballot, used),
    'the-boss': () => boss.init(ctx, seed, decks.boss, used),
    'loaded-dice': () => loaded.init(ctx, seed, seen),
    'read-me': () => readme.init(ctx, seed, decks.readMe, used),
    'straight-face': () => face.init(ctx, seed, decks.face, seen),
    'secret-mission': () => mission.init(ctx, seed, decks.missions, used),
    'on-a-scale': () => scale.init(ctx, seed, decks.scale, used),
    'two-letters': () => call.init('two-letters', ctx, seed, used),
    'finger-of-fate': () => call.init('finger-of-fate', ctx, seed),
    loto: () => loto.init(ctx, seed, used.map(Number)),
    ludo: () => ludo.init(ctx, seed),
    'gold-mine': () => mine.init(ctx, seed),
    'its-mutual': () => mutual.init(ctx, seed, decks.mutual, used),
    'how-far': () => ladder.init(ctx, seed, decks.ladder, used),
    'just-us-two': () => duo.init(ctx, seed, decks.duo, used),
    blindfold: () => blindfold.init(ctx, seed, used),
    'strip-or-spill': () => spill.init(ctx, seed, used),
    'green-light': () => green.init(ctx, seed, decks.light, used),
  } satisfies Record<GameId, () => GameState>;
  return { game: make[id](), ledger, waterAt, water: false };
}

export type Move =
  | redblack.RedBlackMove
  | dealer.DealerMove
  | ship.ShipMove
  | closing.ClosingMove
  | truth.TruthMove
  | wheel.WheelMove
  | tap.TapMove
  | split.SplitMove
  | baucua.BauCuaMove
  | bomb.BombMove
  | informant.InformantMove
  | paranoia.ParanoiaMove
  | bottle.BottleMove
  | ballot.BallotMove
  | boss.BossMove
  | loaded.LoadedMove
  | horse.HorseMove
  | threeman.ThreeManMove
  | kings.KingsMove
  | mia.MiaMove
  | liar.LiarMove
  | xidach.XiDachMove
  | pyramid.PyramidMove
  | bus.BusMove
  | werewolf.WerewolfMove
  | readme.ReadMeMove
  | face.FaceMove
  | mission.MissionMove
  | scale.ScaleMove
  | call.CallMove
  | loto.LotoMove
  | ludo.LudoMove
  | mine.MineMove
  | mutual.MutualMove
  | ladder.LadderMove
  | duo.DuoMove
  | blindfold.BlindfoldMove
  | spill.SpillMove
  | green.GreenMove;

const tapDeck = (id: tap.Tap['id']) => ({ 'most-likely-to': decks.likely, 'never-have-i-ever': decks.never, 'never-after-dark': decks.neverDark })[id];

function step(g: GameState, m: Move, ctx: Ctx): Outcome<GameState> {
  switch (g.id) {
    case 'red-or-black': return redblack.move(g, m as redblack.RedBlackMove, ctx);
    case 'house-dealer': return dealer.move(g, m as dealer.DealerMove, ctx, decks.dealer);
    case 'ship-captain-crew': return ship.move(g, m as ship.ShipMove, ctx);
    case 'horse-race': return horse.move(g, m as horse.HorseMove, ctx);
    case 'three-man': return threeman.move(g, m as threeman.ThreeManMove, ctx);
    case 'kings-cup': return kings.move(g, m as kings.KingsMove, ctx);
    case 'mia': return mia.move(g, m as mia.MiaMove, ctx);
    case 'liars-dice': return liar.move(g, m as liar.LiarMove, ctx);
    case 'xi-dach': return xidach.move(g, m as xidach.XiDachMove, ctx);
    case 'pyramid': return pyramid.move(g, m as pyramid.PyramidMove, ctx);
    case 'ride-the-bus': return bus.move(g, m as bus.BusMove, ctx);
    case 'werewolf': return werewolf.move(g, m as werewolf.WerewolfMove, ctx);
    case 'closing-time': return closing.move(g, m as closing.ClosingMove, ctx, decks.topics);
    case 'truth-or-drink': return truth.move(g, m as truth.TruthMove, ctx, decks.questions);
    case 'wheel-of-vice': return wheel.move(g, m as wheel.WheelMove, ctx, decks.wheel);
    case 'never-have-i-ever':
    case 'never-after-dark':
    case 'most-likely-to': return tap.move(g, m as tap.TapMove, ctx, tapDeck(g.id));
    case 'would-you-rather':
    case 'big-or-small': return split.move(g, m as split.SplitMove, ctx, decks.rather);
    case 'bau-cua': return baucua.move(g, m as baucua.BauCuaMove, ctx);
    case 'number-bomb': return bomb.move(g, m as bomb.BombMove, ctx);
    case 'the-informant': return informant.move(g, m as informant.InformantMove, ctx, decks.words);
    case 'paranoia': return paranoia.move(g, m as paranoia.ParanoiaMove, ctx, decks.paranoia);
    case 'spin-the-bottle': return bottle.move(g, m as bottle.BottleMove, ctx, decks.bottle);
    case 'secret-ballot': return ballot.move(g, m as ballot.BallotMove, ctx, decks.ballot);
    case 'the-boss': return boss.move(g, m as boss.BossMove, ctx, decks.boss);
    case 'loaded-dice': return loaded.move(g, m as loaded.LoadedMove, ctx, decks.dice);
    case 'read-me': return readme.move(g, m as readme.ReadMeMove, ctx, decks.readMe);
    case 'straight-face': return face.move(g, m as face.FaceMove, ctx, decks.face);
    case 'secret-mission': return mission.move(g, m as mission.MissionMove, ctx, decks.missions);
    case 'on-a-scale': return scale.move(g, m as scale.ScaleMove, ctx, decks.scale);
    case 'two-letters':
    case 'finger-of-fate': return call.move(g, m as call.CallMove, ctx, decks.letters);
    case 'loto': return loto.move(g, m as loto.LotoMove, ctx);
    case 'ludo': return ludo.move(g, m as ludo.LudoMove);
    case 'gold-mine': return mine.move(g, m as mine.MineMove, ctx);
    case 'its-mutual': return mutual.move(g, m as mutual.MutualMove, ctx, decks.mutual);
    case 'how-far': return ladder.move(g, m as ladder.LadderMove, ctx, decks.ladder);
    case 'just-us-two': return duo.move(g, m as duo.DuoMove, ctx, decks.duo);
    case 'blindfold': return blindfold.move(g, m as blindfold.BlindfoldMove, ctx, decks.blind);
    case 'strip-or-spill': return spill.move(g, m as spill.SpillMove, ctx, decks.spill);
    case 'green-light': return green.move(g, m as green.GreenMove, ctx, decks.light);
  }
}

/** Screens that only the person holding the phone may see. */
export const hidden = (g: GameState): boolean =>
  (g.id === 'paranoia' && g.phase === 'read') || (g.id === 'the-informant' && g.phase === 'deal') || (g.id === 'secret-ballot' && g.phase === 'vote')
  || (g.id === 'mia' && g.phase === 'claim') || (g.id === 'liars-dice' && g.phase === 'bid')
  || (g.id === 'xi-dach' && g.phase === 'play') || (g.id === 'pyramid' && g.phase === 'look')
  || (g.id === 'werewolf' && (g.phase === 'deal' || g.phase === 'night'))
  || (g.id === 'read-me' && g.phase === 'pick') || (g.id === 'on-a-scale' && g.phase === 'look') || (g.id === 'secret-mission' && (g.phase === 'deal' || g.phase === 'own'))
  || (g.id === 'its-mutual' && g.phase === 'pick') || (g.id === 'blindfold' && g.phase === 'pick') || (g.id === 'strip-or-spill' && g.phase === 'choose') || (g.id === 'green-light' && g.phase === 'pick');

/**
 * Moves that undo may not cross: a clock that ran out, a race that is off, or a secret somebody has already seen.
 * Taking one of those back would hand the next person a card that wasn't theirs.
 */
export function sealed(r: Round, m: Move): boolean {
  if (['close', 'seen', 'name', 'ballot', 'order', 'accuse', 'run', 'step', 'say', 'trust', 'doubt', 'bid', 'call-bluff', 'hit', 'stand', 'deal-roles', 'wake-next', 'vote-out', 'want', 'let', 'strip', 'spill', 'bare', 'light'].includes(m.type)) return true;
  const g = r.game;
  // The last night belongs to the narrator. Daylight can't lead back into it.
  if (g.id === 'werewolf' && ['settle', 'skip'].includes(m.type)) return true;
  // Once the answer or the number is out, nobody gets to guess again.
  if ((g.id === 'read-me' && m.type === 'reveal') || (g.id === 'on-a-scale' && m.type === 'guess')) return true;
  // Nobody gets to take back somebody else's "that's enough".
  if (m.type === 'enough' || m.type === 'refuse') return true;
  // One second throw means one. Taking it back would be a third.
  if (g.id === 'loaded-dice' && m.type === 'reroll') return true;
  // The card is up. Nobody gets to call it again.
  if (m.type === 'over') return true;
  // A mission told to the table can't be a secret again.
  if (m.type === 'report') return true;
  return m.type === 'skip' && hidden(g);
}

export function play(r: Round, m: Move, ctx: Ctx, now: number): Round {
  const o = step(r.game, m, ctx);
  if (o.state === r.game) return r;
  const ledger = o.paid?.length ? settle(o.paid, ctx.players, r.ledger, now) : r.ledger;
  const ended = 'phase' in o.state && o.state.phase === 'end';
  const water = !!o.between && !ended && waterDue(ctx.players, ledger, r.waterAt, now);
  return { ...r, game: o.state, ledger, water };
}

export const waterServed = (r: Round, now: number): Round => ({ ...r, water: false, waterAt: now });

/** Someone left or came back: make sure the turn belongs to a person who is here. */
export function reseat(r: Round, ctx: Ctx): Round {
  const g = r.game;
  switch (g.id) {
    case 'red-or-black': return { ...r, game: redblack.reseat(g, ctx) };
    case 'house-dealer': return { ...r, game: dealer.reseat(g, ctx) };
    case 'ship-captain-crew': return { ...r, game: ship.reseat(g, ctx) };
    case 'horse-race': return { ...r, game: horse.reseat(g, ctx) };
    case 'three-man': return { ...r, game: threeman.reseat(g, ctx) };
    case 'kings-cup': return { ...r, game: kings.reseat(g, ctx) };
    case 'mia': return { ...r, game: mia.reseat(g, ctx) };
    case 'liars-dice': return { ...r, game: liar.reseat(g, ctx) };
    case 'xi-dach': return { ...r, game: xidach.reseat(g, ctx) };
    case 'pyramid': return { ...r, game: pyramid.reseat(g, ctx) };
    case 'ride-the-bus': return { ...r, game: bus.reseat(g, ctx) };
    case 'werewolf': return { ...r, game: werewolf.reseat(g, ctx) };
    case 'closing-time': return { ...r, game: closing.reseat(g, ctx) };
    case 'truth-or-drink': return { ...r, game: truth.reseat(g, ctx) };
    case 'wheel-of-vice': return { ...r, game: wheel.reseat(g, ctx) };
    case 'never-have-i-ever':
    case 'never-after-dark':
    case 'most-likely-to': return { ...r, game: tap.reseat(g, ctx) };
    case 'would-you-rather':
    case 'big-or-small': return { ...r, game: split.reseat(g, ctx) };
    case 'bau-cua': return { ...r, game: baucua.reseat(g, ctx) };
    case 'number-bomb': return { ...r, game: bomb.reseat(g, ctx) };
    case 'the-informant': return { ...r, game: informant.reseat(g, ctx, decks.words) };
    case 'paranoia': return { ...r, game: paranoia.reseat(g, ctx, decks.paranoia) };
    case 'spin-the-bottle': return { ...r, game: bottle.reseat(g, ctx) };
    case 'secret-ballot': return { ...r, game: ballot.reseat(g, ctx, decks.ballot) };
    case 'the-boss': return { ...r, game: boss.reseat(g, ctx, decks.boss) };
    case 'loaded-dice': return { ...r, game: loaded.reseat(g, ctx) };
    case 'read-me': return { ...r, game: readme.reseat(g, ctx, decks.readMe) };
    case 'straight-face': return { ...r, game: face.reseat(g, ctx, decks.face) };
    case 'secret-mission': return { ...r, game: mission.reseat(g, ctx, decks.missions) };
    case 'on-a-scale': return { ...r, game: scale.reseat(g, ctx, decks.scale) };
    case 'two-letters':
    case 'finger-of-fate': return { ...r, game: call.reseat(g, ctx) };
    case 'loto': return { ...r, game: loto.reseat(g, ctx) };
    case 'ludo': return { ...r, game: ludo.reseat(g, ctx) };
    case 'gold-mine': return { ...r, game: mine.reseat(g, ctx) };
    case 'its-mutual': return { ...r, game: mutual.reseat(g, ctx, decks.mutual) };
    case 'how-far': return { ...r, game: ladder.reseat(g, ctx, decks.ladder) };
    case 'just-us-two': return { ...r, game: duo.reseat(g, ctx, decks.duo) };
    case 'blindfold': return { ...r, game: blindfold.reseat(g, ctx, decks.blind) };
    case 'strip-or-spill': return { ...r, game: spill.reseat(g, ctx, decks.spill) };
    case 'green-light': return { ...r, game: green.reseat(g, ctx, decks.light) };
  }
}
