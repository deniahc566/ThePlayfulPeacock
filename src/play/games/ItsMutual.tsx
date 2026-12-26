import { useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import { agreed } from '../../engine/decks';
import { present } from '../../engine/house';
import type { Mutual } from '../../engine/mutual';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Rings } from '../things';
import { Bill, Btn, Names, PayList, Say, Settle, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const NOBODY = '';

/** The name lives only on this sheet until it is locked in, and what they would have to do is said before they choose. */
export function MutualPick({ s, ...eyes }: { s: Mutual } & Eyes) {
  const { t, lang, send, players, ctx } = eyes;
  const [who, setWho] = useState<string>();
  const card = find(decks.mutual, s.cardId);
  return (
    <Private {...eyes} turn={s.turn} actions={<Btn kind="main" disabled={who === undefined} onClick={() => who !== undefined && send({ type: 'want', who: who || null })}>{t.imLock}</Btn>}>
      <Say>{card?.[lang] ?? ''}</Say>
      <p class="line">{t.imIf} <b>{card?.deed?.[lang]}</b></p>
      <Names ask={card?.[lang] ?? ''} people={present(players).filter((p) => p.id !== s.turn)} on={who ? [who] : []} onTap={setWho} />
      <div class="pick"><button type="button" aria-pressed={who === NOBODY} onClick={() => setWho(NOBODY)}>{t.imNobody}</button></div>
      <p class="fine">{card && !agreed(ctx, card, [s.turn]) ? t.imOut : t.imNote}</p>
    </Private>
  );
}

export function mutualView({ s, ctx, ledger, t, lang, send }: ViewProps<Mutual>): View {
  const card = find(decks.mutual, s.cardId);
  const deed = card?.deed?.[lang] ?? '';
  const names = s.pairs.map(([a, b]) => t.whoAre(nameOf(ctx.players, a), nameOf(ctx.players, b)));
  if (!s.pairs.length) {
    return {
      say: t.imNone,
      body: <Bill key="none"><Rings linked={false} /><p class="line">{card?.[lang]}</p><Title class="title" size="hero">{t.imNone}</Title><p class="line">{t.imNoneBody}</p></Bill>,
      actions: <Settle due={false} t={t} send={send} next={t.newQ} />,
    };
  }
  return {
    say: `${t.imMatch} ${names.join('. ')}. ${deed}`,
    body: (
      <Bill key="match">
        <Rings linked />
        <p class="line">{t.imMatch}</p>
        {names.map((n) => <Title key={n} class="title" size="title">{n}</Title>)}
        <Say as="p">{deed}</Say>
        <p class="line">{t.askBoth}</p>
        {s.payers.length > 0 && <><p class="ask">{t.imToast}</p><PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /></>}
      </Bill>
    ),
    actions: <Settle due t={t} send={send} />,
  };
}
