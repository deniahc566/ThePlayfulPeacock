/**
 * What the door remembers: that this phone was let in, and nothing else. Never the date, the age or the country.
 * A refusal lasts until the tab is closed, so changing the year on the spot doesn't work.
 */
const KEY = 'door.v1';
export type Door = 'ask' | 'open' | 'refused';

const get = (s: () => Storage): string | null => {
  try {
    return s().getItem(KEY);
  } catch {
    return null;
  }
};
export function door(): Door {
  if (get(() => localStorage) === 'open') return 'open';
  return get(() => sessionStorage) === 'refused' ? 'refused' : 'ask';
}
export function remember(result: 'open' | 'refused') {
  try {
    if (result === 'open') localStorage.setItem(KEY, 'open');
    else sessionStorage.setItem(KEY, 'refused');
  } catch {
    /* storage is blocked: the door will simply ask again */
  }
}
