import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { games, type Mood } from '../src/data';
import { play, start, waterServed, type Move, type Round } from '../src/engine/session';
import type { Ctx, GameId } from '../src/engine/types';
import { COIN, LAMP, LAND, SPIN, WHEEL, bezier, passes } from '../src/play/motion';
import { FELT, SOUNDS, cues, throws } from '../src/play/sound/cues';
import { FASTEST, TUNES, bar, barSeconds, chord, sitDown } from '../src/play/sound/tunes';
import { MOVES, dress, four, legal } from './night';

const ids = Object.keys(MOVES) as GameId[];
/** Every step of a few random nights of a game: the round before, the move, the round after. */
function* steps(id: GameId, runs = 6, long = 160): Generator<[Round, Move, Round, Ctx]> {
  for (let run = 0; run < runs; run++) {
    let x = run * 7919 + 1;
    const rnd = (n: number) => (x = (x * 48271) % 2147483647) % n;
    let r = start(id, four, run, 0);
    for (let i = 0; i < long; i++) {
      const now = i * 9000;
      if (r.water) r = waterServed(r, now);
      const t = MOVES[id][rnd(MOVES[id].length)]!;
      if (!legal(r, t)) continue;
      const m = dress(r, t, four, rnd);
      const next = play(r, m, four, now);
      if (next !== r) yield [r, m, next, four];
      r = 'phase' in next.game && next.game.phase === 'end' ? start(id, four, i, now, next.ledger) : next;
    }
  }
}
const phase = (g: object) => ('phase' in g ? g.phase : undefined);

describe('sounds', () => {
  const files = readdirSync(new URL('../src/assets/sounds', import.meta.url)).filter((f) => f.endsWith('.mp3'));
  it('each has a recording, each recording has a name, and together they are small', () => {
    expect([...new Set(files.map((f) => f.replace(/-\d+\.mp3$/, '')))].sort()).toEqual([...SOUNDS].sort());
    expect(files.reduce((n, f) => n + statSync(new URL(`../src/assets/sounds/${f}`, import.meta.url)).size, 0)).toBeLessThan(260_000);
  });
  it('say in the credits where every one of them came from', () => {
    const credits = readFileSync(new URL('../src/assets/sounds/CREDITS.md', import.meta.url), 'utf8');
    for (const s of SOUNDS) expect(credits, s).toMatch(new RegExp(`\`${s}\``));
  });

  it.each(ids)('%s: every move is heard, except the one that would give somebody away', (id) => {
    for (const [was, m, now] of steps(id)) {
      const heard = cues(m, was, now);
      if (m.type === 'point' && phase(was.game) === 'night') expect(heard).toEqual([]);
      else expect(heard.length, m.type).toBeGreaterThan(0);
      for (const c of heard) {
        expect(SOUNDS).toContain(c.sound);
        expect(c.at).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it.each(ids)('%s: drinking sounds exactly like passing', (id) => {
    for (const [was, m, , ctx] of steps(id)) {
      if (!legal(was, 'skip')) continue;
      const skip = play(was, { type: 'skip' } as Move, ctx, 0);
      for (const type of ['settle', 'sip', 'done', 'answer', 'take'] as const) {
        if (!legal(was, type) || !MOVES[id].includes(type)) continue;
        const drunk = play(was, { ...m, type } as Move, ctx, 0);
        // Only where both leave the same sheet behind them.
        if (drunk === was || skip === was || phase(drunk.game) !== phase(skip.game) || drunk.water !== skip.water) continue;
        expect(cues({ ...m, type } as Move, was, drunk), `${phase(was.game)} ${type}`).toEqual(cues({ type: 'skip' } as Move, was, skip));
      }
    }
  });

  it('what somebody holds in private is not heard across the table', () => {
    // Whatever card comes, whatever is claimed, whoever is voted for: one sound each.
    for (const [id, type] of [['xi-dach', 'hit'], ['mia', 'say'], ['liars-dice', 'bid'], ['secret-ballot', 'ballot'], ['paranoia', 'name'], ['the-informant', 'seen'], ['pyramid', 'seen'], ['werewolf', 'seen']] as [GameId, string][]) {
      const heard = new Set<string>();
      for (const [was, m, now] of steps(id, 12)) if (m.type === type && phase(was.game) === phase(now.game) && !now.water) heard.add(JSON.stringify(cues(m, was, now)));
      expect(heard.size, `${id} ${type}`).toBeLessThanOrEqual(1);
    }
  });

  it('the answer is never heard before the thing has landed', () => {
    for (const id of ids) for (const [was, m, now] of steps(id, 3)) {
      const thing = throws(m, now);
      if (!thing || now.water) continue;
      const lands = thing in LAND ? LAND[thing as keyof typeof LAND] : SPIN;
      for (const c of cues(m, was, now)) if (['stamp', 'right', 'wrong', 'bell'].includes(c.sound)) expect(c.at, `${id} ${m.type}`).toBeGreaterThanOrEqual(Math.min(lands, LAND.card));
    }
  });

  it('with less motion there is nothing to wait for', () => {
    for (const id of ids) for (const [was, m, now] of steps(id, 3)) if (throws(m, now) && !now.water) for (const c of cues(m, was, now, true)) expect(c.at).toBeLessThanOrEqual(90);
  });

  it('nothing about drinking is felt in the hand', () => {
    expect(Object.keys(FELT)).not.toContain('page');
    for (const v of Object.values(FELT)) expect([v].flat().reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(260);
  });
});

describe('the wheel', () => {
  it('clicks as each edge goes by, slower and slower, and is quiet once it stands', () => {
    const at = passes(0, 5 * 360 + 90, 8);
    expect(at.at(-1)!).toBeLessThanOrEqual(SPIN);
    const gaps = at.slice(1).map((x, i) => x - at[i]!);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(34);
    expect(gaps.at(-1)!).toBeGreaterThan(gaps[0]! * 4);
    // The very last click is where the curve really carries an edge past the pointer.
    const f = bezier(...WHEEL);
    const angle = (ms: number) => (5 * 360 + 90) * f(ms / SPIN);
    expect(Math.floor((angle(at.at(-1)! + 2) - 22.5) / 45)).toBeGreaterThan(Math.floor((angle(at.at(-1)! - 4) - 22.5) / 45));
  });
  it('the coin is down before its word is printed', () => expect(COIN.land).toBeLessThan(LAND.coin));
  it('no light flashes three times in a second', () => {
    const starts = LAMP.map(([from]) => from);
    expect(starts.filter((x) => x < 1000).length).toBeLessThan(3);
  });
});

describe('the band', () => {
  const moods = Object.keys(TUNES) as Mood[];
  it('has a tune for every kind of game', () => {
    for (const g of games) expect(moods).toContain(g.mood);
  });
  it.each(moods)('%s: stays slow, keeps its beat and plays in reach of a phone speaker', (mood) => {
    const tune = TUNES[mood];
    expect(tune.bpm).toBeLessThanOrEqual(FASTEST);
    for (const names of tune.chords) for (const n of names.split(' ')) expect(chord(n).keys.length).toBeGreaterThan(2);
    for (let seed = 1; seed <= 8; seed++) {
      const p = sitDown(mood, seed);
      let spoke = 0;
      for (let i = 0; i < 120; i++) {
        const notes = bar(p);
        for (const n of notes) {
          expect(n.at).toBeGreaterThanOrEqual(0);
          expect(n.at).toBeLessThan(tune.beats);
          expect(n.gain).toBeGreaterThan(0);
          expect(n.gain).toBeLessThanOrEqual(1.1);
          if (n.part === 'bass') { expect(n.midi!).toBeGreaterThanOrEqual(33); expect(n.midi!).toBeLessThanOrEqual(52); }
          if (n.part === 'keys') { expect(n.midi!).toBeGreaterThanOrEqual(45); expect(n.midi!).toBeLessThanOrEqual(76); }
          if (n.part === 'vibes') { expect(Math.abs(n.midi! - tune.centre)).toBeLessThanOrEqual(10); expect(Number.isInteger(n.midi)).toBe(true); }
        }
        if (notes.some((n) => n.part === 'vibes')) spoke++;
      }
      // It says something, and it leaves room for people to talk.
      expect(spoke).toBeGreaterThan(12);
      expect(spoke).toBeLessThan(80);
    }
    expect(barSeconds(tune)).toBeGreaterThan(1.5);
  });
  it('never plays the same evening twice', () => {
    const evening = (seed: number) => { const p = sitDown('talk', seed); return JSON.stringify(Array.from({ length: 24 }, () => bar(p))); };
    expect(evening(1)).toBe(evening(1));
    expect(evening(1)).not.toBe(evening(2));
  });
});
