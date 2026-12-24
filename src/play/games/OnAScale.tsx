import { decks, find } from '../../data/decks';
import { TEN, type Scale } from '../../engine/scale';
import type { Lang } from '../../engine/types';
import { Private, type Eyes } from '../Private';
import { Bars } from '../things';
import { Bill, Btn, PayList, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** What a 1 and a 10 sound like tonight. */
const Ends = ({ id, lang }: { id: string; lang: Lang }) => {
  const picks = find(decks.scale, id)?.picks;
  return picks ? <dl class="tens"><dt>1</dt><dd>{picks[0][lang]}</dd><dt>{TEN}</dt><dd>{picks[1][lang]}</dd></dl> : null;
};

export function ScaleLook({ s, ...eyes }: { s: Scale } & Eyes) {
  const { t, lang, send, players } = eyes;
  return (
    <Private {...eyes} turn={s.turn} actions={<><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'seen' })}>{t.gotIt}</Btn></>}>
      <p class="line">{t.osYours}</p>
      <h1 class="side-big">{s.number}</h1>
      <Say as="p">{find(decks.scale, s.topicId)?.[lang] ?? ''}</Say>
      <Ends id={s.topicId} lang={lang} />
      <p class="line">{t.osTell(nameOf(players, s.guesser))}</p>
      <button type="button" class="text" onClick={() => send({ type: 'swap' })}>{t.osSwap}</button>
    </Private>
  );
}

export function scaleView({ s, ctx, ledger, t, lang, send }: ViewProps<Scale>): View {
  const [a, b] = [nameOf(ctx.players, s.turn), nameOf(ctx.players, s.guesser)];
  const q = find(decks.scale, s.topicId)?.[lang] ?? '';
  if (s.phase === 'guess') {
    const aim = (n: number) => send({ type: 'aim', n });
    return {
      say: `${a} ${t.osDoes}. ${q}. ${t.osAsk(b)}`,
      body: (
        <Bill key={s.topicId}>
          <Who name={a} does={t.osDoes} />
          <Say>{q}</Say>
          <Ends id={s.topicId} lang={lang} />
          <p class="ask">{t.osAsk(b)}</p>
          <div class="dial">
            <button type="button" onClick={() => aim(s.aim - 1)} disabled={s.aim <= 1} aria-label={t.less}>−</button>
            <output>{s.aim}</output>
            <button type="button" onClick={() => aim(s.aim + 1)} disabled={s.aim >= TEN} aria-label={t.more}>+</button>
          </div>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'guess', n: s.aim })}>{t.osLock(s.aim)}</Btn></>,
    };
  }
  const off = Math.abs(s.aim - s.number);
  return {
    say: `${t.osWas(s.number)}. ${t.osOff(b, s.aim, off)}`,
    body: (
      <Bill key="was">
        <p class="line">{q}</p>
        <Bars of={TEN} n={s.number} guess={s.aim} />
        <p class="line">{t.osOff(b, s.aim, off)}</p>
        {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
      </Bill>
    ),
    actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
  };
}
