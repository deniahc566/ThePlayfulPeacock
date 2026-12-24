import type { ComponentChildren } from 'preact';
import { after, present } from '../../engine/house';
import { HAT_HITS, isThree, type ThreeMan } from '../../engine/threeman';
import { Scene } from '../../posters/Scene';
import { Title } from '../../posters/type';
import { Bill, Btn, Names, PayList, Settle, Who, nameOf } from '../parts';
import { Die } from './ShipCrew';
import type { View, ViewProps } from './view';

const Pair = ({ dice, sum, n = 2, lie }: { dice: number[]; sum?: boolean; n?: number; /** These were thrown a while ago. */ lie?: boolean }) => (
  <div class="dice">
    {Array.from({ length: n }, (_, i) => <Die key={`${i}-${dice[i]}`} v={dice[i]} ghost={!dice[i]} tumble={!!dice[i] && !lie} i={i} />)}
    {sum && <b class="big">{dice[0]! + dice[1]!}</b>}
  </div>
);

export function threeManView({ s, ctx, ledger, t, lang, send, onExit, onRestart }: ViewProps<ThreeMan>): View {
  const name = nameOf(ctx.players, s.turn);
  const man = nameOf(ctx.players, s.man);
  const others = (not?: string) => present(ctx.players).filter((p) => p.id !== not);
  const hat = s.man && <p class="hatted">{t.hatBar(man, s.hits, HAT_HITS)}</p>;
  const roll = (label: string, skip = t.skip) => (
    <>
      <Btn onClick={() => send({ type: 'skip' })}>{skip}</Btn>
      <Btn kind="main" onClick={() => send({ type: 'roll' })}>{label}</Btn>
    </>
  );
  const sheet = (key: string, title: string, body: ComponentChildren, actions: ComponentChildren, who = name, does?: string): View => ({
    say: `${who}. ${title}`,
    body: <Bill key={key}><Who name={who} does={does} />{/^ha/.test(key) && <Scene slug="three-man" lang={lang} />}<Title class="title">{title}</Title>{body}</Bill>,
    actions,
  });

  switch (s.phase) {
    case 'hat': {
      // After a miss the same tap is the next person's roll, so it is their name on the sheet.
      const next = s.dice.length ? nameOf(ctx.players, after(ctx.players, s.turn)) : name;
      return sheet(`hat-${s.turn}`, t.hatFind, <><Pair dice={s.dice} n={1} /><p class="line">{s.dice.length ? t.hatMiss(s.dice[0]!, next) : t.hatFindHelp}</p></>, roll(t.rollOne), next, t.rollsDice);
    }
    case 'hatted':
      return sheet('hatted', t.hatIs(man), <><Pair dice={s.dice} n={1} /><p class="line">{t.hatIsHelp}</p></>, <Settle due={false} t={t} send={send} next={t.onward} />);
    case 'roll':
      return {
        say: `${name} ${t.rollsDice}`,
        body: <Bill key={`roll-${s.turn}`}><Title class="title">{`${name} ${t.rollsDice}`}</Title><Pair dice={s.dice} lie />{hat}</Bill>,
        actions: roll(t.rollTwo),
      };
    case 'result': {
      const double = s.dice[0] === s.dice[1];
      const lines = s.why.map((w) => t.threeWhy[w.for]);
      return {
        say: [`${s.dice[0]! + s.dice[1]!}`, ...lines, ...(lines.length || double ? [] : [t.threeNone])].join('. '),
        body: (
          <Bill key="result">
            <Who name={name} does={t.rollsDice} />
            <Pair dice={s.dice} sum />
            <p class="line">{lines.join(' ') || (double ? t.doubleTitle : t.threeNone)}</p>
            {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
            {hat}
          </Bill>
        ),
        actions: <Settle due={s.payers.length > 0} t={t} send={send} next={double ? t.onward : t.pass} />,
      };
    }
    case 'pass':
      return sheet('pass', t.doubleAsk, <><Pair dice={s.dice} lie /><p class="line">{t.doubleHelp(name)}</p><Names ask={t.doubleAsk} people={others(s.turn)} onTap={(player) => send({ type: 'hand', player })} /></>, <Btn onClick={() => send({ type: 'skip' })}>{t.noOne}</Btn>, name, t.rollsDice);
    case 'double': {
      const mark = nameOf(ctx.players, s.mark);
      return sheet('double', t.doubleTurn(mark), <><Pair dice={[]} /><p class="line">{t.doubleHelp(name)}</p></>, roll(t.rollTwo), mark, t.rollsDice);
    }
    case 'off':
      return sheet('off', t.threeWhy[s.why[0]?.for ?? 'double'], <><Pair dice={s.dice.slice(2)} sum />{s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}</>, <Settle due={s.payers.length > 0} t={t} send={send} next={t.onward} />, nameOf(ctx.players, s.mark), t.rollsDice);
    case 'hand':
      return sheet('hand', t.handTitle, <><p class="line">{isThree(s.dice) && s.turn === s.man && s.hits < HAT_HITS ? t.handOwn(man) : t.handFull(man)}</p><p class="ask">{t.handAsk}</p><Names ask={t.handAsk} people={others(s.man)} onTap={(player) => send({ type: 'hand', player })} /></>, null, man, t.hatOn);
    case 'end':
      return {
        say: t.hatEnd,
        body: <Bill key="end"><Scene slug="three-man" lang={lang} /><Title class="title">{t.hatEnd}</Title><p class="line">{t.hatEndBody}</p></Bill>,
        actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.playAgain}</Btn></>,
      };
  }
}
