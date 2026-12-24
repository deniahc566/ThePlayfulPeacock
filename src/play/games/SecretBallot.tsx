import { useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import { HOUSE_VOTES, type Ballot } from '../../engine/ballot';
import { present } from '../../engine/house';
import { Private, type Eyes } from '../Private';
import { Envelopes } from '../things';
import { Title } from '../../posters/type';
import { Bill, Btn, PayList, Say, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** The choices live only on this screen until the ballot drops, then only the count goes on. */
export function BallotVote({ s, ...eyes }: { s: Ballot } & Eyes) {
  const { t, lang, send } = eyes;
  const voters = present(eyes.players).length;
  const max = voters + HOUSE_VOTES;
  const [yes, setYes] = useState<boolean | null>();
  const [bet, setBet] = useState<number | null>(null);
  const shown = bet ?? Math.round(max / 2);
  return (
    <Private {...eyes} turn={s.turn} scene={<Envelopes of={voters} in={s.voted.length} />} actions={<Btn kind="main" disabled={yes === undefined} onClick={() => yes !== undefined && send({ type: 'ballot', yes, bet })}>{t.drop}</Btn>}>
      <Say>{find(decks.ballot, s.questionId)?.[lang] ?? ''}</Say>
      <div class="votes" role="group">
        <button type="button" aria-pressed={yes === true} onClick={() => setYes(true)}>{t.yes}</button>
        <button type="button" aria-pressed={yes === false} onClick={() => setYes(false)}>{t.no}</button>
        <button type="button" aria-pressed={yes === null} onClick={() => setYes(null)}>{t.blank}</button>
      </div>
      <p class="ask">{t.betAsk}</p>
      <div class="dial small">
        <button type="button" onClick={() => setBet(Math.max(0, shown - 1))} aria-label={t.less}>−</button>
        <output>{bet ?? t.noBet}</output>
        <button type="button" onClick={() => setBet(Math.min(max, bet === null ? shown : shown + 1))} aria-label={t.more}>+</button>
      </div>
      <p class="fine">{t.betNote}</p>
    </Private>
  );
}

export function ballotView({ s, ctx, ledger, t, lang, send }: ViewProps<Ballot>): View {
  const q = find(decks.ballot, s.questionId)?.[lang] ?? '';
  return {
    say: `${q} ${t.yesCount(s.total!)}`,
    body: (
      <Bill key="count">
        <p class="line">{q}</p>
        <Envelopes of={s.votes + HOUSE_VOTES} in={s.votes + HOUSE_VOTES} yes={s.total} />
        <Title class="title huge" size="result">{t.yesCount(s.total!)}</Title>
        <p class="line">{t.outOf(s.votes + HOUSE_VOTES)}</p>
        {s.payers.length ? <><p class="line">{t.betFar(s.payers.length > 2 ? [] : s.payers.map((id) => t.betWas(nameOf(ctx.players, id), s.bets[id]!)))}</p><PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /></> : <p class="fine">{Object.keys(s.bets).length ? t.allSame : t.noGuess}</p>}
      </Bill>
    ),
    actions: s.payers.length ? (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ) : (
      <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.nextRound}</Btn>
    ),
  };
}
