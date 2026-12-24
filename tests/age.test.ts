import { describe, expect, it } from 'vitest';
import { COUNTRIES, ageOn, guessCountry, minAge, readDate, today } from '../src/door/age';
import { otherLanguage } from '../src/door/Doorman';

const on = { y: 2026, m: 12, d: 24 };
const lets = (d: number, m: number, y: number, c: string) => {
  const r = readDate(String(d), String(m), String(y), c, on);
  if ('field' in r) throw new Error(r.why);
  return ageOn(r, on) >= minAge(c);
};

describe('age at the door', () => {
  it('counts birthdays to the day', () => {
    expect(lets(24, 12, 2008, 'VN')).toBe(true);
    expect(lets(25, 12, 2008, 'VN')).toBe(false);
    expect(lets(24, 12, 2005, 'US')).toBe(true);
    expect(lets(25, 12, 2005, 'US')).toBe(false);
  });
  it('someone born on 29 February waits for 1 March', () => {
    const born = { y: 2008, m: 2, d: 29 };
    expect(ageOn(born, { y: 2026, m: 2, d: 28 })).toBe(17);
    expect(ageOn(born, { y: 2026, m: 3, d: 1 })).toBe(18);
  });
  it('uses the local law where it is stricter, and never less than 18', () => {
    expect([minAge('VN'), minAge('GB'), minAge('CA'), minAge('JP'), minAge('TH'), minAge('US'), minAge('IN')]).toEqual([18, 18, 19, 20, 20, 21, 25]);
    // Germany, Austria and Cuba allow some drinks earlier. This door doesn't.
    expect([minAge('DE'), minAge('AT'), minAge('CU')]).toEqual([18, 18, 18]);
    expect(Math.min(...COUNTRIES.map(minAge))).toBe(18);
  });
  it('every country with its own age is on the list', () => {
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length);
    for (const c of ['US', 'IN', 'AF', 'FM', 'MP', 'WS', 'TJ', 'KR']) expect(COUNTRIES).toContain(c);
  });
});

describe('dates people actually type', () => {
  const read = (d: string, m: string, y: string, c = 'VN') => readDate(d, m, y, c, on);
  it('points at the first field that needs fixing', () => {
    expect(read('', '5', '1990')).toEqual({ field: 'd', why: 'missing' });
    expect(read('5', '', '1990')).toEqual({ field: 'm', why: 'missing' });
    expect(read('5', '5', '90')).toEqual({ field: 'y', why: 'year' });
    expect(read('31', '4', '1990')).toEqual({ field: 'd', why: 'unreal' });
    expect(read('29', '2', '1999')).toEqual({ field: 'd', why: 'unreal' });
    expect(read('0', '4', '1990')).toEqual({ field: 'd', why: 'unreal' });
    expect(read('5', '5', '2027')).toEqual({ field: 'y', why: 'year' });
    expect(read('5', '5', '1890')).toEqual({ field: 'y', why: 'year' });
    expect(read('5', '5', '1990', '')).toEqual({ field: 'country', why: 'missing' });
  });
  it('reads a good one', () => expect(read(' 29 ', '2', '2000')).toEqual({ d: 29, m: 2, y: 2000 }));
  it('uses the day on the phone, not in Greenwich', () => expect(today(new Date(2026, 0, 1, 0, 30))).toEqual({ y: 2026, m: 1, d: 1 }));
});

describe('guessing the country', () => {
  it('trusts the clock over the language', () => {
    expect(guessCountry('Asia/Ho_Chi_Minh', ['en-US'])).toBe('VN');
    expect(guessCountry('America/Chicago', ['en-GB'])).toBe('US');
    expect(guessCountry('America/Indiana/Knox', [])).toBe('US');
  });
  it('falls back to the language, then leaves it open', () => {
    expect(guessCountry('Europe/Rome', ['it-IT', 'en'])).toBe('IT');
    expect(guessCountry(undefined, ['vi'])).toBe('VN');
    expect(guessCountry('UTC', ['en'])).toBe('');
  });
});

it('the language switch keeps you on the same page', () => {
  expect(otherLanguage('/', 'vi')).toBe('/vi/');
  expect(otherLanguage('/games/bau-cua/', 'vi')).toBe('/vi/games/bau-cua/');
  expect(otherLanguage('/vi/', 'en')).toBe('/');
  expect(otherLanguage('/vi/play/', 'en')).toBe('/play/');
});
