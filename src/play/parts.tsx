import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { payKind } from '../engine/house';
import type { Card as PlayingCard, Payment, PayKind, Player, Suit } from '../engine/types';
import type { UI } from '../i18n/ui';

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Seats run along the near arc of a round table. Returns [x %, drop px] for each seat. */
const RIM = { a: 1.2, b: 460 };
export function seatAt(i: number, n: number): [number, number] {
  const spread = Math.min(n > 8 ? 84 : 75, 24 * (n - 1));
  const x = n === 1 ? 50 : 50 - spread / 2 + (spread * i) / (n - 1);
  const dx = (x - 50) / 100 / RIM.a;
  return [x, RIM.b * (1 - Math.sqrt(1 - dx * dx))];
}

export const initial = (name: string) => [...(name.trim().split(/\s+/).pop() ?? '?')][0]!.toLocaleUpperCase();

export function Stage(props: {
  room: string;
  level: number;
  players: Player[];
  turn?: string;
  dark?: boolean;
  top: ComponentChildren;
  children: ComponentChildren;
  actions: ComponentChildren;
}) {
  const seats = props.players.filter((p) => !p.away);
  const at = seats.findIndex((p) => p.id === props.turn);
  const lit = at < 0 ? 50 : seatAt(at, seats.length)[0];
  return (
    <main
      class="stage"
      data-room={props.room}
      data-level={props.level}
      data-dark={props.dark ? '' : undefined}
      style={{ '--seat': lit }}
    >
      <div class="table" aria-hidden="true" />
      <div class="beam" aria-hidden="true" />
      <header class="top">{props.top}</header>
      <div class="rim" aria-hidden="true">
        <Lamp />
        {seats.map((p, i) => {
          const [x, drop] = seatAt(i, seats.length);
          return (
            <span key={p.id} class="seat" data-on={p.id === props.turn ? '' : undefined} style={{ left: `${x}%`, '--drop': `${drop}px` }}>
              {initial(p.name)}
            </span>
          );
        })}
      </div>
      <div class="play">{props.children}</div>
      <div class="actions">{props.actions}</div>
    </main>
  );
}

export const Lamp = () => (
  <svg class="lamp" viewBox="0 0 84 58" width="84" height="58">
    <defs>
      <linearGradient id="nickel" x1="0" x2="1">
        <stop offset="0" stop-color="#5d5a62" />
        <stop offset=".3" stop-color="#e4e6e1" />
        <stop offset=".55" stop-color="#a7a8a8" />
        <stop offset="1" stop-color="#4a4650" />
      </linearGradient>
    </defs>
    <path d="M42 0V16" stroke="#8d8b91" stroke-width="2" />
    <path d="M36 16h12v6H36zM28 23q0-1 1-1h26q1 0 1 1v7H28zM18 31q0-1 1-1h46q1 0 1 1v7H18z" fill="url(#nickel)" />
    <path d="M6 48C6 41 11 38 18 38h48c7 0 12 3 12 10z" fill="url(#nickel)" />
    <path d="M28 30h28M18 38h48" stroke="#1a1220" stroke-opacity=".55" />
    <ellipse class="bulb" cx="42" cy="48.5" rx="35" ry="4.5" />
  </svg>
);

/** The one lit thing on the table. */
export function Card(props: { face?: PlayingCard; children: ComponentChildren; class?: string; label?: string }) {
  return (
    <div class="card-shadow">
      <section class={`card ${props.face ? 'faced' : ''} ${props.class ?? ''}`} aria-label={props.label}>
        <div class="card-in">
          {props.face && <Corner card={props.face} />}
          {props.children}
          {props.face && <Corner card={props.face} foot />}
        </div>
      </section>
    </div>
  );
}

const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const Corner = ({ card, foot }: { card: PlayingCard; foot?: boolean }) => (
  <div class={`corner ${foot ? 'foot' : ''}`} data-suit={card.suit} aria-hidden="true">
    <span>{RANK[card.rank]}</span>
    <SuitMark suit={card.suit} />
  </div>
);

const SUIT: Record<Suit, string> = {
  heart: 'M12 21C5 15 2 11.500 2 7.800 2 4.900 4.200 3 6.800 3 9 3 11 4.300 12 6.500 13 4.300 15 3 17.200 3 19.800 3 22 4.900 22 7.800 22 11.500 19 15 12 21Z',
  diamond: 'M12 1.500 20 12 12 22.500 4 12Z',
  spade: 'M12 2C16 7 22 10 22 14.500 22 17.300 20 19 17.700 19 15.800 19 14.200 18 13.200 16.600 13.300 19 14 21 15.500 22.500H8.500C10 21 10.700 19 10.800 16.600 9.800 18 8.200 19 6.300 19 4 19 2 17.300 2 14.500 2 10 8 7 12 2Z',
  club: 'M12 2A4.800 4.800 0 0 1 16.200 9.200 4.800 4.800 0 1 1 13.300 16.200C13.400 18.800 14 21 15.500 22.500H8.500C10 21 10.600 18.800 10.700 16.200A4.800 4.800 0 1 1 7.800 9.200 4.800 4.800 0 0 1 12 2Z',
};
export const SuitMark = ({ suit }: { suit: Suit }) => (
  <svg class="suit" viewBox="0 0 24 24" width="24" height="24" data-suit={suit}>
    <path d={SUIT[suit]} fill="currentColor" />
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
