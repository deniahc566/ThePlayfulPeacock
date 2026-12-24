import type { Bomb } from '../../engine/bomb';
import { Btn, Card, PayList, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function bombView({ s, ctx, ledger, t, send }: ViewProps<Bomb>): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'boom') {
    return {
      say: t.boom(s.secret),
      body: (
        <Card class="dealt">
          <h1 class="title">{t.boom(s.secret)}</h1>
          <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
        </Card>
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
      <Card>
        <h1 class="title">{name}</h1>
        <p class="line">{s.last ? t.lastSaid(nameOf(ctx.players, s.last.by), s.last.n) : t.bombAsk}</p>
        <p class="rangeline">{t.range(s.low, s.high)}</p>
        {/* Slider for the big jumps, buttons for the last few numbers. */}
        <div class="dial">
          <button type="button" onClick={() => aim(s.aim - 1)} disabled={s.aim <= s.low} aria-label={t.less}>−</button>
          <output>{s.aim}</output>
          <button type="button" onClick={() => aim(s.aim + 1)} disabled={s.aim >= s.high} aria-label={t.more}>+</button>
          <input type="range" min={s.low} max={s.high} value={s.aim} aria-label={t.bombAsk} onInput={(e) => aim(Number(e.currentTarget.value))} />
        </div>
      </Card>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'guess', n: s.aim })}>{t.say(s.aim)}</Btn>
      </>
    ),
  };
}
