import type { Mood } from '../../data';
import { running, stage, wake } from './engine';
import { bass, brush, keys, ride, rim, room, vibes, type Wave } from './synth';
import { TUNES, bar, barSeconds, sitDown, type Note, type Part, type Player } from './tunes';

/** The instruments sound no higher than this, and half the numbers take half the time to work out. */
export const RATE = 22050;
/** Under a conversation, not over it. */
export const LEVEL: Record<Part, number> = { vibes: 0.3, keys: 0.13, bass: 0.42, brush: 0.2, sweep: 0.2, ride: 0.3, rim: 0.2 };
/** The whole band. Loud enough for a table, a good way under the effects. */
export const VOLUME = 1.8;
/** How much of each goes to the room. */
const WET: Partial<Record<Part, number>> = { vibes: 0.5, keys: 0.35, rim: 0.4, brush: 0.15 };
/** Where they sit, left to right. A phone has one speaker, so nothing depends on it. */
const SEAT: Partial<Record<Part, number>> = { vibes: 0.25, keys: -0.3, ride: 0.4, rim: -0.15 };

const make = (n: Note, take: number): Wave => {
  switch (n.part) {
    case 'vibes': return vibes(RATE, n.midi!, 2.4);
    case 'keys': return keys(RATE, n.midi!, 1.9);
    case 'bass': return bass(RATE, n.midi!, 1.2);
    case 'brush': return brush(RATE, false, 11 + take);
    case 'sweep': return brush(RATE, true, 31 + take);
    case 'ride': return ride(RATE, 51 + take);
    case 'rim': return rim(RATE, 71 + take);
  }
};
const waves = new Map<string, AudioBuffer>();
/** Work a note out once and keep it. Drums get three takes each. */
export function voice(c: BaseAudioContext, n: Note, i: number): AudioBuffer {
  const take = n.midi === undefined ? i % 3 : 0;
  const id = `${n.part}-${n.midi ?? take}`;
  let b = waves.get(id);
  if (!b) {
    const w = make(n, take);
    b = c.createBuffer(1, w.length, RATE);
    b.getChannelData(0).set(w);
    waves.set(id, b);
  }
  return b;
}

/** The desk: every part at its level, some of it sent to a small room. */
export function desk(c: BaseAudioContext, to: AudioNode) {
  // The room has to run at the speed of the phone itself.
  const [l, r] = room(c.sampleRate, 1.1, 5);
  const ir = c.createBuffer(2, l.length, c.sampleRate);
  ir.getChannelData(0).set(l); ir.getChannelData(1).set(r);
  const wet = c.createConvolver(); wet.buffer = ir;
  const back = c.createGain(); back.gain.value = 0.8;
  wet.connect(back).connect(to);
  const seats = {} as Record<Part, GainNode>;
  for (const part of Object.keys(LEVEL) as Part[]) {
    const g = c.createGain(); g.gain.value = LEVEL[part];
    const pan = c.createStereoPanner(); pan.pan.value = SEAT[part] ?? 0;
    g.connect(pan).connect(to);
    if (WET[part]) { const s = c.createGain(); s.gain.value = WET[part]; g.connect(s).connect(wet); }
    seats[part] = g;
  }
  return seats;
}
export function strikeNote(c: BaseAudioContext, seats: Record<Part, GainNode>, n: Note, when: number, i: number) {
  const src = c.createBufferSource();
  const g = c.createGain();
  src.buffer = voice(c, n, i);
  g.gain.value = n.gain;
  src.connect(g).connect(seats[n.part]);
  src.start(when);
  src.onended = () => g.disconnect();
}

/** Seconds of music worked out in advance. */
const AHEAD = 1.2;
let playing: { mood: Mood; out: GainNode; timer: ReturnType<typeof setInterval> } | undefined;
let wanted: Mood | undefined;

/** Start a tune, change to another, or stop. Fades both ways; asking for what is already playing does nothing. */
export async function setTune(mood: Mood | undefined) {
  wanted = mood;
  if (playing && playing.mood !== mood) {
    const { out, timer } = playing;
    playing = undefined;
    clearInterval(timer);
    const now = out.context.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(0, now, 0.25);
    setTimeout(() => out.disconnect(), 2000);
  }
  if (!mood || playing) return;
  const c = await wake();
  // The table may have changed its mind while the phone was thinking.
  if (!c || wanted !== mood || playing) return;
  const out = c.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(TUNES[mood].level * VOLUME, c.currentTime + 0.6, 0.7);
  out.connect(stage());
  const seats = desk(c, out);
  const p: Player = sitDown(mood, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  const long = barSeconds(p.tune);
  const beat = 60 / p.tune.bpm;
  let next = c.currentTime + 0.8;
  let count = 0;
  /** Notes of the bar to come. They are worked out a few at a time, so the screen never waits for the band. */
  let page: Note[] = [];
  const step = () => {
    if (running() !== c) return;
    if (!page.length) page = bar(p).sort((a, b) => a.at - b.at);
    // The phone was busy or asleep: pick the bar up where it was left instead of catching up.
    const late = c.currentTime - (next + page[0]!.at * beat);
    if (late > 0.04) next += late + 0.15;
    const until = performance.now() + 12;
    while (page.length && next + page[0]!.at * beat < c.currentTime + AHEAD && performance.now() < until) {
      const n = page.shift()!;
      strikeNote(c, seats, n, Math.max(c.currentTime, next + n.at * beat), count++);
    }
    if (!page.length) next += long;
  };
  playing = { mood, out, timer: setInterval(step, 90) };
  step();
}
/** Every tap, and every time the phone comes back: ask for the sound again, and for the band if it was thrown out with it. */
export async function encore() {
  await wake();
  if (playing && running() && playing.out.context !== running()) {
    clearInterval(playing.timer);
    playing = undefined;
  }
  void setTune(wanted);
}
