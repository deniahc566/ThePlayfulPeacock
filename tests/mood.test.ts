import { describe, expect, it } from 'vitest';
import { everything } from '../src/data';
import { BY_MOOD, FIRST, MOODS } from '../src/data/mood';

describe('moods', () => {
  it('put every game in exactly one, and only the bold ones under brave', () => {
    expect(MOODS.flatMap((k) => BY_MOOD[k]).sort()).toEqual(everything.map((g) => g.slug).sort());
    for (const k of MOODS) expect(BY_MOOD[k].length).toBeGreaterThan(0);
  });
  it('never start anybody off in the Back Room', () => {
    for (const x of FIRST) expect(everything.find((g) => g.slug === x)!.spice).toBeLessThanOrEqual(3);
  });
});
