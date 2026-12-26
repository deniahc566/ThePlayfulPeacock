import type { GameInfo, Mood } from '../../data';
import { wayOf } from '../../data/mood';
import { running, stage, wake } from './engine';

const FILES = import.meta.glob<string>('../../assets/music/*.mp3', { query: '?url&no-inline', import: 'default', eager: true });
/** The Back Room has music of its own, whatever kind of game is on. */
export type Tune = Mood | 'brave';
export const tuneOf = (g: GameInfo): Tune => (wayOf(g) === 'brave' ? 'brave' : g.mood);
/** Recordings for each kind of game. The file name says which: luck-cumbish.mp3 belongs to the games of luck. */
export const TUNES = {} as Record<Tune, string[]>;
for (const [path, at] of Object.entries(FILES).sort(([a], [b]) => a.localeCompare(b))) (TUNES[/([a-z]+)-[^/]+$/.exec(path)![1] as Tune] ??= []).push(at);

/** Under a conversation, not over it, and a good way under the effects. The files are all equally loud. */
export const VOLUME = 0.36;
/** Seconds of quiet between two tunes. */
const REST = 1.5;
/** After a tune can't be fetched, leave the network alone for this long. */
const PATIENCE = 15000;

/** Unpacked at the rate they were made at, or a long tune takes half as much memory again. */
async function unpack(url: string): Promise<AudioBuffer | undefined> {
  try {
    const res = await fetch(url);
    if (!res.ok) return undefined;
    return await new OfflineAudioContext(2, 1, 32000).decodeAudioData(await res.arrayBuffer());
  } catch {
    return undefined;
  }
}

interface Turn {
  mood: Tune;
  out: GainNode;
  src?: AudioBufferSourceNode;
}
let playing: Turn | undefined;
let wanted: Tune | undefined;
let notBefore = 0;
/** Which tune is next, for each kind of game. It runs on through the evening, so going back to a game doesn't start the same one again. */
const next = new Map<Tune, number>();

/** Play one tune after the other until the turn is over. */
async function perform(turn: Turn) {
  const list = TUNES[turn.mood];
  for (let missed = 0; missed < list.length; missed++) {
    const i = next.get(turn.mood) ?? Math.floor(Math.random() * list.length);
    next.set(turn.mood, (i + 1) % list.length);
    const buffer = await unpack(list[i]!);
    if (playing !== turn) return;
    if (!buffer) continue;
    const src = turn.out.context.createBufferSource();
    src.buffer = buffer;
    src.connect(turn.out);
    src.onended = () => {
      src.disconnect();
      if (playing === turn) setTimeout(() => { if (playing === turn) void perform(turn); }, REST * 1000);
    };
    src.start();
    turn.src = src;
    return;
  }
  // No signal, and neither tune was ever heard on this phone. The game goes on without.
  playing = undefined;
  turn.out.disconnect();
  notBefore = performance.now() + PATIENCE;
}

/** Fade out, then stop. */
function leave({ out, src }: Turn) {
  const now = out.context.currentTime;
  out.gain.cancelScheduledValues(now);
  out.gain.setTargetAtTime(0, now, 0.25);
  src?.stop(now + 1.4);
  setTimeout(() => out.disconnect(), 2000);
}

/** Start the music for a kind of game, change to another, or stop. Asking for what is already playing does nothing. */
export async function setTune(mood: Tune | undefined) {
  wanted = mood;
  if (playing && playing.mood !== mood) {
    const old = playing;
    playing = undefined;
    leave(old);
  }
  if (!mood) notBefore = 0;
  if (!mood || playing || performance.now() < notBefore) return;
  const c = await wake();
  // The table may have changed its mind while the phone was thinking.
  if (!c || wanted !== mood || playing) return;
  const out = c.createGain();
  out.gain.value = VOLUME;
  out.connect(stage());
  playing = { mood, out };
  void perform(playing);
}

/** Every tap, and every time the phone comes back: ask for the sound again, and for the music if it was thrown out with it. */
export async function encore() {
  await wake();
  if (playing && running() && playing.out.context !== running()) playing = undefined;
  void setTune(wanted);
}
