import { describe, expect, it } from 'vitest';
import { everything } from '../src/data';
import { init, move, ROW } from '../src/engine/loto';
import { readDice } from '../src/engine/split';
import type { Ctx } from '../src/engine/types';

const six = [1, 2, 3, 4, 5, 6];
const rolls = six.flatMap((a) => six.flatMap((b) => six.map((c) => [a, b, c])));
const share = (ok: (r: number[]) => boolean) => rolls.filter(ok).length / rolls.length;
const odds = (slug: string, lang: 'en' | 'vi') => everything.find((g) => g.slug === slug)!.odds!.map((x) => x[lang]).join(' ');

/** The rule pages say how often things happen. Count it again, all 216 ways three dice can land. */
describe('odds on the rule pages', () => {
  it('bau cua', () => {
    expect((share((r) => r.includes(1)) * 100).toFixed(0)).toBe('42');
    expect((share((r) => r.includes(1) && r.includes(2)) * 100).toFixed(0)).toBe('14');
    for (const l of ['en', 'vi'] as const) for (const n of ['42%', '14%']) expect(odds('bau-cua', l)).toContain(n);
  });
  it('big or small', () => {
    for (const side of ['a', 'b'] as const) expect((share((r) => readDice(r) === side) * 100).toFixed(1)).toBe('48.6');
    expect(share((r) => readDice(r) === 'triple')).toBeCloseTo(1 / 36);
    expect(share((r) => [10, 11].includes(r[0]! + r[1]! + r[2]!))).toBe(1 / 4);
    expect(odds('big-or-small', 'en')).toContain('48.6%');
    expect(odds('big-or-small', 'vi')).toContain('48,6%');
  });
  it('loto: how many numbers a round takes, and how often the last place is shared', () => {
    for (const [n, calls] of [[2, 8], [4, 14], [8, 24]] as const) {
      const ctx = { players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, drink: 'alcohol' })) } as unknown as Ctx;
      let numbers = 0;
      let ties = 0;
      for (let seed = 1; seed <= 3000; seed++) {
        let s = init(ctx, seed);
        while (s.phase !== 'won') s = move(move(s, { type: 'settle' }, ctx).state, { type: 'ball' }, ctx).state;
        numbers += s.called.length;
        if (s.payers.length > 1) ties++;
      }
      expect(Math.abs(numbers / 3000 - calls)).toBeLessThan(0.6);
      if (n > 2) expect(ties / 3000).toBeGreaterThan(0.35);
      expect(ties / 3000).toBeLessThan(0.55);
    }
    expect(ROW).toBe(5);
  });
});
