import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Mission } from '../../engine/mission';
import type { Lang, Player } from '../../engine/types';
import { Scene } from '../../posters/Scene';
import { Title } from '../../posters/type';
import { Private, type Eyes } from '../Private';
import { Hooked } from '../things';
import { Bill, Btn, Names, PayList, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const jobOf = (s: Mission, who: string, players: Player[], lang: Lang) => {
  const job = s.jobs[who];
  return (find(decks.missions, job?.id)?.[lang] ?? '').replaceAll('{p}', nameOf(players, job?.target));
};

/** A new mission, or a second look at the one you have. Either way it is for one pair of eyes. */
export function MissionCard({ s, ...eyes }: { s: Mission } & Eyes) {
  const { t, lang, send, players } = eyes;
  const own = s.phase === 'own';
  return (
    <Private
      {...eyes} turn={s.turn}
      actions={own ? (
        <div class="three">
          <Btn kind="main" onClick={() => send({ type: 'report', found: false })}>{t.smDid}</Btn>
          <Btn onClick={() => send({ type: 'report', found: true })}>{t.smFound}</Btn>
          <Btn onClick={() => send({ type: 'shut' })}>{t.smNotYet}</Btn>
        </div>
      ) : (
        <><Btn onClick={() => send({ type: 'swap' })}>{t.smSwap}</Btn><Btn kind="main" onClick={() => send({ type: 'seen' })}>{t.gotIt}</Btn></>
      )}
    >
      <p class="line">{t.onlyEyes}</p>
      <Say>{jobOf(s, s.turn, players, lang)}</Say>
      <p class="line">{own ? t.smOwn : t.smHint}</p>
      {own && <button type="button" class="text" onClick={() => send({ type: 'swap' })}>{t.smSwap}</button>}
    </Private>
  );
}

export function missionView({ s, ctx, ledger, t, lang, send }: ViewProps<Mission>): View {
  if (s.phase === 'live') {
    return {
      say: `${t.smLive}. ${t.smLiveBody}`,
      body: (
        <Bill key="live">
          <Scene slug="secret-mission" lang={lang} />
          <Title class="title">{t.smLive}</Title>
          <p class="line">{t.smLiveBody}</p>
          <Names ask={t.smLiveBody} people={present(ctx.players)} onTap={(player) => send({ type: 'mine', player })} />
        </Bill>
      ),
      actions: null,
    };
  }
  const name = nameOf(ctx.players, s.turn);
  const does = s.found ? t.smCaught : t.smDone;
  // A long name keeps only the part people call it by, as on the arrows of Most Likely To.
  const who = s.payers.length > 1 ? String(s.payers.length) : nameOf(ctx.players, s.payers[0]).split(' ').pop()!.toLocaleUpperCase();
  return {
    say: `${name} ${does}. ${jobOf(s, s.turn, ctx.players, lang)}`,
    body: (
      <Bill key="told">
        <Who name={name} does={does} />
        {who && <Hooked who={who} />}
        <Say>{jobOf(s, s.turn, ctx.players, lang)}</Say>
        <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />
      </Bill>
    ),
    actions: <Settle due t={t} send={send} />,
  };
}
