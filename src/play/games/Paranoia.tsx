import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Paranoia } from '../../engine/paranoia';
import { Private, type Eyes } from '../Private';
import { Btn, Card, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function ParanoiaRead({ s, ...eyes }: { s: Paranoia } & Eyes) {
  const { t, lang, send } = eyes;
  return (
    <Private {...eyes} turn={s.turn} actions={<Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>}>
      <p class="who"><span>{t.onlyEyes}</span></p>
      <h1 class="prompt big">{find(decks.paranoia, s.questionId)?.[lang]}</h1>
      <p class="ask">{t.sayName}</p>
      <div class="chips">
        {present(eyes.players).filter((p) => p.id !== s.turn).map((p) => <button key={p.id} type="button" onClick={() => send({ type: 'name', player: p.id })}>{p.name}</button>)}
      </div>
    </Private>
  );
}

export function paranoiaView({ s, ctx, t, lang, send }: ViewProps<Paranoia>): View {
  const who = nameOf(ctx.players, s.named);
  if (s.phase === 'named') {
    return {
      say: t.cameUp(who),
      lit: s.named,
      body: <Card class="dealt"><h1 class="title">{t.cameUp(who)}</h1><p class="prompt">{t.wantWhy}</p></Card>,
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
    lit: s.named,
    body: (
      <Card class="dealt">
        <h1 class="title">{s.told ? t.heads : t.tails}</h1>
        {s.told ? <><p class="line">{t.askedWas}</p><p class="prompt big">{q}</p></> : <p class="prompt">{t.staysSecret}</p>}
      </Card>
    ),
    actions: <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.next}</Btn>,
  };
}
