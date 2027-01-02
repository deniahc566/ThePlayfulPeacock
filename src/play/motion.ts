/**
 * When things land. A sound and what it belongs to share one clock, so both read their times here: the
 * playing screen hands them to its stylesheet, and scripts/sound/make.mjs builds the longer sounds to them.
 */
export type Curve = [x1: number, y1: number, x2: number, y2: number];

/** Wheel and bottle: a hard push, then a long wait. */
export const SPIN = 3200;
export const BOTTLE: Curve = [0.12, 0.72, 0.12, 1];
export const WHEEL: Curve = BOTTLE;
export const curve = (c: Curve) => `cubic-bezier(${c.join(', ')})`;

/** How long after the tap the table can see what came out. The answer is printed then, not before. */
export const LAND = {
  card: 260, dice: 560, bowl: 430, cup: 320, coin: 900,
  // The answer slip in Read Me, the two letters, the badge over a name in The Informant.
  slip: 420, letters: 320, badge: 480,
  // The hook that comes up with somebody on it, the smaller side falling, the last ballot dropping.
  hook: 620, camps: 620, ballot: 440,
  // Bars up to the real number, fingers up to the last one, night into morning.
  bars: 780, trail: 640, sky: 1000,
  // Question tickets and the boss's three cards.
  ticket: 240, deal: 360,
  // One more rung filled in, the rungs they left dropping, two rings that link or don't.
  rung: 300, halt: 620, rings: 1000,
  // Two halves of one lamp pushed together.
  halves: 560,
  // The cloth sliding off a name, a shirt coming down.
  veil: 780, fall: 640,
  // A piece out of the Loto bag. A horse that has run, one that has kicked, one that is home. The mine coming down.
  ball: 780, hop: 480, kick: 900, home: 1100, cave: 820,
};
export type Thing = keyof typeof LAND;
/** These carry their own words, so there is no answer to hold back while they move. */
export const OPEN: Thing[] = ['ticket', 'deal', 'rung', 'fall'];
/** Bars come up one after another, always in the same time however many there are. The last one is the answer. */
export const barAt = (i: number, n: number) => (i === n - 1 ? LAND.bars - 180 : Math.round((i * (LAND.bars - 300)) / Math.max(1, n - 1)));
/** One finger after another, then the number they lead to. */
export const FINGERS = { count: 4, each: 120 };
/** One hop of a horse. However far it goes it is there in time, and a short way isn't dragged out. */
export const hopMs = (steps: number, by: number = LAND.hop): number => Math.min(by / 2, by / Math.max(1, steps));
/** Three cards for the boss, one after another. */
export const DEAL_EACH = 100;

/** The coin comes down a little before the word is printed. */
export const COIN = { land: 780, turns: 4 };
/** The six cards of the peacock's tail, one after another. */
export const FAN = { each: 70, ms: 640 };
/** A lamp catches at the second try. Two flashes at most: three in a second is where flashing starts to be dangerous. */
export const LAMP: [from: number, to: number][] = [[0, 70], [160, 9999]];
/** The room stays dark this long at closing time. */
export const DARK = 900;

/** y for x on a CSS cubic-bezier. */
export function bezier(...[x1, y1, x2, y2]: Curve): (x: number) => number {
  const at = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (at(mid, x1, x2) < x) lo = mid; else hi = mid;
    }
    return at((lo + hi) / 2, y1, y2);
  };
}

/** Milliseconds at which a wheel turning from one angle to another carries an edge past the pointer. Edges lie half a slice off the middle. */
export function passes(from: number, to: number, slices: number, gap = 34): number[] {
  const slice = 360 / slices;
  const f = bezier(...WHEEL);
  const out: number[] = [];
  let last = -Infinity;
  let k = Math.floor((from - slice / 2) / slice);
  for (let ms = 0; ms <= SPIN; ms += 2) {
    const now = Math.floor((from + (to - from) * f(ms / SPIN) - slice / 2) / slice);
    if (now === k) continue;
    k = now;
    // Faster than this it is one long rattle anyway.
    if (ms - last >= gap) { out.push(ms); last = ms; }
  }
  return out;
}
