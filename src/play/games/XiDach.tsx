import { mayHit, mayStand, versus, worth, type Worth, type XiDach } from '../../engine/xidach';
import type { UI } from '../../i18n/ui';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { briefAt } from '../names';
import { Bill, Btn, CardFace, Name, RANK, Settle, SuitMark, Who, nameOf, payText } from '../parts';
import type { View, ViewProps } from './view';

const called = (w: Worth, t: UI) => (w.kind === 'points' ? String(w.points) : w.kind === 'bust' ? t.bust(w.points) : t.xdKind[w.kind]);

export function XiDachHand({ s, ...eyes }: { s: XiDach } & Eyes) {
  const { t, players, send } = eyes;
  const hand = s.hands[s.turn]!;
  const w = worth(hand);
  const more = mayHit(hand);
  const bank = s.turn === s.dealer;
  const note = bank ? t.youDeal : t.dealerIs(nameOf(players, s.dealer));
  return (
    <Private
      {...eyes} turn={s.turn} show={t.showCards} note={note}
      actions={
        more ? (
          <>
            <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
            <Btn disabled={!mayStand(hand)} onClick={() => send({ type: 'stand' })}>{t.stand}</Btn>
            <Btn onClick={() => send({ type: 'hit' })}>{t.hit}</Btn>
          </>
        ) : (
          <>
            <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
            <Btn kind="main" onClick={() => send({ type: 'stand' })}>{bank ? t.reveal : t.hidePass}</Btn>
          </>
        )
      }
    >
      <Who name={nameOf(players, s.turn)} does={t.onlyYou} />
      <div class="hand">{hand.map((c) => <CardFace key={`${c.rank}${c.suit}`} card={c} />)}</div>
      <Title class="title" size="result">{called(w, t)}</Title>
      <p class="line">{w.kind === 'points' ? (more ? (mayStand(hand) ? t.xdMayStand : t.xdTooLow) : t.xdFull) : t.xdHelp[w.kind]}</p>
      <p class="fine">{note}</p>
    </Private>
  );
}

export function xiDachView({ s, ctx, ledger, t, send }: ViewProps<XiDach>): View {
  const bank = worth(s.hands[s.dealer]!);
  const dealer = nameOf(ctx.players, s.dealer);
  const rows = ctx.players.filter((p) => p.id in s.hands).sort((a, b) => Number(b.id === s.dealer) - Number(a.id === s.dealer));
  const title = t.xdBank(briefAt(dealer, ctx.players.map((p) => p.name), 14), called(bank, t));
  return {
    say: `${title}. ${s.payers.map((id) => nameOf(ctx.players, id)).join(', ')}`,
    body: (
      <Bill key="result">
        <Title class="title">{title}</Title>
        <ul class="showdown">
          {rows.map((p) => {
            const w = worth(s.hands[p.id]!);
            const out = s.out.includes(p.id);
            const pays = s.payers.includes(p.id);
            const by = versus(w, bank);
            return (
              <li key={p.id} data-low={pays ? '' : undefined}>
                <span class="nm"><Name of={p.name} among={ctx.players} max={16} /></span>
                <span class="n">{out ? '–' : called(w, t)}</span>
                <span class="held">{!out && s.hands[p.id]!.map((c) => <span key={`${c.rank}${c.suit}`} data-suit={c.suit}>{RANK[c.rank]}<SuitMark suit={c.suit} /></span>)}</span>
                <span class="pay">{out ? t.sat : pays ? payText(p.id, ctx.players, ledger, t).text : p.id === s.dealer ? t.isDealer : by > 0 ? t.beatsBank : t.tied}</span>
              </li>
            );
          })}
        </ul>
        <p class="fine">{s.payers.length ? t.payNote : t.nobody}</p>
      </Bill>
    ),
    actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
  };
}
