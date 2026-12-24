import { decks, find } from '../../data/decks';
import { payKind } from '../../engine/house';
import type { Truth } from '../../engine/truth';
import { Bill, Btn, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function truthView({ s, ctx, ledger, t, lang, send }: ViewProps<Truth>): View {
  const q = find(decks.questions, s.questionId)?.[lang] ?? '';
  const player = ctx.players.find((p) => p.id === s.turn)!;
  const kind = payKind(player, ledger, Date.now());
  return {
    say: `${player.name}. ${q}`,
    body: (
      <Bill key={s.questionId}>
        <Who name={nameOf(ctx.players, s.turn)} />
        <div class="ticket"><Say>{q}</Say></div>
      </Bill>
    ),
    actions: (
      <div class="three exits">
        <Btn kind="main" onClick={() => send({ type: 'answer' })}>{t.answered}</Btn>
        <Btn onClick={() => send({ type: 'sip' })}>{{ sip: t.sipOne, soft: t.sipSoft, rest: t.sipRest }[kind]}</Btn>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
      </div>
    ),
  };
}
