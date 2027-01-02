import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { gameById } from '../data';
import { anyPair, mayPair, present } from '../engine/house';
import { newSeed } from '../engine/rng';
import { hidden, play, reseat, sealed, seenIn, start, waterServed, type Move, type Round } from '../engine/session';
import type { Ctx, GameId, Player } from '../engine/types';
import { ui } from '../i18n/ui';
import { Consent, OPT_IN, SecondThoughts, Shut, type Wishes } from './Consent';
import { bauCuaView } from './games/BauCua';
import { BallotVote, ballotView } from './games/SecretBallot';
import { bossView } from './games/TheBoss';
import { bottleView } from './games/SpinBottle';
import { loadedView } from './games/LoadedDice';
import { ParanoiaRead, paranoiaView } from './games/Paranoia';
import { closingView, useClosingClock, useLightsOut } from './games/ClosingTime';
import { houseDealerView } from './games/HouseDealer';
import { mineView } from './games/GoldMine';
import { horseView } from './games/HorseRace';
import { InformantDeal, informantView } from './games/Informant';
import { lotoView } from './games/Loto';
import { ludoView } from './games/Ludo';
import { bombView } from './games/NumberBomb';
import { kingsView } from './games/KingsCup';
import { PyramidLook, pyramidView } from './games/Pyramid';
import { redBlackView } from './games/RedBlack';
import { busView } from './games/RideTheBus';
import { shipView } from './games/ShipCrew';
import { LiarBid, liarView } from './games/LiarsDice';
import { MiaClaim, miaView } from './games/Mia';
import { splitView } from './games/Split';
import { tapView } from './games/Tap';
import { threeManView } from './games/ThreeMan';
import { truthView } from './games/TruthDrink';
import { MissionCard, missionView } from './games/SecretMission';
import { ReadMePick, readMeView } from './games/ReadMe';
import { ScaleLook, scaleView } from './games/OnAScale';
import { ladderView } from './games/HowFar';
import { MutualPick, mutualView } from './games/ItsMutual';
import { GreenPick, greenView } from './games/GreenLight';
import { duoView } from './games/JustUsTwo';
import { BlindfoldPick, blindfoldView } from './games/Blindfold';
import { SpillChoose, spillView } from './games/StripSpill';
import { faceView } from './games/StraightFace';
import { callView } from './games/TurnOver';
import { useSettled, wheelView } from './games/WheelOfVice';
import { WerewolfNight, WerewolfRole, werewolfView } from './games/Werewolf';
import { XiDachHand, xiDachView } from './games/XiDach';
import type { View, ViewProps } from './games/view';
import { Title } from '../posters/type';
import { paperOf, type Paper } from '../posters/ink';
import { DARK, LAND, OPEN, type Thing } from './motion';
import { Opening } from './Opening';
import { Bill, Btn, Glass, HoldToExit, Say, SoundChip, Stage, reducedMotion } from './parts';
import { cues, throws } from './sound/cues';
import { blackout, hush, perform } from './sound/engine';
import { loadDoor, loadNight, loadSeen, saveDoor, saveNight, savePlayed, saveRound, saveSeen, type Door, type Settings } from './store';
import { TableSheet } from './TableSheet';

/** Toggles can be tapped fast. Moves that end a screen ignore a double tap. */
const TOGGLES: Move['type'][] = ['call', 'payer', 'rule', 'partner', 'aim', 'suspect', 'point', 'narrator', 'extra', 'leave', 'keep', 'side', 'bare'];
/** Moving a dial or a finger is not a step worth taking back. */
const IDLE: Move['type'][] = ['aim', 'suspect', 'point', 'narrator', 'extra'];
const GUARD_MS = 320;
const KEEP_UNDO = 20;

const MAX = 18;
/** What is left out only grows. What somebody said yes to is replaced by their last answer. */
const join = (d: Door, w: Wishes): Door => ({
  ...d, limits: [...new Set([...d.limits, ...w.limits])], apart: [...d.apart, ...w.apart],
  ok: Object.fromEntries(OPT_IN.map((o) => [o, [...(d.ok[o] ?? []).filter((id) => !(id in w.ok)), ...Object.keys(w.ok).filter((id) => w.ok[id]!.includes(o))]])),
});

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
  setPlayers: (p: Player[] | ((now: Player[]) => Player[])) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  onExit: () => void;
}) {
  const { players, settings } = props;
  const t = ui[settings.lang];
  const info = gameById(props.gameId);
  const bold = info.spice >= 4;

  const [door, setDoor] = useState<Door>(loadDoor);
  /** Somebody opened the private sheet from the Table menu, or has just closed the room from it. */
  const [aside, setAside] = useState<'mind' | 'shut'>();
  // The sips of the night belong to the people, not to one game or one round.
  const [round, setRound] = useState<Round | undefined>(() => props.saved && { ...props.saved, ...loadNight() });
  const [past, setPast] = useState<Round[]>([]);
  const [sheet, setSheet] = useState(false);
  /** The next move counts from here on. */
  const free = useRef(0);
  /** What the last move threw, and whether it has come down. The answer is printed then, not before. */
  const [drop, setDrop] = useState<{ thing: Thing; down: boolean }>();
  const held = useRef<Paper | undefined>(undefined);
  const [opening, setOpening] = useState(() => !props.saved && !reducedMotion());
  const visible = useVisible();
  useWakeLock();

  const ctx: Ctx = useMemo(() => (bold ? { players, limits: door.limits, apart: door.apart, ok: door.ok } : { players, limits: [] }), [players, door, bold]);
  const asking = bold ? present(players).filter((p) => (door.agreed[p.id] ?? 0) < info.spice) : [];
  const works = (apart: Door['apart']) => {
    const c = { ...ctx, apart: [...door.apart, ...apart] };
    if (props.gameId === 'the-boss') return present(players).some((p) => anyPair(c, p.id));
    if (props.gameId === 'blindfold') return present(players).some((p) => present(players).filter((q) => mayPair(c, p.id, q.id)).length > 1);
    return !['loaded-dice', 'straight-face', 'on-a-scale', 'its-mutual', 'how-far', 'just-us-two', 'green-light'].includes(props.gameId) || anyPair(c);
  };
  const stuck = bold && !round && !asking.length && !works([]);

  // Start once the door is open; keep the turn with someone who is here.
  useEffect(() => {
    if (asking.length || stuck) return;
    const night = loadNight();
    setRound((r) => (r ? reseat(r, ctx) : start(props.gameId, ctx, newSeed(), Date.now(), night.ledger, night.waterAt, loadSeen(props.gameId, bold))));
  }, [asking.length, stuck, ctx]);
  // Somebody left or came back, so the turns before that may belong to people who aren't there.
  const seats = present(players).length;
  useEffect(() => setPast([]), [seats]);
  useEffect(() => { if (!bold) savePlayed(props.gameId); }, []);
  useEffect(() => {
    if (!round) return;
    saveNight({ ledger: round.ledger, waterAt: round.waterAt });
    if (!bold) saveRound(round);
    saveSeen(props.gameId, bold, seenIn(round.game));
  }, [round, bold]);

  const send = useCallback(
    (m: Move) => {
      const now = Date.now();
      // A card the clock turned must not swallow the tap on Stop that comes right after it.
      const auto = m.type === 'step' && m.auto;
      if (!TOGGLES.includes(m.type) && m.type !== 'close' && !auto) {
        if (now < free.current) return;
        free.current = now + GUARD_MS;
      }
      setRound((r) => {
        if (!r) return r;
        const next = play(r, m, ctx, now);
        if (next === r) return next;
        // The buttons under the thumb have just become other ones.
        if (auto && next.game.id === 'horse-race' && next.game.phase !== 'race') free.current = now + GUARD_MS;
        if (!IDLE.includes(m.type)) setPast((h) => (sealed(r, m) ? [] : [...h, r].slice(-KEEP_UNDO)));
        const still = reducedMotion();
        const thing = still || next.water ? undefined : throws(m, next, r);
        const flies = thing && thing in LAND ? (thing as Thing) : undefined;
        if (flies && !OPEN.includes(flies)) free.current = now + Math.max(GUARD_MS, LAND[flies] + 60);
        setDrop(flies && { thing: flies, down: false });
        if (m.type === 'close') blackout(DARK);
        perform(cues(m, r, next, still), hidden(r.game));
        return next;
      });
    },
    [ctx],
  );
  useEffect(() => {
    if (!drop || drop.down) return;
    const id = setTimeout(() => setDrop({ ...drop, down: true }), LAND[drop.thing]);
    return () => clearTimeout(id);
  }, [drop]);
  /** Whatever was about to be heard or to land belonged to the sheet that is being taken away. */
  const clear = () => {
    hush();
    setDrop(undefined);
  };
  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    clear();
    perform([{ sound: 'page', at: 0 }]);
    setRound(reseat(last, ctx));
    setPast(past.slice(0, -1));
  };
  const restart = () => {
    clear();
    perform([{ sound: 'fan', at: 0 }]);
    setPast([]);
    setRound((r) => start(props.gameId, ctx, newSeed(), Date.now(), r?.ledger, r?.waterAt, r && seenIn(r.game)));
  };
  /** New wishes: the prompt on screen may be one of them, so move on to the next turn without a word. */
  const settleDoor = (d: Door) => {
    clear();
    setDoor(d);
    saveDoor(d);
    const next: Ctx = { players, limits: d.limits, apart: d.apart, ok: d.ok };
    setRound((r) => r && reseat(play(r, { type: 'skip' }, next, Date.now()), next));
    setPast([]);
    setAside(undefined);
  };
  const leave = () => {
    hush();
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
      <button type="button" class="chip" onClick={undo} disabled={!past.length || asking.length > 0}>{t.undo}</button>
      <SoundChip t={t} on={settings.sound || settings.music} onTap={() => {
        const on = settings.sound || settings.music;
        props.setSettings({ ...settings, ...(on ? { sound: false, music: false } : settings.likes ?? { sound: true, music: true }) });
      }} />
      <button type="button" class="chip" onClick={() => setSheet(true)}>{t.tableBtn}</button>
    </>
  );
  const menu = (
    <>
    {opening && round && !asking.length && <Opening paper={paperOf(info.slug)} onDone={() => setOpening(false)} />}
    <TableSheet
      open={sheet} onClose={() => setSheet(false)} onLeave={leave} game={info} players={players} setPlayers={props.setPlayers}
      settings={settings} setSettings={props.setSettings} t={t} max={Math.min(MAX, info.maxPlayers)}
      onJoin={() => bold && setSheet(false)} onMind={bold && !asking.length && round ? () => { setSheet(false); setAside('mind'); } : undefined}
    />
    </>
  );
  const room = { slug: info.slug, t, lang: settings.lang, top };

  if (aside === 'shut' || stuck) return <><Shut {...room} onShut={leave} />{menu}</>;

  if (asking.length) {
    return (
      <>
        <Consent
          key={asking.map((p) => p.id).join()} {...room} asking={asking} people={present(players)} known={(id) => (door.agreed[id] ?? 0) >= 4} works={works} onShut={leave}
          onOpen={(w) => settleDoor({ ...join(door, w), agreed: { ...door.agreed, ...Object.fromEntries(asking.map((p) => [p.id, info.spice])) } })}
        />
        {menu}
      </>
    );
  }
  if (!round || !game) return null;
  if (aside === 'mind') {
    return (
      <>
        <SecondThoughts
          {...room} people={present(players)} onClose={() => setAside(undefined)} onChange={(w) => settleDoor(join(door, w))}
          onStop={(id) => {
            const d = { ...door, agreed: { ...door.agreed, [id]: 0 } };
            saveDoor(d);
            setAside('shut');
          }}
        />
        {menu}
      </>
    );
  }

  if (round.water) {
    const served = () => {
      if (Date.now() < free.current) return;
      free.current = Date.now() + GUARD_MS;
      perform([{ sound: 'page', at: 0 }]);
      setRound(waterServed(round, Date.now()));
    };
    return (
      <>
        <Stage slug={info.slug} paper="sage" lang={settings.lang} top={top} actions={<><Btn onClick={served}>{t.skip}</Btn><Btn kind="main" onClick={served}>{t.waterDone}</Btn></>}>
          <Bill key="water">
            <Glass />
            <Title class="title">{t.water}</Title>
            <Say as="p">{t.waterBody}</Say>
            <button type="button" class="text" onClick={() => { saveNight({ ledger: round.ledger, waterAt: Date.now() }); saveRound(undefined); props.onExit(); }}>{t.otherGame}</button>
          </Bill>
        </Stage>
        {menu}
      </>
    );
  }

  // Two people can't hide a pick from each other, and somebody has to be left to guess.
  if ((game.id === 'its-mutual' || game.id === 'how-far' || game.id === 'blindfold' || game.id === 'green-light') && present(players).length < info.minPlayers) {
    return <><Stage slug={info.slug} lang={settings.lang} top={top} actions={<Btn kind="main" onClick={() => setSheet(true)}>{t.tableBtn}</Btn>}><Bill key="few"><Title class="title" size="hero">{t.needMore(info.minPlayers)}</Title></Bill></Stage>{menu}</>;
  }

  const eyes = { players, t, lang: settings.lang, top, slug: info.slug, send, ctx, drop };
  const secret =
    game.id === 'the-informant' && game.phase === 'deal' ? <InformantDeal key={game.turn + game.wordId} s={game} {...eyes} />
    : game.id === 'paranoia' && game.phase === 'read' ? <ParanoiaRead key={game.turn + game.questionId} s={game} {...eyes} />
    : game.id === 'secret-ballot' && game.phase === 'vote' ? <BallotVote key={game.turn + game.questionId} s={game} {...eyes} />
    : game.id === 'mia' && game.phase === 'claim' ? <MiaClaim key={game.turn + game.seed} s={game} {...eyes} />
    : game.id === 'liars-dice' && game.phase === 'bid' ? <LiarBid key={`${game.turn}-${game.seed}-${game.bid?.n}-${game.bid?.face}`} s={game} {...eyes} />
    : game.id === 'xi-dach' && game.phase === 'play' ? <XiDachHand key={`${game.turn}-${game.seed}`} s={game} {...eyes} />
    : game.id === 'pyramid' && game.phase === 'look' ? <PyramidLook key={game.turn} s={game} {...eyes} />
    : game.id === 'werewolf' && game.phase === 'deal' ? <WerewolfRole key={`${game.turn}-${game.seed}`} s={game} {...eyes} />
    : game.id === 'werewolf' && game.phase === 'night' ? <WerewolfNight key={`night-${game.night}`} s={game} {...eyes} />
    : game.id === 'read-me' && game.phase === 'pick' ? <ReadMePick key={game.turn} s={game} {...eyes} />
    : game.id === 'on-a-scale' && game.phase === 'look' ? <ScaleLook key={game.turn} s={game} {...eyes} />
    : game.id === 'its-mutual' && game.phase === 'pick' ? <MutualPick key={game.turn + game.cardId} s={game} {...eyes} />
    : game.id === 'blindfold' && game.phase === 'pick' ? <BlindfoldPick key={game.turn} s={game} {...eyes} />
    : game.id === 'green-light' && game.phase === 'pick' ? <GreenPick key={game.turn + game.cardId} s={game} {...eyes} />
    : game.id === 'strip-or-spill' && game.phase === 'choose' ? <SpillChoose key={game.turn + game.questionId} s={game} {...eyes} />
    : game.id === 'secret-mission' && (game.phase === 'deal' || game.phase === 'own') ? <MissionCard key={game.phase + game.turn} s={game} {...eyes} />
    : null;
  // What the last result was printed on has nothing to say about the next one.
  if (secret) held.current = undefined;
  if (secret) return <>{secret}{menu}</>;

  const vp: Omit<ViewProps<never>, 's'> = { ctx, ledger: round.ledger, t, lang: settings.lang, send, paused, slow: settings.slow, onExit: leave, onRestart: restart };
  let view: View;
  switch (game.id) {
    case 'red-or-black': view = redBlackView({ ...vp, s: game }); break;
    case 'house-dealer': view = houseDealerView({ ...vp, s: game }); break;
    case 'ship-captain-crew': view = shipView({ ...vp, s: game }); break;
    case 'horse-race': view = horseView({ ...vp, s: game }); break;
    case 'three-man': view = threeManView({ ...vp, s: game }); break;
    case 'kings-cup': view = kingsView({ ...vp, s: game }); break;
    case 'mia': view = miaView({ ...vp, s: game }); break;
    case 'liars-dice': view = liarView({ ...vp, s: game }); break;
    case 'xi-dach': view = xiDachView({ ...vp, s: game }); break;
    case 'pyramid': view = pyramidView({ ...vp, s: game }); break;
    case 'ride-the-bus': view = busView({ ...vp, s: game }); break;
    case 'werewolf': view = werewolfView({ ...vp, s: game }); break;
    case 'closing-time': view = closingView({ ...vp, s: game }, dark); break;
    case 'truth-or-drink': view = truthView({ ...vp, s: game }); break;
    case 'wheel-of-vice': view = wheelView({ ...vp, s: game }, settled); break;
    case 'never-have-i-ever':
    case 'never-after-dark':
    case 'most-likely-to': view = tapView({ ...vp, s: game }); break;
    case 'would-you-rather':
    case 'big-or-small': view = splitView({ ...vp, s: game }); break;
    case 'bau-cua': view = bauCuaView({ ...vp, s: game }); break;
    case 'loto': view = lotoView({ ...vp, s: game }); break;
    case 'ludo': view = ludoView({ ...vp, s: game }); break;
    case 'gold-mine': view = mineView({ ...vp, s: game }); break;
    case 'number-bomb': view = bombView({ ...vp, s: game }); break;
    case 'the-informant': view = informantView({ ...vp, s: game }); break;
    case 'paranoia': view = paranoiaView({ ...vp, s: game }); break;
    case 'spin-the-bottle': view = bottleView({ ...vp, s: game }, settled); break;
    case 'secret-ballot': view = ballotView({ ...vp, s: game }); break;
    case 'the-boss': view = bossView({ ...vp, s: game }); break;
    case 'loaded-dice': view = loadedView({ ...vp, s: game }); break;
    case 'read-me': view = readMeView({ ...vp, s: game }); break;
    case 'straight-face': view = faceView({ ...vp, s: game }); break;
    case 'secret-mission': view = missionView({ ...vp, s: game }); break;
    case 'on-a-scale': view = scaleView({ ...vp, s: game }); break;
    case 'its-mutual': view = mutualView({ ...vp, s: game }); break;
    case 'how-far': view = ladderView({ ...vp, s: game }); break;
    case 'just-us-two': view = duoView({ ...vp, s: game }); break;
    case 'blindfold': view = blindfoldView({ ...vp, s: game }); break;
    case 'green-light': view = greenView({ ...vp, s: game }); break;
    case 'strip-or-spill': view = spillView({ ...vp, s: game }); break;
    case 'two-letters':
    case 'finger-of-fate': view = callView({ ...vp, s: game }); break;
  }

  // A red sheet under a card that is still face down would give it away.
  const up = drop && !drop.down;
  if (!up) held.current = view.paper;

  return (
    <>
      <Stage
        slug={info.slug} paper={held.current} air={drop?.thing} down={drop?.down} lamp={closing && !dark && closing.phase !== 'ready'} lang={settings.lang} dark={view.dark} top={top} actions={view.actions}
        // When the lights come back, a thumb still passing the phone must not press Done.
        hold={closing?.phase === 'closed' ? `lights-${dark}` : ['the-informant', 'secret-ballot', 'paranoia', 'mia', 'liars-dice', 'xi-dach', 'pyramid', 'werewolf', 'read-me', 'on-a-scale', 'secret-mission', 'two-letters', 'finger-of-fate', 'loto', 'ludo', 'gold-mine', 'its-mutual', 'how-far', 'just-us-two', 'loaded-dice', 'blindfold', 'strip-or-spill', 'green-light'].includes(game.id) && 'phase' in game ? game.phase : undefined}
        holdMs={closing ? 1000 : undefined}
      >
        {view.body}
      </Stage>
      <p class="sr" role="status">{up ? '' : view.say}</p>
      {menu}
    </>
  );
}
