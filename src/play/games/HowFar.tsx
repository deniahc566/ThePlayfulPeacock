import { decks, find } from '../../data/decks';
import type { Ladder } from '../../engine/ladder';
import { Title } from '../../posters/type';
import { Rungs } from '../things';
import { Bill, Btn, PayList, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function ladderView({ s, ctx, ledger, t, lang, send }: ViewProps<Ladder>): View {
  const name = (id: string) => nameOf(ctx.players, id);
  const two = t.whoAre(name(s.turn), name(s.partner));
  const rung = (i: number) => find(decks.ladder, s.rungs[i])?.[lang] ?? '';
  if (s.phase === 'bet') {
    return {
      say: `${name(s.asking)}. ${t.hfBet(two)}`,
      body: (
        <Bill key={s.asking}>
          <Who name={name(s.asking)} />
          <p class="line">{t.hfBet(two)}</p>
          <div class="orders rungs">
            <button type="button" onClick={() => send({ type: 'bet', n: 0 })}><b>0</b><span>{t.hfZero}</span></button>
            {s.rungs.map((id, i) => <button key={id} type="button" onClick={() => send({ type: 'bet', n: i + 1 })}><b>{i + 1}</b><span>{rung(i)}</span></button>)}
          </div>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.hfOther}</Btn><Btn onClick={() => send({ type: 'bet', n: null })}>{t.hfPass}</Btn></>,
    };
  }
  if (s.phase === 'climb') {
    return {
      say: `${two}. ${rung(s.at)}`,
      body: (
        <Bill key={s.at}>
          <Who name={two} />
          <Rungs of={s.rungs.length} n={s.at} />
          <p class="line">{t.hfStep(s.at + 1, s.rungs.length)}</p>
          <Say>{rung(s.at)}</Say>
          <p class="line">{t.hfRule}</p>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'enough' })}>{t.hfEnough}</Btn><Btn kind="main" onClick={() => send({ type: 'up' })}>{s.at + 1 < s.rungs.length ? t.hfUp : t.hfTop}</Btn></>,
    };
  }
  const guesses = Object.entries(s.bets).map(([id, n]) => t.hfSaid(name(id), n)).join(', ');
  const title = t.hfAt(s.at, s.rungs.length);
  return {
    say: `${two}. ${title}`,
    body: (
      <Bill key="stopped">
        <Who name={two} />
        <Rungs of={s.rungs.length} n={s.at} over />
        <Title class="title">{title}</Title>
        {guesses && <p class="line">{guesses}.</p>}
        {s.payers.length > 0 ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : <p class="line">{guesses ? t.hfAllRight : t.nobody}</p>}
      </Bill>
    ),
    actions: <Settle due={s.payers.length > 0} t={t} send={send} next={t.hfNext} />,
  };
}
