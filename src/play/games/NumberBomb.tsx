import type { Bomb } from '../../engine/bomb';
import { Title } from '../../posters/type';
import { Bill, Btn, PayList, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function bombView({ s, ctx, ledger, t, send }: ViewProps<Bomb>): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'boom' && !s.payers.length) {
    return {
      say: `${t.dud}. ${t.nobody}`,
      body: <Bill key="dud"><p class="blast" data-dud>{s.secret}</p><Title class="title">{t.dud}</Title><p class="line">{t.nobody}</p></Bill>,
      actions: <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.nextRound}</Btn>,
    };
  }
  if (s.phase === 'boom') {
    return {
      say: t.boom(s.secret),
      body: (
        <Bill key="boom">
          <p class="blast">{s.secret}</p>
          <Title class="title">{t.boomWord}</Title>
          <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
        </>
      ),
    };
  }
  const aim = (n: number) => send({ type: 'aim', n });
  return {
    say: `${name}. ${t.range(s.low, s.high)}`,
    body: (
      <Bill key={s.turn} class="bomb">
        <h1 class="who title"><b>{name}</b></h1>
        <p class="line">{s.last ? t.lastSaid(nameOf(ctx.players, s.last.by), s.last.n) : t.bombAsk} {t.bombRisk}</p>
        {/* The two ends squeeze towards the number in the middle, as on the poster. */}
        <div class="squeeze" role="group" aria-label={t.range(s.low, s.high)}>
          <b data-new={s.last && s.last.n < s.secret ? '' : undefined}>{s.low}</b>
          <div class="dial">
            <button type="button" onClick={() => aim(s.aim - 1)} disabled={s.aim <= s.low} aria-label={t.less}>−</button>
            <output>{s.aim}</output>
            <button type="button" onClick={() => aim(s.aim + 1)} disabled={s.aim >= s.high} aria-label={t.more}>+</button>
          </div>
          <b data-new={s.last && s.last.n > s.secret ? '' : undefined}>{s.high}</b>
        </div>
        {/* Slider for the big jumps, buttons for the last few numbers. */}
        {s.low < s.high && <p class="fine">{t.bombDrag}</p>}
        <input class="slide" type="range" min={s.low} max={s.high} value={s.aim} aria-label={t.bombAsk} onInput={(e) => aim(Number(e.currentTarget.value))} />
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'guess', n: s.aim })}>{t.say(s.aim)}</Btn>
      </>
    ),
  };
}
