import { describe, expect, it } from 'vitest';
import { games } from '../src/data';
import { newSeed } from '../src/engine/rng';
import { play, start, type Move } from '../src/engine/session';
import type { Ctx, GameId, Player } from '../src/engine/types';
import { clicks, cuesFor } from '../src/play/cues';

const players: Player[] = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, role: 'drinks' }));
const ctx: Ctx = { players, limits: [] };
const spin = { ms: 3200, still: false };
const ids = games.map((g) => g.slug as GameId).filter((id) => { try { start(id, ctx, 1, 0); return true; } catch { return false; } });

describe('sounds', () => {
  it('never makes a sip sound different from a skip', () => {
    // Whatever screen a game is on, its two ways out of it sound alike, unless they lead to different screens.
    const tries: Move[] = [{ type: 'flip' }, { type: 'draw' }, { type: 'roll' }, { type: 'lift' }, { type: 'reveal' }, { type: 'spin' }, { type: 'doubt' }, { type: 'call-bluff' }, { type: 'next-card' }] as Move[];
    let seen = 0;
    for (const id of ids) for (const open of [undefined, ...tries]) {
      let r = start(id, ctx, 7, 0);
      // A game answers a move it doesn't know with nothing at all.
      if (open) try { r = play(r, open, ctx, 0); } catch { continue; }
      const a = play(r, { type: 'settle' }, ctx, 0);
      const b = play(r, { type: 'skip' }, ctx, 0);
      const phase = (g: object) => ('phase' in g ? g.phase : undefined);
      if (a === r || b === r || phase(a.game) !== phase(b.game)) continue;
      seen++;
      expect(cuesFor(r.game, { type: 'settle' }, a.game, spin), id).toEqual(cuesFor(r.game, { type: 'skip' }, b.game, spin));
    }
    expect(seen).toBeGreaterThan(20);
    const truth = start('truth-or-drink', ctx, 7, 0);
    const heard = (['answer', 'sip', 'skip'] as const).map((type) => cuesFor(truth.game, { type }, play(truth, { type }, ctx, 0).game, spin));
    expect(heard[0]).toEqual(heard[1]);
    expect(heard[1]).toEqual(heard[2]);
  });

  it('keeps a hidden card hidden: every hit in xi dach sounds the same', () => {
    const heard = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const r = start('xi-dach', ctx, newSeed(), 0);
      const next = play(r, { type: 'hit' }, ctx, 0);
      if (next !== r) heard.add(JSON.stringify(cuesFor(r.game, { type: 'hit' }, next.game, spin)));
    }
    expect(heard.size).toBe(1);
  });

  it('clicks once for every segment that passes the arrow, and slows down with the wheel', () => {
    const at = clicks(0, 1080 + 100, 3200);
    expect(at).toHaveLength(Math.floor((1180 + 22.5) / 45));
    expect(at.at(-1)!).toBeLessThanOrEqual(3200);
    const gaps = at.slice(1).map((x, i) => x - at[i]!);
    expect(gaps.every((g) => g > 0)).toBe(true);
    expect(gaps.at(-1)!).toBeGreaterThan(gaps[0]! * 5);
  });

  it('skips the spin when the phone asks for less motion', () => {
    const r = start('wheel-of-vice', ctx, 3, 0);
    const cues = cuesFor(r.game, { type: 'spin' }, play(r, { type: 'spin' }, ctx, 0).game, { ms: 3200, still: true });
    expect(cues).toHaveLength(1);
    expect(cues[0]!.at).toBe(0);
  });
});
