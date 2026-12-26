import { everything, onPhone, type GameInfo, type Kit, type Mood, type Room } from '../data';
import { MOODS, WAYS, wayOf, type Way } from '../data/mood';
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
  mood?: Mood;
  /** An easy night or the bold games. Goes together with any mood. */
  way?: Way;
}
export const NONE: Filters = { q: '', kit: [], lv: [], light: false };

export const KITS: Kit[] = ['phone', 'cards', 'dice', 'cups', 'hands'];
export const TIMES = [10, 20];
const ROOMS: Room[] = ['bar', 'card-room', 'back-room'];

/** The levels each way has. */
export const LEVELS: Record<Way, number[]> = { easy: [1, 2, 3], brave: [4, 5] };
/** Is there any game of this kind that way? */
export const has = (mood: Mood, way?: Way): boolean => !way || everything.some((g) => g.mood === mood && wayOf(g) === way);
/** Choose a way, and let go of a level or a kind it doesn't have. */
export const towards = (f: Filters, way?: Way): Filters => ({
  ...f, way, lv: way ? f.lv.filter((l) => LEVELS[way].includes(l)) : f.lv, mood: f.mood && has(f.mood, way) ? f.mood : undefined,
});

/** Filters live in the address, so a list can be shared or bookmarked. Anything unknown is dropped. */
export function parse(query: string): Filters {
  const p = new URLSearchParams(query);
  const list = (k: string) => (p.get(k) ?? '').split(',').filter(Boolean);
  const n = Number(p.get('n'));
  const t = Number(p.get('t'));
  const room = p.get('room') as Room;
  // Feeling brave used to be a mood, and links to it are still about.
  const way = WAYS.find((x) => x === (p.get('way') ?? p.get('mood')));
  return towards({
    q: (p.get('q') ?? '').slice(0, 60),
    n: Number.isInteger(n) && n >= 2 && n <= 20 ? n : undefined,
    kit: KITS.filter((k) => list('kit').includes(k)),
    t: TIMES.includes(t) ? t : undefined,
    lv: [1, 2, 3, 4, 5].filter((l) => list('lv').includes(String(l))),
    light: p.get('light') === '1',
    room: ROOMS.includes(room) ? room : undefined,
    mood: MOODS.find((x) => x === p.get('mood')),
  }, way);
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
  if (f.way) out.push(`way=${f.way}`);
  if (f.mood) out.push(`mood=${f.mood}`);
  return out.length ? `?${out.join('&')}` : '';
}

/** Typing "xi ngau" or "tai xiu" should find xí ngầu and tài xỉu. */
export const plain = (s: string): string => s.toLocaleLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '');

/** Other words for the same thing, north and south. They widen a search without being printed as names. */
const ALSO: [string, string][] = [['xí ngầu', 'xúc xắc hột xí ngầu'], ['bộ bài tây', 'tú lơ khơ'], ['ly', 'cốc']];
/** Asking for a game without alcohol is asking for all of them. */
const SOFT = ['khong con', 'khong ruou', 'khong uong', 'khong uong ruou', 'khong can con', 'no alcohol', 'non alcoholic', 'alcohol free', 'without alcohol', 'no drinking', 'sober'];
export const wantsSoft = (q: string): boolean => {
  const p = plain(q).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return SOFT.some((x) => x === p || (p.length > 6 && x.startsWith(p)));
};

interface Word {
  base: string;
  marks: string[];
}
/** Split into words, each with its accents set aside, so "thuỷ" and "thủy" are the same word but "sâm" is not "sam". */
const wordsOf = (s: string): Word[] =>
  s.toLocaleLowerCase().replace(/[’']/g, '').normalize('NFD').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
    .map((w) => ({ base: plain(w), marks: w.match(/[\p{M}đ]/gu) ?? [] }));
/** Typed without accents finds everything; typed with them, the accents have to be there. Always from the start of a word. */
const begins = (word: Word, typed: Word) => word.base.startsWith(typed.base) && typed.marks.every((m) => word.marks.includes(m));

const haystack = (g: GameInfo): Word[] => {
  const text = [g.name.en, g.name.vi, ...g.aka, g.hook.en, g.hook.vi, ...g.props.flatMap((p) => [p.en, p.vi])].join(' ');
  return wordsOf([text, ...ALSO.filter(([x]) => new RegExp(`(?<!\\p{L})${x}(?!\\p{L})`, 'iu').test(text)).map(([, y]) => y)].join(' '));
};

export function matches(g: GameInfo, f: Filters): boolean {
  if (f.n && (f.n < g.minPlayers || f.n > g.maxPlayers)) return false;
  if (f.kit.length && !f.kit.includes(g.kit) && !(f.kit.includes('phone') && onPhone(g))) return false;
  if (f.t && g.minutes > f.t) return false;
  if (f.lv.length && !f.lv.includes(g.spice)) return false;
  if (f.light && g.drinkLevel > 1) return false;
  if (f.room && g.room !== f.room) return false;
  if (f.way && wayOf(g) !== f.way) return false;
  if (f.mood && g.mood !== f.mood) return false;
  const typed = wordsOf(f.q);
  if (!typed.length || wantsSoft(f.q)) return true;
  const h = haystack(g);
  return typed.every((w) => h.some((x) => begins(x, w)));
}

/** Games the phone runs come first, then from easy to wild, then by name. A name match beats everything. */
export function search(all: GameInfo[], f: Filters, lang: Lang): GameInfo[] {
  const q = plain(f.q).trim();
  const named = (g: GameInfo) => (q && [g.name.en, g.name.vi, ...g.aka].some((x) => plain(x).startsWith(q)) ? 0 : 1);
  return all
    .filter((g) => matches(g, f))
    .sort((a, b) => named(a) - named(b) || Number(onPhone(b)) - Number(onPhone(a)) || a.spice - b.spice || a.name[lang].localeCompare(b.name[lang], lang));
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
  if (f.way) out.push({ key: 'way', without: { ...f, way: undefined } });
  if (f.mood) out.push({ key: 'mood', without: { ...f, mood: undefined } });
  return out;
}
