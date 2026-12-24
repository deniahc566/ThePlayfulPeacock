import { present } from '../../engine/house';
import { CREW, MAX_ROLLS, cargo, type Ship } from '../../engine/ship';
import { Btn, Card, nameOf, payText } from '../parts';
import type { View, ViewProps } from './view';

const PIPS: Record<number, [number, number][]> = {
  1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]],
  5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]],
};
export const Die = ({ v, ghost, tumble, i = 0 }: { v?: number; ghost?: boolean; tumble?: boolean; i?: number }) => (
  <svg class="die" data-ghost={ghost ? '' : undefined} data-tumble={tumble ? '' : undefined} style={{ '--i': i }} viewBox="0 0 48 48" width="48" height="48" role="img" aria-label={ghost ? '–' : String(v ?? '–')}>
    <rect x="1.500" y="1.500" width="45" height="45" rx="10" />
    {v && PIPS[v]!.map(([x, y]) => <circle key={`${x}${y}`} cx={x * 12} cy={y * 12} r="4.200" />)}
  </svg>
);

export function shipView({ s, ctx, ledger, t, send }: ViewProps<Ship>): View {
  const name = nameOf(ctx.players, s.turn);

  if (s.phase === 'result') {
    const rows = present(ctx.players).filter((p) => p.id in s.scores).sort((a, b) => (s.scores[b.id] ?? -1) - (s.scores[a.id] ?? -1));
    return {
      say: s.payers.length ? s.payers.map((id) => nameOf(ctx.players, id)).join(', ') : t.level0,
      body: (
        <Card class="dealt">
          <h1 class="title">{t.shipRound}</h1>
          <ol class="scores">
            {rows.map((p) => (
              <li key={p.id} data-low={s.payers.includes(p.id) ? '' : undefined}>
                <span class="nm">{p.name}</span>
                <span class="n">{s.scores[p.id] ?? t.sat}</span>
                {s.payers.includes(p.id) && <span class="pay">{payText(p.id, ctx.players, ledger, t).text}</span>}
              </li>
            ))}
          </ol>
          <p class="fine">{s.payers.length ? t.payNote : t.level0}</p>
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

  const done = s.phase === 'done';
  const score = cargo(s);
  const status = done ? (s.aboard === 3 ? t.cargoIs(score) : t.noCrew) : s.rolls === 0 ? t.rollFirst : t.need[s.aboard]!;
  const before = present(ctx.players).filter((p) => p.id !== s.turn && typeof s.scores[p.id] === 'number');
  const low = before.length ? before.reduce((a, b) => (s.scores[b.id]! < s.scores[a.id]! ? b : a)) : undefined;
  const loose = s.rolls === 0 ? Array.from({ length: 5 }, () => undefined) : s.loose;

  return {
    say: `${name}. ${status}`,
    body: (
      <Card>
        <h1 class="title">{name}</h1>
        <p class="line">{status}</p>
        <div class="felt">
          <div class="berths">
            {CREW.map((v, i) => (
              <div key={v} class="berth">
                <Die v={v} ghost={s.aboard <= i} />
                <span>{t.shipSlots[i]}</span>
              </div>
            ))}
          </div>
          <div class="loose" data-cargo={s.aboard === 3 ? '' : undefined}>
            {loose.map((v, i) => <Die key={`${s.rolls}-${i}`} v={v} ghost={v === undefined} tumble={v !== undefined && !done} i={i} />)}
            {s.aboard === 3 && <span class="cargo">{t.cargo} <b>{score}</b></span>}
          </div>
        </div>
        <p class="fine center">
          {done ? '' : t.rollsLeft(MAX_ROLLS - s.rolls)}
          {low && <span class="low">{t.toBeat}: {low.name}, {s.scores[low.id]}</span>}
        </p>
      </Card>
    ),
    actions: done ? (
      <Btn kind="main" onClick={() => send({ type: 'next' })}>{t.pass}</Btn>
    ) : s.aboard === 3 ? (
      <>
        <Btn onClick={() => send({ type: 'roll' })}>{t.rollAgain}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'stop' })}>{t.keep}</Btn>
      </>
    ) : (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.sitOut}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'roll' })}>{s.rolls ? t.rollAgain : t.roll}</Btn>
      </>
    ),
  };
}
