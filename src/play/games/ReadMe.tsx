import { decks, find } from '../../data/decks';
import { readers, type ReadMe } from '../../engine/readme';
import { Private, type Eyes } from '../Private';
import { Slip } from '../things';
import { Bill, Btn, Name, PayList, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const SIDES = ['a', 'b'] as const;
const pick = (id: string, side: 'a' | 'b') => find(decks.readMe, id)?.picks?.[side === 'a' ? 0 : 1];

/** The answer goes in with one tap. A slip can be taken back with Undo until the table has counted. */
export function ReadMePick({ s, ...eyes }: { s: ReadMe } & Eyes) {
  const { t, lang, send } = eyes;
  return (
    <Private {...eyes} turn={s.turn} actions={<><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn onClick={() => send({ type: 'swap' })}>{t.newQ}</Btn></>}>
      <p class="line">{t.rmHonest}</p>
      <Say>{find(decks.readMe, s.questionId)?.[lang] ?? ''}</Say>
      <div class="orders">{SIDES.map((side) => <button key={side} type="button" onClick={() => send({ type: 'lock', side })}>{pick(s.questionId, side)?.[lang]}</button>)}</div>
    </Private>
  );
}

export function readMeView({ s, ctx, ledger, t, lang, send }: ViewProps<ReadMe>): View {
  const name = nameOf(ctx.players, s.turn);
  const q = find(decks.readMe, s.questionId)?.[lang] ?? '';
  if (s.phase === 'guess') {
    const left = readers(s, ctx).filter((p) => !s.calls[p.id]).length;
    return {
      say: `${t.rmWhat(name)} ${q} A: ${pick(s.questionId, 'a')?.[lang]}. B: ${pick(s.questionId, 'b')?.[lang]}`,
      body: (
        <Bill key={s.questionId}>
          <Who name={name} does={t.rmDid} />
          <Say>{q}</Say>
          <div class="sides">{SIDES.map((side) => <span key={side}><b>{t[side]}</b>{pick(s.questionId, side)?.[lang]}</span>)}</div>
          <ul class="calls">
            {readers(s, ctx).map((p) => (
              <li key={p.id}>
                <span class="nm"><Name of={p.name} among={ctx.players} /></span>
                {SIDES.map((side) => <button key={side} type="button" class="call" data-side={side} aria-pressed={s.calls[p.id] === side} aria-label={`${p.name}: ${t[side]}`} onClick={() => send({ type: 'call', player: p.id, side })}>{t[side]}</button>)}
              </li>
            ))}
          </ul>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'reveal' })}>{left && left < readers(s, ctx).length ? t.rmShort(left) : t.rmReveal}</Btn></>,
    };
  }
  const side = s.answer ?? 'a';
  const told = pick(s.questionId, side)?.[lang] ?? '';
  const line = !Object.keys(s.calls).length ? t.noGuess : s.payers[0] === s.turn ? t.rmOpen(name) : '';
  return {
    say: `${name}: ${told}. ${line}`,
    body: (
      <Bill key="told">
        <Who name={name} does={t.rmPicked} />
        <p class="line">{q}</p>
        <Slip side={side} letter={t[side]}>{told}</Slip>
        {line && <p class="line">{line}</p>}
        {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
      </Bill>
    ),
    actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
  };
}
