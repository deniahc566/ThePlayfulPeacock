import type { Round } from '../engine/session';
import type { Lang, Player } from '../engine/types';

export interface Settings {
  lang: Lang;
  sound: boolean;
  slow: boolean;
}

// Storage can be blocked (private mode, embedded preview). The game must still run.
const read = <T>(key: string): T | undefined => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
};
const write = (key: string, value: unknown) => {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* nothing to do */
  }
};

export const loadPlayers = () => read<Player[]>('table.v1');
export const savePlayers = (p: Player[]) => write('table.v1', p);
/** Seats hold for the night. After eight hours the coat check asks again who is driving. */
export const takeSeats = () => write('seated.v1', Date.now());
export const seatedTonight = () => Date.now() - (read<number>('seated.v1') ?? 0) < 8 * 60 * 60 * 1000;

export const loadSettings = () => read<Settings>('settings.v1');
export const saveSettings = (s: Settings) => write('settings.v1', s);

/** Only levels 1-3 are kept for resuming. Back Room games leave nothing behind. */
export const loadRound = () => read<Round>('round.v1');
export const saveRound = (r: Round | undefined) => write('round.v1', r);
