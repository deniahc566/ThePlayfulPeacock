import { useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import type { Blindfold } from '../../engine/blindfold';
import { present } from '../../engine/house';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Veil } from '../things';
import { Bill, Btn, Names, PayList, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** Who may come near. They can't see what is coming, so this sheet says what it could be, going by what they ticked themselves. */
export function BlindfoldPick({ s, ...eyes }: { s: Blindfold } & Eyes) {
  const { t, send, players, ctx } = eyes;
  const [ids, setIds] = useState<string[]>([]);
  const said = (o: 'kiss' | 'grope') => !!ctx.ok?.[o]?.includes(s.turn);
  return (
    <Private {...eyes} turn={s.turn} actions={<><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" disabled={ids.length < 2} onClick={() => send({ type: 'let', ids })}>{t.imLock}</Btn></>}>
      <Say>{t.bfAsk}</Say>
      <p class="line">{ctx.limits.includes('touch') ? t.bfSounds : t.bfMay(said('kiss'), said('grope'))}</p>
      <Names ask={t.bfAsk} people={present(players).filter((p) => p.id !== s.turn)} on={ids} onTap={(id) => setIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))} />
      <p class="fine">{t.bfNote}</p>
    </Private>
  );
}

export function blindfoldView({ s, ctx, ledger, t, lang, send }: ViewProps<Blindfold>): View {
  const me = nameOf(ctx.players, s.turn);
  const who = nameOf(ctx.players, s.who);
  if (s.phase === 'ready') {
    return {
      say: t.bfReady(me),
      body: <Bill key="ready"><Title class="title" size="hero">{t.bfReady(me)}</Title><p class="line">{t.bfReadyBody}</p><p class="line"><b>{t.bfStop}</b></p></Bill>,
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'blind' })}>{t.bfBlind}</Btn></>,
    };
  }
  if (s.phase === 'touch') {
    // Not read out to a screen reader's room either: the one person who mustn't know is listening.
    return {
      say: t.bfHush,
      body: (
        <Bill key={`${s.who}-${s.cardId}`}>
          <Who name={who} does={t.bfGoes} />
          <Say>{(find(decks.blind, s.cardId)?.[lang] ?? '').replaceAll('{p}', me)}</Say>
          <p class="line"><b>{t.bfHush}</b></p>
          <p class="fine">{t.bfHand(me)}</p>
        </Bill>
      ),
      actions: (
        <div class="three">
          <Btn kind="main" onClick={() => send({ type: 'touched' })}>{t.did}</Btn>
          <Btn onClick={() => send({ type: 'swap' })}>{t.bfSwap}</Btn>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        </div>
      ),
    };
  }
  if (s.phase === 'guess') {
    return {
      say: t.bfWho(me),
      body: (
        <Bill key="guess">
          <Title class="title" size="hero">{t.bfWho(me)}</Title>
          <p class="line">{t.bfTap}</p>
          <Names ask={t.bfWho(me)} people={present(ctx.players).filter((p) => p.id !== s.turn)} onTap={(id) => send({ type: 'finger', who: id })} />
        </Bill>
      ),
      actions: <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>,
    };
  }
  const right = s.guess === s.who;
  const line = right ? t.bfRight(me, who) : t.bfWrong(me, nameOf(ctx.players, s.guess));
  return {
    say: `${t.bfWas(who)} ${line}`,
    body: (
      <Bill key="was">
        <p class="who"><span>{t.bfItWas}</span></p>
        <Veil name={who} />
        <p class="line">{line}</p>
        <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
      </Bill>
    ),
    actions: <Settle due t={t} send={send} />,
  };
}
