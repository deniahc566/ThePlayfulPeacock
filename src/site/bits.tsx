import type { ComponentChildren } from 'preact';
import type { GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { Lockup } from './Lockup';
import { url } from './nav';

const EMBLEMS = import.meta.glob('../assets/emblems/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const emblem = (slug: string) => EMBLEMS[`../assets/emblems/${slug}.svg`] ?? '';

export const Coaster = ({ g, d, shut }: { g: GameInfo; d?: number; shut?: boolean }) => (
  <span class="coaster" data-room={g.room} data-shut={shut ? '' : undefined} style={{ '--e': `url("${emblem(g.slug)}")`, ...(d ? { '--d': `${d}px` } : {}) }} aria-hidden="true" />
);

export function Facts({ g, lang }: { g: GameInfo; lang: Lang }) {
  const t = ui[lang];
  return (
    <span class="facts">
      <span>{t.level} {g.spice}: {t.levels[g.spice - 1]}</span>
      <span>{g.minPlayers === g.maxPlayers ? g.minPlayers : `${g.minPlayers}–${g.maxPlayers}`} {t.players}</span>
      <span>{g.minutes} {t.min}</span>
    </span>
  );
}

/** Page frame: top bar, content, last call. `path` is the page without its language, so the switch lands on the same one. */
export function Frame({ lang, path, class: cls, children }: { lang: Lang; path: string[]; class?: string; children: ComponentChildren }) {
  const s = site[lang];
  const t = ui[lang];
  const other = lang === 'vi' ? 'en' : 'vi';
  return (
    <div class={`site ${cls ?? ''}`}>
      <a class="skip" href="#main">{s.skipTo}</a>
      <header class="bar">
        <a class="mark" href={url(lang)} aria-label={`${s.brand}, ${s.home}`}><Lockup /></a>
        <nav aria-label={s.games}>
          <a href={url(lang, 'games')} aria-current={path[0] === 'games' ? 'page' : undefined}>{s.games}</a>
          <a class="wide" href={`${url(lang)}#house-rules`}>{s.rules}</a>
          <a href={url(other, ...path)} lang={other} hreflang={other} data-lang-switch>{other === 'vi' ? 'Tiếng Việt' : 'English'}</a>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer class="last">
        <div class="call">
          <h2>{s.last}</h2>
          <p>{s.lastLine}</p>
          <p><a href={url(lang, 'last-call')}>{s.lastGo}</a></p>
        </div>
        <details class="trouble">
          <summary>{t.trouble}</summary>
          <p>{t.troubleBody}</p>
          <p><b>{t.troubleTel}</b></p>
        </details>
        <div class="foot">
          <span class="mark"><Lockup /></span>
          <nav aria-label={s.pages}>
            <a href={url(lang, 'games')}>{s.games}</a>
            <a href={url(lang, 'about')}>{s.about}</a>
            <a href={url(lang, 'privacy')}>{s.privacy}</a>
            <a href="/llms.txt">{s.agents}</a>
          </nav>
          <p>{s.adults}</p>
        </div>
      </footer>
    </div>
  );
}
