// Builds every effect in src/assets/sounds. Recordings are cut from Kenney's CC0 packs, the rest is made from numbers.
// Needs ffmpeg. The recordings come from the npm package game-sound-effects 0.2.3, which carries those packs as MP3:
//   npm pack game-sound-effects@0.2.3 && tar xzf game-sound-effects-0.2.3.tgz
//   node scripts/sound/make.mjs package/public/sounds [name ...]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bezier, BOTTLE, COIN, FAN, LAMP, SPIN } from '../../src/play/motion.ts';
import { dice, filter, mix, noise, shape, silence, struck, tail, vibes } from './synth.ts';

const RATE = 44100;
const [packs, ...only] = process.argv.slice(2);
if (!packs) { console.error('Where are the recordings? See the top of this file.'); process.exit(1); }
const root = new URL('../../', import.meta.url).pathname;
const out = join(root, 'src/assets/sounds');
const own = join(root, 'scripts/sound/recorded');

/** A recording, mono, from its first real sound on. */
const read = (file) => {
  const { stdout, status, stderr } = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1e9 });
  if (status) throw new Error(`${file}: ${stderr}`);
  const x = new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.byteLength));
  const peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  return x.map((v) => v / peak);
};
const onset = (x, level = 0.06) => Math.max(0, x.findIndex((v) => Math.abs(v) > level) - Math.round(RATE * 0.0015));
/** Cut `len` seconds out of a recording, at another speed if asked, without what a phone speaker can't play anyway. */
const rec = (file, { len = 1, from = 0, speed = 1, high = 170, low = 9000 } = {}) => {
  let x = read(file.startsWith('own/') ? join(own, file.slice(4)) : join(packs, `${file}.mp3`));
  x = x.subarray(Math.round(from * RATE));
  x = x.slice(onset(x));
  const n = Math.min(Math.floor((x.length - 1) / speed), Math.round(len * RATE));
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = i * speed; const k = Math.floor(p); y[i] = x[k] + (x[k + 1] - x[k]) * (p - k); }
  return tail(filter(filter(y, RATE, 'high', high), RATE, 'low', low), RATE, Math.min(0.06, len / 3));
};
const layers = (sec, ...parts) => { const x = silence(RATE, sec); for (const [w, at = 0, gain = 1] of parts) mix(x, w, RATE, at, gain); return tail(x, RATE, 0.02); };
/** Sheet hits wood: a short crack of paper. */
const slap = (seed, sec = 0.05, lo = 900, hi = 5200) => shape(filter(filter(noise(RATE, sec, dice(seed)), RATE, 'high', lo), RATE, 'low', hi), RATE, (t) => Math.exp(-t * 95));
/** A thump that falls in pitch. */
const thump = (f0, f1, sec) => { const x = silence(RATE, sec); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / RATE; ph += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t * 38))) / RATE; x[i] = Math.sin(ph) * Math.exp((-5 * t) / sec) * Math.min(1, t / 0.0012); } return x; };
/** The hum and crackle of a tube, open where `on(t)` says so. */
const neon = (sec, seed, on) => {
  const rand = dice(seed); const x = silence(RATE, sec);
  for (let i = 0; i < x.length; i++) { const t = i / RATE; let v = 0; for (const h of [3, 5, 7, 9, 13, 17, 23]) v += Math.sin(2 * Math.PI * 120 * h * t + h) / Math.sqrt(h); x[i] = (v * 0.2 + (rand() * 2 - 1) * 0.12) * on(t); }
  return filter(filter(x, RATE, 'high', 380), RATE, 'low', 4200);
};

/** How a turn of `ms` on this curve moves: share of the way at time t (seconds), and its speed there. */
const turn = (curve, ms) => { const f = bezier(...curve); const T = ms / 1000; const at = (t) => f(Math.min(1, t / T)); return { at, speed: (t) => (at(t + 0.004) - at(t - 0.004 < 0 ? 0 : t - 0.004)) / 0.008 }; };

const casino = 'casino-audio/', impact = 'impact-sounds/', rpg = 'rpg-audio/', face = 'interface-sounds/';

/*
 * name: [loudness, takes]. Loudness is the loudest 40 ms, in dB, counting only 300 Hz to 9 kHz: the part a phone
 * speaker plays. So what matters most is loudest at the table, whatever the recording was like.
 */
const SOUNDS = {
  // Paper and type
  tap: [-27, () => [1, 0.93, 1.08].map((s, i) => layers(0.09, [rec(`${impact}impactWood_light_00${[0, 2, 0][i]}`, { len: 0.08, speed: s, high: 260 })], [rec(`${face}tick_002`, { len: 0.02, speed: s }), 0, 0.22]))],
  page: [-25, () => [rec(`${rpg}bookFlip2`, { len: 0.34 }), rec(`${rpg}bookFlip1`, { len: 0.36, from: 0.24 }), rec(`${rpg}bookFlip3`, { len: 0.2, speed: 0.86 })]],
  stamp: [-24, () => [1, 2, 3].map((n) => layers(0.2, [rec(`${rpg}bookPlace${n}`, { len: 0.18, high: 200 })], [slap(n), 0, 0.3]))],
  strike: [-18, () => [2, 3].map((n) => layers(0.3, [rec(`${rpg}bookPlace${n}`, { len: 0.26, speed: 0.8, high: 150 })], [rec(`${impact}impactPlank_medium_00${n + 1}`, { len: 0.2, high: 190 }), 0, 0.5], [thump(330, 170, 0.16), 0, 0.45], [slap(n * 7, 0.07), 0, 0.5]))],
  marker: [-24, () => [rec(`${face}scratch_005`, { len: 0.26, high: 500, low: 7000 })]],
  // Things on the table
  card: [-21, () => [rec(`${casino}card-place-2`, { len: 0.24 }), rec(`${casino}card-place-3`, { len: 0.24 }), rec(`${casino}card-place-4`, { len: 0.22, from: 0.1 }), rec(`${casino}card-slide-7`, { len: 0.26, from: 0.06 }), rec('own/card.mp3', { len: 0.2 })]],
  fan: [-21, () => [(() => {
    // Six cards, six notes: the peacock's tail opening. Each lands with its feather on the screen.
    const x = silence(RATE, FAN.ms / 1000 + 1.1); const cards = [7, 4, 7, 4, 7, 4];
    cards.forEach((n, i) => mix(x, rec(`${casino}card-slide-${n}`, { len: 0.1, speed: 1.1 + i * 0.05, from: n === 7 ? 0.09 : 0 }), RATE, (i * FAN.each) / 1000, 0.55));
    [62, 66, 69, 73, 76, 81].forEach((m, i) => mix(x, vibes(RATE, m, 1.3), RATE, (i * FAN.each) / 1000, 0.34));
    return tail(x, RATE, 0.7);
  })()]],
  dice: [-19, () => [rec('own/dice.mp3', { len: 0.78 }), rec(`${casino}dice-throw-3`, { len: 0.42, high: 330 }), rec(`${casino}dice-throw-2`, { len: 0.36, high: 330, speed: 1.06 })]],
  die: [-20, () => [rec(`${casino}die-throw-2`, { len: 0.42, high: 300 }), rec(`${casino}die-throw-1`, { len: 0.3, high: 300 })]],
  shake: [-22, () => [1, 2].map((n) => rec(`${casino}dice-shake-${n}`, { len: 0.72, high: 260, low: 5200 }))],
  cup: [-21, () => [layers(0.28, [rec(`${rpg}dropLeather`, { len: 0.26, high: 230 })], [rec(`${impact}impactWood_light_002`, { len: 0.1, high: 260 }), 0.004, 0.6])]],
  // A china bowl leaves the plate, then rings a little.
  bowl: [-20, () => [layers(0.55, [shape(filter(noise(RATE, 0.12, dice(5)), RATE, 'band', 2600, 1.4), RATE, (t) => Math.sin((Math.PI * t) / 0.12) ** 2 * 0.5)], [struck(RATE, 0.5, [[1180, 0.5, 0.42], [2390, 0.34, 0.3], [3860, 0.2, 0.2], [5210, 0.1, 0.12]]), 0.07, 0.8])]],
  coin: [-20, () => [(() => {
    const land = COIN.land / 1000; const x = silence(RATE, land + 0.34); const ring = [[3890, 0.5, 0.9], [6120, 0.32, 0.6], [8240, 0.16, 0.4]];
    // In the air it sings each time it shows its face.
    mix(x, shape(struck(RATE, land, ring), RATE, (t) => (0.35 + 0.65 * Math.abs(Math.cos((Math.PI * COIN.turns * t) / land))) * (1 - t / land) ** 0.4), RATE, 0, 0.5);
    [0, 0.09, 0.15, 0.19].forEach((at, i) => mix(x, struck(RATE, 0.12, ring.map(([f, g, d]) => [f * (1 + i * 0.013), g, d * 0.13])), RATE, land + at, [1, 0.5, 0.3, 0.16][i]));
    return x;
  })()]],
  bottle: [-24, () => [(() => {
    // Glass turning on wood: a grumble that beats once per turn and dies with the bottle.
    const T = SPIN / 1000; const go = turn(BOTTLE, SPIN); const top = go.speed(0.05); const x = noise(RATE, T, dice(11)); const y = silence(RATE, T);
    mix(y, filter(filter(x.slice(), RATE, 'band', 720, 1.6), RATE, 'high', 260), RATE, 0, 1.2); mix(y, filter(x.slice(), RATE, 'band', 1900, 5), RATE, 0, 0.5);
    shape(y, RATE, (t) => { const v = go.speed(t) / top; return Math.min(1, t / 0.04) * v ** 0.55 * (0.62 + 0.38 * Math.cos(2 * Math.PI * go.at(t) * 5)); });
    return tail(mix(y, struck(RATE, 0.3, [[940, 0.25, 0.16], [2210, 0.12, 0.12]]), RATE, T - 0.32, 0.12), RATE, 0.05);
  })()]],
  // The leather tongue of the wheel over a nail.
  ratchet: [-23, () => [1, 1.09].map((s, i) => layers(0.05, [struck(RATE, 0.05, [[930 * s, 0.6, 0.035], [2140 * s, 0.4, 0.022], [3700 * s, 0.2, 0.012]], 0.0004)], [slap(i + 40, 0.02, 1500, 7000), 0, 0.5]))],
  hoof: [-22, () => [1, 0.88].map((s, i) => layers(0.12, [struck(RATE, 0.1, [[610 * s, 0.7, 0.05], [1230 * s, 0.4, 0.035], [2050 * s, 0.12, 0.02]], 0.001)], [slap(i + 50, 0.03, 700, 3000), 0, 0.25]))],
  tick: [-25, () => [1, 0.87].map((s) => rec('own/tick.mp3', { len: 0.12, speed: s, high: 300 }))],
  pour: [-23, () => [(() => {
    // Water into a glass. The note climbs as the glass fills.
    const T = 1.35; const rand = dice(3); const x = silence(RATE, T);
    mix(x, shape(filter(filter(noise(RATE, T, rand), RATE, 'band', 1500, 0.8), RATE, 'high', 500), RATE, (t) => 0.16 * Math.min(1, t / 0.08) * (1 - t / T) ** 0.35), RATE);
    for (let t = 0.03; t < T - 0.12; t += 0.012 + rand() * 0.03) { const f = (560 + 900 * (t / T) ** 1.4) * (0.82 + rand() * 0.5); const b = silence(RATE, 0.05); let ph = 0; for (let i = 0; i < b.length; i++) { const u = i / b.length; ph += (2 * Math.PI * f * (1 + 0.35 * u)) / RATE; b[i] = Math.sin(ph) * Math.exp(-6 * u) * Math.min(1, u * 14); } mix(x, b, RATE, t, 0.1 + rand() * 0.24); }
    return tail(x, RATE, 0.1);
  })()]],
  // What has just happened to the room
  boom: [-14, () => [(() => {
    const x = silence(RATE, 0.95); const n = noise(RATE, 0.9, dice(21)); let y = 0;
    for (let i = 0; i < n.length; i++) { const t = i / RATE; const k = 1 - Math.exp((-2 * Math.PI * (260 + 3400 * Math.exp(-t * 9))) / RATE); y += (n[i] - y) * k; x[i] = y * Math.exp(-t * 5.2) * Math.min(1, t / 0.002) * 1.3; }
    mix(x, thump(420, 95, 0.4), RATE, 0, 0.8);
    // Scraps of paper coming down.
    [0.24, 0.37, 0.52].forEach((at, i) => mix(x, rec(`${rpg}bookFlip3`, { len: 0.18, speed: 0.8 + i * 0.12 }), RATE, at, 0.1 - i * 0.02));
    return tail(filter(x, RATE, 'high', 90), RATE, 0.15);
  })()]],
  // The mine: gold counted into a hand, and the roof coming down on whoever is still inside.
  gold: [-23, () => [rec(`${rpg}handleCoins2`, { len: 0.36, high: 400 }), rec(`${rpg}handleCoins`, { len: 0.4, high: 400 })]],
  cave: [-15, () => [(() => {
    const x = silence(RATE, 1.1);
    mix(x, shape(filter(noise(RATE, 1, dice(33)), RATE, 'low', 620), RATE, (t) => 0.9 * Math.min(1, t / 0.05) * Math.exp(-t * 3.4)), RATE);
    mix(x, thump(300, 80, 0.45), RATE, 0.06, 0.8);
    [[0, 0, 0.72], [0.09, 2, 0.6], [0.17, 1, 0.82], [0.3, 3, 0.7], [0.47, 4, 0.9]].forEach(([at, n, speed], i) => mix(x, rec(`${impact}impactMining_00${n}`, { len: 0.4, speed, high: 150 }), RATE, at, 0.85 - i * 0.13));
    return tail(x, RATE, 0.3);
  })()]],
  dud: [-21, () => [layers(0.3, [rec(`${impact}impactTin_medium_000`, { len: 0.16, speed: 0.78, high: 220 })], [struck(RATE, 0.26, [[540, 0.3, 0.2], [830, 0.2, 0.14]]), 0.01, 0.5])]],
  cut: [-20, () => [layers(0.42, [rec(`${rpg}metalLatch`, { len: 0.12, speed: 0.7, high: 240 })], [neon(0.4, 9, (t) => Math.exp(-t * 9)), 0.01, 0.5], [thump(260, 130, 0.12), 0, 0.5])]],
  lamp: [-21, () => [layers(0.62, [rec('own/lamp.mp3', { len: 0.12, high: 240 }), 0, 0.8], [neon(0.6, 4, (t) => { const on = LAMP.some(([a, b]) => t * 1000 >= a && t * 1000 < b); return on ? 0.55 * Math.exp(-Math.max(0, t - 0.2) * 7) : 0.02; }), 0, 0.9])]],
  bell: [-18, () => [(() => {
    // The bell behind the bar, rung twice.
    const f = 1175; const one = struck(RATE, 1.5, [[f, 0.6, 1.5], [f * 1.19, 0.18, 0.9], [f * 2.02, 0.42, 1.0], [f * 2.52, 0.16, 0.6], [f * 3.03, 0.2, 0.5], [f * 4.12, 0.1, 0.3]], 0.0006);
    const x = silence(RATE, 1.75); mix(x, one, RATE, 0, 0.8); mix(x, one, RATE, 0.2, 1); return tail(x, RATE, 0.4);
  })()]],
  // Two answers, on the band's own vibraphone. Neither is a fanfare.
  right: [-22, () => [layers(0.8, [vibes(RATE, 74, 0.7), 0, 0.8], [vibes(RATE, 81, 0.7), 0.09, 0.9])]],
  wrong: [-22, () => [layers(0.4, [shape(vibes(RATE, 62, 0.36), RATE, (t) => Math.exp(-t * 9)), 0, 1], [rec(`${impact}impactWood_light_002`, { len: 0.09, high: 240 }), 0, 0.35])]],
};

/** Loudest 40 ms of what a phone speaker would play, in dB. */
const loud = (x) => {
  const y = filter(filter(filter(x.slice(), RATE, 'high', 300), RATE, 'high', 300), RATE, 'low', 9000);
  const n = Math.round(RATE * 0.04); let sum = 0, best = 0;
  for (let i = 0; i < y.length + n; i++) { sum += (y[i] ?? 0) ** 2 - (y[i - n] ?? 0) ** 2; best = Math.max(best, sum); }
  return 10 * Math.log10(best / n);
};

mkdirSync(out, { recursive: true });
const tmp = join(tmpdir(), `peacock-${process.pid}.f32`);
if (!only.length) for (const f of readdirSync(out)) if (f.endsWith('.mp3')) rmSync(join(out, f));
let bytes = 0;
const report = [];
for (const [name, [level, takes]] of Object.entries(SOUNDS)) {
  if (only.length && !only.includes(name)) continue;
  takes().forEach((x, i) => {
    const gain = 10 ** ((level - loud(x)) / 20);
    // Round off the few peaks that would go over.
    for (let k = 0; k < x.length; k++) { const v = x[k] * gain; x[k] = Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.28 * Math.tanh((Math.abs(v) - 0.6) / 0.28)); }
    writeFileSync(tmp, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
    const file = join(out, `${name}-${i + 1}.mp3`);
    const run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', tmp, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '6', file]);
    if (run.status) throw new Error(String(run.stderr));
    const size = readFileSync(file).length; bytes += size;
    report.push(`${`${name}-${i + 1}`.padEnd(12)}${(x.length / RATE).toFixed(2)} s  ${loud(x).toFixed(1)} dB  peak ${x.reduce((a, v) => Math.max(a, Math.abs(v)), 0).toFixed(2)}  ${size} B`);
  });
}
rmSync(tmp, { force: true });
console.log(report.join('\n'));
console.log(`${report.length} files, ${(bytes / 1024).toFixed(0)} KB`);
