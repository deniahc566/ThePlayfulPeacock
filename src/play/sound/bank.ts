import type { Sound } from './cues';

const FILES = import.meta.glob<string>('../../assets/sounds/*.mp3', { query: '?url&no-inline', import: 'default', eager: true });
const takes = new Map<Sound, string[]>();
for (const [path, url] of Object.entries(FILES).sort(([a], [b]) => a.localeCompare(b))) {
  const name = /([a-z]+)-\d+\.mp3$/.exec(path)?.[1] as Sound | undefined;
  if (name) takes.set(name, [...(takes.get(name) ?? []), url]);
}

const ready = new Map<string, AudioBuffer>();
const last = new Map<Sound, number>();
let loading: Promise<void> | undefined;

/**
 * Fetch and unpack everything, a few at a time, before anybody taps: the first tap should already be heard. The service
 * worker has the files, so this works without a signal.
 */
export function stock(): Promise<void> {
  return (loading ??= (async () => {
    // Unpacking needs no permission, playing does, so this one never makes a sound.
    const ctx = new OfflineAudioContext(1, 1, 44100);
    const queue = [...takes.values()].flat().filter((u) => !ready.has(u));
    const worker = async () => {
      for (let u = queue.shift(); u; u = queue.shift()) {
        try {
          ready.set(u, await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer()));
        } catch {
          /* one missing sound is no reason to lose the others */
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  })().finally(() => { loading = undefined; }));
}

/** The next take of a sound, never the same one twice running. */
export function take(sound: Sound): AudioBuffer | undefined {
  const all = (takes.get(sound) ?? []).flatMap((u) => ready.get(u) ?? []);
  if (!all.length) return undefined;
  const before = last.get(sound) ?? -1;
  const i = all.length < 2 ? 0 : (before + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length;
  last.set(sound, i);
  return all[i];
}
