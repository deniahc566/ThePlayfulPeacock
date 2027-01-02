import { useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import { ROUNDS, type Green } from '../../engine/green';
import { present } from '../../engine/house';
import type { Ctx, Lang } from '../../engine/types';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Lamp } from '../things';
import { Bill, Btn, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const cardOf = (s: Green) => find(decks.light[ROUNDS[s.round]!], s.cardId)!;
/** Questions can have the two of them as answers. */
const named = (ctx: Ctx, line: string) => {
  const [a, b] = present(ctx.players);
  return line.replaceAll('{a}', a?.name ?? '').replaceAll('{b}', b?.name ?? '');
};
const other = (ctx: Ctx, id: string) => present(ctx.players).find((p) => p.id !== id)?.id ?? id;
const choices = (s: Green, ctx: Ctx, lang: Lang) => (cardOf(s).answers ?? cardOf(s).levels ?? []).map((o) => named(ctx, o[lang]));

/** The pick stays on this sheet until it is locked in, so a slip of the thumb costs nothing. */
export function GreenPick({ s, ...eyes }: { s: Green } & Eyes) {
  const { t, lang, send, players, ctx } = eyes;
  const [n, setN] = useState<number>();
  const dare = ROUNDS[s.round] !== 'asks';
  const second = s.held !== undefined;
  const count = t.glOf(s.round + 1, ROUNDS.length);
  return (
    <Private
      {...eyes} turn={s.turn} note={second ? t.glIn(nameOf(players, s.first)) : count}
      actions={<><Btn onClick={() => send({ type: 'light', n: null })}>{t.skip}</Btn><Btn kind="main" disabled={n === undefined} onClick={() => n !== undefined && send({ type: 'light', n })}>{t.imLock}</Btn></>}
    >
      <Who name={nameOf(players, s.turn)} does={t.glPicks} />
      <Say>{cardOf(s)[lang]}</Say>
      <div class="orders cards" data-steps={dare ? '' : undefined}>
        {choices(s, ctx, lang).map((o, i) => <button key={o} type="button" aria-pressed={n === i} onClick={() => setN(i)}>{dare ? <><b>{i + 1}</b><span>{o}</span></> : o}</button>)}
      </div>
      <p class="fine">{dare ? t.glDareNote : t.glAskNote}</p>
    </Private>
  );
}

export function greenView({ s, ctx, t, lang, send, onExit, onRestart }: ViewProps<Green>): View {
  if (s.phase === 'end') {
    return {
      say: `${t.glEnd}. ${t.glEndBody}`,
      body: <Bill key="end"><Title class="title" size="hero">{t.glEnd}</Title><Say as="p">{t.glEndBody}</Say></Bill>,
      actions: <><Btn onClick={onRestart}>{t.playAgain}</Btn><Btn kind="main" onClick={onExit}>{t.glBye}</Btn></>,
    };
  }
  if (s.phase === 'place') {
    return {
      say: `${t.glPlace} ${t.glPlaceBody}`,
      body: <Bill key="place"><Lamp on={0} first="l" look="wait" /><Title class="title" size="hero">{t.glPlace}</Title><p class="line">{t.glPlaceBody}</p></Bill>,
      actions: <><Btn onClick={() => send({ type: 'place', home: false })}>{t.glOthers}</Btn><Btn kind="main" onClick={() => send({ type: 'place', home: true })}>{t.glAlone}</Btn></>,
    };
  }
  const card = cardOf(s);
  const last = ROUNDS[s.round] === 'last';
  const side = s.first === present(ctx.players)[0]?.id ? 'l' : 'r';
  const [a, b] = [nameOf(ctx.players, s.first), nameOf(ctx.players, other(ctx, s.first))];
  const opts = choices(s, ctx, lang);
  const skip = <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>;
  const done = (label: string) => <Btn kind="main" onClick={() => send({ type: 'done' })}>{label}</Btn>;

  if (s.answers) {
    const [x, y] = s.answers;
    const head = x === y ? t.glSame : t.glDiffer;
    const then = card.then?.[lang] ?? '';
    return {
      paper: x === y ? 'teal' : undefined,
      say: `${head}. ${t.glPicked(a)}: ${opts[x]}. ${t.glPicked(b)}: ${opts[y]}. ${then}`,
      body: (
        <Bill key={`both-${s.cardId}`}>
          <p class="line">{card[lang]}</p>
          <div class="two"><p><small>{t.glPicked(a)}</small><b>{opts[x]}</b></p><p><small>{t.glPicked(b)}</small><b>{opts[y]}</b></p></div>
          <Title class="title" size="title">{head}</Title>
          <Say as="p">{then}</Say>
          <p class="line">{card.after?.[lang] ?? t.glTell(a, b)}</p>
        </Bill>
      ),
      actions: <>{skip}{done(t.done)}</>,
    };
  }
  if (s.level !== undefined) {
    const how = last ? t.glBoth : `${card.after?.[lang] ?? (card.turns ? t.glTurns(a, b) : t.glGo)} ${t.glMind}`;
    return {
      paper: 'teal',
      say: `${card[lang]}. ${opts[s.level]}. ${how}`,
      body: <Bill key={`go-${s.cardId}`}><Lamp on={2} first={side} look="open" /><p class="line">{card[lang]}</p><Say>{opts[s.level]!}</Say><p class="line">{how}</p></Bill>,
      actions: <>{skip}{done(last ? t.glDeal : t.did)}</>,
    };
  }
  const head = last ? t.glLater : t.glRed;
  const why = card.none?.[lang] ?? t.glRedBody;
  return {
    paper: 'red',
    say: `${head}. ${why}`,
    body: <Bill key={`red-${s.cardId}`}><Lamp on={2} shut first={side} look="open" /><Title class="title" size="hero">{head}</Title><p class="line">{why}</p></Bill>,
    actions: done(last ? t.done : t.glNext),
  };
}
