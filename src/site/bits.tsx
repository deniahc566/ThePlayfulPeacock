import type { ComponentChildren } from 'preact';
import { onPhone, type GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import type { Paper } from '../posters/ink';
import { Poster } from '../posters/Poster';
import { Title } from '../posters/type';
import { Lockup } from './Lockup';
import { url } from './nav';

export const people = (g: GameInfo) => (g.minPlayers === g.maxPlayers ? `${g.minPlayers}` : `${g.minPlayers}–${g.maxPlayers}`);
export function Facts({ g, lang }: { g: GameInfo; lang: Lang }) {
  const t = ui[lang];
  return (
    <ul class="facts">
      <li><b>{people(g)}</b> {t.players}</li>
      <li><b>{g.minutes}</b> {t.min}</li>
      <li><b>{t.level} {g.spice}</b> {t.levels[g.spice - 1]}</li>
    </ul>
  );
}

/** A poster on the wall with its name underneath: the drawing gives the rule away, the words make sure. */
export function Hung({ g, lang, line, hook = line, as: Tag = 'b' }: { g: GameInfo; lang: Lang; line?: boolean; hook?: boolean; as?: 'b' | 'h3' }) {
  const t = ui[lang];
  return (
    <a class="on-wall" href={url(lang, 'games', g.slug)}>
      <Poster g={g} lang={lang} />
      <span class="words">
        <Tag class="big">{g.name[lang]}</Tag>
        {hook && <span class="hook">{g.hook[lang]}</span>}
        <span class="when">{people(g)} {t.players}, {g.minutes} {t.min}</span>
        {line && <span class="when">{g.kit === 'phone' ? site[lang].phone : onPhone(g) ? site[lang].phoneOr[g.kit] : site[lang].kit[g.kit]}</span>}
      </span>
    </a>
  );
}

/** Page frame: top bar, content, last call. `path` is the page without its language, so the switch lands on the same one. */
export function Frame({ lang, path, class: cls, paper = 'street', children }: { lang: Lang; path: string[]; class?: string; paper?: Paper | 'street'; children: ComponentChildren }) {
  const s = site[lang];
  const t = ui[lang];
  const other = lang === 'vi' ? 'en' : 'vi';
  return (
    <div class={`site paper ${cls ?? ''}`} data-paper={paper}>
      <a class="skip" href="#main">{s.skipTo}</a>
      <header class="bar">
        <a class="mark" href={url(lang)} aria-label={`${s.brand}, ${s.home}`}><Lockup /></a>
        <nav aria-label={s.games}>
          <a href={url(lang, 'games')} aria-current={path[0] === 'games' ? 'page' : undefined}>{s.games}</a>
          <a class="wide" href={`${url(lang)}#house-rules`}>{s.rules}</a>
          <a class="wide" href={url(lang, 'last-call')} aria-current={path[0] === 'last-call' ? 'page' : undefined}>{s.last}</a>
          <a href={url(other, ...path)} lang={other} hreflang={other} data-lang-switch>{other === 'vi' ? 'Tiếng Việt' : 'English'}</a>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer class="last paper" data-paper="teal">
        <div class="call">
          <Title as="h2">{s.last}</Title>
          <p>{s.lastLine}</p>
          <p><a class="btn main" href={url(lang, 'last-call')}>{s.lastGo}</a></p>
        </div>
        <div class="foot">
          <details class="trouble">
            <summary>{t.trouble}</summary>
            <p>{t.troubleBody}</p>
            <p><b>{t.troubleTel}</b></p>
          </details>
          <nav aria-label={s.pages}>
            <a href={url(lang, 'games')}>{s.games}</a>
            <a href={url(lang, 'vietnamese-drinking-games')}>{s.vietnam}</a>
            <a href={url(lang, 'tet-games')}>{s.tet}</a>
            <a href={url(lang, 'drinking-games-for-two')}>{s.two}</a>
            <a href={url(lang, 'no-equipment-drinking-games')}>{s.hands}</a>
            <a href={url(lang, 'imposter-game')}>{s.imposter}</a>
            <a href={url(lang, 'compare')}>{s.compare}</a>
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
