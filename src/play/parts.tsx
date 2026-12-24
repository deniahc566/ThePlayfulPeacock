import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { payKind } from '../engine/house';
import { gameById } from '../data';
import type { Card as PlayingCard, GameId, Lang, Payment, PayKind, Player, Suit } from '../engine/types';
import type { UI } from '../i18n/ui';
import { paperOf, type Paper } from '../posters/ink';
import { Poster } from '../posters/Poster';
import { SYMBOL } from '../posters/symbols';
import { sayAt } from '../posters/type';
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
export function Stage(props: { slug: string; paper?: Paper; dark?: boolean; top: ComponentChildren; children: ComponentChildren; actions: ComponentChildren; lang: Lang; hold?: string; holdMs?: number }) {
  const paper = props.paper ?? paperOf(props.slug);
  const { hold } = props;
  const since = useMemo(() => (hold === undefined ? 0 : Date.now()), [hold]);
  const still = (e: Event) => {
    if (Date.now() - since >= (props.holdMs ?? HOLD_MS)) return;
    e.stopPropagation();
    e.preventDefault();
  };
  return (
    <main class="stage" data-paper={paper} data-dark={props.dark ? '' : undefined}>
      <aside class="hung" aria-hidden="true"><Poster g={gameById(props.slug as GameId)} lang={props.lang} /></aside>
      <div class="desk">
        <header class="top">{props.top}</header>
        <div class="play" onClickCapture={still}>{props.children}</div>
        <div class="actions" onClickCapture={still}>{props.actions}</div>
      </div>
    </main>
  );
}

/** What is printed on the sheet right now. A new `key` lands as a new print. */
export function Bill(props: { children: ComponentChildren; class?: string }) {
  return <section class={`bill stamped ${props.class ?? ''}`}>{props.children}</section>;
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
  </svg>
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
  return { kind, text: `${t.pays(kind)}${p.role === 'driver' ? `, ${t.driving}` : ''}` };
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

/** The names round the table, to tap. A pressed one may say something underneath without moving the others. */
export function Names(props: { ask: string; people: Player[]; on?: string[]; under?: (id: string) => string; onTap: (id: string) => void }) {
  const { people, on } = props;
  const max = people.length > 6 ? 10 : 14;
  return (
    <div class="chips" role="group" aria-label={props.ask}>
      {people.map((p) => {
        const under = on?.includes(p.id) && props.under?.(p.id);
        return (
          <button key={p.id} type="button" aria-label={under ? `${p.name}, ${under}` : p.name} aria-pressed={on ? on.includes(p.id) : undefined} onClick={() => props.onTap(p.id)}>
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

/** Sound is off until somebody asks for it, so the way to ask is always in sight. */
export const SoundChip = ({ t, on, onTap }: { t: UI; on: boolean; onTap: () => void }) => (
  <button type="button" class="chip ear" aria-label={t.sound} aria-pressed={on} onClick={onTap}>
    <svg viewBox="0 0 28 24" aria-hidden="true">
      <path d="M2 8H7L14 2V22L7 16H2Z" fill="currentColor" />
      <path d={on ? 'M18 8Q20.5 12 18 16M22 4.5Q27 12 22 19.5' : 'M18 8.5 25 15.5M25 8.5 18 15.5'} fill="none" stroke="currentColor" stroke-width="2.5" />
    </svg>
  </button>
);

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
