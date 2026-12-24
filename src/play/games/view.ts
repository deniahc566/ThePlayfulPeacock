import type { ComponentChildren } from 'preact';
import type { Ctx, Lang, Payment } from '../../engine/types';
import type { Move } from '../../engine/session';
import type { UI } from '../../i18n/ui';
import type { Paper } from '../../posters/ink';

export interface ViewProps<S> {
  s: S;
  ctx: Ctx;
  ledger: Payment[];
  t: UI;
  lang: Lang;
  send: (m: Move) => void;
  /** A sheet is open or the phone is face down: clocks stop. */
  paused: boolean;
  slow: boolean;
  onExit: () => void;
  onRestart: () => void;
}
export interface View {
  body: ComponentChildren;
  actions: ComponentChildren;
  dark?: boolean;
  /** Printed on something other than the game's own paper, for example black once a black card is up. */
  paper?: Paper;
  /** Read out by screen readers when it changes. */
  say: string;
}
