import bell from '../assets/sounds/bell.mp3';
import card from '../assets/sounds/card.mp3';
import clink from '../assets/sounds/clink.mp3';
import dice from '../assets/sounds/dice.mp3';
import lamp from '../assets/sounds/lamp.mp3';
import tick from '../assets/sounds/tick.mp3';

const FILES = { bell, card, clink, dice, lamp, tick };
export type Sound = keyof typeof FILES;

let ctx: AudioContext | undefined;
const buffers = new Map<Sound, AudioBuffer>();

/** Call from a tap: browsers only allow sound after one. */
export async function enableSound() {
  try {
    ctx ??= new AudioContext();
    await ctx.resume();
    await Promise.all(
      (Object.keys(FILES) as Sound[]).map(async (k) => {
        if (buffers.has(k)) return;
        const data = await (await fetch(FILES[k])).arrayBuffer();
        buffers.set(k, await ctx!.decodeAudioData(data));
      }),
    );
  } catch {
    /* no sound on this device; every cue also shows on screen */
  }
}

export function play(sound: Sound, volume = 0.6) {
  const buffer = buffers.get(sound);
  if (!ctx || !buffer) return;
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.buffer = buffer;
  src.connect(gain).connect(ctx.destination);
  src.start();
}
