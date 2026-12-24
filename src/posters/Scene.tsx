import './poster.css';
import type { Lang } from '../engine/types';
import { ART } from './art';

/** Which part of a game's poster comes along to the playing screen. */
const PART: Record<string, string> = {
  paranoia: '48 326 804 800',
  'secret-ballot': '48 290 804 540',
  'the-informant': '48 252 804 850',
  'the-boss': '150 32 600 236',
};
/** Phones have no room for the poster beside the game, so its picture fills whatever the words leave empty. */
export const Scene = ({ slug, lang }: { slug: string; lang: Lang }) => {
  const part = PART[slug];
  if (!part) return null;
  const [x, y, width, height] = part.split(' ');
  return (
    <span class="poster motif scene" aria-hidden="true">
      <svg viewBox={part} preserveAspectRatio="xMinYMid meet">
        {/* The inner frame cuts the art off cleanly when the space is a different shape. */}
        <svg x={x} y={y} viewBox={part} style={{ width: `${width}px`, height: `${height}px`, mask: 'none', overflow: 'hidden' }}>{ART[slug]?.((en, vi) => (lang === 'vi' ? vi : en), lang)}</svg>
      </svg>
    </span>
  );
};
