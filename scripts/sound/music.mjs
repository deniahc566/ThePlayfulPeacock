// Trims, levels and packs the background music in src/assets/music. Needs ffmpeg and a connection.
//   node scripts/sound/music.mjs <folder for the originals> [mood-title ...]
// Behind a proxy: NODE_USE_ENV_PROXY=1. Where each recording comes from is in src/assets/music/CREDITS.md.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pd = (path) => 'https://archive.org/download/freepd/' + encodeURIComponent(path).replaceAll('%2F', '/') + '.mp3';
/** File name: the kind of game first, then the title. The second value is seconds of fading out, for a recording that just stops. */
const TUNES = {
  'talk-martini-sunset': [pd('misc/Martini Sunset')],
  'talk-study-and-relax': [pd('featured/Study and Relax')],
  'luck-cumbish': [pd('world/Cumbish'), 6],
  'luck-pickled-pink': [pd('upbeat/Pickled Pink')],
  'bluff-patron-saint-of-heists': [pd('scoring/Patron Saint of Heists')],
  'bluff-flutey-jazz': [pd('misc/Flutey Jazz')],
  'quick-funkeriffic': [pd('misc/Funkeriffic')],
  'quick-downtown-boogie': [pd('misc/Downtown Boogie')],
  'brave-lucky-break': [pd('romantic/Lucky Break')],
  'brave-sax-and-piano': ['https://freemusicarchive.org/track/sax-and-piano-free-track/stream/'],
};
/** How loud every file is, as heard halfway between a good speaker and a phone, which plays next to nothing under 250 Hz. */
const TARGET = -18;

const [originals, ...only] = process.argv.slice(2);
if (!originals) { console.error('Where should the originals go? See the top of this file.'); process.exit(1); }
mkdirSync(originals, { recursive: true });
const out = new URL('../../src/assets/music/', import.meta.url).pathname;
const ffmpeg = (...args) => {
  const { status, stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 1e9 });
  if (status) throw new Error(stderr);
  return stderr;
};
const loudness = (file, before) => Number(ffmpeg('-i', file, '-af', `${before},ebur128`, '-f', 'null', '-').match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/)[1]);
const ends = 'silenceremove=start_periods=1:start_threshold=-50dB';

for (const [name, [url, fade = 0]] of Object.entries(TUNES)) {
  if (only.length && !only.includes(name)) continue;
  const raw = join(originals, name + '.mp3');
  if (!existsSync(raw)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  }
  const heard = (loudness(raw, 'anull') + loudness(raw, 'highpass=f=250,highpass=f=250')) / 2;
  // Turned round, the end is the beginning: that is how the silence after it is cut, and how it fades without knowing how long it is.
  const trim = `${ends},areverse,${ends}${fade ? `,afade=t=in:d=${fade}` : ''},areverse`;
  const file = join(out, name + '.mp3');
  ffmpeg('-y', '-i', raw, '-af', `highpass=f=45,${trim},volume=${(TARGET - heard).toFixed(2)}dB,alimiter=limit=0.84:level=false`,
    '-map', '0:a', '-map_metadata', '-1', '-ac', '2', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '80k', file);
  console.log(name.padEnd(30), `${(TARGET - heard).toFixed(1)} dB`.padStart(9), `${Math.round(statSync(file).size / 1024)} KB`.padStart(9));
}
