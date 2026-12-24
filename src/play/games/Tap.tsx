import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Tap } from '../../engine/tap';
import { Btn, Card, NamePicker, nameOf } from '../parts';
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
      <Card key={s.promptId} class="dealt">
        <p class="who drawn-by"><b>{nameOf(ctx.players, s.turn)}</b> <span>{t.reads}</span></p>
        <h1 class="prompt big">{lead} {p}{end}</h1>
        <NamePicker ask={never ? t.neverAsk : t.likelyAsk} people={present(ctx.players)} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
      </Card>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ),
  };
}
