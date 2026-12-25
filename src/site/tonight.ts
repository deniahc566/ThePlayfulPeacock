import type { Table } from '../data/order';
import { guessCountry } from '../door/age';
import { present } from '../engine/house';
import { loadPlayed, loadPlayers } from '../play/store';

const DAY = 86_400_000;
/** Games change places by day. A night that runs past midnight is still the same night, until six in the morning. */
export const dayOf = (now: Date): number => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY - 0.25);

/** From the middle of the last lunar month to the middle of the first: the weeks people play Tết games in. */
export function nearTet(now: Date): boolean {
  try {
    const part = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(now).map((p) => [p.type, parseInt(p.value, 10)]));
    return (part.month === 12 && part.day! >= 15) || (part.month === 1 && part.day! <= 15);
  } catch {
    return false;
  }
}

/** Read off this phone each time and never written down or sent anywhere. */
export function tonight(now = new Date()): Table {
  const country = guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages);
  return { n: present(loadPlayers() ?? []).length || undefined, country, played: loadPlayed(now.getTime()), day: dayOf(now), tet: country === 'VN' && nearTet(now) };
}
