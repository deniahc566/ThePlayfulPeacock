/**
 * Sound as plain functions: numbers in, a wave out. The band plays from these on the phone, and
 * scripts/sound/make.mjs uses the same ones to build the effects, so they run outside a browser too.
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

/* ---------- The band ---------- */

/** Vibraphone with a soft mallet: three modes and the slow beat of its fans. */
export function vibes(rate: number, midi: number, sec = 2.6): Wave {
  const f = hz(midi);
  const x = struck(rate, sec, [[f, 1, 3.4], [f * 3.984, 0.16, 0.7], [f * 10.67, 0.03, 0.16]], 0.004);
  return tail(shape(x, rate, (t) => 0.42 * (0.84 + 0.16 * Math.cos(2 * Math.PI * 4.4 * t))), rate, 0.3);
}

/** Upright bass: a plucked string, driven a little so that a small speaker has something above the note to play. */
export function bass(rate: number, midi: number, sec = 1.5): Wave {
  const f = hz(midi);
  const x = silence(rate, sec);
  const period = rate / f - 0.5;
  const n = Math.floor(period);
  const frac = period - n;
  const rand = dice(midi * 97);
  const line = new Float32Array(n + 1);
  let low = 0;
  // A thumb, not a pick: the string starts dull. Plucked a fifth of the way along.
  for (let i = 0; i <= n; i++) { low += (rand() * 2 - 1 - low) * 0.22; line[i] = low; }
  const start = line.slice();
  for (let i = 0; i <= n; i++) line[i] = start[i]! - start[(i + Math.floor(n * 0.2)) % (n + 1)]!;
  const keep = 0.001 ** (1 / (f * 2.4));
  let p = 0, last = 0;
  for (let i = 0; i < x.length; i++) {
    const a = line[p]!;
    const b = line[(p + 1) % (n + 1)]!;
    const v = a + (b - a) * frac;
    const y = (v * 0.62 + last * 0.38) * keep;
    last = v;
    line[p] = y;
    p = (p + 1) % (n + 1);
    x[i] = y;
  }
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  shape(x, rate, (t) => (Math.min(1, t / 0.006) * 2.2) / (peak || 1));
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]!) * 0.5;
  return tail(filter(x, rate, 'low', 1900), rate, 0.12);
}

/** Electric piano, for the chords underneath. */
export function keys(rate: number, midi: number, sec = 2.8): Wave {
  const f = hz(midi);
  const x = silence(rate, sec);
  for (let i = 0; i < x.length; i++) {
    const t = i / rate;
    const bite = Math.exp(-t * 5) * 1.1 + 0.18;
    const tine = Math.sin(2 * Math.PI * f * 14 * t) * Math.exp(-t * 26) * 0.05;
    x[i] = (Math.sin(2 * Math.PI * f * t + bite * Math.sin(2 * Math.PI * f * t)) + tine) * Math.exp(-t * 1.5) * Math.min(1, t / 0.007) * 0.3;
  }
  return tail(x, rate, 0.3);
}

/** Wire brushes on a snare: a sweep, or a tap. */
export function brush(rate: number, sweep: boolean, seed: number): Wave {
  const sec = sweep ? 0.42 : 0.13;
  const x = filter(filter(noise(rate, sec, dice(seed)), rate, 'high', 1700), rate, 'low', 6800);
  return tail(shape(x, rate, (t) => (sweep ? Math.sin((Math.PI * t) / sec) ** 1.4 * 0.3 : Math.min(1, t / 0.002) * Math.exp(-t * 34) * 0.6)), rate, 0.02);
}

/** Stick on the edge of a cymbal, far back in the room. */
export function ride(rate: number, seed: number): Wave {
  const x = filter(noise(rate, 0.5, dice(seed)), rate, 'high', 6200);
  shape(x, rate, (t) => Math.exp(-t * 11) * 0.09);
  return tail(mix(x, struck(rate, 0.5, [[3170, 0.05, 0.5], [4630, 0.045, 0.6], [5870, 0.035, 0.45]]), rate), rate, 0.05);
}

/** Cross-stick, the "tock" of a bossa or a bolero. */
export function rim(rate: number, seed: number): Wave {
  const x = struck(rate, 0.12, [[1010, 0.5, 0.06], [1720, 0.35, 0.045], [2640, 0.16, 0.03]], 0.0006);
  return tail(mix(x, filter(shape(noise(rate, 0.02, dice(seed)), rate, (t) => Math.exp(-t * 300)), rate, 'high', 1500), rate, 0, 0.25), rate, 0.02);
}

/** A small room: early knocks, then a dim tail. Two sides, for a ConvolverNode. */
export function room(rate: number, sec: number, seed: number): [Wave, Wave] {
  const side = (n: number) => {
    const rand = dice(seed + n);
    const x = shape(noise(rate, sec, rand), rate, (t) => Math.exp((-6.2 * t) / sec) * Math.min(1, t / 0.012));
    return filter(filter(x, rate, 'low', 3400), rate, 'high', 260);
  };
  return [side(1), side(2)];
}
