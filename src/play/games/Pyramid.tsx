import { present } from '../../engine/house';
import { ROWS, claimants, type Pyramid } from '../../engine/pyramid';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Bill, Btn, CardFace, Names, PayList, RANK, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function PyramidLook({ s, ...eyes }: { s: Pyramid } & Eyes) {
  const { t, players, send } = eyes;
  return (
    <Private {...eyes} turn={s.turn} show={t.showCards} actions={<Btn kind="main" onClick={() => send({ type: 'seen' })}>{t.hidePass}</Btn>}>
      <Who name={nameOf(players, s.turn)} does={t.onlyYou} />
      <Title class="title">{t.pyLook}</Title>
      <div class="hand four">{s.hands[s.turn]!.map((c) => <CardFace key={`${c.rank}${c.suit}`} card={c} />)}</div>
      <p class="line">{t.pyLookBody}</p>
    </Private>
  );
}

/** Drawn from the top down, though it is played from the bottom up. */
export function Tower({ s }: { s: Pick<Pyramid, 'tower' | 'at'> }) {
  let from = 0;
  const rows = ROWS.map((n) => ({ n, from: (from += n) - n })).reverse();
  return (
    <div class="tower" aria-hidden="true">
      {rows.map((r) => (
        <div key={r.n}>
          {Array.from({ length: r.n }, (_, i) => r.from + i).map((i) => <i key={i} data-up={i < s.at ? 'past' : i === s.at ? 'now' : undefined}>{i <= s.at && RANK[s.tower[i]!.rank]}</i>)}
        </div>
      ))}
    </div>
  );
}

export function pyramidView({ s, ctx, ledger, t, send, onExit, onRestart }: ViewProps<Pyramid>): View {
  const here = present(ctx.players);
  const rank = RANK[s.tower[s.at]!.rank]!;
  const by = nameOf(ctx.players, s.by);
  const to = nameOf(ctx.players, s.to);
  switch (s.phase) {
    case 'claim':
      return {
        say: t.giveWho(by),
        body: <Bill key="claim"><Who name={by} does={t.hasRank(rank)} /><Title class="title">{t.giveAsk}</Title><Names ask={t.giveAsk} people={here.filter((p) => p.id !== s.by)} onTap={(player) => send({ type: 'hand', player })} /></Bill>,
        actions: <Btn onClick={() => send({ type: 'skip' })}>{t.goBack}</Btn>,
      };
    case 'face':
      return {
        say: t.pyFace(by, rank, to),
        body: (
          <Bill key="face">
            <Who name={to} does={t.turn} />
            <Title class="title">{t.saysHas(by, rank)}</Title>
            <p class="line">{t.pyFaceBody}</p>
            <PayList ids={[s.to!]} players={ctx.players} ledger={ledger} t={t} />
          </Bill>
        ),
        actions: (
          <>
            <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
            <Btn onClick={() => send({ type: 'call-bluff' })}>{t.callBluff}</Btn>
            <Btn onClick={() => send({ type: 'take' })}>{t.takeIt}</Btn>
          </>
        ),
      };
    case 'proof': {
      const title = s.proof ? t.pyHonest(by) : t.pyBluff(by);
      const line = s.proof ? t.pySpent : s.shown?.[s.by!]?.includes(s.tower[s.at]!.rank) ? t.pyGone(rank) : undefined;
      return {
        say: title,
        body: (
          <Bill key="proof">
            <div class={s.proof ? 'turned' : 'turned bare'}>{s.proof && <CardFace card={s.proof} />}<Title class="title">{title}</Title></div>
            {line && <p class="line">{line}</p>}
            {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
          </Bill>
        ),
        actions: <Settle due={s.payers.length > 0} t={t} send={send} next={t.onward} />,
      };
    }
    case 'end':
      return {
        say: t.pyEnd,
        body: <Bill key="end"><Title class="title">{t.pyEnd}</Title><Tower s={s} /></Bill>,
        actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.playAgain}</Btn></>,
      };
    default: {
      const may = claimants(s, ctx);
      const title = t.whoHas(rank);
      return {
        say: title,
        body: (
          <Bill key={`up-${s.at}`}>
            <Tower s={s} />
            <Title class="title">{title}</Title>
            <p class="line">{t.pyUp}</p>
            <Names ask={title} people={here.filter((p) => may.includes(p.id))} onTap={(player) => send({ type: 'claim', player })} />
          </Bill>
        ),
        actions: <Btn kind="main" onClick={() => send({ type: 'next-card' })}>{s.at + 1 < s.tower.length ? t.nextCard : t.finish}</Btn>,
      };
    }
  }
}
