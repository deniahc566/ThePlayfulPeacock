import { describe, expect, it } from 'vitest';
import { everything } from '../src/data';
import { NONE, matches, parse, parts, plain, search, serialize } from '../src/site/filter';
import { dealable } from '../src/site/Home';

describe('catalogue filters', () => {
  it('go into the address and come back the same', () => {
    const f = { ...NONE, q: 'xí ngầu', n: 6, kit: ['cards', 'hands'] as const, t: 20, lv: [1, 3], light: true, room: 'bar' as const };
    expect(parse(serialize({ ...f, kit: [...f.kit] }))).toEqual({ ...f, kit: [...f.kit] });
    expect(serialize(NONE)).toBe('');
  });
  it('ignore nonsense in the address', () => {
    expect(parse('?n=abc&kit=guns,cards&t=7&lv=9,2&room=attic')).toEqual({ ...NONE, n: undefined, kit: ['cards'], t: undefined, lv: [2], room: undefined });
    expect(parse('?n=-4').n).toBeUndefined();
  });
  it('find Vietnamese typed without marks, and English typed with them', () => {
    expect(plain('Đỏ hay đen')).toBe('do hay den');
    const slugs = (q: string) => search(everything, { ...NONE, q }, 'vi').map((g) => g.slug);
    expect(slugs('do hay den')[0]).toBe('red-or-black');
    expect(slugs('ring of fire')).toEqual(['kings-cup']);
    expect(slugs('ma soi')[0]).toBe('werewolf');
    expect(slugs('liars')[0]).toBe('liars-dice');
    expect(slugs('xúc xắc').sort()).toEqual(slugs('xí ngầu').sort());
    expect(slugs('xuc xac').length).toBeGreaterThan(2);
    expect(slugs('thật hay thách')).toContain('spin-the-bottle');
    expect(slugs('thuỷ thủ')).toEqual(['ship-captain-crew']);
  });
  it('match from the start of a word, and keep the accents that were typed', () => {
    const slugs = (q: string) => search(everything, { ...NONE, q }, 'vi').map((g) => g.slug);
    expect(slugs('sâm')).toEqual([]);
    expect(slugs('acket')).toEqual([]);
  });
  it('answer "no alcohol" with every game', () => {
    for (const q of ['không cồn', 'khong con', 'no alcohol', 'non-alcoholic']) expect(search(everything, { ...NONE, q }, 'vi')).toHaveLength(everything.length);
  });
  it('only return games that fit', () => {
    for (let n = 2; n <= 20; n++)
      for (const g of search(everything, { ...NONE, n }, 'en')) {
        expect(g.minPlayers).toBeLessThanOrEqual(n);
        expect(g.maxPlayers).toBeGreaterThanOrEqual(n);
      }
    expect(everything.filter((g) => matches(g, { ...NONE, light: true })).every((g) => g.drinkLevel <= 1)).toBe(true);
  });
  it('dropping a filter never shows fewer games', () => {
    const f = parse('?n=4&kit=cards,phone&t=20&lv=1,2');
    const now = search(everything, f, 'en').length;
    for (const p of parts(f)) expect(search(everything, p.without, 'en').length).toBeGreaterThanOrEqual(now);
  });
});

describe('deal us a game', () => {
  it('has something for every table from two to twelve, and never the Back Room', () => {
    for (let n = 2; n <= 12; n++) {
      const list = dealable(n);
      expect(list.length).toBeGreaterThanOrEqual(3);
      expect(list.every((g) => g.spice <= 3)).toBe(true);
      for (const g of list) expect(dealable(n, g.slug)).not.toContain(g);
    }
  });
});
