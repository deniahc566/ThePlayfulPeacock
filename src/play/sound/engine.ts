import { stock, take } from './bank';
import { FELT, type Cue, type Sound } from './cues';

/** What the table has switched on. All three start off. */
export interface Switches {
  sound: boolean;
  music: boolean;
  buzz: boolean;
}
let on: Switches = { sound: false, music: false, buzz: false };

let ctx: AudioContext | undefined;
let effects: GainNode;
let band: GainNode;
/** Sounds that were asked for and may still be ahead of us: a wheel that keeps clicking after "undo" would be wrong. */
let ahead: { src: AudioBufferSourceNode; at: number }[] = [];
let timers: ReturnType<typeof setTimeout>[] = [];

function build(): AudioContext {
  // Play along with whatever the table is already listening to, and stay quiet when an iPhone is set to silent.
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  try { if (session) session.type = 'ambient'; } catch { /* older iPhones have no such thing */ }
  const c = new AudioContext({ latencyHint: 'interactive' });
  const limit = c.createDynamicsCompressor();
  limit.threshold.value = -4; limit.knee.value = 2; limit.ratio.value = 20; limit.attack.value = 0.002; limit.release.value = 0.12;
  effects = c.createGain(); effects.gain.value = 1.5;
  band = c.createGain(); band.gain.value = 1;
  effects.connect(limit); band.connect(limit); limit.connect(c.destination);
  return c;
}

/**
 * Browsers only allow sound after a tap, and a phone call or a locked screen can take it away again. So every tap asks
 * for it back. If the old one doesn't answer within a second it is thrown away, and the next tap builds a new one.
 */
export async function wake(): Promise<AudioContext | undefined> {
  if (!on.sound && !on.music) return undefined;
  // Nobody has touched the page yet, so the answer would be no.
  if (!ctx && navigator.userActivation?.hasBeenActive === false) return undefined;
  try {
    ctx ??= build();
    const mine = ctx;
    if (mine.state !== 'running') {
      await Promise.race([mine.resume(), new Promise((r) => setTimeout(r, 1000))]);
      if ((mine.state as string) !== 'running') {
        if (navigator.userActivation?.isActive !== false && ctx === mine) { ctx = undefined; mine.close().catch(() => {}); }
        return undefined;
      }
    }
    return mine;
  } catch {
    /* no sound on this device; every cue also shows on screen */
    return undefined;
  }
}

export const running = (): AudioContext | undefined => (ctx?.state === 'running' ? ctx : undefined);
/** Where the band plays into. */
export const stage = (): GainNode => band;

export function setSwitches(next: Switches) {
  on = { ...next };
  if (on.sound) stock().catch(() => {});
  else hush();
  // Let go of the speaker once the band has faded out.
  if (!on.sound && !on.music) setTimeout(() => { if (!on.sound && !on.music) ctx?.suspend().catch(() => {}); }, 1500);
}

/** A dial that is dragged asks for its click sixty times a second. */
const lately = new Map<Sound, number>();

export function play(sound: Sound, gain = 1, at = 0) {
  if (!on.sound) return;
  if (!at) {
    const now = performance.now();
    if (now - (lately.get(sound) ?? -1e9) < 40) return;
    lately.set(sound, now);
  }
  const c = running();
  if (!c) {
    // The tap that asks for this sound is often the one that lets us play at all. Late by a blink is fine, later is not.
    const asked = performance.now();
    void wake().then((ok) => {
      const late = performance.now() - asked;
      if (ok && late < 400) play(sound, gain, Math.max(1, at - late));
    });
    return;
  }
  const buffer = take(sound);
  if (!buffer) return;
  const src = c.createBufferSource();
  const level = c.createGain();
  const when = c.currentTime + at / 1000;
  src.buffer = buffer;
  // No two taps are quite alike.
  src.playbackRate.value = buffer.duration > 0.5 ? 1 : 0.97 + Math.random() * 0.06;
  level.gain.value = gain;
  src.connect(level).connect(effects);
  src.start(when);
  const entry = { src, at: when };
  ahead.push(entry);
  src.onended = () => { ahead = ahead.filter((x) => x !== entry); level.disconnect(); };
  // The band steps back while something happens at the table.
  if (gain > 0.6 && sound !== 'tap' && sound !== 'tick') {
    band.gain.cancelScheduledValues(when);
    band.gain.setTargetAtTime(0.5, when, 0.03);
    band.gain.setTargetAtTime(1, when + Math.min(buffer.duration, 1.2), 0.35);
  }
}

/** The lights go out, and the band stops with them. It picks up again once the lamp is back. */
export function blackout(ms: number) {
  const c = running();
  if (!c) return;
  band.gain.cancelScheduledValues(c.currentTime);
  band.gain.setTargetAtTime(0, c.currentTime, 0.02);
  band.gain.setTargetAtTime(1, c.currentTime + ms / 1000 + 0.6, 0.6);
}

export function perform(list: Cue[], secret = false) {
  for (const c of list) play(c.sound, c.gain, c.at);
  if (!on.buzz || secret || !('vibrate' in navigator)) return;
  for (const c of list) {
    const felt = FELT[c.sound];
    if (felt) timers.push(setTimeout(() => navigator.vibrate(felt), c.at));
  }
}

/** Take back what hasn't sounded yet, and cut short what has. */
export function hush() {
  for (const { src } of ahead) try { src.stop(); } catch { /* it had ended by itself */ }
  ahead = [];
  timers.forEach(clearTimeout);
  timers = [];
  if (ctx) { band.gain.cancelScheduledValues(ctx.currentTime); band.gain.setTargetAtTime(1, ctx.currentTime, 0.2); }
}

/** The phone is in a pocket: stop the clock on everything, battery included. */
export const doze = () => { hush(); ctx?.suspend().catch(() => {}); };
