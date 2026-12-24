import type { ComponentChildren } from 'preact';
import metrics from './metrics.json';

/** Letters are set to a width, the way wood type was: pick the size that fills the line, then nudge it to fit exactly. */
type Face = 'big' | 'slab';
const wide = (t: string, f: Face) => [...t].reduce((w, c) => w + ((metrics[f] as Record<string, number>)[c] ?? 0.45), 0);
/** How far a line rises above its baseline, in ems. Vietnamese capitals carry their marks well above the cap line. */
const rise = (t: string) => (/[ẤẦẨẪẾỀỂỄỐỒỔỖỚỜỞỠỨỪỬỮẮẰẲẴ]/.test(t) ? 1.05 : /[ÀÁẢÃÈÉẺẼÌÍỈĨÒÓỎÕÙÚỦŨỲÝỶỸÂÊÔĂƠƯẬẶỆỘỢỰ]/.test(t) ? 1.0 : 0.8);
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

export type Size = 'hero' | 'title' | 'sub' | 'result';
/** A heading. Four sizes, set in base.css: one `hero` to a page, one `result` to a playing screen, `title` and `sub` for the rest. */
export function Title({ children, as: Tag = 'h1', size = 'title', class: cls, id }: { children: string; as?: 'h1' | 'h2' | 'h3' | 'p' | 'b'; size?: Size; class?: string; id?: string }) {
  return <Tag id={id} class={`t-${size} ${cls ?? ''}`}>{children}</Tag>;
}
/** A sentence to read aloud: short ones can afford to be larger. */
export const sayAt = (text: string): 's' | 'm' | 'l' => (text.length <= 34 ? 'l' : text.length <= 84 ? 'm' : 's');
