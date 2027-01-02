export type Lang = 'en' | 'vi';
export type Text = Record<Lang, string>;

/** drinks: may take alcohol. dry: no alcohol tonight. driver: driving, no alcohol. */
export type Role = 'drinks' | 'dry' | 'driver';

export interface Player {
  id: string;
  name: string;
  role: Role;
  /** Stepped away from the table: never dealt a turn or a sip until back. */
  away?: boolean;
}

/** sip: a sip of whatever they drink. soft: alcohol-free. rest: water, hourly cap reached. */
export type PayKind = 'sip' | 'soft' | 'rest';

export interface Payment {
  playerId: string;
  at: number;
  kind: PayKind;
}

export type GameId =
  | 'red-or-black'
  | 'house-dealer'
  | 'ship-captain-crew'
  | 'horse-race'
  | 'three-man'
  | 'kings-cup'
  | 'mia'
  | 'liars-dice'
  | 'xi-dach'
  | 'pyramid'
  | 'ride-the-bus'
  | 'werewolf'
  | 'closing-time'
  | 'truth-or-drink'
  | 'wheel-of-vice'
  | 'never-have-i-ever'
  | 'most-likely-to'
  | 'would-you-rather'
  | 'big-or-small'
  | 'bau-cua'
  | 'number-bomb'
  | 'the-informant'
  | 'paranoia'
  | 'never-after-dark'
  | 'spin-the-bottle'
  | 'secret-ballot'
  | 'the-boss'
  | 'loaded-dice'
  | 'read-me'
  | 'straight-face'
  | 'secret-mission'
  | 'on-a-scale'
  | 'two-letters'
  | 'finger-of-fate'
  | 'loto'
  | 'ludo'
  | 'gold-mine'
  | 'its-mutual'
  | 'how-far'
  | 'just-us-two'
  | 'blindfold'
  | 'strip-or-spill'
  | 'green-light';

/** The Back Room warms up as it goes. */
export type Heat = 1 | 2 | 3;

export type LimitTag = 'touch' | 'flirt' | 'ex' | 'sex' | 'perform' | 'phone';

/** What nobody is asked to do unless they said yes to it, alone with the phone. */
export type OptIn = 'grope' | 'kiss' | 'strip';

export interface Prompt {
  id: string;
  en: string;
  vi: string;
  tags?: LimitTag[];
  /** Only comes up when everybody in it said yes to all of these beforehand. */
  needs?: OptIn[];
  /** A tamer card, kept back for tables that left a lot out. */
  spare?: boolean;
  /** Second half of a two-sided question. */
  or?: { en: string; vi: string };
  /** What two people do once they have picked each other. */
  deed?: Text;
  /** One word for the face of a die. */
  short?: { en: string; vi: string };
  /** What the informant is told instead of the word. */
  kind?: string;
  /** How bold a Back Room card is: 1 breaks the ice, 3 is for once everybody has warmed up. */
  heat?: Heat;
  /** The two answers to a question somebody else has to guess, or what the two ends of a scale mean. */
  picks?: [Text, Text];
  /** What two people each choose from in secret before both answers are shown. */
  answers?: Text[];
  /** What they tell each other once the answers are up. */
  then?: Text;
  /** One dare at three strengths, mildest first. */
  levels?: [Text, Text, Text];
  /** One of them does it first, then the other. */
  turns?: boolean;
  /** Only when nobody else is around. */
  home?: boolean;
  /** How to go about it, where saying who goes first isn't enough. */
  after?: Text;
  /** What a closing card says when one of them passed. */
  none?: Text;
}

export type Suit = 'spade' | 'heart' | 'diamond' | 'club';
export interface Card {
  rank: number; // 1 = ace ... 13 = king
  suit: Suit;
}
export type Color = 'red' | 'black';

export interface Ctx {
  players: Player[];
  /** Union of everyone's private limits. Prompts carrying any of these are never drawn. */
  limits: LimitTag[];
  /** Pairs the phone must not put together, in no order and without saying who asked. */
  apart?: [string, string][];
  /** Who said yes to what, in private. Not on the list means no. */
  ok?: Partial<Record<OptIn, string[]>>;
}

/** What a move did, beyond the new state. */
export interface Outcome<S> {
  state: S;
  /** Players who took their sip. The house decides what is in the glass. */
  paid?: string[];
  /** The table is between turns, so a water break may be served now. */
  between?: boolean;
}
