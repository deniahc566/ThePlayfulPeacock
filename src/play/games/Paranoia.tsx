import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Paranoia } from '../../engine/paranoia';
import { Private, type Eyes } from '../Private';
import { Shout } from '../../posters/type';
import { Bill, Btn, Say, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function ParanoiaRead({ s, ...eyes }: { s: Paranoia } & Eyes) {
  const { t, lang, send } = eyes;
  return (
    <Private {...eyes} turn={s.turn} actions={<Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>}>
      <p class="line">{t.onlyEyes}</p>
      <Say tall={250}>{find(decks.paranoia, s.questionId)?.[lang] ?? ''}</Say>
      <p class="ask">{t.sayName}</p>
      <div class="chips">
        {present(eyes.players).filter((p) => p.id !== s.turn).map((p) => <button key={p.id} type="button" onClick={() => send({ type: 'name', player: p.id })}>{p.name}</button>)}
      </div>
    </Private>
  );
}

/** The question, as everybody but its reader sees it. */
const Redacted = () => <div class="redacted" aria-hidden="true">{[58, 34, 100, 72].map((w) => <i key={w} style={{ width: `${w}%` }} />)}</div>;

export function paranoiaView({ s, ctx, t, lang, send }: ViewProps<Paranoia>): View {
  const who = nameOf(ctx.players, s.named);
  if (s.phase === 'named') {
    return {
      say: t.cameUp(who),
      body: <Bill key="named"><Redacted /><Shout class="title" max={120}>{t.cameUp(who)}</Shout><p class="line">{t.wantWhy}</p></Bill>,
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.noThanks}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'flip-coin' })}>{t.flipCoin}</Btn>
        </>
      ),
    };
  }
  const q = find(decks.paranoia, s.questionId)?.[lang] ?? '';
  return {
    say: s.told ? `${t.heads} ${q}` : `${t.tails} ${t.staysSecret}`,
    body: (
      <Bill key="coin">
        <Shout class="title" max={170} box={0.5}>{s.told ? t.heads : t.tails}</Shout>
        {s.told ? <><p class="line">{t.askedWas}</p><Say as="p" tall={260}>{q}</Say></> : <><Say as="p" tall={150}>{t.staysSecret}</Say><Redacted /></>}
      </Bill>
    ),
    actions: <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.next}</Btn>,
  };
}
