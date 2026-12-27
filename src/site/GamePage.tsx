import type { ComponentChildren } from 'preact';
import { CHECKED, everything, onPhone, type GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { site, summary } from '../i18n/site';
import { paperOf } from '../posters/ink';
import { Poster } from '../posters/Poster';
import { Title } from '../posters/type';
import { Facts, Frame, Hung } from './bits';
import { GUIDES, guidesWith } from './Guide';
import { playUrl, url } from './nav';

const day = (lang: Lang) => new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(CHECKED));
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');

/** Same kind of table, closest level first. */
const alike = (g: GameInfo): GameInfo[] => {
  const far = (x: GameInfo) => (x.kit === g.kit ? 0 : 2) + (x.room === g.room ? 0 : 1) + Math.abs(x.spice - g.spice);
  return everything.filter((x) => x.slug !== g.slug).sort((a, b) => far(a) - far(b) || a.slug.localeCompare(b.slug)).slice(0, 4);
};

/** The poster, and beside it the same rule in words, on the same paper. No script needed to read it. The share button does need one, so the page hands it in. */
export function GamePage({ g, lang, children }: { g: GameInfo; lang: Lang; children?: ComponentChildren }) {
  const s = site[lang];
  const phone = onPhone(g);
  const lists = guidesWith(g.slug);
  return (
    <Frame lang={lang} path={['games', g.slug]} class="game-page" paper={paperOf(g.slug)}>
      <div class="spread">
        <div class="pinned"><Poster g={g} lang={lang} /></div>
        <article class="rulebook">
          <header>
            <div class="thumb" id="sheet"><Poster g={g} lang={lang} bare /></div>
            <div class="name">
            <p class="crumb"><a href={url(lang, 'games')}>{s.games}</a></p>
            <Title size="hero">{g.name[lang]}</Title>
            {g.called?.[lang] && <p class="called">{s.called(g.called[lang]!)}</p>}
            <p class="hook">{g.hook[lang]}</p>
            </div>
            <Facts g={g} lang={lang} />
            <div class="go">
              {phone && <a class="btn main" href={playUrl(lang, g.slug)}>{s.play}</a>}
              {children}
            </div>
            {g.spice >= 4 && phone && <p class="private">{s.private}</p>}
          </header>
          <section>
            <h2>{s.steps(g.name[lang])}</h2>
            <ol class="steps">{g.steps.map((x, i) => <li key={i}>{x[lang]}</li>)}</ol>
          </section>
          {g.table && <section><h2>{s.tableH}</h2><dl class="ranks">{g.table.map((r) => <div key={r.on}><dt>{r.on}</dt><dd>{r[lang]}</dd></div>)}</dl></section>}
          <section>
            <h2>{s.rulesH(g.name[lang])}</h2>
            <ul class="law">{g.rules.map((x, i) => <li key={i}>{x[lang]}</li>)}{g.kit !== 'phone' && <li>{phone ? s.sixReal : s.sixAnHour}</li>}</ul>
          </section>
          {g.example && <section><h2>{s.exampleH}</h2><p>{g.example[lang]}</p></section>}
          {g.odds && <section><h2>{s.oddsH}</h2><ul class="law">{g.odds.map((x, i) => <li key={i}>{x[lang]}</li>)}</ul></section>}
          {g.variants && <section><h2>{s.differs}</h2><ul class="law">{g.variants.map((x, i) => <li key={i}>{x[lang]}</li>)}</ul></section>}
          {g.changed && <section><h2>{s.changed}</h2><p>{g.changed[lang]}</p></section>}
          {g.slug === 'the-informant' && <section><p class="source"><a href={url(lang, 'imposter-game')}>{pages[lang].imposter.also}</a></p></section>}
          {lists.length > 0 && <section><p class="source">{s.inLists}: {lists.map((k, i) => <>{i > 0 && ', '}<a href={url(lang, GUIDES[k])}>{s[k]}</a></>)}</p></section>}
          <section class="small">
            <p>{summary(g, lang)}</p>
            <div class="sources">
              <b>{s.sources}:</b>
              <ul>{[...new Map(g.sources.map((x) => [host(x), x]))].map(([h, x]) => <li key={h}><a href={x} target="_blank" rel="noreferrer">{h}</a></li>)}</ul>
            </div>
            {g.verified && <p>{s.checked(day(lang))}</p>}
          </section>
        </article>
      </div>
      <section class="alike paper" data-paper="street">
        <Title as="h2">{s.more}</Title>
        <ul class="wall-grid">{alike(g).map((x) => <li key={x.slug}><Hung g={x} lang={lang} as="h3" /></li>)}</ul>
      </section>
    </Frame>
  );
}
