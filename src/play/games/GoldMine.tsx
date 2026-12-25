import { present } from '../../engine/house';
import { CAVES, met, type Mine } from '../../engine/mine';
import { Title } from '../../posters/type';
import { Cave, Heap } from '../Cave';
import { Bill, Btn, Name, Names, PayList, Settle, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** Everybody decides at once with a hand in the air. The phone turns the cards and does the sums. */
export function mineView({ s, ctx, ledger, t, send, onExit, onRestart }: ViewProps<Mine>): View {
  const people = present(ctx.players);
  const rich = [...people].sort((a, b) => (s.bank[b.id] ?? 0) - (s.bank[a.id] ?? 0));
  const top = s.bank[rich[0]?.id ?? ''] ?? 0;
  const held = (
    <ol class="haul" data-many={rich.length > 5 ? '' : undefined}>
      {rich.map((p) => <li key={p.id} data-top={top > 0 && (s.bank[p.id] ?? 0) === top ? '' : undefined}><span class="nm"><Name of={p.name} among={people} /></span><b>{s.bank[p.id] ?? 0}</b></li>)}
    </ol>
  );

  if (s.phase === 'end') {
    const winners = rich.filter((p) => (s.bank[p.id] ?? 0) === top).map((p) => p.name).join(', ');
    return {
      say: t.mineRich(winners, top),
      body: <Bill key="end"><Heap /><Title class="title">{t.mineRich(winners, top)}</Title>{held}</Bill>,
      actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.playAgain}</Btn></>,
    };
  }
  const next = s.cave < CAVES ? t.mineNext : t.mineCount;
  if (s.phase === 'caught') {
    const it = t.perils[s.path.at(-1)!.danger!];
    return {
      say: `${t.mineAgain(it)} ${s.payers.map((id) => nameOf(ctx.players, id)).join(', ')}`,
      body: <Bill key={`caught-${s.cave}`}><Cave s={s} t={t} /><Title class="title">{t.mineAgain(it)}</Title><p class="line">{t.mineLost(s.hand)}</p><PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /></Bill>,
      actions: <Settle due={s.payers.length > 0} t={t} send={send} next={next} />,
    };
  }
  if (s.phase === 'out') {
    return {
      say: t.mineOut,
      body: <Bill key={`out-${s.cave}`}><Title class="title">{t.mineOut}</Title><p class="line">{t.mineSafe}</p>{held}</Bill>,
      actions: <Btn kind="main" onClick={() => send({ type: 'settle' })}>{next}</Btn>,
    };
  }
  const seen = met(s).map((d) => t.perils[d]);
  const inside = people.filter((p) => s.inside.includes(p.id));
  return {
    say: `${t.mineHand(s.hand)}. ${t.mineAsk}`,
    body: (
      <Bill key={`walk-${s.cave}`}>
        <Cave s={s} t={t} />
        <Title class="title">{t.mineAsk}</Title>
        {/* What a danger does is told before the first one, and from then on by its name. */}
        <p class="line" data-long={!seen.length && s.cave === 1 ? '' : undefined}>{seen.length ? t.mineWarn(seen) : s.cave === 1 ? `${t.mineShow} ${t.mineRule}` : t.mineShow}</p>
        <p class="ask">{t.mineTap}</p>
        <Names tight ask={t.mineTap} people={inside} on={s.leaving} under={() => t.mineKeep(s.hand)} onTap={(player) => send({ type: 'leave', player })} />
      </Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.mineAll}</Btn><Btn kind="main" onClick={() => send({ type: 'flip' })}>{s.leaving.length === s.inside.length ? t.mineClose : t.mineFlip}</Btn></>,
  };
}
