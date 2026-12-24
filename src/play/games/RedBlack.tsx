import { present } from '../../engine/house';
import type { RedBlack } from '../../engine/redblack';
import { Title } from '../../posters/type';
import { Bill, Btn, CardFace, Name, PayList, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function redBlackView({ s, ctx, ledger, t, send }: ViewProps<RedBlack>): View {
  if (s.phase === 'call') {
    return {
      say: t.rbAsk,
      body: (
        <Bill key={`${s.turn}-call`}>
          <Who name={nameOf(ctx.players, s.turn)} does={t.dealer} />
          <Title class="title" size="hero">{t.rbAsk}</Title>
          <p class="help">{t.rbHelp}</p>
          <ul class="calls">
            {present(ctx.players).filter((p) => p.id !== s.turn).map((p) => (
              <li key={p.id}>
                <span class="nm"><Name of={p.name} among={ctx.players} /></span>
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
        </Bill>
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
  const red = s.card!.suit === 'heart' || s.card!.suit === 'diamond';
  const color = red ? t.red : t.black;
  return {
    paper: red ? 'red' : 'night',
    say: `${color}. ${line}`,
    body: (
      <Bill key="up">
        <div class="turned"><CardFace card={s.card!} /><Title class="title" size="result">{color}</Title></div>
        <p class="line">{line}</p>
        {s.payers.length > 0 ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : called && <p class="fine">{t.nobody}</p>}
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
