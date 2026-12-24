import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Tap } from '../../engine/tap';
import { Bill, Btn, NamePicker, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function tapView({ s, ctx, ledger, t, lang, send }: ViewProps<Tap>): View {
  const never = s.id !== 'most-likely-to';
  const deck = { 'never-have-i-ever': decks.never, 'never-after-dark': decks.neverDark, 'most-likely-to': decks.likely }[s.id];
  const p = find(deck, s.promptId)?.[lang] ?? '';
  const lead = never ? t.neverLead : t.likelyLead;
  const end = never ? '.' : lang === 'vi' ? ' nhất?' : '?';
  return {
    say: `${lead} ${p}${end}`,
    body: (
      <Bill key={s.promptId}>
        <Who name={nameOf(ctx.players, s.turn)} does={t.reads} />
        <Say tall={230}>{`${lead} ${p}${end}`}</Say>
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
