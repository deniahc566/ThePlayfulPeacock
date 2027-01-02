import type { Move, Round } from '../../engine/session';
import { SEGMENTS } from '../../engine/wheel';
import { HOME, type Ludo } from '../../engine/ludo';
import { DARK, DEAL_EACH, FINGERS, LAND, SPIN, barAt, hopMs, passes, type Thing } from '../motion';

/** Every effect there is. The files are src/assets/sounds/<name>-<take>.mp3, built by scripts/sound/make.mjs. */
export const SOUNDS = ['tap', 'page', 'stamp', 'strike', 'marker', 'card', 'fan', 'dice', 'die', 'shake', 'cup', 'bowl', 'coin', 'bottle', 'ratchet', 'hoof', 'tick', 'pour', 'boom', 'dud', 'cut', 'lamp', 'bell', 'right', 'wrong', 'gold', 'cave'] as const;
export type Sound = (typeof SOUNDS)[number];
export interface Cue {
  sound: Sound;
  /** Milliseconds after the tap. */
  at: number;
  gain?: number;
}
const cue = (sound: Sound, at = 0, gain?: number): Cue => (gain === undefined ? { sound, at } : { sound, at, gain });

/**
 * What a move sounds like. Things on the table make their own noise, and everything else is a sheet of paper being
 * turned over. Taking a sip, skipping, answering and doing a dare are all that same sheet: the phone neither cheers
 * nor sneers at any of them.
 */
export function cues(m: Move, was: Round, now: Round, still = false): Cue[] {
  // The water round comes in over whatever ended the turn. It gets the warmest sound of the lot.
  if (now.water && !was.water) return [cue('pour')];
  const list = heard(m, was, now);
  if (!still || !throws(m, now, was)) return list;
  // For people who ask for less motion nothing flies, so there is nothing to wait for: what came out is heard at once.
  return m.type === 'spin' ? [cue('stamp')] : list.filter((_, i) => !i || i === list.length - 1).map((c) => ({ ...c, at: c.at && 90 }));
}

/** The thing that is in the air after this move, if any. The answer is printed once it has landed. */
export function throws(m: Move, now: Round, was?: Round): Thing | 'wheel' | 'bottle' | undefined {
  const g = now.game;
  switch (m.type) {
    case 'flip': if (g.id === 'gold-mine') return g.phase === 'out' ? undefined : g.phase === 'caught' ? 'cave' : 'card'; return 'phase' in g && g.phase === 'end' ? undefined : 'card';
    case 'draw': case 'hit': return 'phase' in g && g.phase === 'end' ? undefined : 'card';
    case 'answer-card': return 'card';
    case 'call-bluff': return g.id === 'pyramid' ? (g.proof ? 'card' : undefined) : 'cup';
    case 'doubt': return 'cup';
    case 'lift': return 'bowl';
    case 'roll': case 'reroll': return 'dice';
    case 'flip-coin': return 'coin';
    case 'spin': return g.id === 'wheel-of-vice' ? 'wheel' : 'bottle';
    case 'reveal': return g.id === 'read-me' ? 'slip' : g.id === 'would-you-rather' && (g.outcome === 'a' || g.outcome === 'b') ? 'camps' : undefined;
    case 'report': return 'hook';
    case 'guess': return g.id === 'on-a-scale' ? 'bars' : undefined;
    case 'turn-over': return g.id === 'two-letters' ? 'letters' : 'trail';
    case 'ballot': return 'ballot';
    case 'want': return g.id === 'its-mutual' && g.phase === 'result' ? 'rings' : undefined;
    case 'light': return g.id === 'green-light' && g.phase === 'open' ? 'halves' : undefined;
    case 'up': return g.id === 'how-far' && g.phase === 'result' ? 'halt' : 'rung';
    case 'enough': return 'halt';
    case 'over': return 'card';
    case 'finger': return 'veil';
    case 'strip': return 'fall';
    case 'reshuffle': return g.id === 'the-boss' || g.id === 'just-us-two' ? 'deal' : undefined;
    case 'accuse': return 'badge';
    case 'wake-next': return g.id === 'werewolf' && g.phase === 'dawn' ? 'sky' : undefined;
    case 'ball': return 'ball';
    case 'ride': return g.id === 'ludo' ? (g.phase === 'kick' ? 'kick' : g.phase === 'end' ? 'home' : 'hop') : undefined;
    // A new round of Loto and a new cave are dealt out, whichever button led there.
    case 'settle': return was && dealsAgain(was.game, g) ? 'deal' : undefined;
    case 'answer': case 'sip': case 'done': case 'skip':
      if (was && dealsAgain(was.game, g)) return 'deal';
      return g.id === 'truth-or-drink' ? 'ticket' : (g.id === 'the-boss' && g.phase === 'orders') || (g.id === 'just-us-two' && g.phase === 'pick') ? 'deal' : undefined;
    default: return undefined;
  }
}

const dealsAgain = (a: Round['game'], b: Round['game']): boolean => (a.id === 'loto' && b.id === 'loto' && a.phase === 'won' && b.phase === 'call') || (a.id === 'gold-mine' && b.id === 'gold-mine' && a.cave !== b.cave);
/** Hooves for every square the horse sets foot on. A horse that is home walks up its lane as well. */
const hooves = (s: Ludo, from: number): Cue[] => {
  const o = s.last?.ride;
  if (!o) return [];
  const home = o.to >= HOME;
  const steps = o.from < 0 ? 1 : o.to - o.from;
  const each = hopMs(steps, home ? LAND.home : LAND.hop);
  return [...Array.from({ length: steps }, (_, i) => cue('hoof', Math.round(from + each * (i + 1)), i % 2 ? 0.75 : 0.95)), ...(o.hit ? [cue('strike', Math.round(from + each * steps))] : [])];
};
/** Three orders for the boss, one card after another. */
const three = [0, 1, 2].map((i) => cue('card', i * DEAL_EACH, 1 - i * 0.12));
const dealt = (b: Round['game']): Cue[] => (b.id === 'the-boss' && b.phase === 'orders' ? three : b.id === 'just-us-two' && b.phase === 'pick' ? three.slice(0, 2) : [cue('page')]);

function heard(m: Move, was: Round, now: Round): Cue[] {
  const a = was.game;
  const b = now.game;
  switch (m.type) {
    // One card out of two, and one more rung.
    case 'card': return [cue('card')];
    case 'up': return b.id === 'how-far' && b.phase === 'result' ? [cue('tap'), cue('bell', LAND.halt)] : [cue('tap')];
    case 'enough': return [cue('tap'), cue('strike', LAND.halt)];
    // The same sheet for everybody, whoever they named. The last one in brings the answer.
    case 'want': return b.id === 'its-mutual' && b.phase === 'result' ? [cue('page'), cue('stamp', LAND.rings)] : [cue('page')];
    // Green or red, the lamp comes on with the same sound. Nobody is told off for passing.
    case 'light': return b.id === 'green-light' && b.phase === 'open' ? [cue('page'), cue('lamp', LAND.halves)] : [cue('page')];
    case 'bet': case 'keep': case 'side': return [cue('tap')];
    // Only people who ticked clothes have this button, so it makes no sound that would say so.
    case 'bare': return [];
    // Whoever is in the blindfold is listening. Being sent, or swapped for somebody else, can't be heard.
    case 'blind': case 'swap': return b.id === 'blindfold' ? [] : [cue('page')];
    // One card, right or wrong. The verdict sounds the same: the phone doesn't sneer.
    case 'over': return [cue('card'), cue('stamp', LAND.card)];
    case 'finger': return [cue('page'), cue('strike', LAND.veil)];
    case 'strip': return [cue('page'), cue('cup', LAND.fall, 0.5)];
    // Marking a name or a side
    case 'call': case 'partner': case 'rule': case 'suspect': case 'narrator': case 'extra': case 'pick': case 'pass-pick': case 'back': case 'claim': case 'mine': case 'leave':
      return [cue('tap')];
    // The narrator points while everybody else sits with their eyes shut. A tap would give the wolves away.
    case 'point': return a.id === 'werewolf' && a.phase === 'night' ? [] : [cue('tap')];
    case 'payer':
      return (b.id === 'never-have-i-ever' || b.id === 'never-after-dark') && a.id === b.id && !a.payers.length && b.payers.length ? [cue('marker')] : [cue('tap')];
    case 'aim': return [cue('ratchet', 0, 0.5)];

    // A piece out of the bag. The last one fills a row.
    case 'bonus': return [cue('phase' in b && b.phase === 'won' ? 'bell' : 'stamp')];
    case 'ball': return [cue('shake'), cue('die', 470, 0.7), cue('phase' in b && b.phase === 'won' ? 'bell' : 'stamp', LAND.ball)];
    case 'ride':
      if (b.id !== 'ludo') return [cue('page')];
      return [...hooves(b, 0), ...(b.phase === 'end' ? [cue('bell', LAND.home)] : b.phase === 'kick' ? [cue('stamp', LAND.kick)] : [])];

    // Cards
    case 'flip': case 'draw':
      // Gold is counted into every hand once the card is up. The same danger twice brings the roof down.
      if (b.id === 'gold-mine') return b.phase === 'out' ? [cue('gold')] : b.phase === 'caught' ? [cue('card'), cue('cave', 500), cue('stamp', LAND.cave)] : [cue('card'), b.path.at(-1)!.gold ? cue('gold', LAND.card) : cue('strike', LAND.card)];
      if ('phase' in b && b.phase === 'end') return [cue('stamp')];
      return b.id !== 'red-or-black' && 'kings' in b && b.kings === 4 && 'kings' in a && a.kings === 3 ? [cue('card'), cue('bell', LAND.card)] : [cue('card'), cue('stamp', LAND.card)];
    case 'hit': return [cue('card')];
    case 'answer-card':
      return [cue('card'), cue('right' in b && b.right ? 'right' : 'wrong', LAND.card)];
    case 'next-card': return 'phase' in b && b.phase === 'end' ? [cue('stamp')] : [cue('card')];
    case 'deal-roles': return [cue('card'), cue('card', 110), cue('card', 220)];
    case 'stand': return b.id === 'xi-dach' && b.phase === 'result' ? [cue('card'), cue('stamp', 120)] : [cue('page')];

    // Dice, cups and the bowl
    case 'roll': case 'reroll':
      // One die, and then the horse goes by itself if there is nothing to choose.
      if (b.id === 'ludo') return [cue('die'), ...(b.last?.ride ? hooves(b, LAND.dice) : [cue('stamp', LAND.dice)])];
      return b.id === 'ship-captain-crew' ? [cue('dice')] : [cue(b.id === 'three-man' && a.id === 'three-man' && a.phase === 'hat' ? 'die' : 'dice'), cue('stamp', LAND.dice)];
    case 'lift': return [cue('bowl'), cue('stamp', LAND.bowl)];
    // The cup goes down on the table with the claim, and the next one shakes it if they believe it.
    case 'say': case 'bid': return [cue('cup')];
    case 'trust': return [cue('shake')];
    case 'doubt': return [cue('cup'), cue('stamp', LAND.cup)];
    case 'call-bluff': return b.id === 'pyramid' ? [cue(b.proof ? 'card' : 'cup'), cue('stamp', LAND.card)] : [cue('cup'), cue('die', 90, 0.8), cue('stamp', LAND.cup)];
    // The next boss is dealt three orders, whatever became of the last one.
    case 'reshuffle': case 'done': return dealt(b);
    // Drunk or passed, it sounds the same: here the dice go back under the cup, everywhere else a sheet is turned.
    case 'settle': case 'skip':
      if (b.id === 'the-boss' || b.id === 'just-us-two') return dealt(b);
      if (dealsAgain(a, b)) return three;
      if (b.id === 'gold-mine' && a.id === 'gold-mine' && a.phase !== b.phase) return [cue('gold')];
      return [cue((a.id === 'mia' && a.phase === 'open') || (a.id === 'liars-dice' && a.phase === 'open') ? 'shake' : 'page')];

    // The wheel, the bottle and the coin
    case 'spin': {
      const end = cue('stamp', SPIN + 250);
      if (b.id !== 'wheel-of-vice' || a.id !== 'wheel-of-vice') return [cue('bottle'), end];
      const clicks = passes(a.angle, b.angle, SEGMENTS.length);
      // Loud while it flies, softer as it drags itself over the last few nails.
      return [...clicks.map((at, i) => cue('ratchet', at, 0.95 - 0.4 * (i / clicks.length))), end];
    }
    case 'flip-coin': return [cue('coin'), cue('stamp', LAND.coin)];

    // The number bomb
    case 'guess':
      if (b.id === 'on-a-scale') return [...Array.from({ length: b.number - 1 }, (_, i) => cue('tap', barAt(i, b.number))), cue('strike', LAND.bars)];
      if (b.id !== 'number-bomb' || b.phase !== 'boom') return [cue('strike')];
      return [cue(b.payers.length ? 'boom' : 'dud')];

    // The race: a card, then a horse takes a step
    case 'run': return m.on ? [cue('bell')] : [cue('page')];
    case 'step': return b.id === 'horse-race' && b.phase === 'won' ? [cue('card', 0, 0.6), cue('hoof', LAND.card), cue('hoof', LAND.card + 130), cue('bell', LAND.card + 260)] : [cue('card', 0, 0.6), cue('hoof', LAND.card), cue('hoof', LAND.card + 130, 0.8)];

    // Closing time: the lights go, and a lamp comes back on over whoever holds the phone.
    case 'open': return [cue('lamp')];
    case 'pass': return [cue('tap')];
    case 'close': return [cue('cut'), cue('lamp', DARK)];

    // Verdicts everybody has been waiting for
    case 'reveal': {
      const thing = throws(m, now, was);
      return thing === 'slip' ? [cue('card', 120), cue('strike', LAND.slip)] : thing === 'camps' ? [cue('page'), cue('strike', LAND.camps)] : [cue('strike')];
    }
    // A slip of paper comes off the name.
    case 'accuse': return [cue('page'), cue('strike', LAND.badge)];
    // A reel, winding in, and what was on the hook.
    case 'report': return [...[0, 55, 110, 165, 220, 275].map((at) => cue('ratchet', at, 0.6)), cue('strike', LAND.hook)];
    case 'turn-over':
      return b.id === 'two-letters' ? [cue('card'), cue('stamp', LAND.letters)] : [...Array.from({ length: FINGERS.count }, (_, i) => cue('tap', i * FINGERS.each)), cue('stamp', LAND.trail)];
    case 'order': case 'choose': return [cue('strike')];
    case 'guessed': return [cue('stamp')];
    case 'vote-out': return [cue('bell')];
    case 'wake-next': return b.id === 'werewolf' && b.phase !== 'night' ? [cue('page'), cue('bell', b.phase === 'dawn' ? LAND.sky : 0)] : [cue('page')];
    // The same envelope for everybody, whatever is in it.
    case 'ballot': return b.id === 'secret-ballot' && b.phase === 'result' ? [cue('page'), cue('stamp', LAND.ballot)] : [cue('page'), cue('tap', LAND.ballot - 110)];
    case 'stop': return [cue('tap')];

    default: return [cue('page')];
  }
}

/** Felt rather than heard, for tables that keep the sound off. Short, few, and never on a private screen. */
export const FELT: Partial<Record<Sound, number | number[]>> = { boom: [130, 50, 70], cave: [110, 40, 90], cut: 220, bell: [40, 90, 40], dud: 60, stamp: 18, strike: 24 };
