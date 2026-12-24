import './poster.css';
import type { GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { ART } from './art';
import { INK, paperOf } from './ink';
import { Word } from './type';

const KIT: Record<Lang, Record<GameInfo['kit'], string>> = {
  en: { phone: 'One phone', cards: 'Cards', dice: 'Dice', cups: 'Cups', hands: 'Bare hands' },
  vi: { phone: 'Một điện thoại', cards: 'Bộ bài', dice: 'Xí ngầu', cups: 'Ly', hands: 'Tay không' },
};
/** Ink for the small print at the foot of the sheet, against whatever the drawing leaves there. */
const FOOT: Record<string, string> = { 'red-or-black': INK.bright };

/**
 * One sheet. Decoration only: the name, players and time always stand beside it as text.
 * `still` leaves out the footer, for places that repeat it.
 */
export function Poster({ g, lang, class: cls, bare }: { g: GameInfo; lang: Lang; class?: string; bare?: boolean }) {
  const paper = paperOf(g.slug);
  const dark = ['teal', 'red', 'night', 'plum'].includes(paper);
  const ink = FOOT[g.slug] ?? (dark ? INK.bright : INK.night);
  const people = g.minPlayers === g.maxPlayers ? g.minPlayers : `${g.minPlayers}–${g.maxPlayers}`;
  return (
    <span class={`poster ${cls ?? ''}`} data-paper={paper} aria-hidden="true">
      <svg viewBox={bare ? '0 0 900 1110' : '0 0 900 1200'}>
        {ART[g.slug]?.((en, vi) => (lang === 'vi' ? vi : en), lang)}
        {!bare && <><Word x={48} y={1160} s={42} w={700} fill={ink}>{people} {lang === 'vi' ? 'người' : 'players'}</Word><Word x={852} y={1160} s={42} w={700} a="end" fill={ink}>{KIT[lang][g.kit]}</Word></>}
      </svg>
    </span>
  );
}
