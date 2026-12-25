import { decks, find } from '../../data/decks';
import type { Boss } from '../../engine/boss';
import { Scene } from '../../posters/Scene';
import { Title } from '../../posters/type';
import { Bill, Btn, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** Drop the two people (or their numbers) into an order, with capitals where a sentence starts. */
export function fill(text: string, a: string, b: string): string {
  return text.replaceAll('{a}', a).replaceAll('{b}', b).replace(/(^|[.!?] )(\p{Ll})/gu, (_, gap: string, c: string) => gap + c.toLocaleUpperCase());
}

export function bossView({ s, ctx, t, lang, send }: ViewProps<Boss>): View {
  const boss = nameOf(ctx.players, s.turn);
  const order = (id?: string) => find(decks.boss, id)?.[lang] ?? '';
  const num = (id: string) => t.number(s.numbers[id] ?? 0).toLocaleLowerCase();
  const [a, b] = s.targets;
  if (s.phase === 'orders') {
    return {
      say: `${boss} ${t.bossIs}. ${t.bossAsk}`,
      body: (
        <Bill key={s.offers.join()}>
          <Who name={boss} does={t.bossIs} />
          <Scene slug="the-boss" lang={lang} />
          <Title class="title">{t.bossAsk}</Title>
          <p class="line">{t.bossBlind}</p>
          <div class="orders cards">
            {s.offers.map((id) => <button key={id} type="button" onClick={() => send({ type: 'order', id })}>{fill(order(id), num(a), num(b))}</button>)}
          </div>
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn onClick={() => send({ type: 'reshuffle' })}>{t.reshuffle}</Btn>
        </>
      ),
    };
  }
  const text = fill(order(s.orderId), nameOf(ctx.players, a), nameOf(ctx.players, b));
  return {
    say: text,
    body: (
      <Bill key={s.orderId}>
        <p class="line">{t.bossOrders}</p>
        <Say>{text}</Say>
        <p class="line">{t.askBoth}</p>
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.did}</Btn>
      </>
    ),
  };
}
