import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { payKind } from '../engine/house';
import { gameById } from '../data';
import type { Card as PlayingCard, GameId, Lang, Payment, PayKind, Player, Suit } from '../engine/types';
import type { UI } from '../i18n/ui';
import { paperOf, type Paper } from '../posters/ink';
import { Poster } from '../posters/Poster';
import { SYMBOL } from '../posters/symbols';
import { sayAt, setBlock } from '../posters/type';

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export const initial = (name: string) => [...(name.trim().split(/\s+/).pop() ?? '?')][0]!.toLocaleUpperCase();

/** One sheet of paper, edge to edge. The game's own poster hangs beside it where there is room. */
export function Stage(props: { slug: string; paper?: Paper; dark?: boolean; top: ComponentChildren; children: ComponentChildren; actions: ComponentChildren; lang: Lang }) {
  const paper = props.paper ?? paperOf(props.slug);
  return (
    <main class="stage" data-paper={paper} data-dark={props.dark ? '' : undefined}>
      <aside class="hung" aria-hidden="true"><Poster g={gameById(props.slug as GameId)} lang={props.lang} /></aside>
      <div class="desk paper">
        <header class="top">{props.top}</header>
        <div class="play">{props.children}</div>
        <div class="actions">{props.actions}</div>
      </div>
    </main>
  );
}

/** What is printed on the sheet right now. A new `key` lands as a new print. */
export function Bill(props: { children: ComponentChildren; class?: string }) {
  return <section class={`bill stamped ${props.class ?? ''}`}>{props.children}</section>;
}
/** A sentence to read aloud, as large as its length allows. `tall` is the room it has, in px, on an ordinary phone. */
export const Say = ({ children, tall, as: Tag = 'h1' }: { children: string; tall?: number; as?: 'h1' | 'p' }) => <Tag class="prompt" style={{ '--say': sayAt(children, tall) }}>{children}</Tag>;
/** Whose turn it is, and what they do. */
export const Who = ({ name, does }: { name: string; does?: string }) => <p class="who"><b style={{ '--w': setBlock(name, 0.01).w }}>{name}</b>{does && <span> {does}</span>}</p>;

export const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS: Record<Suit, string> = { heart: SYMBOL.suit.h, diamond: SYMBOL.suit.d, spade: SYMBOL.suit.s, club: SYMBOL.suit.c };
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

export const nameOf = (players: Player[], id?: string) => players.find((p) => p.id === id)?.name ?? '';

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
              <strong>{nameOf(players, id)}</strong>
              <span>{text}</span>
            </li>
          );
        })}
      </ul>
      <p class="fine">{t.payNote}</p>
    </>
  );
}

/** Tap whoever pays. What's in each glass shows underneath, once there's someone to show. */
export function NamePicker(props: { ask: string; people: Player[]; on: string[]; ledger: Payment[]; t: UI; onTap: (id: string) => void }) {
  const { people, on, ledger, t } = props;
  return (
    <>
      <p class="ask">{props.ask}</p>
      <div class="chips" role="group" aria-label={props.ask}>
        {people.map((p) => <button key={p.id} type="button" aria-pressed={on.includes(p.id)} onClick={() => props.onTap(p.id)}>{p.name}</button>)}
      </div>
      <p class="fine">
        {on.length === 0 ? t.payNote : on.map((id) => <span key={id} class="glass"><b>{nameOf(people, id)}</b>: {payText(id, people, ledger, t).text}</span>)}
      </p>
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
