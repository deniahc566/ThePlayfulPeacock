import { SYMBOLS, picking, type BauCua } from '../../engine/baucua';
import { present } from '../../engine/house';
import { Btn, Card, PayList, nameOf } from '../parts';
import { Symbol } from './symbols';
import type { View, ViewProps } from './view';

export function bauCuaView({ s, ctx, ledger, t, send }: ViewProps<BauCua>): View {
  const who = picking(s, ctx);
  const on = (sym: (typeof SYMBOLS)[number]) => present(ctx.players).filter((p) => s.picks[p.id] === sym);

  if (s.phase === 'result') {
    const picked = Object.values(s.picks).some(Boolean);
    const line = !picked ? t.bcNone : s.payers.length ? t.bcMiss : t.bcHit;
    return {
      say: `${s.dice!.map((d) => t.sym[d]).join(', ')}. ${line}`,
      body: (
        <Card class="dealt">
          <h1 class="title">{s.dice!.map((d) => t.sym[d]).join(', ')}</h1>
          <div class="felt"><div class="loose three-dice">{s.dice!.map((d, i) => <span key={i} class="symdie" data-tumble style={{ '--i': i }}><Symbol s={d} size={44} /></span>)}</div></div>
          <p class="line">{line}</p>
          {s.payers.length ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : <p class="fine">{t.nobody}</p>}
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

  const title = who ? t.pickFor(nameOf(ctx.players, who)) : t.allIn;
  return {
    say: title,
    lit: who ?? s.turn,
    body: (
      <Card>
        <p class="who"><b>{nameOf(ctx.players, s.turn)}</b> <span>{t.bowl}</span></p>
        <h1 class="prompt">{title}</h1>
        <div class="board">
          {SYMBOLS.map((sym) => (
            <button key={sym} type="button" disabled={!who} onClick={() => send({ type: 'pick', symbol: sym })}>
              <Symbol s={sym} />
              <span>{t.sym[sym]}</span>
              <small>{on(sym).map((p) => p.name).join(', ')}</small>
            </button>
          ))}
        </div>
      </Card>
    ),
    actions: who ? (
      <Btn onClick={() => send({ type: 'pass-pick' })}>{t.sitThis}</Btn>
    ) : (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'lift' })}>{t.lift}</Btn>
      </>
    ),
  };
}
