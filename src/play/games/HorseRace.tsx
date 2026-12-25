import { useEffect } from 'preact/hooks';
import { FINISH, picking, type Horse } from '../../engine/horse';
import { present } from '../../engine/house';
import type { Suit } from '../../engine/types';
import { Title } from '../../posters/type';
import { Bill, Btn, CardFace, Name, NamePicker, Settle, SuitMark, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** The order they stand in on the poster. */
const LANES: Suit[] = ['heart', 'spade', 'diamond', 'club'];
const STEP_MS = 1000;

/** Turns a card every second while the race is on. */
function Pace({ on, send }: { on: boolean; send: ViewProps<Horse>['send'] }) {
  useEffect(() => {
    if (!on) return;
    const i = setInterval(() => send({ type: 'step', auto: true }), STEP_MS);
    return () => clearInterval(i);
  }, [on, send]);
  return null;
}

export function horseView({ s, ctx, ledger, t, send, paused, slow }: ViewProps<Horse>): View {
  const backers = (suit: Suit) => present(ctx.players).filter((p) => s.bets[p.id] === suit);

  if (s.phase === 'pick') {
    const who = picking(s, ctx);
    const title = who ? t.pickFor(nameOf(ctx.players, who)) : t.horseReady;
    return {
      say: title,
      body: (
        <Bill>
          <Who name={nameOf(ctx.players, s.turn)} does={t.horseCall} />
          <Title class="title">{title}</Title>
          <div class="board" data-suits>
            {LANES.map((suit) => (
              <button key={suit} type="button" data-suit={suit} disabled={!who} onClick={() => send({ type: 'back', suit })}>
                <SuitMark suit={suit} />
                <span>{t.suits[suit]}</span>
                <small>{backers(suit).map((p) => <i key={p.id}><Name of={p.name} among={ctx.players} max={10} /></i>)}</small>
              </button>
            ))}
          </div>
        </Bill>
      ),
      actions: who ? (
        <Btn onClick={() => send({ type: 'pass-pick' })}>{t.sitThis}</Btn>
      ) : (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'run', on: !slow })}>{t.horseGo}</Btn>
        </>
      ),
    };
  }

  if (s.phase === 'give') {
    const giver = s.givers[0]!;
    const name = nameOf(ctx.players, giver);
    return {
      say: `${name} ${t.give}`,
      body: (
        <Bill key={giver}>
          <Title class="title">{t.horseWon(t.suits[s.winner!])}</Title>
          <Who name={name} does={t.give} />
          <NamePicker ask={t.giveAsk} people={present(ctx.players).filter((p) => p.id !== giver)} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
        </Bill>
      ),
      actions: <Settle due t={t} send={send} />,
    };
  }

  const won = s.phase === 'won';
  const title = won ? t.horseWon(t.suits[s.winner!]) : s.card ? t.horseStep(t.suits[s.card.suit]) : t.horseRacing;
  return {
    say: won ? title : '',
    body: (
      <Bill key="race">
        {/* The race is announced once, not once a second. */}
        <div key={s.card ? `${s.card.rank}${s.card.suit}` : 'off'} class={s.card ? 'turned low' : 'turned bare'}>{s.card && <CardFace card={s.card} />}<Title class="title">{title}</Title></div>
        {won && !s.givers.length && <p class="line">{t.horseNone}</p>}
        <ul class="lanes" aria-label={LANES.map((x) => `${t.suits[x]} ${s.at[x]}/${FINISH}`).join(', ')}>
          {LANES.map((suit) => <li key={suit} data-suit={suit}><span style={{ width: `${((s.at[suit] + 1) / (FINISH + 1)) * 100}%` }}><SuitMark suit={suit} /></span></li>)}
        </ul>
        <ul class="backs">
          {LANES.filter((x) => backers(x).length).map((suit) => <li key={suit} data-suit={suit}><SuitMark suit={suit} /><span>{backers(suit).map((p, i) => <span key={p.id}>{i > 0 && ', '}<Name of={p.name} among={ctx.players} max={10} /></span>)}</span></li>)}
        </ul>
        <Pace on={s.running && !paused} send={send} />
      </Bill>
    ),
    actions: won ? (
      s.givers.length ? <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.horseHand}</Btn></> : <Settle due={false} t={t} send={send} />
    ) : (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        {s.running ? <Btn onClick={() => send({ type: 'run', on: false })}>{t.horseStop}</Btn>
          : <><Btn onClick={() => send({ type: 'run', on: true })}>{t.horseRun}</Btn><Btn kind="main" onClick={() => send({ type: 'step' })}>{t.horseFlip}</Btn></>}
      </>
    ),
  };
}
