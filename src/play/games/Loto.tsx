import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import { blanks, close, holder, type Loto } from '../../engine/loto';
import { Title } from '../../posters/type';
import { Pouch, Rows } from '../things';
import { Bill, Btn, Name, PayList, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** One person reads the clue out, everybody guesses the number, and the phone shows whose it was. */
export function lotoView({ s, ctx, ledger, t, lang, send }: ViewProps<Loto>): View {
  const people = present(ctx.players);
  const out = s.phase !== 'call';
  const n = out ? s.called.at(-1)! : s.bag[0]!;
  const clue = find(decks.calls, String(n))![lang];
  const name = nameOf(ctx.players, s.turn);
  const rows = <Rows s={s} people={people} />;
  const near = close(s);

  if (s.phase === 'won') {
    const who = nameOf(ctx.players, s.winner);
    const most = blanks(s, s.payers[0] ?? '');
    return {
      say: `${t.lotoWon(who)} ${s.payers.map((id) => nameOf(ctx.players, id)).join(', ')}`,
      body: (
        <Bill key={`won-${s.seed}`}>
          <div class="turned low"><Pouch n={n} /><div><Title class="title">{t.lotoWon(who)}</Title><p class="line">{t.lotoMost(most)}</p></div></div>
          {rows}
          <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
        </Bill>
      ),
      actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
    };
  }

  const wait = near.length > 0
    ? <p class="line wait"><b>{near.map((id, i) => <span key={id}>{i > 0 && ', '}<Name of={nameOf(ctx.players, id)} among={people} max={12} /></span>)}</b> {t.lotoClose}</p>
    : <p class="line wait">{t.lotoGoal}</p>;
  if (out) {
    const whose = nameOf(ctx.players, holder(s, n));
    return {
      say: `${n}. ${t.lotoHas(whose)}`,
      body: (
        <Bill key={`out-${n}`}>
          <div class="turned low"><Pouch n={n} /><Title class="title">{t.lotoHas(whose)}</Title></div>
          <p class="line rhyme">{clue.replace('…', ` ${n}`).split('\n').map((x) => <span key={x}>{x} </span>)}</p>
          {rows}
          {wait}
        </Bill>
      ),
      actions: <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.lotoNext}</Btn>,
    };
  }
  return {
    say: `${name} ${t.lotoCalls}. ${clue}`,
    body: (
      <Bill key={`call-${n}`}>
        <Who name={name} does={t.lotoCalls} />
        <h1 class="prompt rhyme">{clue.split('\n').map((x) => <span key={x}>{x} </span>)}</h1>
        {rows}
        {wait}
      </Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.lotoOther}</Btn><Btn kind="main" onClick={() => send({ type: 'ball' })}>{t.lotoShow}</Btn></>,
  };
}
