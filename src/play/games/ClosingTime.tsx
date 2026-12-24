import { useEffect, useRef, useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import { fuseMs, type Closing } from '../../engine/closing';
import { INK as C } from '../../posters/ink';
import { Title } from '../../posters/type';
import { Bill, Btn, PayList, Say, Who, nameOf } from '../parts';
import { DARK } from '../motion';
import { play } from '../sound/engine';
import type { View, ViewProps } from './view';

/** Runs the hidden clock. Time only passes while the round is live and the phone is in use. */
export function useClosingClock(s: Closing | undefined, running: boolean, slow: boolean, onClose: () => void) {
  const left = useRef(0);
  const close = useRef(onClose);
  close.current = onClose;
  const round = s?.round;
  useEffect(() => {
    if (s) left.current = fuseMs(s.fuse, slow);
  }, [round, slow]);
  const live = !!s && s.phase === 'live' && running;
  useEffect(() => {
    if (!live) return;
    let last = performance.now();
    let sinceTick = 0;
    const id = setInterval(() => {
      const now = performance.now();
      left.current -= now - last;
      sinceTick += now - last;
      last = now;
      if (left.current <= 0) {
        clearInterval(id);
        close.current();
      } else if (sinceTick >= 1000) {
        sinceTick = 0;
        play('tick');
      }
    }, 100);
    return () => clearInterval(id);
  }, [live, round]);
}

/** Lights out for a beat, then the lamp finds whoever is holding the phone. */
export function useLightsOut(closed: boolean): boolean {
  const [dark, set] = useState(false);
  useEffect(() => {
    if (!closed) return set(false);
    set(true);
    const id = setTimeout(() => set(false), DARK);
    return () => clearTimeout(id);
  }, [closed]);
  return dark;
}

/** The poster's clock face with its hand and its last quarter gone. Left in, that quarter looks like time running down. */
const Clock = () => (
  <span class="poster motif scene" aria-hidden="true"><svg viewBox="-400 -400 800 408">
    <text x="0" y="-10" class="p-big" font-size="330" font-weight="900" text-anchor="middle" fill={C.red}>?</text>
    {Array.from({ length: 31 }, (_, i) => <rect key={i} x={i % 5 ? -4 : -9} y="-392" width={i % 5 ? 8 : 18} height={i % 5 ? 66 : 116} fill={C.night} transform={`rotate(${i * 6 - 90})`} />)}
  </svg></span>
);

export function closingView({ s, ctx, ledger, t, lang, send }: ViewProps<Closing>, dark: boolean): View {
  const topic = find(decks.topics, s.topicId)?.[lang] ?? '';
  const name = nameOf(ctx.players, s.turn);

  if (s.phase === 'closed') {
    const early = s.payers.length === 0;
    return {
      dark,
      say: early ? t.shutEarly : `${t.closed}. ${name} ${t.closedBody}`,
      body: dark ? null : (
        <Bill key="closed">
          <Title class="title" size="result">{t.closed}</Title>
          {early ? <p class="line">{t.shutEarly}</p> : (
            <>
              <Say as="p">{`${name} ${t.closedBody}`}</Say>
              <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
            </>
          )}
        </Bill>
      ),
      actions: dark ? null : early ? (
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.nextRound}</Btn>
      ) : (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
        </>
      ),
    };
  }

  const ready = s.phase === 'ready';
  return {
    say: ready ? `${t.nameA} ${topic}. ${name} ${t.ready}` : name,
    body: (
      <Bill key={`${s.turn}-${s.topicId}-${s.phase}`}>
        {ready ? <Who name={name} does={t.ready} /> : <Title class="title">{name}</Title>}
        <Clock />
        <p class="line">{t.nameA}</p>
        <Say as="p">{topic}</Say>
        {ready && <p class="line">{t.lightsOut}</p>}
        {ready && <button type="button" class="text" onClick={() => send({ type: 'topic' })}>{t.newTopic}</button>}
      </Bill>
    ),
    actions: ready ? (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'open' })}>{t.openBar}</Btn>
      </>
    ) : (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.stepOut}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'pass' })}>{t.passIt}</Btn>
      </>
    ),
  };
}
