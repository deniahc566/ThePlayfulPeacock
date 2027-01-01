import type { Round, Seen } from '../engine/session';
import type { Lang, LimitTag, OptIn, Payment, Player } from '../engine/types';

export interface Settings {
  lang: Lang;
  /** Three switches, all off until somebody asks. */
  sound: boolean;
  music: boolean;
  buzz: boolean;
  slow: boolean;
  /** What somebody picked with the switches. The speaker brings this back, or both when nobody picked. */
  likes?: { sound: boolean; music: boolean };
}

// Storage can be blocked (private mode, embedded preview). The game must still run.
const read = <T>(key: string, from: () => Storage = () => localStorage): T | undefined => {
  try {
    const raw = from().getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
};
const write = (key: string, value: unknown, to: () => Storage = () => localStorage) => {
  try {
    if (value === undefined) to().removeItem(key);
    else to().setItem(key, JSON.stringify(value));
  } catch {
    /* nothing to do */
  }
};

export const loadPlayers = () => read<Player[]>('table.v1');
export const savePlayers = (p: Player[]) => write('table.v1', p);
/** Seats hold for the night. After eight hours the coat check asks again who is driving. */
export const takeSeats = () => write('seated.v1', Date.now());
const NIGHT = 8 * 60 * 60 * 1000;
export const seatedTonight = () => Date.now() - (read<number>('seated.v1') ?? 0) < NIGHT;

/**
 * Who took a sip, when, and what was in it, across every game of the night. The hourly cap, the water
 * round and the last call read it. It never says which game it was, and nothing on screen adds it up.
 */
export interface Night {
  ledger: Payment[];
  waterAt: number;
}
export function loadNight(now = Date.now()): Night {
  const n = read<Night>('night.v1');
  const ledger = (n?.ledger ?? []).filter((x) => now - x.at < NIGHT);
  return { ledger, waterAt: n && now - n.waterAt < NIGHT ? n.waterAt : now };
}
export const saveNight = (n: Night) => write('night.v1', n);

/** Which games at levels 1-3 were opened tonight, so that the home page can offer other ones. A Back Room game never gets here. */
export const loadPlayed = (now = Date.now()): string[] => {
  const p = read<{ at: number; games: string[] }>('played.v1');
  return p && now - p.at < NIGHT ? p.games : [];
};
export const savePlayed = (slug: string, now = Date.now()) => write('played.v1', { at: now, games: [...loadPlayed(now).filter((x) => x !== slug), slug].slice(-10) });

export const loadSettings = () => read<Settings>('settings.v1');
export const saveSettings = (s: Settings) => write('settings.v1', s);

/**
 * The Back Room asks once an evening, not once a game. Kept until the tab closes: how far each person agreed to go,
 * what each person said yes to, and what the whole table leaves out, never whose wish that was.
 */
export interface Door {
  agreed: Record<string, number>;
  limits: LimitTag[];
  apart: [string, string][];
  ok: Partial<Record<OptIn, string[]>>;
}
export const noDoor: Door = { agreed: {}, limits: [], apart: [], ok: {} };
export const loadDoor = (): Door => ({ ...noDoor, ...read<Door>('room.v1', () => sessionStorage) });
export const saveDoor = (d: Door) => write('room.v1', d, () => sessionStorage);
/** Whether the slot before the Back Room has slid open since this tab was opened. It does that once. */
export const slotOpened = () => read<boolean>('slot.v1', () => sessionStorage) === true;
export const openSlot = () => write('slot.v1', true, () => sessionStorage);

/**
 * Cards that have come up, game by game, so that playing again brings other ones. Only the cards' numbers, never
 * who got them or what anybody said. What came up in the Back Room is forgotten when the tab closes.
 */
const shelf = (bold: boolean) => (bold ? () => sessionStorage : () => localStorage);
export const loadSeen = (game: string, bold: boolean): Seen => {
  const kept = read<Record<string, Seen>>('seen.v1', shelf(bold))?.[game] ?? {};
  return Object.fromEntries(Object.entries(kept).filter(([, ids]) => Array.isArray(ids)));
};
export const saveSeen = (game: string, bold: boolean, seen: Seen) => {
  if (Object.keys(seen).length) write('seen.v1', { ...read<Record<string, Seen>>('seen.v1', shelf(bold)), [game]: seen }, shelf(bold));
};

/** Only levels 1-3 are kept for resuming. A Back Room game is never kept. */
export const loadRound = () => read<Round>('round.v1');
export const saveRound = (r: Round | undefined) => write('round.v1', r);
