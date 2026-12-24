import { decks, find } from '../../data/decks';
import type { Bottle } from '../../engine/bottle';
import { present } from '../../engine/house';
import { Shout } from '../../posters/type';
import { Bill, Btn, Say, Who, initial, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function bottleView({ s, ctx, t, lang, send }: ViewProps<Bottle>, settled: boolean): View {
  const people = present(ctx.players);
  const target = nameOf(ctx.players, s.target);
  if (s.phase === 'card') {
    const text = find(decks.bottle[s.kind!], s.promptId)?.[lang] ?? '';
    return {
      say: `${target}. ${text}`,
      paper: s.kind === 'truths' ? 'rose' : 'amber',
      body: (
        <Bill key={s.promptId}>
          <Who name={target} />
          <Shout class="title" max={150} box={0.4}>{s.kind === 'truths' ? t.vice.truth : t.vice.dare}</Shout>
          <Say as="p" tall={230}>{text}</Say>
        </Bill>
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
    body: (
      <Bill class="wheel">
        <Shout class="title" max={84} box={0.4}>{landed ? t.bottleTo(target) : nameOf(ctx.players, s.turn)}</Shout>
        <div class="ring" aria-hidden="true">
          {people.map((p, i) => (
            <span key={p.id} style={{ '--at': `${(360 / people.length) * i}deg` }} data-hit={landed && p.id === s.target ? '' : undefined}>{initial(p.name)}</span>
          ))}
          <svg viewBox="-110 -260 220 520" style={{ transform: `rotate(${s.angle}deg)` }} data-still={s.phase === 'idle' ? '' : undefined}>
            <path d="M-26-236H26V-120C26-84 74-70 74-14V206A26 26 0 0 1 48 232H-48A26 26 0 0 1-74 206V-14C-74-70-26-84-26-120Z" fill="var(--bright)" />
            <path d="M-36-256H36V-222H-36Z" fill="var(--amber)" /><path d="M-74 28H74V144H-74Z" fill="var(--red)" />
          </svg>
        </div>
      </Bill>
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
