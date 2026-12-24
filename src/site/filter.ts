import type { GameInfo, Kit, Room } from '../data';
import type { Lang } from '../engine/types';

export interface Filters {
  q: string;
  /** People at the table. */
  n?: number;
  kit: Kit[];
  /** Longest round, in minutes. */
  t?: number;
  lv: number[];
  /** At most a few sips a game. */
  light: boolean;
  room?: Room;
}
export const NONE: Filters = { q: '', kit: [], lv: [], light: false };

export const KITS: Kit[] = ['phone', 'cards', 'dice', 'cups', 'hands'];
export const TIMES = [10, 20];
const ROOMS: Room[] = ['bar', 'card-room', 'back-room'];

/** Filters live in the address, so a list can be shared or bookmarked. Anything unknown is dropped. */
export function parse(query: string): Filters {
  const p = new URLSearchParams(query);
  const list = (k: string) => (p.get(k) ?? '').split(',').filter(Boolean);
  const n = Number(p.get('n'));
  const t = Number(p.get('t'));
  const room = p.get('room') as Room;
  return {
    q: (p.get('q') ?? '').slice(0, 60),
    n: Number.isInteger(n) && n >= 2 && n <= 20 ? n : undefined,
    kit: KITS.filter((k) => list('kit').includes(k)),
    t: TIMES.includes(t) ? t : undefined,
    lv: [1, 2, 3, 4, 5].filter((l) => list('lv').includes(String(l))),
    light: p.get('light') === '1',
    room: ROOMS.includes(room) ? room : undefined,
  };
}

export function serialize(f: Filters): string {
  const out: string[] = [];
  if (f.q.trim()) out.push(`q=${encodeURIComponent(f.q.trim())}`);
  if (f.n) out.push(`n=${f.n}`);
  if (f.kit.length) out.push(`kit=${f.kit.join(',')}`);
  if (f.t) out.push(`t=${f.t}`);
  if (f.lv.length) out.push(`lv=${f.lv.join(',')}`);
  if (f.light) out.push('light=1');
  if (f.room) out.push(`room=${f.room}`);
  return out.length ? `?${out.join('&')}` : '';
}

/** Typing "xi ngau" or "tai xiu" should find xí ngầu and tài xỉu. */
export const plain = (s: string): string => s.toLocaleLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '');

const haystack = (g: GameInfo): string => plain([g.name.en, g.name.vi, ...g.aka, g.hook.en, g.hook.vi, ...g.props.flatMap((p) => [p.en, p.vi])].join(' '));

export function matches(g: GameInfo, f: Filters): boolean {
  if (f.n && (f.n < g.minPlayers || f.n > g.maxPlayers)) return false;
  if (f.kit.length && !f.kit.includes(g.kit)) return false;
  if (f.t && g.minutes > f.t) return false;
  if (f.lv.length && !f.lv.includes(g.spice)) return false;
  if (f.light && g.drinkLevel > 1) return false;
  if (f.room && g.room !== f.room) return false;
  const words = plain(f.q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const h = haystack(g);
  return words.every((w) => h.includes(w));
}

/** Games the phone runs come first, then from easy to wild, then by name. A name match beats everything. */
export function search(all: GameInfo[], f: Filters, lang: Lang): GameInfo[] {
  const q = plain(f.q).trim();
  const named = (g: GameInfo) => (q && [g.name.en, g.name.vi, ...g.aka].some((x) => plain(x).startsWith(q)) ? 0 : 1);
  return all
    .filter((g) => matches(g, f))
    .sort((a, b) => named(a) - named(b) || Number(b.kit === 'phone') - Number(a.kit === 'phone') || a.spice - b.spice || a.name[lang].localeCompare(b.name[lang], lang));
}

/** Each filter in use, with the list you'd get by dropping it. */
export function parts(f: Filters): { key: keyof Filters; without: Filters }[] {
  const out: { key: keyof Filters; without: Filters }[] = [];
  if (f.q.trim()) out.push({ key: 'q', without: { ...f, q: '' } });
  if (f.n) out.push({ key: 'n', without: { ...f, n: undefined } });
  if (f.kit.length) out.push({ key: 'kit', without: { ...f, kit: [] } });
  if (f.t) out.push({ key: 't', without: { ...f, t: undefined } });
  if (f.lv.length) out.push({ key: 'lv', without: { ...f, lv: [] } });
  if (f.light) out.push({ key: 'light', without: { ...f, light: false } });
  if (f.room) out.push({ key: 'room', without: { ...f, room: undefined } });
  return out;
}
