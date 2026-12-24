import { present } from '../../engine/house';
import type { RedBlack } from '../../engine/redblack';
import { Btn, Card, PayList, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function redBlackView({ s, ctx, ledger, t, send }: ViewProps<RedBlack>): View {
  if (s.phase === 'call') {
    return {
      say: t.rbAsk,
      body: (
        <Card>
          <p class="who"><b>{nameOf(ctx.players, s.turn)}</b> <span>{t.dealer}</span></p>
          <h1 class="prompt">{t.rbAsk}</h1>
          <p class="help">{t.rbHelp}</p>
          <ul class="calls">
            {present(ctx.players).filter((p) => p.id !== s.turn).map((p) => (
              <li key={p.id}>
                <span class="nm">{p.name}</span>
                {(['red', 'black'] as const).map((color) => (
                  <button
                    key={color} type="button" class={`call ${color}`} aria-pressed={s.calls[p.id] === color}
                    aria-label={`${p.name}: ${t[color]}`} onClick={() => send({ type: 'call', player: p.id, color })}
                  >
                    {t[color]}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </Card>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'flip' })}>{t.flip}</Btn>
        </>
      ),
    };
  }
  const called = Object.keys(s.calls).length > 0;
  const line = !called ? t.rbNone : s.sweep ? t.rbSweep : s.payers.length ? t.rbMiss : t.rbHit;
  const color = s.card!.suit === 'heart' || s.card!.suit === 'diamond' ? t.red : t.black;
  return {
    say: `${color}. ${line}`,
    body: (
      <Card face={s.card} class="dealt">
        <h1 class="prompt big">{color}.</h1>
        <p class="line">{line}</p>
        {s.payers.length > 0 ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : <p class="fine">{t.nobody}</p>}
      </Card>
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
