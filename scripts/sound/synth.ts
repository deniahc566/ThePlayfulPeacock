/**
 * Sound as plain functions: numbers in, a wave out. make.mjs builds the effects from these.
 */
export type Wave = Float32Array;
export type Rand = () => number;

export const silence = (rate: number, sec: number): Wave => new Float32Array(Math.ceil(rate * sec));

/** The same small generator as the games use, so a sound can be made twice exactly alike. */
export function dice(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function mix(into: Wave, from: Wave, rate: number, at = 0, gain = 1): Wave {
  const start = Math.round(at * rate);
  for (let i = 0; i < from.length && start + i < into.length; i++) into[start + i]! += from[i]! * gain;
  return into;
}

/** Second-order filter, in place. */
export function filter(x: Wave, rate: number, kind: 'low' | 'high' | 'band', f: number, q = 0.707): Wave {
  const w = (2 * Math.PI * Math.min(f, rate * 0.45)) / rate;
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const [b0, b1, b2] = kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : kind === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
  const a0 = 1 + al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    const y = (b0 * v + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0;
    x2 = x1; x1 = v; y2 = y1; y1 = y;
    x[i] = y;
  }
  return x;
}

export function noise(rate: number, sec: number, rand: Rand): Wave {
  const x = silence(rate, sec);
  for (let i = 0; i < x.length; i++) x[i] = rand() * 2 - 1;
  return x;
}

/** Multiply by a shape given in seconds. */
export function shape(x: Wave, rate: number, f: (t: number) => number): Wave {
  for (let i = 0; i < x.length; i++) x[i]! *= f(i / rate);
  return x;
}

/** Something struck: a handful of sines, each dying at its own pace. [frequency, level, seconds to fall 60 dB] */
export function struck(rate: number, sec: number, modes: [f: number, g: number, t60: number][], attack = 0.0008): Wave {
  const x = silence(rate, sec);
  for (const [f, g, t60] of modes) {
    if (f > rate * 0.45) continue;
    const w = (2 * Math.PI * f) / rate;
    const k = Math.exp(-6.9 / (t60 * rate));
    let e = g;
    for (let i = 0; i < x.length; i++, e *= k) x[i]! += Math.sin(w * i) * e;
  }
  return shape(x, rate, (t) => Math.min(1, t / attack));
}

/** Let the end fall to nothing, so that a sound which is cut short doesn't click. */
export function tail(x: Wave, rate: number, sec = 0.01): Wave {
  const n = Math.min(x.length, Math.round(sec * rate));
  for (let i = 0; i < n; i++) x[x.length - 1 - i]! *= i / n;
  return x;
}

/** Vibraphone with a soft mallet: three modes and the slow beat of its fans. */
export function vibes(rate: number, midi: number, sec = 2.6): Wave {
  const f = hz(midi);
  const x = struck(rate, sec, [[f, 1, 3.4], [f * 3.984, 0.16, 0.7], [f * 10.67, 0.03, 0.16]], 0.004);
  return tail(shape(x, rate, (t) => 0.42 * (0.84 + 0.16 * Math.cos(2 * Math.PI * 4.4 * t))), rate, 0.3);
}
