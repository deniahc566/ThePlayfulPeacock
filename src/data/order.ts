import { games, type GameInfo } from './index';
import facts from './order.json';

/** What one table looks like tonight. Everything comes from this phone and stays on it. */
export interface Table {
  /** People at the table, once somebody has typed the names in. */
  n?: number;
  /** Two letters, guessed from the clock and the language. It only nudges the order and is never shown, kept or sent. */
  country?: string;
  /** Games opened tonight, the latest one last. */
  played?: string[];
  /** Day number: games that score nearly the same take turns by day. */
  day?: number;
  /** The weeks around the lunar new year, in Vietnam. */
  tet?: boolean;
}
/** easy: rules in one breath, 0-3. best: how many people it is at its best with. known: how familiar it is in a region, 0-3. tet: a new year game. */
export interface Fact { easy: number; best: [number, number]; known: Record<Region, number>; tet?: boolean }
export type Region = 'VN' | 'KR' | 'JP' | 'CN' | 'EN' | 'DE';
const F = facts as unknown as Record<string, Fact>;
const REGION = Object.fromEntries(
  Object.entries({ VN: 'VN', KR: 'KR', JP: 'JP', CN: 'CN TW HK MO SG', EN: 'US GB IE CA AU NZ', DE: 'DE AT CH' }).flatMap(([r, list]) => list.split(' ').map((c) => [c, r])),
) as Record<string, Region>;
/** Somewhere we know nothing about gets the average of the places we do. */
const known = (f: Fact, country = ''): number => {
  const r = REGION[country];
  const all = Object.values(f.known);
  return r ? f.known[r] : all.reduce((a, b) => a + b, 0) / all.length;
};
/** 0 to 1, the same every time for the same day and game. */
const turn = (slug: string, day: number): number => {
  let h = 2166136261 ^ day;
  for (const c of slug) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (((h ^ (h >>> 13)) >>> 0) % 1000) / 1000;
};
/** An easy start weighs most, then how familiar it is where they are, then whether it suits this many people. The game they just played goes to the back. */
export function score(g: GameInfo, t: Table): number {
  const f = F[g.slug];
  if (!f) return 0;
  const [lo, hi] = f.best;
  const off = !t.n ? 0 : Math.max(lo - t.n, t.n - hi, 0);
  const ago = [...(t.played ?? [])].reverse().indexOf(g.slug);
  return f.easy * 10 + known(f, t.country) * 8 + (t.n ? Math.max(0, 20 - off * 7) : 0) + turn(g.slug, t.day ?? 0) * 10 + (t.tet && f.tet ? 15 : 0) - (ago < 0 ? 0 : Math.max(0, 60 - ago * 10));
}
/** Best first, in threes of three different kinds wherever the table is big enough for that. The first three also leave out the kind they have just played. */
export function order(pool: GameInfo[], t: Table): GameInfo[] {
  const left = pool.map((g) => ({ g, s: score(g, t) })).sort((a, b) => b.s - a.s);
  const last = games.find((g) => g.slug === t.played?.at(-1))?.mood;
  const out: GameInfo[] = [];
  while (left.length) {
    const three = out.slice(out.length - (out.length % 3)).map((g) => g.mood);
    const skip = out.length < 3 && last ? [...three, last] : three;
    const i = left.findIndex(({ g }) => !skip.includes(g.mood));
    out.push(left.splice(Math.max(0, i), 1)[0]!.g);
  }
  return out;
}
