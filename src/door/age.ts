/**
 * Legal drinking ages above 18, by country (ISO 3166). Everywhere else is 18, even where the law allows less.
 * Where the age differs by region, drink or place, this is the highest one in force.
 * Source: https://en.wikipedia.org/wiki/Legal_drinking_age, read 24 December 2026. Check again before launch.
 */
const ABOVE_18: Record<number, string> = {
  19: 'CA KR',
  20: 'BJ FI IS JP LT NO PY SE TG TH TJ',
  21: 'AE AS BD BH CF CM EG ET FM GQ GU ID KI KZ LK MH MN MP MY NR OM PK PW QA SB TM US UZ WS',
  25: 'IN',
};
/** Alcohol is banned outright. Nothing here needs it, but the door asks for the highest common age. */
const BANNED = 'AF BN IQ IR KW LY MR MV SA SD SO YE';

const AGES = new Map<string, number>([
  ...Object.entries(ABOVE_18).flatMap(([age, list]) => list.split(' ').map((c) => [c, Number(age)] as const)),
  ...BANNED.split(' ').map((c) => [c, 21] as const),
]);
export const minAge = (country: string): number => AGES.get(country) ?? 18;

export const COUNTRIES = (
  'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ ' +
  'DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ ' +
  'OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ ' +
  'UA UG US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
).split(' ');

export interface Day {
  y: number;
  m: number;
  d: number;
}
export const today = (now = new Date()): Day => ({ y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });

/** Whole years lived. Someone born on 29 February turns a year older on 1 March when there is no 29th. */
export const ageOn = (born: Day, on: Day): number => on.y - born.y - (on.m < born.m || (on.m === born.m && on.d < born.d) ? 1 : 0);

export type Field = 'd' | 'm' | 'y' | 'country';
export type Problem = { field: Field; why: 'missing' | 'unreal' | 'year' };

/** The first thing wrong with what was typed, or the date itself. */
export function readDate(d: string, m: string, y: string, country: string, on: Day): Problem | Day {
  if (!/^\d{1,2}$/.test(d.trim())) return { field: 'd', why: 'missing' };
  if (!/^\d{1,2}$/.test(m)) return { field: 'm', why: 'missing' };
  if (!/^\d{4}$/.test(y.trim())) return { field: 'y', why: 'year' };
  const born = { d: Number(d), m: Number(m), y: Number(y) };
  const real = new Date(Date.UTC(born.y, born.m - 1, born.d));
  if (real.getUTCFullYear() !== born.y || real.getUTCMonth() !== born.m - 1 || real.getUTCDate() !== born.d) return { field: 'd', why: 'unreal' };
  const age = ageOn(born, on);
  if (age < 0 || age > 120) return { field: 'y', why: 'year' };
  if (!COUNTRIES.includes(country)) return { field: 'country', why: 'missing' };
  return born;
}

const ZONES: [RegExp, string][] = [
  [/^Asia\/(Ho_Chi_Minh|Saigon)$/, 'VN'], [/^Asia\/Bangkok$/, 'TH'], [/^Asia\/Tokyo$/, 'JP'], [/^Asia\/Seoul$/, 'KR'], [/^Asia\/Singapore$/, 'SG'],
  [/^Asia\/Hong_Kong$/, 'HK'], [/^Asia\/Taipei$/, 'TW'], [/^Asia\/(Kolkata|Calcutta)$/, 'IN'], [/^Asia\/Jakarta$/, 'ID'], [/^Asia\/Kuala_Lumpur$/, 'MY'], [/^Asia\/Manila$/, 'PH'],
  [/^Europe\/London$/, 'GB'], [/^Europe\/Dublin$/, 'IE'], [/^Europe\/Paris$/, 'FR'], [/^Europe\/Berlin$/, 'DE'], [/^Europe\/Stockholm$/, 'SE'], [/^Australia\//, 'AU'], [/^Pacific\/Auckland$/, 'NZ'],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal)$/, 'CA'],
  [/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Boise|Anchorage|Indiana\/.*|Kentucky\/.*|North_Dakota\/.*)|Pacific\/Honolulu|US\/.*)$/, 'US'],
];
/** A starting point the visitor can change: the clock says more about where somebody is than the phone's language. */
export function guessCountry(zone: string | undefined, languages: readonly string[]): string {
  const byClock = ZONES.find(([z]) => z.test(zone ?? ''))?.[1];
  if (byClock) return byClock;
  for (const l of languages) {
    const region = /-([A-Z]{2})\b/.exec(l)?.[1];
    if (region && COUNTRIES.includes(region)) return region;
    if (l === 'vi') return 'VN';
  }
  return '';
}
