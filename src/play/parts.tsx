import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { payKind } from '../engine/house';
import { gameById } from '../data';
import type { Card as PlayingCard, GameId, Lang, Payment, PayKind, Player, Suit } from '../engine/types';
import type { UI } from '../i18n/ui';
import { paperOf, type Paper } from '../posters/ink';
import { Poster } from '../posters/Poster';
import { SYMBOL } from '../posters/symbols';
import { sayAt } from '../posters/type';
import { LAND, OPEN, type Thing } from './motion';
import { briefAt } from './names';

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export const initial = (name: string) => [...(name.trim().split(/\s+/).pop() ?? '?')][0]!.toLocaleUpperCase();

/** Long enough to outlast a double tap, short enough that nobody notices. */
export const HOLD_MS = 500;

/**
 * One sheet of paper, edge to edge. The game's own poster hangs beside it where there is room.
 * When `hold` changes, taps on the sheet and its buttons are ignored for a moment: the second half of a
 * double tap must not turn over the next person's card, or answer for them.
 */
/** When each thing comes down, for the stylesheet. */
const TIMES = Object.fromEntries(Object.entries(LAND).map(([k, ms]) => [`--${k}`, `${ms}ms`]));

export function Stage(props: { slug: string; paper?: Paper; dark?: boolean; /** A lamp has just come on over this sheet. */ lamp?: boolean; /** What is in the air. Until it is down, the sheet doesn't say what came out. */ air?: Thing; down?: boolean; top: ComponentChildren; children: ComponentChildren; actions: ComponentChildren; lang: Lang; hold?: string; holdMs?: number }) {
  const paper = props.paper ?? paperOf(props.slug);
  const { hold, air } = props;
  const waits = !!air && !OPEN.includes(air);
  const since = useMemo(() => (hold === undefined ? 0 : Date.now()), [hold]);
  const still = (e: Event) => {
    if (Date.now() - since >= (props.holdMs ?? HOLD_MS)) return;
    e.stopPropagation();
    e.preventDefault();
  };
  return (
    <main class="stage" data-paper={paper} data-dark={props.dark ? '' : undefined} data-lamp={props.lamp ? '' : undefined} data-thing={air} data-air={waits && !props.down ? air : undefined} data-down={waits && props.down ? air : undefined} style={TIMES}>
      <aside class="hung" aria-hidden="true"><Poster g={gameById(props.slug as GameId)} lang={props.lang} /></aside>
      <div class="desk">
        <header class="top">{props.top}</header>
        <div class="play" onClickCapture={still}>{props.children}</div>
        <div class="actions" onClickCapture={still}>{props.actions}</div>
      </div>
    </main>
  );
}

/** What is printed on the sheet right now. A new `key` lands as a new print, and is read from the top. */
export function Bill(props: { children: ComponentChildren; class?: string }) {
  const at = useRef<HTMLElement>(null);
  useLayoutEffect(() => at.current?.closest('.play')?.scrollTo(0, 0), []);
  return <section ref={at} class={`bill stamped ${props.class ?? ''}`}>{props.children}</section>;
}
/** A sentence to read aloud. Short ones are set larger. */
export const Say = ({ children, as: Tag = 'h1' }: { children: string; as?: 'h1' | 'p' }) => <Tag class="prompt" data-fit={sayAt(children)}>{children}</Tag>;
/** Whose turn it is, and what they do. */
export const Who = ({ name, does }: { name: string; does?: string }) => <p class="who"><b>{name}</b>{does && <span> {does}</span>}</p>;

export const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS: Record<Suit, string> = { heart: SYMBOL.suit.h, diamond: SYMBOL.suit.d, spade: SYMBOL.suit.s, club: SYMBOL.suit.c };
export const SuitMark = ({ suit }: { suit: Suit }) => <svg class="suit" data-suit={suit} viewBox="0 0 24 24" aria-hidden="true"><path d={SUITS[suit]} fill="currentColor" /></svg>;
/** The card that was turned, big enough to read across a table. */
export const CardFace = ({ card }: { card: PlayingCard }) => (
  <svg class="face-up" viewBox="0 0 150 210" data-suit={card.suit} aria-hidden="true">
    <rect width="150" height="210" fill="var(--bright)" />
    <text x="75" y="122" text-anchor="middle">{RANK[card.rank]}</text>
    <path d={SUITS[card.suit]} transform="translate(51 140) scale(2)" fill="currentColor" />
    {/* Only seen while the card is being turned over. */}
    <g class="back"><rect width="150" height="210" fill="var(--bright)" /><path d="M10 10H140V200H10ZM75 40L118 105L75 170L32 105Z" fill="var(--night)" fill-rule="evenodd" /></g>
  </svg>
);
/** Heads has the peacock's card on it, tails is struck with lines. */
export const Coin = ({ heads }: { heads: boolean }) => (
  <svg class="coin" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="var(--amber)" />
    <circle cx="50" cy="50" r="39" fill="none" stroke="var(--night)" stroke-width="3" />
    {heads ? <path d="M50 24C61 33 66 42 65 51C64 60 57 64 50 64C43 64 36 60 35 51C34 42 39 33 50 24ZM42 70H58V76H42Z" fill="var(--night)" /> : <path d="M34 34H66M29 45H71M29 56H71M34 67H66" stroke="var(--night)" stroke-width="5" />}
  </svg>
);
/** What stands over the dice until somebody lifts it. Only seen in that moment. */
export const Lid = ({ of }: { of: 'bowl' | 'cup' }) => (of === 'bowl' ? (
  <svg class="lid" viewBox="0 0 296 170" preserveAspectRatio="none" aria-hidden="true">
    <path d="M112 0H184L190 16H106Z" fill="var(--teal)" />
    <path d="M0 170V104C4 36 62 12 148 12C234 12 292 36 296 104V170Z" fill="var(--bright)" />
    <path d="M0 148H296V170H0ZM0 122H296V132H0Z" fill="var(--teal)" />
  </svg>
) : (
  <svg class="lid" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M9 0H191L200 120H0Z" fill="var(--ink)" />
    <path d="M2 98H198L199 110H1Z" fill="var(--sheet)" />
  </svg>
));
/** The water round: a glass that fills. The only drink this site ever draws being poured. */
export const Glass = () => (
  <svg class="pour" viewBox="0 0 120 150" aria-hidden="true">
    <clipPath id="glass"><path d="M12 8H108L96 142H24Z" /></clipPath>
    <g clip-path="url(#glass)"><rect class="water" x="0" y="34" width="120" height="120" fill="var(--key)" /></g>
    <path d="M12 8L24 142H96L108 8" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linejoin="miter" />
  </svg>
);

/** Sound is off until somebody asks for it, so the way to ask is always in sight. One tap brings effects and music, one more silences both. */
export const SoundChip = ({ t, on, onTap }: { t: UI; on: boolean; onTap: () => void }) => (
  <button type="button" class="chip ear" aria-label={t.ear} aria-pressed={on} onClick={onTap}>
    <svg viewBox="0 0 28 24" aria-hidden="true">
      <path d="M2 8H7L14 2V22L7 16H2Z" fill="currentColor" />
      <path d={on ? 'M18 8Q20.5 12 18 16M22 4.5Q27 12 22 19.5' : 'M18 8.5 25 15.5M25 8.5 18 15.5'} fill="none" stroke="currentColor" stroke-width="2.5" />
    </svg>
  </button>
);

export function Btn(props: { kind?: 'main' | 'plain'; onClick: () => void; children: ComponentChildren; id?: string; disabled?: boolean }) {
  return (
    <button type="button" id={props.id} class={`btn ${props.kind ?? 'plain'}`} onClick={props.onClick} disabled={props.disabled}>
      {props.children}
    </button>
  );
}

/** Nobody owes: one button. Somebody does: skipping is as big as paying. */
export const Settle = ({ due, t, send, next = t.nextRound }: { due: boolean; t: UI; send: (m: { type: 'settle' } | { type: 'skip' }) => void; next?: string }) =>
  due ? (
    <>
      <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
      <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
    </>
  ) : (
    <Btn kind="main" onClick={() => send({ type: 'settle' })}>{next}</Btn>
  );

export const nameOf = (players: Player[], id?: string) => players.find((p) => p.id === id)?.name ?? '';

/** A name where there may not be room for all of it. Wide screens show it whole. */
export function Name({ of, among, max = 14 }: { of: string; among: Player[]; max?: number }) {
  const short = briefAt(of, among.map((p) => p.name), max);
  return short === of ? <>{of}</> : <><span class="nm-short">{short}</span><span class="nm-full">{of}</span></>;
}

/** What is in this person's glass if they pay now, in words. */
export function payText(id: string, players: Player[], ledger: Payment[], t: UI): { kind: PayKind; text: string } {
  const p = players.find((x) => x.id === id)!;
  const kind = payKind(p, ledger, Date.now());
  return { kind, text: `${t.pays(kind)}${p.role === 'driver' ? ` (${t.driving})` : ''}` };
}

/** Who pays, and what is in their glass. */
export function PayList({ ids, players, ledger, t }: { ids: string[]; players: Player[]; ledger: Payment[]; t: UI }) {
  return (
    <>
      <ul class="pays">
        {ids.map((id) => {
          const { kind, text } = payText(id, players, ledger, t);
          return (
            <li key={id} data-kind={kind}>
              <strong><Name of={nameOf(players, id)} among={players} /></strong>
              <span>{text}</span>
            </li>
          );
        })}
      </ul>
      <p class="fine">{t.payNote}</p>
    </>
  );
}

/** The names round the table, to tap. A pressed one may say something underneath without moving the others, and so may the rest (`note`). `off`: nothing for them to do. */
export function Names(props: { ask: string; people: Player[]; on?: string[]; under?: (id: string) => string; note?: (id: string) => string | undefined; off?: string[]; tight?: boolean; onTap: (id: string) => void }) {
  const { people, on } = props;
  // `tight`: three to a row from the start, because a picture needs the room.
  const max = props.tight || people.length > 6 ? 10 : 14;
  return (
    <div class="chips" data-tight={props.tight ? '' : undefined} role="group" aria-label={props.ask}>
      {people.map((p) => {
        const under = on?.includes(p.id) ? props.under?.(p.id) : props.note?.(p.id);
        return (
          <button key={p.id} type="button" aria-label={under ? `${p.name}, ${under}` : p.name} aria-pressed={on ? on.includes(p.id) : undefined} disabled={props.off?.includes(p.id)} onClick={() => props.onTap(p.id)}>
            <Name of={p.name} among={people} max={max} />{under && <small>{under}</small>}
          </button>
        );
      })}
    </div>
  );
}

/** Tap whoever pays. What is in each glass shows on the name itself, so nothing on the screen shifts. */
export function NamePicker(props: { ask: string; people: Player[]; on: string[]; ledger: Payment[]; t: UI; onTap: (id: string) => void }) {
  const { people, on, ledger, t } = props;
  return (
    <>
      <p class="ask">{props.ask}</p>
      <Names ask={props.ask} people={people} on={on} under={(id) => t.glass(payText(id, people, ledger, t).kind)} onTap={props.onTap} />
      <p class="fine" data-off={on.length ? undefined : ''}>{t.payNote}</p>
    </>
  );
}

/** A stray tap must not end the night: leaving takes a hold, or the Table menu. */
export function HoldToExit({ t, onExit, onKeyboard }: { t: UI; onExit: () => void; onKeyboard: () => void }) {
  const [state, set] = useState<'idle' | 'holding' | 'hint'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const down = () => {
    clearTimeout(timer.current);
    set('holding');
    timer.current = setTimeout(onExit, 800);
  };
  const up = () => {
    if (state !== 'holding') return;
    clearTimeout(timer.current);
    set('hint');
    timer.current = setTimeout(() => set('idle'), 1800);
  };
  return (
    <button
      type="button"
      class="chip exit"
      data-state={state}
      onPointerDown={down}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && onKeyboard()}
    >
      {state === 'idle' ? t.exit : t.holdExit}
    </button>
  );
}
