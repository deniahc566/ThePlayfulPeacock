import bell from '../assets/sounds/bell.mp3';
import boom from '../assets/sounds/boom.mp3';
import bottle from '../assets/sounds/bottle.mp3';
import card from '../assets/sounds/card.mp3';
import cheer from '../assets/sounds/cheer.mp3';
import clink from '../assets/sounds/clink.mp3';
import coin from '../assets/sounds/coin.mp3';
import cup from '../assets/sounds/cup.mp3';
import dice from '../assets/sounds/dice.mp3';
import hoof from '../assets/sounds/hoof.mp3';
import horn from '../assets/sounds/horn.mp3';
import howl from '../assets/sounds/howl.mp3';
import lamp from '../assets/sounds/lamp.mp3';
import right from '../assets/sounds/right.mp3';
import rooster from '../assets/sounds/rooster.mp3';
import stamp from '../assets/sounds/stamp.mp3';
import tick from '../assets/sounds/tick.mp3';
import wrong from '../assets/sounds/wrong.mp3';

const FILES = { bell, boom, bottle, card, cheer, clink, coin, cup, dice, hoof, horn, howl, lamp, right, rooster, stamp, tick, wrong };
export type Sound = keyof typeof FILES;
export interface Cue {
  sound: Sound;
  /** Milliseconds from now. */
  at?: number;
  /** 1 = as loud as this sound normally is. */
  volume?: number;
}

/** What each sound is played at, so that a wolf doesn't drown out a card. */
const LEVEL: Record<Sound, number> = {
  bell: 0.8, boom: 0.9, bottle: 0.5, card: 0.6, cheer: 0.5, clink: 0.6, coin: 0.6, cup: 0.6, dice: 0.8,
  hoof: 0.6, horn: 0.5, howl: 0.5, lamp: 0.8, right: 0.6, rooster: 0.5, stamp: 0.35, tick: 0.5, wrong: 0.6,
};

let on = false;
let ctx: AudioContext | undefined;
let loading: Promise<unknown> | undefined;
const buffers = new Map<Sound, AudioBuffer>();
const playing = new Set<AudioBufferSourceNode>();

/** Browsers only let sound out during a tap, and take it away again after a call or a locked screen. */
const wake = () => {
  if (on && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
};

/** Turn sound on or off. The files are fetched the first time it is on. */
export function setSound(want: boolean): Promise<unknown> {
  on = want;
  if (!on) {
    hush();
    return Promise.resolve();
  }
  try {
    if (!ctx) {
      // Mix with whatever music the table already has on, instead of stopping it.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
      ctx = new AudioContext();
      addEventListener('click', wake, true);
    }
    wake();
    loading ??= Promise.all(
      (Object.keys(FILES) as Sound[]).map(async (k) => {
        try {
          buffers.set(k, await ctx!.decodeAudioData(await (await fetch(FILES[k])).arrayBuffer()));
        } catch {
          /* this one stays silent; every cue also shows on screen */
        }
      }),
    );
    return loading;
  } catch {
    return Promise.resolve(); /* no sound on this device */
  }
}

export function play(...cues: Cue[]) {
  if (!on || !ctx) return;
  for (const { sound, at = 0, volume = 1 } of cues) {
    const buffer = buffers.get(sound);
    if (!buffer) continue;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = LEVEL[sound] * volume;
    src.buffer = buffer;
    src.connect(gain).connect(ctx.destination);
    src.onended = () => playing.delete(src);
    playing.add(src);
    src.start(ctx.currentTime + at / 1000);
  }
}

/** Stop what is sounding and drop what is still to come: the turn was taken back, or somebody left. */
export function hush() {
  for (const src of playing) src.stop();
  playing.clear();
}
