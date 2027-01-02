/** The eight colours in the shop. Every poster is one paper and two inks. */
export const INK = {
  amber: '#eba237', teal: '#0b635f', red: '#c43520', night: '#1b1420', cream: '#ebe0c9', bright: '#fbf0da', sage: '#a9c9bb', rose: '#e6ab98', plum: '#4a1d3c',
} as const;
export type Paper = 'amber' | 'teal' | 'red' | 'night' | 'cream' | 'sage' | 'rose' | 'plum';

/** What each game is printed on. The rule page and the playing screen use the same paper. */
export const PAPER: Record<string, Paper> = {
  'kings-cup': 'amber', 'three-six-nine': 'cream', 'number-bomb': 'sage', 'red-or-black': 'red', 'big-or-small': 'red', 'two-truths': 'rose', 'count-to-21': 'teal',
  'the-informant': 'night', 'bau-cua': 'cream', werewolf: 'night', 'closing-time': 'amber', 'ride-the-bus': 'sage', 'beer-pong': 'teal', 'five-fingers': 'rose',
  'five-ten-fifteen': 'amber', 'flip-cup': 'cream', 'horse-race': 'sage', 'house-dealer': 'night', 'liars-dice': 'teal', 'loaded-dice': 'plum', medusa: 'sage', mia: 'amber',
  'most-likely-to': 'cream', 'never-after-dark': 'plum', 'never-have-i-ever': 'cream', paranoia: 'rose', pyramid: 'teal', quarters: 'red', 'secret-ballot': 'plum',
  sevens: 'night', 'ship-captain-crew': 'sage', 'spin-the-bottle': 'red', 'the-boss': 'amber', 'three-man': 'amber', 'truth-or-drink': 'red', 'wheel-of-vice': 'night',
  'word-chain': 'teal', 'would-you-rather': 'rose', 'xi-dach': 'red',
  'read-me': 'rose', 'straight-face': 'cream', 'secret-mission': 'sage', 'on-a-scale': 'amber', 'two-letters': 'red', 'finger-of-fate': 'plum', nunchi: 'rose',
  loto: 'red', ludo: 'cream', 'gold-mine': 'teal', 'its-mutual': 'teal', 'how-far': 'cream', 'just-us-two': 'rose', 'green-light': 'amber', blindfold: 'night', 'strip-or-spill': 'sage',
};
export const paperOf = (slug: string): Paper => PAPER[slug] ?? 'cream';
