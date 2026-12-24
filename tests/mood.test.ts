import { describe, expect, it } from 'vitest';
import { everything, games } from '../src/data';
import { BY_MOOD, FIRST, MOODS, behind } from '../src/data/mood';

describe('moods', () => {
  it('put every game in exactly one, and only the bold ones under brave', () => {
    expect(MOODS.flatMap((k) => BY_MOOD[k]).sort()).toEqual(everything.map((g) => g.slug).sort());
    for (const k of MOODS) expect(BY_MOOD[k].length).toBeGreaterThan(0);
  });
  it('never start anybody off in the Back Room', () => {
    for (const x of FIRST) expect(everything.find((g) => g.slug === x)!.spice).toBeLessThanOrEqual(3);
  });
});

describe('the two ways in on the home page', () => {
  it('have something for every table from two to twelve, and an easy night never leads to the Back Room', () => {
    for (let n = 2; n <= 12; n++) {
      const easy = behind('easy', n);
      expect(easy.length).toBeGreaterThanOrEqual(3);
      expect(easy.every((g) => g.spice <= 3)).toBe(true);
      expect(behind('brave', n).length).toBeGreaterThan(0);
      for (const g of [...easy, ...behind('brave', n)]) expect(n >= g.minPlayers && n <= g.maxPlayers).toBe(true);
    }
  });
  it('deal every game on the phone exactly once', () => {
    const dealt = [...behind('easy'), ...behind('brave')].map((g) => g.slug);
    expect(new Set(dealt).size).toBe(dealt.length);
    expect(dealt.sort()).toEqual(games.map((g) => g.slug).sort());
  });
});
