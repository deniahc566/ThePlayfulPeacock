import { SYMBOLS, picking, type BauCua } from '../../engine/baucua';
import { present } from '../../engine/house';
import { SYMBOL } from '../../posters/symbols';
import { Title } from '../../posters/type';
import { Bill, Btn, Lid, Name, PayList, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

type Beast = (typeof SYMBOLS)[number];
const Beast = ({ s }: { s: Beast }) => (
  <svg class="sym" viewBox="-4 -4 108 108" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{SYMBOL.beast[s].map((d) => <path key={d} d={d} />)}</svg>
);

export function bauCuaView({ s, ctx, ledger, t, send }: ViewProps<BauCua>): View {
  const who = picking(s, ctx);
  const on = (sym: Beast) => present(ctx.players).filter((p) => s.picks[p.id] === sym);

  if (s.phase === 'result') {
    const picked = Object.values(s.picks).some(Boolean);
    const line = !picked ? t.bcNone : s.sweep ? t.bcSweep : s.payers.length ? t.bcMiss : t.bcHit;
    return {
      say: `${s.dice!.map((d) => t.sym[d]).join(', ')}. ${line}`,
      body: (
        <Bill key="result">
          <Title class="title">{s.dice!.map((d) => t.sym[d]).join(', ')}</Title>
          <div class="beasts">{s.dice!.map((d, i) => <span key={i} data-beast={d} style={{ '--i': i }}><Beast s={d} /></span>)}<Lid of="bowl" /></div>
          <p class="line">{line}</p>
          {s.payers.length ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : <p class="fine">{t.nobody}</p>}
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

  const title = who ? t.pickFor(nameOf(ctx.players, who)) : t.allIn;
  return {
    say: title,
    body: (
      <Bill>
        <Who name={nameOf(ctx.players, s.turn)} does={t.bowl} />
        <Title class="prompt title">{title}</Title>
        <div class="board">
          {SYMBOLS.map((sym) => (
            <button key={sym} type="button" data-beast={sym} disabled={!who} onClick={() => send({ type: 'pick', symbol: sym })}>
              <Beast s={sym} />
              <span>{t.sym[sym]}</span>
              <small>{on(sym).map((p) => <i key={p.id}><Name of={p.name} among={ctx.players} max={10} /></i>)}</small>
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
        <Btn kind="main" onClick={() => send({ type: 'lift' })}>{t.lift}</Btn>
      </>
    ),
  };
}
