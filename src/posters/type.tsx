import type { ComponentChildren } from 'preact';
import metrics from './metrics.json';

/** Letters are set to a width, the way wood type was: pick the size that fills the line, then nudge it to fit exactly. */
type Face = 'big' | 'slab';
const wide = (t: string, f: Face) => [...t].reduce((w, c) => w + ((metrics[f] as Record<string, number>)[c] ?? 0.45), 0);
/** How far a line rises above its baseline, in ems. Vietnamese capitals carry their marks well above the cap line. */
const rise = (t: string) => (/[ẤẦẨẪẾỀỂỄỐỒỔỖỚỜỞỠỨỪỬỮẮẰẲẴ]/.test(t) ? 1.05 : /[ÀÁẢÃÈÉẺẼÌÍỈĨÒÓỎÕÙÚỦŨỲÝỶỸÂÊÔĂƠƯ]/.test(t) ? 1.0 : 0.8);
const drop = (t: string) => (/[ẠẶẬẸỆỊỌỘỢỤỰỴ]/.test(t) ? 0.2 : /[gjpqy,]/.test(t) ? 0.2 : 0);
const n = (x: number) => Math.round(x * 10) / 10;

export interface SetProps { x: number; y: number; w: number; max: number; fill: string; face?: Face; rotate?: string }
/** One line set to a width. `max` caps the size, so short words get wide rather than huge. */
export function Line({ children: t, x, y, w, max, fill, face = 'big', rotate }: SetProps & { children: string }) {
  const size = Math.min(max, w / wide(t, face));
  return <text x={n(x)} y={n(y)} class={`p-${face}`} font-size={n(size)} textLength={n(w)} lengthAdjust="spacingAndGlyphs" fill={fill} transform={rotate}>{t}</text>;
}
/** Lines stacked to fill a box, each as wide as the box. Returns nothing below it: the caller knows where the box ends. */
export function Block({ lines, x = 48, y, w = 804, h, fill, face = 'big', gap = 0.09 }: { lines: string[]; x?: number; y: number; w?: number; h: number; fill: string | string[]; face?: Face; gap?: number }) {
  const natural = lines.map((t) => w / wide(t, face));
  const tall = (s: number[]) => lines.reduce((sum, t, i) => sum + s[i]! * (rise(t) + (i < lines.length - 1 ? drop(t) * 0.6 + gap : 0)), 0);
  let sizes = natural;
  for (let k = 0; k < 24 && tall(sizes) > h; k++) sizes = sizes.map((s) => s * 0.95);
  let at = y;
  return (
    <>
      {lines.map((t, i) => {
        const base = at + sizes[i]! * rise(t);
        at = base + sizes[i]! * (drop(t) * 0.6 + gap);
        return <text key={i} x={x} y={n(base)} class={`p-${face}`} font-size={n(sizes[i]!)} textLength={w} lengthAdjust="spacingAndGlyphs" fill={typeof fill === 'string' ? fill : fill[i % fill.length]}>{t}</text>;
      })}
    </>
  );
}
/** The headline: one line across the top, as tall as fits in `h`. */
export const Head = ({ children, h = 210, fill, y = 40 }: { children: string; h?: number; fill: string; y?: number }) => <Block lines={[children]} y={y} h={h} fill={fill} />;
export const Word = ({ x, y, s, fill, a = 'start', w = 900, children, turn }: { x: number; y: number; s: number; fill: string; a?: 'start' | 'middle' | 'end'; w?: number; children: ComponentChildren; turn?: string }) => (
  <text x={n(x)} y={n(y)} class="p-big" font-size={s} font-weight={w} text-anchor={a} fill={fill} transform={turn}>{children}</text>
);

/**
 * Break a headline into lines and find how wide the widest one is, in ems.
 * A no-break space holds two words together. Every number of lines is tried; the one that lets the letters be largest in a box `box` times as tall as it is wide wins.
 * `cap` is the largest size worth having, so a line is never broken for letters that will not grow.
 */
export function setBlock(text: string, box = 1.1, cap = Infinity): { lines: string[]; w: number } {
  const words = text.trim().split(/ +/);
  const upper = words.map((x) => x.replaceAll('\u00a0', ' ').toLocaleUpperCase());
  const space = wide(' ', 'big');
  const width = (a: number, b: number) => upper.slice(a, b).reduce((sum, x) => sum + wide(x, 'big'), 0) + space * (b - a - 1);
  // best[k][j]: the narrowest that k lines can be when they hold the first j words, and where the last line starts.
  let best: { lines: string[]; w: number } = { lines: [text.trim()], w: width(0, words.length) };
  let size = Math.min(1 / best.w, box / 1.06, cap);
  let prev = Array.from({ length: words.length + 1 }, (_, j) => ({ w: j ? width(0, j) : 0, cuts: [0] as number[] }));
  for (let k = 2; k <= Math.min(7, words.length); k++) {
    const next = prev.map(() => ({ w: Infinity, cuts: [] as number[] }));
    for (let j = k; j <= words.length; j++)
      for (let i = k - 1; i < j; i++) {
        const w = Math.max(prev[i]!.w, width(i, j));
        if (w < next[j]!.w) next[j] = { w, cuts: [...prev[i]!.cuts, i] };
      }
    prev = next;
    const end = next[words.length]!;
    const s = Math.min(1 / end.w, box / (k * 1.06), cap);
    if (s > size * 1.02) {
      size = s;
      best = { w: end.w, lines: end.cuts.map((c, i) => words.slice(c, end.cuts[i + 1] ?? words.length).join(' ')) };
    }
  }
  return best;
}
/** A headline set to the full width of the nearest container. `max` caps the size in px. */
export function Shout({ children, as: Tag = 'h1', max, box, class: cls, id }: { children: string; as?: 'h1' | 'h2' | 'h3' | 'p' | 'b'; max?: number; box?: number; class?: string; id?: string }) {
  const { lines, w } = setBlock(children, box, max ? max / 354 : undefined);
  return (
    <Tag id={id} class={`shout ${cls ?? ''}`} style={{ '--w': n4(w * 1.012), ...(max ? { '--max': `${max}px` } : {}) }}>
      {lines.map((l, i) => <span key={i}>{l}{i < lines.length - 1 ? ' ' : ''}</span>)}
    </Tag>
  );
}
const n4 = (x: number) => Math.round(x * 1000) / 1000;
/** Size in px that lets a sentence fill a phone screen 354 wide and `tall` high. The stylesheet scales it to the real one. */
export const sayAt = (text: string, tall = 400): number => Math.round(Math.min(104, Math.max(30, Math.sqrt((354 * tall) / (Math.max(8, text.length) * 0.5)))));
