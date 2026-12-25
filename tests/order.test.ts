import { describe, expect, it } from 'vitest';
import { games } from '../src/data';
import { behind } from '../src/data/mood';
import { order, type Table } from '../src/data/order';
import facts from '../src/data/order.json';
import { orderSchema } from '../src/data/schema';
import { dayOf, nearTet } from '../src/site/tonight';

const COUNTRIES = ['VN', 'KR', 'JP', 'CN', 'US', 'DE', 'BR', ''];
const sizes = Array.from({ length: 11 }, (_, i) => i + 2);
const deal = (t: Table) => order(behind('easy', t.n), t);
/** Every size of table, everywhere, for four weeks. */
const tables = COUNTRIES.flatMap((country) => sizes.flatMap((n) => Array.from({ length: 28 }, (_, i): Table => ({ n, country, day: 20_800 + i, tet: country === 'VN' && i > 20 }))));

describe('the order games are offered in', () => {
  it('knows every easy game the phone runs, and nothing else', () => {
    orderSchema.parse(facts);
    expect(Object.keys(facts).sort()).toEqual(games.filter((g) => g.spice <= 3).map((g) => g.slug).sort());
  });
  it('drops nobody and invents nothing: a wrong guess about the country hides no game', () => {
    for (const t of tables) expect(deal(t).map((g) => g.slug).sort()).toEqual(behind('easy', t.n).map((g) => g.slug).sort());
  });
  it('never offers a game that doesn’t seat the table', () => {
    for (const t of tables) expect(deal(t).every((g) => t.n! >= g.minPlayers && t.n! <= g.maxPlayers)).toBe(true);
  });
  it('shows three different kinds at first, as soon as there are three people', () => {
    for (const t of tables) if (t.n! > 2) expect(new Set(deal(t).slice(0, 3).map((g) => g.mood)).size, JSON.stringify(t)).toBe(3);
  });
  it('lets nearly every game into the first three sooner or later', () => {
    const seen = new Set(tables.flatMap((t) => deal(t).slice(0, 3).map((g) => g.slug)));
    expect(seen.size).toBeGreaterThanOrEqual(games.filter((g) => g.spice <= 3).length - 6);
  });
  it('is different in Vietnam and in Korea, and the same twice on one day', () => {
    const at = (country: string) => deal({ n: 5, country, day: 20_812 }).slice(0, 3).map((g) => g.slug).join();
    expect(at('VN')).not.toBe(at('KR'));
    expect(at('VN')).toBe(at('VN'));
  });
  it('puts what they have just played further back, and offers another kind first', () => {
    for (const t of tables.slice(0, 400)) {
      const first = deal(t)[0]!;
      const next = deal({ ...t, played: [first.slug] });
      expect(next.slice(0, 3).map((g) => g.slug)).not.toContain(first.slug);
      if (t.n! > 2) expect(next[0]!.mood).not.toBe(first.mood);
    }
  });
  it('brings the new year games forward when it is time for them', () => {
    // Where they stand in the pile, added up over four weeks.
    const depth = (tet: boolean) => Array.from({ length: 28 }, (_, day) => deal({ n: 5, country: 'VN', day, tet })).flatMap((list) => list.flatMap((g, i) => ((facts as Record<string, { tet?: boolean }>)[g.slug]!.tet ? i : []))).reduce((x, y) => x + y, 0);
    expect(depth(true)).toBeLessThan(depth(false));
  });
});

describe('what the phone knows about tonight', () => {
  it('finds the weeks around Tết by the lunar calendar', () => {
    for (const d of ['2027-01-25', '2027-02-06', '2027-02-18', '2028-01-26']) expect(nearTet(new Date(`${d}T12:00:00Z`)), d).toBe(true);
    for (const d of ['2026-12-25', '2027-01-10', '2027-03-01', '2027-08-15']) expect(nearTet(new Date(`${d}T12:00:00Z`)), d).toBe(false);
  });
  it('one night is one day, also after midnight', () => {
    expect(dayOf(new Date(2026, 11, 25, 21))).toBe(dayOf(new Date(2026, 11, 26, 2)));
    expect(dayOf(new Date(2026, 11, 25, 21))).toBe(dayOf(new Date(2026, 11, 26, 21)) - 1);
  });
});
