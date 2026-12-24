import type { Player } from '../engine/types';

const key = (s: string) => s.trim().toLocaleLowerCase();
export const sameName = (a: string, b: string) => !!key(a) && key(a) === key(b);

/** Every seat gets a name of its own: blanks become guests, and a second An becomes An 2. */
export function tidy(players: Player[], guest: string): Player[] {
  const taken = new Set<string>();
  return players.map((p, i) => {
    const base = p.name.trim() || `${guest} ${i + 1}`;
    let name = base;
    for (let n = 2; taken.has(key(name)); n++) name = `${base} ${n}`;
    taken.add(key(name));
    return { ...p, name };
  });
}

/**
 * A long name on a small button. The last word stays whole, because in Vietnamese that is what people are called:
 * Nguyễn Hoàng Bảo Quyên becomes N. H. Bảo Quyên, then B. Quyên.
 */
export function brief(name: string, max: number): string {
  const words = name.trim().split(/\s+/);
  const size = (s: string) => [...s].length;
  if (size(name) <= max || words.length < 2) return name;
  const letter = (w: string) => `${[...w][0]}.`;
  // "Khách 12" and "An Nhiên 2" keep the number with the name before it.
  const keep = /^\d+$/.test(words[words.length - 1]!) ? 2 : 1;
  for (let i = 1; i <= words.length - keep; i++) {
    const s = [...words.slice(0, i).map(letter), ...words.slice(i)].join(' ');
    if (size(s) <= max) return s;
  }
  const short = [...words.slice(0, -keep).map(letter), ...words.slice(-keep)];
  while (short.length > keep && size(short.join(' ')) > max) short.shift();
  return short.join(' ');
}

/** The same, for a table: when two people would shorten to the same thing, theirs keep more of the name, or get a seat number. */
export function briefAt(name: string, table: string[], max: number): string {
  const same = (cut: (n: string) => string) => table.some((n) => n !== name && cut(n) === cut(name));
  const usual = (n: string) => brief(n, max);
  if (!same(usual)) return usual(name);
  const ends = (n: string) => {
    const words = n.trim().split(/\s+/);
    return words.length > 2 ? `${words[0]} ${words.slice(/^\d+$/.test(words[words.length - 1]!) ? -2 : -1).join(' ')}` : n;
  };
  if (ends(name).length <= max + 1 && !same(ends)) return ends(name);
  return `${usual(name)} (${table.indexOf(name) + 1})`;
}
