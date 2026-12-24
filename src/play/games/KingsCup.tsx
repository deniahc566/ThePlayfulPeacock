import { gameById } from '../../data';
import { present } from '../../engine/house';
import { payersOf, standing, type Kings } from '../../engine/kings';
import { Title } from '../../posters/type';
import { briefAt } from '../names';
import { Bill, Btn, CardFace, NamePicker, Names, PayList, RANK, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** The ring from the poster: every card still to come. There is no cup in the middle, only how many are left. */
const Ring = ({ left, small }: { left: number; small: boolean }) => (
  <svg class={small ? 'circle small' : 'circle'} viewBox="0 0 400 400" aria-hidden="true">
    {Array.from({ length: 52 }, (_, i) => <rect key={i} x="-9" y="-190" width="18" height="58" transform={`translate(200 200) rotate(${(i / 52) * 360})`} fill={i >= left ? 'none' : 'var(--ink)'} stroke="var(--ink)" stroke-width="2" stroke-opacity={i >= left ? 0.3 : 1} />)}
    <text x="200" y="238" text-anchor="middle">{left}</text>
  </svg>
);

export function kingsView({ s, ctx, ledger, t, lang, send, onExit, onRestart }: ViewProps<Kings>): View {
  const name = nameOf(ctx.players, s.turn);
  const people = present(ctx.players);
  const paying = payersOf(s, ctx);
  const rows = ([[t.thumbNow, s.thumb], [t.ruleBy, s.rule], [t.questionNow, s.asker]] as const).filter(([, id]) => id);
  const short = (id?: string) => briefAt(nameOf(ctx.players, id), ctx.players.map((p) => p.name), 18);
  const inForce = (rows.length > 0 || s.pair) && (
    <dl class="standing">
      {rows.map(([what, id]) => <div key={what}><dt>{what}</dt><dd>{short(id)}</dd></div>)}
      {s.pair && <div><dt>{t.pairNow}</dt><dd>{s.pair.map(short).join(' + ')}</dd></div>}
    </dl>
  );
  const pick = (ask: string) => <NamePicker ask={ask} people={people} on={paying} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />;

  if (s.phase === 'end') {
    return {
      say: t.kingsEnd,
      body: <Bill key="end"><Title class="title">{t.kingsEnd}</Title><p class="line">{t.kingsEndBody}</p></Bill>,
      actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.again}</Btn></>,
    };
  }
  if (s.phase === 'foul') {
    return { say: t.owesAsk, body: <Bill key="foul"><Title class="title">{t.owesAsk}</Title>{inForce}{pick(t.whoPays)}</Bill>, actions: <Settle due t={t} send={send} /> };
  }
  if (s.phase === 'back') {
    return {
      say: name,
      body: (
        <Bill key={`${s.turn}-back`}>
          <Title class="title">{name}</Title>
          <Ring left={s.deck.length} small={!!inForce} />
          {s.kings > 0 && <p class="line">{t.kingsUp(s.kings)}</p>}
          {inForce}
          {standing(s) && <button type="button" class="text" onClick={() => send({ type: 'foul' })}>{t.owes}</button>}
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'draw' })}>{t.draw}</Btn></>,
    };
  }

  const { rank } = s.card!;
  const last = rank === 13 && s.kings === 4;
  // The same words as on the rule page. Only the King says less: which of the four it is, the phone knows.
  const law = rank === 13 ? (last ? t.kingLast : t.kingToast) : gameById('kings-cup').table!.find((r) => r.on === RANK[rank])![lang];
  const picks = [2, 4, 6, 7, 9, 10].includes(rank);
  return {
    say: `${name} ${t.drew(RANK[rank]!)}. ${law}`,
    body: (
      <Bill key={`${s.turn}-${s.deck.length}`}>
        <div class={picks || rank === 8 ? 'turned low' : 'turned'}><CardFace card={s.card!} /><div><Who name={name} /><Title class="title">{t.drew(RANK[rank]!)}</Title></div></div>
        <Say as="p">{law}</Say>
        {[5, 8, 11, 12].includes(rank) && <p class="line">{t.lasts(RANK[rank]!)}</p>}
        {rank === 8 && <Names ask={t.dTitle[8]!} people={people.filter((p) => p.id !== s.turn)} on={s.pair ? [...s.pair] : []} onTap={(player) => send({ type: 'partner', player })} />}
        {picks && pick(t.whoPays)}
        {rank === 3 && <PayList ids={paying} players={ctx.players} ledger={ledger} t={t} />}
        {(rank === 1 || last) && <p class="fine">{t.payNote}</p>}
      </Bill>
    ),
    actions: <Settle due={picks || paying.length > 0} t={t} send={send} next={t.onward} />,
  };
}
