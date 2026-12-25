import { LAP, colourOf, lucky, options, type Last, type Ludo } from '../../engine/ludo';
import { Title } from '../../posters/type';
import { Course, Token } from '../Course';
import { Bill, Btn, PayList, Settle, nameOf, payText } from '../parts';
import { briefAt } from '../names';
import { Die } from './ShipCrew';
import type { View, ViewProps } from './view';

/** The board never leaves the screen. Above it stands who rolls and what the last roll did, below it whatever there is to choose. */
export function ludoView({ s, ctx, ledger, t, send, onExit, onRestart }: ViewProps<Ludo>): View {
  const among = ctx.players.map((p) => p.name);
  // A shortened name stays in one piece: N. P. Uyên.
  const crew = (colour: number) => s.crews[colour]!.map((id) => briefAt(nameOf(ctx.players, id), among, 10).replace(/\. /g, '.\u00a0')).join(', ');
  const name = nameOf(ctx.players, s.turn);
  const told = (l: Last): string => {
    const who = briefAt(nameOf(ctx.players, l.who), among, 14);
    const line = l.did === 'sat' ? t.ludoSat(who) : l.did === 'stuck' ? t.ludoStuck(who, l.die) : l.did === 'kick' ? t.ludoKicked(who, crew(l.ride!.hit!.colour)) : l.did === 'out' ? t.ludoCame(who, l.die) : t.ludoRan(who, l.die);
    return s.phase === 'roll' && l.did !== 'sat' && lucky(l.die) && l.who === s.turn ? `${line} ${t.ludoAgain}` : line;
  };
  const head = (does: string, die?: number) => (
    <div class="rider">
      <Token colour={colourOf(s)} />
      <p class="who"><b>{briefAt(name, among, 15)}</b><span> {does}</span></p>
      {die && <Die key={s.rolls} v={die} tumble />}
    </div>
  );
  const board = <Course s={s} label={(id) => briefAt(nameOf(ctx.players, id), among, 10)} />;

  if (s.phase === 'end') {
    const won = colourOf(s, s.last!.who);
    return {
      say: t.ludoWon(crew(won)),
      body: <Bill class="ludo"><Title class="title">{t.ludoWon(crew(won))}</Title>{board}<p class="line after">{t.ludoOver}</p></Bill>,
      actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.playAgain}</Btn></>,
    };
  }
  if (s.phase === 'kick') {
    return {
      say: told(s.last!),
      body: <Bill class="ludo"><p class="line told">{told(s.last!)}</p>{board}<PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /></Bill>,
      actions: <Settle due={s.payers.length > 0} t={t} send={send} next={t.onward} />,
    };
  }
  if (s.phase === 'pick') {
    const can = options(s);
    return {
      say: `${name} ${t.ludoGot(s.die!)}`,
      body: (
        <Bill class="ludo">
          {head(t.ludoGot(s.die!), s.die)}
          {board}
          <div class="orders rides">
            {can.map((o, i) => (
              <button key={o.horse} type="button" onClick={() => send({ type: 'ride', horse: o.horse })}>
                {can.length > 1 && <b>{i + 1}</b>}
                <span>{o.hit ? t.ludoKick(crew(o.hit.colour)) : o.to >= LAP ? t.ludoHome : o.from < 0 ? t.ludoOut : t.ludoRun(s.die!)}</span>
                <small>{o.hit ? t.ludoPay(payText(s.turn, ctx.players, ledger, t).text) : o.to >= LAP ? t.ludoWins : o.from < 0 ? t.ludoMore : t.ludoLeft(LAP - o.to)}</small>
              </button>
            ))}
          </div>
        </Bill>
      ),
      actions: <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>,
    };
  }
  return {
    say: `${s.last ? told(s.last) : ''} ${name} ${t.rollsDice}`,
    body: (
      <Bill class="ludo">
        {head(t.rollsDice, s.last?.die || undefined)}
        {board}
        <p class="line after">{s.last ? told(s.last) : t.ludoGoal}</p>
      </Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'roll' })}>{t.roll}</Btn></>,
  };
}
