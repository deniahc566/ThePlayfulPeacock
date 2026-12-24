import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Tap } from '../../engine/tap';
import { Bill, Btn, NamePicker, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function tapView({ s, ctx, ledger, t, lang, send }: ViewProps<Tap>): View {
  const never = s.id !== 'most-likely-to';
  const deck = { 'never-have-i-ever': decks.never, 'never-after-dark': decks.neverDark, 'most-likely-to': decks.likely }[s.id];
  const p = find(deck, s.promptId)?.[lang] ?? '';
  // "Most likely" cards are whole questions, because Vietnamese puts the last word of the frame in the middle.
  const text = never ? `${t.neverLead} ${p}.` : p;
  return {
    say: text,
    body: (
      <Bill key={s.promptId}>
        <Who name={nameOf(ctx.players, s.turn)} does={t.reads} />
        <Say>{text}</Say>
        {!never && <p class="line">{t.countPoint}</p>}
        <NamePicker ask={never ? t.neverAsk : t.likelyAsk} people={present(ctx.players)} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ),
  };
}
