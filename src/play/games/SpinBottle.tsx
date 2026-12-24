import { decks, find } from '../../data/decks';
import type { Bottle } from '../../engine/bottle';
import { present } from '../../engine/house';
import { Btn, Card, initial, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function bottleView({ s, ctx, t, lang, send }: ViewProps<Bottle>, settled: boolean): View {
  const people = present(ctx.players);
  const target = nameOf(ctx.players, s.target);
  if (s.phase === 'card') {
    const text = find(decks.bottle[s.kind!], s.promptId)?.[lang] ?? '';
    return {
      say: `${target}. ${text}`,
      lit: s.target,
      body: (
        <Card class="dealt">
          <p class="who"><b>{target}</b></p>
          <h1 class="title">{s.kind === 'truths' ? t.vice.truth : t.vice.dare}</h1>
          <p class="prompt big">{text}</p>
        </Card>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.did}</Btn>
        </>
      ),
    };
  }
  const landed = s.phase === 'picked' && settled;
  const spinning = s.phase === 'picked' && !settled;
  return {
    say: landed ? t.bottleTo(target) : spinning ? '' : nameOf(ctx.players, s.turn),
    lit: landed ? s.target : s.turn,
    body: (
      <div class="wheel">
        <h1 class="title on-dark">{landed ? t.bottleTo(target) : nameOf(ctx.players, s.turn)}</h1>
        <div class="ring" aria-hidden="true">
          {people.map((p, i) => (
            <span key={p.id} style={{ '--at': `${(360 / people.length) * i}deg` }} data-hit={landed && p.id === s.target ? '' : undefined}>{initial(p.name)}</span>
          ))}
          <svg viewBox="0 0 100 100" style={{ transform: `rotate(${s.angle}deg)` }} data-still={s.phase === 'idle' ? '' : undefined}>
            <path d="M46 8h8v5h-1.500v17c0 6 7.5 9 7.5 18v40a5 5 0 0 1-5 5H45a5 5 0 0 1-5-5V48c0-9 7.5-12 7.5-18V13H46z" fill="#1d5547" stroke="#0c2a23" stroke-width="1.5" />
            <path d="M43.5 52v32" stroke="#7fc0a8" stroke-width="2.5" stroke-linecap="round" opacity=".7" />
            <path d="M40 58h20v20H40z" fill="#efe6d2" /><path d="M43 63h14M43 68h14M43 73h14" stroke="#1a1220" stroke-width="1.2" opacity=".7" />
            <path d="M45.5 5h9v5h-9z" fill="#f2b45c" />
          </svg>
        </div>
      </div>
    ),
    actions: landed ? (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'choose', kind: 'truths' })}>{t.vice.truth}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'choose', kind: 'dares' })}>{t.vice.dare}</Btn>
      </>
    ) : (
      <Btn kind="main" disabled={spinning} onClick={() => send({ type: 'spin' })}>{t.spinBottle}</Btn>
    ),
  };
}
