import { decks, find } from '../../data/decks';
import { STREAK, mayStrip, type Spill } from '../../engine/spill';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Shirt } from '../things';
import { Bill, Btn, CardFace, PayList, RANK, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** The card lands on the cover, for everybody. What they may choose from is theirs alone, and so is whether clothes were on the list. */
export function SpillChoose({ s, ...eyes }: { s: Spill } & Eyes) {
  const { t, lang, send, players, ctx } = eyes;
  const strip = mayStrip(s, ctx);
  const ticked = !!ctx.ok?.strip?.includes(s.turn);
  return (
    <Private
      {...eyes} turn={s.turn} scene={<div class="turned"><CardFace card={s.card} /><Title class="title" size="result">{t.soMiss}</Title></div>} title={t.soAlone(nameOf(players, s.turn))} body={t.cPrivate}
      actions={
        strip ? (
          <div class="three">
            <Btn kind="main" onClick={() => send({ type: 'strip' })}>{t.soStrip}</Btn>
            <Btn kind="main" onClick={() => send({ type: 'spill' })}>{t.soSpill}</Btn>
            <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          </div>
        ) : (
          <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'spill' })}>{t.soSpill}</Btn></>
        )
      }
    >
      <p class="ask">{t.soQ}</p>
      <Say>{find(decks.spill, s.questionId)?.[lang] ?? ''}</Say>
      {strip && <p class="line">{t.soOr}</p>}
      <p class="fine">{t.soNote}</p>
      {ticked && <button type="button" class="text" onClick={() => send({ type: 'bare' })}>{strip ? t.soBare : t.soDressed}</button>}
    </Private>
  );
}

export function spillView({ s, ctx, ledger, t, lang, send }: ViewProps<Spill>): View {
  const me = nameOf(ctx.players, s.turn);
  if (s.phase === 'guess') {
    return {
      say: `${me}. ${t.soAsk(RANK[s.card.rank]!)}`,
      body: (
        <Bill key={`${s.turn}-${s.streak}`}>
          <Who name={me} does={s.streak ? t.soRun(s.streak) : undefined} />
          <div class="turned"><CardFace card={s.card} /><Title class="title" size="hero">{t.soAsk(RANK[s.card.rank]!)}</Title></div>
          <p class="line">{t.soRule(STREAK)}</p>
          <p class="fine">{t.soAce}</p>
        </Bill>
      ),
      actions: (
        <div class="three">
          <Btn kind="main" onClick={() => send({ type: 'over', high: true })}>{t.busPick.high}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'over', high: false })}>{t.busPick.low}</Btn>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        </div>
      ),
    };
  }
  if (s.phase === 'right' || s.phase === 'streak') {
    const done = s.phase === 'streak';
    const line = done ? t.soThree(me) : `${s.before?.rank === s.card.rank ? `${t.soSame} ` : ''}${t.soLeft(STREAK - s.streak)}`;
    return {
      say: `${t.busRight}. ${line}`,
      body: (
        <Bill key={`up-${s.streak}`}>
          <div class="turned"><CardFace card={s.card} /><Title class="title" size="result">{t.busRight}</Title></div>
          {!done && <Title as="p" class="title" size="hero">{me}</Title>}
          <p class="line">{line}</p>
          {done && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
        </Bill>
      ),
      actions: done ? <Settle due t={t} send={send} /> : <><Btn onClick={() => send({ type: 'hand-on' })}>{t.soPass}</Btn><Btn kind="main" onClick={() => send({ type: 'more' })}>{t.soMore}</Btn></>,
    };
  }
  const strip = s.did === 'strip';
  const q = find(decks.spill, s.questionId)?.[lang] ?? '';
  return {
    say: strip ? t.soOff(me) : `${me}. ${q}`,
    body: strip ? (
      <Bill key="off"><Title class="title" size="hero">{t.soOff(me)}</Title><p class="line">{t.soOffBody}</p><Shirt /></Bill>
    ) : (
      <Bill key="told"><Who name={me} does={t.soTells} /><Say>{q}</Say></Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'done' })}>{t.did}</Btn></>,
  };
}
