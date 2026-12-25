import { useState } from 'preact/hooks';
import { MIA, higher, type Mia } from '../../engine/mia';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Bill, Btn, Lid, PayList, Settle, Who, nameOf } from '../parts';
import { Die } from './ShipCrew';
import type { View, ViewProps } from './view';

const Pair = ({ score }: { score: number }) => <div class="dice"><Die v={Math.floor(score / 10)} /><Die v={score % 10} i={1} /><Lid of="cup" /></div>;

/** Under the cup: what is there, and what you are going to say it is. */
export function MiaClaim({ s, ...eyes }: { s: Mia } & Eyes) {
  const { t, players, send } = eyes;
  const open = higher(s.said);
  const [say, setSay] = useState<number>();
  return (
    <Private
      {...eyes} turn={s.turn} show={t.showDice} title={s.kept ? t.keepPhone(nameOf(players, s.turn)) : undefined} note={s.said ? t.miaBeat(nameOf(players, s.by), s.said) : s.again ? t.diceAgain : undefined}
      actions={<><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" disabled={!say} onClick={() => say && send({ type: 'say', value: say })}>{say ? t.sayIt(say) : t.saying}</Btn></>}
    >
      <Who name={nameOf(players, s.turn)} does={t.onlyYou} />
      <div class="under"><Pair score={s.score} /><Title class="title" size="hero">{String(s.score)}</Title></div>
      <p class="line">{s.said ? t.miaBeat(nameOf(players, s.by), s.said) : t.miaFirst}</p>
      <div class="ladder" role="group" aria-label={t.miaAsk}>
        {open.map((v) => <button key={v} type="button" aria-pressed={v === say} onClick={() => setSay(v)}>{v}</button>)}
      </div>
      <p class="fine">{t.miaOrder}</p>
    </Private>
  );
}

export function miaView({ s, ctx, ledger, t, send }: ViewProps<Mia>): View {
  const name = nameOf(ctx.players, s.turn);
  const by = nameOf(ctx.players, s.by);
  if (s.phase === 'open') {
    const title = s.folded ? t.miaFolded(name) : t.miaWas(s.score);
    const line = s.folded ? t.miaFoldedBody : t.miaSaid(by, s.said!, s.payers[0] === s.by);
    return {
      say: `${title} ${line}`,
      body: (
        <Bill key="open">
          <Title class="title">{title}</Title>
          {!s.folded && <Pair score={s.score} />}
          <p class="line">{line}</p>
          {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
        </Bill>
      ),
      actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
    };
  }
  const mia = s.said === MIA;
  return {
    say: `${name}. ${t.says(by)} ${s.said}`,
    body: (
      <Bill key={`face-${s.turn}`}>
        <Who name={name} does={t.turn} />
        <p class="line">{t.says(by)}</p>
        <Title size="result">{String(s.said)}</Title>
        <p class="line">{mia ? t.miaTop : t.miaFace(s.said!)}</p>
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn onClick={() => send({ type: 'doubt' })}>{t.liftCup}</Btn>
        {mia ? <Btn onClick={() => send({ type: 'fold' })}>{t.fold}</Btn> : <Btn onClick={() => send({ type: 'trust' })}>{t.believe}</Btn>}
      </>
    ),
  };
}
