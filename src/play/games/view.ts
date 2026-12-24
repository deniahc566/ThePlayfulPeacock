import type { ComponentChildren } from 'preact';
import type { Ctx, Lang, Payment } from '../../engine/types';
import type { Move } from '../../engine/session';
import type { UI } from '../../i18n/ui';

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
  /** Seat to light when it isn't the person whose round it is. */
  lit?: string;
  /** Read out by screen readers when it changes. */
  say: string;
}
