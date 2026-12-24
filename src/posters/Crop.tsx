import './poster.css';
import type { Lang } from '../engine/types';
import { ART } from './art';
import { paperOf } from './ink';

/** A piece of a poster, cut close: enough to be curious about, not enough to give the game away. */
export const Crop = ({ slug, lang, box }: { slug: string; lang: Lang; box: string }) => (
  <span class="poster crop" data-paper={paperOf(slug)} aria-hidden="true">
    <svg viewBox={box} preserveAspectRatio="xMidYMid slice">{ART[slug]?.((en, vi) => (lang === 'vi' ? vi : en), lang)}</svg>
  </span>
);
