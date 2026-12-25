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
  /** Two lines. What stands after the dots is only read once the number is out. */
  const [asked, end] = clue.split('…');
  const lines = (text: string) => text.split('\n').map((x) => <span key={x}>{x} </span>);
  // Whoever sat down in the middle of a round.
  const late = people.filter((p) => !s.rows[p.id]).map((p) => p.name).join(', ');

  if (s.phase === 'won') {
    const who = nameOf(ctx.players, s.winner);
    const most = blanks(s, s.payers[0] ?? '');
    return {
      say: `${t.lotoWon(who)} ${s.payers.map((id) => nameOf(ctx.players, id)).join(', ')}`,
      body: (
        <Bill key={`won-${s.seed}`}>
          <div class="turned low"><Pouch n={n} /><Title class="title">{t.lotoWon(who)}</Title></div>
          {rows}
          <p class="line most">{t.lotoMost(most)}</p>
          <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
        </Bill>
      ),
      actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
    };
  }

  const wait = near.length > 0
    ? <p class="line wait"><b>{near.map((id, i) => <span key={id}>{i > 0 && ', '}<Name of={nameOf(ctx.players, id)} among={people} max={10} /></span>)}</b> {t.lotoClose}</p>
    : <p class="line wait">{late ? t.lotoLate(late) : s.heard.length && !s.called.length ? t.lotoAgain : t.lotoGoal}</p>;
  if (out) {
    const whose = nameOf(ctx.players, holder(s, n));
    const first = s.bonus && nameOf(ctx.players, s.bonus.to);
    return {
      say: first ? t.lotoBonus(first, s.bonus!.n) : `${n}. ${t.lotoHas(whose)} ${t.lotoFirst}`,
      body: (
        <Bill key={`out-${n}`}>
          <div class="turned low"><Pouch n={n} /><Title class="title">{t.lotoHas(whose)}</Title></div>
          <p class="line rhyme">{lines(`${asked}${end?.startsWith(',') ? '' : ' '}${end || n}`)}</p>
          <Rows s={s} people={people} tap={first ? undefined : { say: t.lotoTap, to: (player) => send({ type: 'bonus', player }) }} />
          <p class="line wait">{first ? t.lotoBonus(first, s.bonus!.n) : t.lotoFirst}</p>
        </Bill>
      ),
      actions: <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.lotoNext}</Btn>,
    };
  }
  return {
    say: `${name} ${t.lotoCalls}. ${asked}…`,
    body: (
      <Bill key={`call-${n}`}>
        <Who name={name} does={t.lotoCalls} />
        <h1 class="prompt rhyme">{lines(`${asked}…`)}</h1>
        {rows}
        {wait}
      </Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.lotoOther}</Btn><Btn kind="main" onClick={() => send({ type: 'ball' })}>{t.lotoShow}</Btn></>,
  };
}
