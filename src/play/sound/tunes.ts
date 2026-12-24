import type { Mood } from '../../data';
import { dice, type Rand } from './synth';

/**
 * What the band plays: one tune for each kind of game, written for this site and never the same twice. A tune is a set of
 * chords and a way of playing them; the vibraphone makes up its line as it goes, from the notes of the chord it is on.
 *
 * The beat never changes and never climbs with the game. Loud, fast music makes people drink faster, so this is neither.
 */
export type Part = 'vibes' | 'keys' | 'bass' | 'brush' | 'sweep' | 'ride' | 'rim';
export interface Note {
  part: Part;
  /** In beats from the start of the bar. */
  at: number;
  /** For the parts that have a pitch. */
  midi?: number;
  gain: number;
}
interface Tune {
  bpm: number;
  /** Beats to a bar. */
  beats: number;
  /** Off-beats fall this far into the beat: a half is straight, two thirds swings. */
  swing: number;
  /** One entry per bar; two chords in it share the bar. */
  chords: string[];
  /** How often the vibraphone has something to say, of 1. */
  talk: number;
  feel: 'swing' | 'bossa' | 'walk' | 'skip' | 'bolero';
  /** Middle of the vibraphone's range. */
  centre: number;
  /** Evens the five out: a bossa has three times the notes of a ballad. */
  level: number;
}
export const FASTEST = 84;
export const TUNES: Record<Mood, Tune> = {
  // F major, in no hurry. People are talking.
  talk: { bpm: 72, beats: 4, swing: 0.66, talk: 0.5, feel: 'swing', centre: 74, level: 1, chords: ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Am7', 'Dm7', 'Gm7 C7', 'F6', 'Bbmaj7', 'Bbm6', 'Am7', 'D7b9', 'Gm7', 'C7', 'F6 D7b9', 'Gm7 C7'] },
  // G major over a bossa pattern.
  luck: { bpm: 76, beats: 2, swing: 0.5, talk: 0.45, feel: 'bossa', centre: 74, level: 0.72, chords: ['Gmaj7', 'Gmaj7', 'Em7', 'Em7', 'Am7', 'D7', 'Gmaj7', 'E7b9', 'Am7', 'Am7', 'Cm6', 'Cm6', 'Bm7', 'E7b9', 'Am7', 'D7'] },
  // D minor, mostly bass. Somebody here is lying.
  bluff: { bpm: 66, beats: 4, swing: 0.64, talk: 0.32, feel: 'walk', centre: 70, level: 0.96, chords: ['Dm6', 'Dm6', 'Em7b5', 'A7b9', 'Dm6', 'Gm6', 'Em7b5 A7b9', 'Dm6', 'Gm7', 'C7', 'Fmaj7', 'Bbmaj7', 'Em7b5', 'A7b9', 'Dm6', 'Em7b5 A7b9'] },
  // Bb major, light on its feet and still under a resting pulse.
  quick: { bpm: 84, beats: 4, swing: 0.64, talk: 0.42, feel: 'skip', centre: 76, level: 1.08, chords: ['Bb6', 'Gm7', 'Cm7', 'F7', 'Bb6', 'Gm7', 'Cm7 F7', 'Bb6', 'Ebmaj7', 'Ebm6', 'Dm7', 'G7b9', 'Cm7', 'F7', 'Bb6 G7b9', 'Cm7 F7'] },
  // C minor, a slow bolero with the lights low.
  brave: { bpm: 62, beats: 4, swing: 0.5, talk: 0.4, feel: 'bolero', centre: 69, level: 1.1, chords: ['Cm7', 'Cm7', 'Fm7', 'Bb7', 'Ebmaj7', 'Abmaj7', 'Dm7b5', 'G7b9', 'Cm7', 'Abmaj7', 'Fm7', 'G7b9', 'Cm7', 'Fm7', 'Dm7b5 G7b9', 'Cm7'] },
};

const ROOT: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
/** Notes above the root: [what the piano plays, what the vibraphone may land on, what it may pass through]. */
const KIND: Record<string, [keys: number[], land: number[], pass: number[]]> = {
  maj7: [[4, 7, 11, 14], [4, 7, 11, 14], [2, 9]],
  6: [[4, 7, 9, 14], [4, 7, 9, 14], [2, 0]],
  m7: [[3, 7, 10, 14], [3, 7, 10, 14], [5, 0]],
  m6: [[3, 7, 9, 14], [3, 7, 9, 14], [5, 0]],
  7: [[4, 10, 14, 21], [4, 10, 14, 7], [9, 0]],
  // On its way to a minor chord.
  '7b9': [[4, 7, 10, 13], [4, 7, 10, 13], [0]],
  m7b5: [[3, 6, 10, 12], [3, 6, 10, 12], [5, 8]],
};
export interface Chord {
  root: number;
  keys: number[];
  land: number[];
  pass: number[];
}
export function chord(name: string): Chord {
  const [, r, kind] = /^([A-G]b?)(.*)$/.exec(name)!;
  const root = ROOT[r!]!;
  const [k, land, pass] = KIND[kind!]!;
  const up = (xs: number[]) => xs.map((x) => (root + x) % 12);
  return { root, keys: up(k), land: up(land), pass: up(pass) };
}
/** The note of this name nearest to `to`. */
const near = (pitch: number, to: number) => pitch + 12 * Math.round((to - pitch) / 12);

export interface Player {
  tune: Tune;
  rand: Rand;
  /** Bars played. */
  n: number;
  /** Where the piano's hand and the vibraphone's mallet were last. */
  hand: number[];
  mallet: number;
  /** Bars since the vibraphone last spoke, or minus the bars it has been speaking. */
  quiet: number;
}
export const sitDown = (mood: Mood, seed: number): Player => ({ tune: TUNES[mood], rand: dice(seed), n: 0, hand: [], mallet: TUNES[mood].centre, quiet: 1 });

/** What the vibraphone plays in a bar: beats, straight; the swing is put in afterwards. Longest silence last. */
const PHRASES: Record<number, number[][]> = {
  4: [[0, 1.5, 2], [0.5, 1, 2.5], [0, 0.5, 1, 2.5], [1, 1.5, 3], [0, 2, 2.5, 3], [1.5, 2, 3.5], [0], [2.5, 3]],
  2: [[0, 0.75], [0.25, 0.5, 1.25], [0, 0.5, 1], [0.75, 1.25], [0], [0.5, 1.5]],
};

/** The next bar. Bars and seconds are the band's business (see band.ts); this only says who plays what, and on which beat. */
export function bar(p: Player): Note[] {
  const { tune, rand } = p;
  const { beats, feel } = tune;
  const names = tune.chords[p.n % tune.chords.length]!.split(' ');
  const following = chord(tune.chords[(p.n + 1) % tune.chords.length]!.split(' ')[0]!);
  const chords = names.map(chord);
  const span = beats / names.length;
  const on = (beat: number) => chords[Math.min(chords.length - 1, Math.floor(beat / span))]!;
  const out: Note[] = [];
  /** Nobody hits a note exactly as hard as the last one. */
  const add = (part: Part, at: number, gain: number, midi?: number) => out.push({ part, at, gain: gain * (0.88 + rand() * 0.24), ...(midi === undefined ? {} : { midi }) });

  // The piano: a chord moves as little as it can from the one before.
  chords.forEach((c, i) => {
    const last = p.hand.length ? p.hand : [53, 57, 60, 64];
    const mid = last.reduce((a, b) => a + b, 0) / last.length;
    p.hand = c.keys.map((k, v) => near(k, (last[v] ?? mid) * 0.75 + 59 * 0.25)).sort((a, b) => a - b);
    const hits = feel === 'bossa' ? (p.n % 2 ? [0.25, 1] : [0, 0.75, 1.5]) : feel === 'bolero' ? [0, 1.5] : feel === 'walk' ? (i ? [0] : [1.5]) : feel === 'skip' ? [0.5, 1.5] : names.length > 1 ? [0] : [0, 2.5];
    for (const h of hits) if (h < span) for (const m of new Set(p.hand)) add('keys', i * span + h, feel === 'bossa' || feel === 'skip' ? 0.34 : 0.4, m);
  });

  // The bass
  const low = (pitch: number, to = 40) => { const m = near(pitch, to); return m < 33 ? m + 12 : m > 50 ? m - 12 : m; };
  if (feel === 'walk' || feel === 'swing') {
    for (let b = 0; b < beats; b++) {
      const c = on(b);
      if (feel === 'swing' && b % 2 && names.length === 1) continue;
      // Root on the change, then up the chord, and a step from below into the next one.
      const first = b % span === 0;
      const lead = b === beats - 1 && feel === 'walk';
      add('bass', b, first ? 0.95 : 0.75, first ? low(c.root) : lead ? low(following.root + 11) : low(c.land[b % 2 ? 0 : 1]!));
    }
  } else if (feel === 'skip') {
    chords.forEach((c, i) => { add('bass', i * span, 0.9, low(c.root)); if (span > 2) add('bass', 2, 0.75, low(c.land[1]!)); });
  } else if (feel === 'bossa') {
    const c = on(0);
    add('bass', 0, 0.95, low(c.root)); add('bass', 0.75, 0.6, low(c.land[1]!)); add('bass', 1, 0.8, low(c.land[1]!)); if (p.n % 2) add('bass', 1.75, 0.55, low(following.root));
  } else {
    chords.forEach((c, i) => { add('bass', i * span, 0.95, low(c.root)); add('bass', i * span + span * 0.375, 0.6, low(c.land[1]!)); if (span > 2) add('bass', 3, 0.7, low(c.root, 45)); });
  }

  // Brushes, cymbal and stick
  if (feel === 'swing') { for (const b of [0, 2]) add('sweep', b, 0.7); for (const b of [1, 3]) add('brush', b, 0.5); if (rand() < 0.5) add('brush', 3.5, 0.25); }
  if (feel === 'walk') { for (const b of [0, 1, 2, 3]) add('ride', b, b % 2 ? 0.75 : 0.5); for (const b of [1.5, 3.5]) add('ride', b, 0.35); }
  if (feel === 'skip') { for (const b of [0, 1, 1.5, 2, 3, 3.5]) add('brush', b, b % 2 === 1 ? 0.6 : 0.3); }
  if (feel === 'bossa') { for (let b = 0; b < 2; b += 0.25) add('brush', b, b % 0.5 ? 0.2 : 0.34); for (const b of p.n % 2 ? [0.5, 1.25] : [0, 0.75, 1.5]) add('rim', b, 0.42); }
  if (feel === 'bolero') { for (const b of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]) add('brush', b, b === 0 ? 0.5 : 0.24); for (const b of [1, 2.5]) add('rim', b, 0.3); }

  // The vibraphone speaks for a bar or two and then listens for longer.
  const speaks = p.n > 0 && (p.quiet < 0 ? rand() < 0.45 && p.quiet > -2 : p.quiet >= 1 && rand() < tune.talk * (0.7 + 0.3 * p.quiet));
  if (speaks) {
    const all = PHRASES[beats]!;
    const phrase = all[Math.floor(rand() * all.length)]!;
    phrase.forEach((b, i) => {
      const c = on(b);
      // Land on the chord wherever the ear rests: on the beat, and at the end. In between, passing notes are fine.
      const rests = i === phrase.length - 1 || b % 1 === 0;
      const pool = [...c.land, ...(rests ? [] : c.pass)].map((x) => near(x, p.mallet)).flatMap((x) => [x - 12, x, x + 12]);
      const home = (tune.centre - p.mallet) * 0.35;
      const want = p.mallet + home + (rand() * 2 - 1) * 5;
      const pick = pool.filter((x) => x !== p.mallet && x >= tune.centre - 10 && x <= tune.centre + 10).sort((a, z) => Math.abs(a - want) - Math.abs(z - want))[0]!;
      p.mallet = pick;
      add('vibes', b, i === phrase.length - 1 ? 0.62 : 0.52, pick);
    });
    p.quiet = Math.min(p.quiet, 0) - 1;
  } else p.quiet = Math.max(p.quiet, 0) + 1;

  p.n += 1;
  const swung = (b: number) => (b % 1 === 0.5 ? Math.floor(b) + tune.swing : b);
  return out.map((n) => ({ ...n, at: swung(n.at) }));
}
export const barSeconds = (t: Tune) => (t.beats * 60) / t.bpm;
