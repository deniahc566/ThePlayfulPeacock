import { useState } from 'preact/hooks';
import { counts, onTable, raises, tally, type Liar } from '../../engine/liar';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Bill, Btn, Lid, Name, PayList, Settle, Who, nameOf } from '../parts';
import { Die } from './ShipCrew';
import type { View, ViewProps } from './view';

const FACES = [1, 2, 3, 4, 5, 6];

export function LiarBid({ s, ...eyes }: { s: Liar } & Eyes) {
  const { t, players, send } = eyes;
  const most = onTable(s);
  // Start from the smallest honest-looking step up. The first bid of a round starts from nothing.
  const [n, setN] = useState(s.bid ? Math.min(s.bid.n + 1, most) : 1);
  const [face, setFace] = useState<number | undefined>(s.bid?.face);
  const least = s.bid ? (s.bid.face < 6 ? s.bid.n : Math.min(s.bid.n + 1, most)) : 1;
  const ok = !!face && raises(s, { n, face });
  const said = s.bid ? t.liarSaid(nameOf(players, s.by), t.bidIs(s.bid.n, s.bid.face)) : undefined;
  return (
    <Private
      {...eyes} turn={s.turn} show={t.showDice} note={said ?? (s.again ? t.diceAgain : undefined)}
      actions={
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          {s.bid && <Btn onClick={() => send({ type: 'call-bluff' })}>{t.callBluff}</Btn>}
          <Btn kind="main" disabled={!ok} onClick={() => ok && send({ type: 'bid', n, face })}>{t.saying}</Btn>
        </>
      }
    >
      <Who name={nameOf(players, s.turn)} does={t.onlyYou} />
      <div class="dice five">{s.hands[s.turn]!.map((v, i) => <Die key={i} v={v} i={i} />)}</div>
      <p class="line">{t.liarWild(most)}</p>
      {said && <><Title class="title">{said}</Title><p class="line">{t.liarDoubt}</p></>}
      <p class="ask">{s.bid ? t.liarRaise : t.liarAsk}</p>
      <div class="dial small" role="group" aria-label={t.liarHowMany}>
        <button type="button" aria-label={t.fewer} disabled={n <= least} onClick={() => setN(n - 1)}>−</button>
        <output>{t.diceN(n)}</output>
        <button type="button" aria-label={t.oneMore} disabled={n >= most} onClick={() => setN(n + 1)}>+</button>
      </div>
      <div class="faces" role="group" aria-label={t.liarFace}>
        {FACES.map((v) => <button key={v} type="button" aria-label={String(v)} aria-pressed={v === face} disabled={!raises(s, { n, face: v })} onClick={() => setFace(v)}><Die v={v} /></button>)}
      </div>
    </Private>
  );
}

export function liarView({ s, ctx, ledger, t, send }: ViewProps<Liar>): View {
  const { n, face } = s.bid!;
  const found = tally(s, face);
  const title = t.liarFound(t.bidIs(found, face));
  const ones = face === 1 ? 0 : tally(s, 1);
  const line = `${ones ? `${t.liarOnes(ones)} ` : ''}${t.liarBid(nameOf(ctx.players, s.by), t.bidIs(n, face), found >= n)}`;
  return {
    say: `${title}. ${line}`,
    body: (
      <Bill key="open">
        <Title class="title">{title}</Title>
        <p class="line">{line}</p>
        <ul class="cups">
          {ctx.players.filter((p) => p.id in s.hands).map((p) => (
            <li key={p.id}>
              <span class="nm"><Name of={p.name} among={ctx.players} /></span>
              <span class="dice spill">{s.hands[p.id]!.map((v, i) => <Die key={i} v={v} dim={!counts(v, face)} />)}<Lid of="cup" /></span>
            </li>
          ))}
        </ul>
        {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
      </Bill>
    ),
    actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
  };
}
