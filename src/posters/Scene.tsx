import './poster.css';
import type { Lang } from '../engine/types';
import { ART, Hat, Hidden } from './art';

/** Pieces of a poster that can't go on a playing screen as they are: a hat without its 3, words that aren't tonight's word. */
const OWN: Record<string, () => preact.JSX.Element> = { 'three-man': Hat, 'the-informant': Hidden };

/** Which part of a game's poster comes along to the playing screen. */
const PART: Record<string, string> = {
  paranoia: '48 326 804 800',
  'secret-ballot': '48 290 804 540',
  'the-informant': '48 252 804 850',
  'the-boss': '150 32 600 236',
  mia: '48 604 804 300',
  'liars-dice': '48 288 804 624',
  werewolf: '48 560 804 430',
  pyramid: '48 44 804 860',
  'xi-dach': '30 330 850 780',
  'three-man': '110 30 720 330',
  'read-me': '48 280 804 620',
  'secret-mission': '60 0 800 760',
  'on-a-scale': '48 372 804 640',
  'its-mutual': '48 300 804 580',
  'green-light': '0 446 900 314',
  blindfold: '0 290 900 640',
  'finger-of-fate': '30 220 840 840',
};
/** Phones have no room for the poster beside the game, so its picture fills whatever the words leave empty. */
export const Scene = ({ slug, lang }: { slug: string; lang: Lang }) => {
  const part = PART[slug];
  if (!part) return null;
  const [x, y, width, height] = part.split(' ');
  const Own = OWN[slug];
  return (
    <span class="poster motif scene" aria-hidden="true">
      <svg viewBox={part} preserveAspectRatio="xMinYMid meet">
        {/* The inner frame cuts the art off cleanly when the space is a different shape. */}
        <svg x={x} y={y} viewBox={part} style={{ width: `${width}px`, height: `${height}px`, mask: 'none', overflow: 'hidden' }}>{Own ? <Own /> : ART[slug]?.((en, vi) => (lang === 'vi' ? vi : en), lang)}</svg>
      </svg>
    </span>
  );
};
