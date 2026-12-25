import { alive, awake, cast, extrasOf, having, wolvesFor, type Extra, type Werewolf } from '../../engine/werewolf';
import { present } from '../../engine/house';
import type { UI } from '../../i18n/ui';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Sky } from '../things';
import { Bill, Btn, Name, Names, PayList, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function WerewolfRole({ s, ...eyes }: { s: Werewolf } & Eyes) {
  const { t, players, send } = eyes;
  const role = s.roles[s.turn]!;
  return (
    <Private {...eyes} turn={s.turn} show={t.showRole} actions={<Btn kind="main" onClick={() => send({ type: 'seen' })}>{t.hidePass}</Btn>}>
      <Who name={nameOf(players, s.turn)} does={t.onlyYou} />
      <Title class="title" size="result">{t.role[role]}</Title>
      <p class="line">{t.roleBody[role]}</p>
      {role === 'wolf' && having(s, 'wolf').length > 1 && <p class="line">{t.wwPack(having(s, 'wolf').length)}</p>}
    </Private>
  );
}

/** The narrator's own sheet: who to wake, what to ask, and where the finger pointed. */
export function WerewolfNight({ s, ...eyes }: { s: Werewolf } & Eyes) {
  const { t, players, send } = eyes;
  const up = awake(s);
  const role = up[s.step] as 'guard' | 'wolf' | 'seer';
  const pick = s.picks[role];
  const people = players.filter((p) => alive(s).includes(p.id) && (role === 'guard' || s.roles[p.id] !== role));
  return (
    <Private
      {...eyes} turn={s.turn} show={t.wwOpen} title={t.wwPass(nameOf(players, s.turn))} note={t.wwEyes} body={t.wwHostOnly}
      actions={<Btn kind="main" onClick={() => send({ type: 'wake-next' })}>{s.step + 1 < up.length ? t.wwNext : t.wwDawn}</Btn>}
    >
      <Who name={t.wwNight(s.night)} does={t.wwHost} />
      <p class="line">{t.wwAloud}</p>
      <Title class="title">{t.wwWake[role]}</Title>
      <p class="line">{t.wwThatIs(having(s, role).map((id) => nameOf(players, id)).join(', '))}</p>
      <p class="ask">{t.wwAsk[role]}</p>
      <Names ask={t.wwAsk[role]} people={people} on={pick ? [pick] : []} under={role === 'seer' ? (id) => (s.roles[id] === 'wolf' ? t.wwIsWolf : t.wwNotWolf) : undefined} onTap={(player) => send({ type: 'point', player })} />
      <p class="fine">{t.wwSleep[role]}</p>
    </Private>
  );
}

const pack = (n: number, extras: Extra[], t: UI) => {
  const wolves = wolvesFor(n);
  return [t.wwWolves(wolves), ...extras.map((r) => t.role[r].toLowerCase()), t.wwVillagers(Math.max(0, n - wolves - extras.length))].join(', ');
};

export function werewolfView({ s, ctx, ledger, t, send, onExit, onRestart }: ViewProps<Werewolf>): View {
  const here = present(ctx.players);
  const lost = nameOf(ctx.players, s.lost);
  const living = ctx.players.filter((p) => alive(s).includes(p.id));
  switch (s.phase) {
    case 'host': {
      const extras = extrasOf(s, ctx);
      return {
        say: t.wwWho,
        body: (
          <Bill key="host">
            <Title class="title">{t.wwWho}</Title>
            <p class="line">{t.wwWhoBody}</p>
            <Names ask={t.wwWho} people={here} on={s.host ? [s.host] : []} onTap={(player) => send({ type: 'narrator', player })} />
            <div class="extras" role="group" aria-label={t.wwExtras}>
              {(['seer', 'guard'] as const).map((r) => <button key={r} type="button" aria-pressed={extras.includes(r)} onClick={() => send({ type: 'extra', role: r })}>{t.wwWith[r]}</button>)}
            </div>
            <p class="fine">{pack(cast({ ...s, host: s.host ?? here[0]!.id }, ctx).length, extras, t)}</p>
          </Bill>
        ),
        actions: <Btn kind="main" disabled={!s.host} onClick={() => send({ type: 'deal-roles' })}>{t.wwDeal}</Btn>,
      };
    }
    case 'dawn':
    case 'out': {
      const title = s.lost ? t.wwLost(lost, t.role[s.roles[s.lost]!].toLowerCase()) : t.wwSafe;
      return {
        say: title,
        body: (
          <Bill key={`${s.phase}-${s.night}`}>
            <Who name={s.phase === 'dawn' ? t.wwMorning(s.night) : t.wwVoted} />
            {s.phase === 'dawn' && <Sky />}
            <Title class="title">{title}</Title>
            <p class="line">{s.lost ? t.wwQuiet : t.wwSafeBody}</p>
            {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
          </Bill>
        ),
        actions: <Settle due={s.payers.length > 0} t={t} send={send} next={t.onward} />,
      };
    }
    case 'day':
      return {
        say: t.wwTalk,
        body: (
          <Bill key={`day-${s.night}`}>
            <Who name={t.wwDay(s.night)} does={t.wwLeft(living.length)} />
            <Title class="title">{t.wwTalk}</Title>
            <p class="line">{t.wwTalkBody}</p>
            <Names ask={t.wwTalk} people={living} on={s.suspect ? [s.suspect] : []} onTap={(player) => send({ type: 'point', player })} />
          </Bill>
        ),
        actions: (
          <>
            <Btn onClick={() => send({ type: 'skip' })}>{t.wwNobody}</Btn>
            <Btn kind="main" disabled={!s.suspect} onClick={() => send({ type: 'vote-out' })}>{t.wwSend}</Btn>
          </>
        ),
      };
    default: {
      const title = s.winner === 'wolves' ? t.wwWolvesWin : t.wwVillageWins;
      const order = ['wolf', 'seer', 'guard', 'villager'];
      const cards = ctx.players.filter((p) => p.id in s.roles).sort((a, b) => order.indexOf(s.roles[a.id]!) - order.indexOf(s.roles[b.id]!));
      return {
        say: title,
        body: <Bill key="end"><Title class="title">{title}</Title>{s.winner === 'wolves' && <p class="line">{t.wwWhy}</p>}<ul class="held-list">{cards.map((p) => <li key={p.id}><b><Name of={p.name} among={ctx.players} max={9} /></b> {t.role[s.roles[p.id]!]}</li>)}</ul></Bill>,
        actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.playAgain}</Btn></>,
      };
    }
  }
}
