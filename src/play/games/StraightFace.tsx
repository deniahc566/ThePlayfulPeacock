import { decks, find } from '../../data/decks';
import type { Face } from '../../engine/face';
import { Mouth } from '../things';
import { Bill, Btn, NamePicker, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function faceView({ s, ctx, ledger, t, lang, send }: ViewProps<Face>): View {
  const [a, b] = [nameOf(ctx.players, s.turn), nameOf(ctx.players, s.target)];
  const line = find(decks.face.lines, s.lineId)?.[lang] ?? '';
  const way = t.faceWay(find(decks.face.ways, s.wayId)?.[lang] ?? '');
  return {
    say: `${a} ${t.faceTo(b)}. “${line}” ${way}`,
    body: (
      <Bill key={s.lineId + s.wayId}>
        <Who name={a} does={t.faceTo(b)} />
        <Say>{`“${line}”`}</Say>
        <Mouth laughs={s.payers.length > 0} />
        <p class="said">{way}</p>
        <p class="line">{t.faceAgain(a, b)}</p>
        <NamePicker ask={t.faceAsk} people={ctx.players.filter((p) => p.id === s.turn || p.id === s.target)} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{s.payers.length ? t.took : t.faceNone}</Btn>
      </>
    ),
  };
}
