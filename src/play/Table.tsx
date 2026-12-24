import { Undo2, Users } from 'lucide-preact';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { gameById } from '../data';
import { present } from '../engine/house';
import { newSeed } from '../engine/rng';
import { play, reseat, start, waterServed, type Move, type Round } from '../engine/session';
import type { Ctx, GameId, LimitTag, Player } from '../engine/types';
import { ui } from '../i18n/ui';
import { Consent } from './Consent';
import { bauCuaView } from './games/BauCua';
import { BallotVote, ballotView } from './games/SecretBallot';
import { bossView } from './games/TheBoss';
import { bottleView } from './games/SpinBottle';
import { loadedView } from './games/LoadedDice';
import { ParanoiaRead, paranoiaView } from './games/Paranoia';
import { closingView, useClosingClock, useLightsOut } from './games/ClosingTime';
import { houseDealerView } from './games/HouseDealer';
import { InformantDeal, informantView } from './games/Informant';
import { bombView } from './games/NumberBomb';
import { redBlackView } from './games/RedBlack';
import { shipView } from './games/ShipCrew';
import { splitView } from './games/Split';
import { tapView } from './games/Tap';
import { truthView } from './games/TruthDrink';
import { useSettled, wheelView } from './games/WheelOfVice';
import type { View, ViewProps } from './games/view';
import { Btn, Card, HoldToExit, Stage } from './parts';
import { play as sound, type Sound } from './sound';
import { saveRound, type Settings } from './store';
import { TableSheet } from './TableSheet';

/** Toggles can be tapped fast. Moves that end a screen ignore a double tap. */
const TOGGLES: Move['type'][] = ['call', 'payer', 'rule', 'partner', 'aim'];
const GUARD_MS = 320;
const KEEP_UNDO = 20;

const CUES: Partial<Record<Move['type'], Sound>> = { flip: 'card', draw: 'card', roll: 'dice', open: 'lamp', reveal: 'card', lift: 'dice', guess: 'tick', order: 'bell', 'flip-coin': 'clink', ballot: 'card', close: 'bell', sip: 'clink', spin: 'lamp' };

function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const get = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen');
      } catch {
        /* the phone may refuse, for example on low battery */
      }
    };
    get();
    document.addEventListener('visibilitychange', get);
    return () => {
      document.removeEventListener('visibilitychange', get);
      lock?.release().catch(() => {});
    };
  }, []);
}

function useVisible() {
  const [v, set] = useState(true);
  useEffect(() => {
    const on = () => set(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return v;
}

export function Table(props: {
  gameId: GameId;
  saved?: Round;
  players: Player[];
  setPlayers: (p: Player[]) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  onExit: () => void;
}) {
  const { players, settings } = props;
  const t = ui[settings.lang];
  const info = gameById(props.gameId);
  const bold = info.spice >= 4;

  const [agreed, setAgreed] = useState<string[]>([]);
  const [limits, setLimits] = useState<LimitTag[]>([]);
  const [round, setRound] = useState<Round | undefined>(props.saved);
  const [past, setPast] = useState<Round[]>([]);
  const [sheet, setSheet] = useState(false);
  const lastMove = useRef(0);
  const visible = useVisible();
  useWakeLock();

  const ctx: Ctx = useMemo(() => ({ players, limits }), [players, limits]);
  const asking = bold ? present(players).filter((p) => !agreed.includes(p.id)) : [];

  // Start once the door is open; keep the turn with someone who is here.
  useEffect(() => {
    if (asking.length) return;
    setRound((r) => (r ? reseat(r, ctx) : start(props.gameId, ctx, newSeed(), Date.now())));
  }, [asking.length, ctx]);
  useEffect(() => {
    if (!bold && round) saveRound(round);
  }, [round, bold]);

  const send = useCallback(
    (m: Move) => {
      const now = Date.now();
      if (!TOGGLES.includes(m.type) && m.type !== 'close') {
        if (now - lastMove.current < GUARD_MS) return;
        lastMove.current = now;
      }
      setRound((r) => {
        if (!r) return r;
        const next = play(r, m, ctx, now);
        if (next !== r && m.type !== 'aim') {
          // The clock has already run out, so there is nothing to go back to.
          // The same goes for a secret somebody has already looked at.
          setPast((h) => (['close', 'seen', 'name', 'ballot'].includes(m.type) ? [] : [...h, r].slice(-KEEP_UNDO)));
          if (settings.sound && CUES[m.type]) sound(CUES[m.type]!);
        }
        return next;
      });
    },
    [ctx, settings.sound],
  );
  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    setRound(reseat(last, ctx));
    setPast(past.slice(0, -1));
  };
  const restart = () => {
    setPast([]);
    setRound((r) => start(props.gameId, ctx, newSeed(), Date.now(), r?.ledger));
  };
  const leave = () => {
    saveRound(undefined);
    props.onExit();
  };

  const game = round?.game;
  const paused = sheet || !visible;
  const closing = game?.id === 'closing-time' ? game : undefined;
  useClosingClock(closing, !paused && !round?.water, settings.slow, () => send({ type: 'close' }));
  const dark = useLightsOut(closing?.phase === 'closed');
  const spun = (game?.id === 'wheel-of-vice' && game.phase === 'landed') || (game?.id === 'spin-the-bottle' && game.phase !== 'idle');
  const settled = useSettled(spun, game && 'angle' in game ? game.angle : undefined);

  const top = (
    <>
      <HoldToExit t={t} onExit={leave} onKeyboard={() => setSheet(true)} />
      <span class="gap" />
      <button type="button" class="chip" onClick={undo} disabled={!past.length || asking.length > 0}><Undo2 size={18} aria-hidden="true" />{t.undo}</button>
      <button type="button" class="chip" onClick={() => setSheet(true)}><Users size={18} aria-hidden="true" />{t.tableBtn}</button>
    </>
  );
  const menu = (
    <TableSheet
      open={sheet} onClose={() => setSheet(false)} onLeave={leave} game={info} players={players} setPlayers={props.setPlayers}
      settings={settings} setSettings={props.setSettings} t={t}
    />
  );

  if (asking.length) {
    return (
      <>
        <Consent
          key={asking.map((p) => p.id).join()} asking={asking} players={players} level={info.spice} t={t} lang={settings.lang} top={top} onShut={leave}
          onOpen={(l) => {
            const all = [...new Set([...limits, ...l])];
            setLimits(all);
            // Someone new may have ruled out the prompt on screen, so deal again under the new limits.
            setRound((r) => r && start(props.gameId, { players, limits: all }, newSeed(), Date.now(), r.ledger));
            setPast([]);
            setAgreed((a) => [...a, ...asking.map((p) => p.id)]);
          }}
        />
        {menu}
      </>
    );
  }
  if (!round || !game) return null;

  if (round.water) {
    const served = () => {
      if (Date.now() - lastMove.current < GUARD_MS) return;
      lastMove.current = Date.now();
      setRound(waterServed(round, Date.now()));
    };
    return (
      <>
        <Stage room={info.room} level={info.spice} players={players} top={top} actions={<><Btn onClick={served}>{t.skip}</Btn><Btn kind="main" onClick={served}>{t.waterDone}</Btn></>}>
          <Card class="dealt"><h1 class="title">{t.water}</h1><p class="prompt">{t.waterBody}</p></Card>
        </Stage>
        {menu}
      </>
    );
  }

  const eyes = { players, t, lang: settings.lang, top, room: info.room, level: info.spice, send, ctx };
  const secret =
    game.id === 'the-informant' && game.phase === 'deal' ? <InformantDeal key={game.turn + game.wordId} s={game} {...eyes} />
    : game.id === 'paranoia' && game.phase === 'read' ? <ParanoiaRead key={game.turn + game.questionId} s={game} {...eyes} />
    : game.id === 'secret-ballot' && game.phase === 'vote' ? <BallotVote key={game.turn + game.questionId} s={game} {...eyes} />
    : null;
  if (secret) return <>{secret}{menu}</>;

  const vp: Omit<ViewProps<never>, 's'> = { ctx, ledger: round.ledger, t, lang: settings.lang, send, paused, slow: settings.slow, onExit: leave, onRestart: restart };
  let view: View;
  switch (game.id) {
    case 'red-or-black': view = redBlackView({ ...vp, s: game }); break;
    case 'house-dealer': view = houseDealerView({ ...vp, s: game }); break;
    case 'ship-captain-crew': view = shipView({ ...vp, s: game }); break;
    case 'closing-time': view = closingView({ ...vp, s: game }, dark); break;
    case 'truth-or-drink': view = truthView({ ...vp, s: game }); break;
    case 'wheel-of-vice': view = wheelView({ ...vp, s: game }, settled); break;
    case 'never-have-i-ever':
    case 'never-after-dark':
    case 'most-likely-to': view = tapView({ ...vp, s: game }); break;
    case 'would-you-rather':
    case 'big-or-small': view = splitView({ ...vp, s: game }); break;
    case 'bau-cua': view = bauCuaView({ ...vp, s: game }); break;
    case 'number-bomb': view = bombView({ ...vp, s: game }); break;
    case 'the-informant': view = informantView({ ...vp, s: game }); break;
    case 'paranoia': view = paranoiaView({ ...vp, s: game }); break;
    case 'spin-the-bottle': view = bottleView({ ...vp, s: game }, settled); break;
    case 'secret-ballot': view = ballotView({ ...vp, s: game }); break;
    case 'the-boss': view = bossView({ ...vp, s: game }); break;
    case 'loaded-dice': view = loadedView({ ...vp, s: game }); break;
  }

  return (
    <>
      <Stage room={info.room} level={info.spice} players={players} turn={view.lit ?? game.turn} dark={view.dark} top={top} actions={view.actions}>
        {view.body}
      </Stage>
      <p class="sr" role="status">{view.say}</p>
      {menu}
    </>
  );
}
