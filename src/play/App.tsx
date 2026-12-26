import { useEffect, useState } from 'preact/hooks';
import './fonts.css';
import '../styles/base.css';
import './play.css';
import { gameById, games } from '../data';
import type { Round } from '../engine/session';
import type { GameId, Lang, Player } from '../engine/types';
import { ui } from '../i18n/ui';
import { nav, playUrl, url } from '../site/nav';
import { present } from '../engine/house';
import { tidy } from './names';
import { CoatCheck } from './Setup';
import { encore, setTune, tuneOf } from './sound/band';
import { stock } from './sound/bank';
import { doze, play, setSwitches, wake } from './sound/engine';
import { loadPlayers, loadRound, loadSettings, saveDoor, savePlayers, saveRound, saveSettings, seatedTonight, takeSeats, type Settings } from './store';
import { Table } from './Table';
import { blank } from './TableSheet';

/** What the address asked for: a game, how many people, or the round that was left running. */
function ask() {
  const p = new URLSearchParams(nav.query());
  const saved = p.get('resume') === '1' ? loadRound() : undefined;
  const id = games.find((g) => g.slug === (saved?.game.id ?? p.get('game')))?.slug as GameId | undefined;
  const n = Math.min(18, Math.max(2, Number(p.get('n')) || 0));
  return { saved, id, n: p.get('n') ? n : undefined };
}

export default function App({ lang }: { lang: Lang }) {
  const [want] = useState(ask);
  const [settings, keepSettings] = useState<Settings>(() => ({ sound: false, music: false, buzz: false, slow: false, ...loadSettings(), lang }));
  const [players, setPlayers] = useState<Player[]>(() => {
    const known = loadPlayers();
    // On a new night everybody on the list is asked again; tonight, whoever left stays away.
    const list = known?.map((p) => (seatedTonight() ? p : { ...p, away: false })) ?? Array.from({ length: want.n ?? 4 }, blank);
    // Coming from "5 tonight" with 4 names saved: keep the names, add a chair.
    while (want.n && !want.saved && present(list).length < want.n) list.push(blank());
    return list;
  });
  const fits = (g: GameId) => present(players).length >= gameById(g).minPlayers && present(players).length <= gameById(g).maxPlayers;
  // Who drives and who drinks is asked once a night, not once a game. A round left over from last night asks again too, then goes on.
  const [seated, setSeated] = useState(() => !!want.id && seatedTonight() && players.every((p) => p.name) && (!!want.saved || fits(want.id)));
  const [saved] = useState<Round | undefined>(() => (want.saved && players.some((p) => p.id === want.saved!.game.turn) ? want.saved : undefined));
  const t = ui[settings.lang];

  useEffect(() => savePlayers(players), [players]);
  useEffect(() => {
    saveSettings(settings);
    document.documentElement.lang = settings.lang;
    // Each language has its own address, so a shared link opens in the right one.
    if (settings.lang !== lang) nav.replace(want.id ? playUrl(settings.lang, want.id) : url(settings.lang, 'play'));
  }, [settings]);
  // The band plays for the kind of game on the table. Before one is chosen it plays what suits people talking.
  const tune = want.id ? tuneOf(gameById(want.id)) : 'talk';
  const listen = (s: Settings) => {
    setSwitches(s);
    void setTune(s.music ? tune : undefined);
  };
  useEffect(() => listen(settings), []);
  const setSettings = (s: Settings) => {
    // Inside the tap itself, or an iPhone says no. A card says that it works and how loud the phone is.
    listen(s);
    if (s.sound && !settings.sound) void Promise.all([wake(), stock()]).then(() => play('card'));
    if (s.buzz && !settings.buzz) navigator.vibrate?.(30);
    keepSettings(s);
  };
  // Browsers allow sound from the first real tap on, and phones take it away when they are put down or somebody calls.
  useEffect(() => {
    const tap = () => void encore();
    const away = () => (document.visibilityState === 'hidden' ? doze() : tap());
    addEventListener('click', tap, true);
    addEventListener('keydown', tap, true);
    document.addEventListener('visibilitychange', away);
    return () => {
      removeEventListener('click', tap, true);
      removeEventListener('keydown', tap, true);
      document.removeEventListener('visibilitychange', away);
    };
  }, []);

  const home = () => nav.go(url(settings.lang, 'games'));
  if (!want.id || !seated) {
    return (
      <CoatCheck
        players={players} setPlayers={setPlayers} t={t} settings={settings} setSettings={setSettings} game={want.id && gameById(want.id)}
        onDone={() => {
          setPlayers(tidy(players, t.guest));
          // What was agreed last night doesn't count tonight.
          if (!seatedTonight()) saveDoor({ agreed: {}, limits: [], apart: [] });
          takeSeats();
          if (!want.id) return home();
          if (!saved) saveRound(undefined);
          setSeated(true);
          scrollTo(0, 0);
        }}
      />
    );
  }
  return <Table gameId={want.id} saved={saved} players={players} setPlayers={setPlayers} settings={settings} setSettings={setSettings} onExit={home} />;
}
