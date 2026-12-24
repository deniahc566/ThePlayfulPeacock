import { CHECKED, everything, type GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { site, summary } from '../i18n/site';
import { ui } from '../i18n/ui';
import { Coaster, Facts, Frame } from './bits';
import { playUrl, url } from './nav';

const day = (lang: Lang) => new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(CHECKED));
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');

/** Same kind of table, closest level first. */
const alike = (g: GameInfo): GameInfo[] => {
  const far = (x: GameInfo) => (x.kit === g.kit ? 0 : 2) + (x.room === g.room ? 0 : 1) + Math.abs(x.spice - g.spice);
  return everything.filter((x) => x.slug !== g.slug).sort((a, b) => far(a) - far(b) || a.slug.localeCompare(b.slug)).slice(0, 4);
};

/** Rules as real page text. No script needed to read them. */
export function GamePage({ g, lang }: { g: GameInfo; lang: Lang }) {
  const s = site[lang];
  const phone = g.kit === 'phone';
  return (
    <Frame lang={lang} path={['games', g.slug]} class="game-page">
      <div class="top-card" data-room={g.room}>
        <Coaster g={g} d={148} />
        <div>
          <p class="crumb"><a href={url(lang, 'games')}>{s.games}</a></p>
          <h1>{g.name[lang]}</h1>
          <p class="hook">{g.hook[lang]}</p>
          <Facts g={g} lang={lang} />
        </div>
        {phone && <p class="go"><a class="btn main" href={playUrl(lang, g.slug)}>{s.play}</a></p>}
      </div>
      <article class="sheet-paper">
        <p class="summary">{summary(g, lang)}</p>
        {g.spice >= 4 && phone && <p class="private">{s.private}</p>}
        <h2>{s.steps(g.name[lang])}</h2>
        <ol class="steps">{g.steps.map((x, i) => <li key={i}>{x[lang]}</li>)}</ol>
        <h2>{s.rulesH(g.name[lang])}</h2>
        <ul>{g.rules.map((x, i) => <li key={i}>{x[lang]}</li>)}</ul>
        {g.variants && <><h2>{s.differs}</h2><ul>{g.variants.map((x, i) => <li key={i}>{x[lang]}</li>)}</ul></>}
        {g.changed && <><h2>{s.changed}</h2><p>{g.changed[lang]}</p></>}
        <p>{ui[lang].payNote}</p>
        <p class="small"><b>{s.sources}:</b> {[...new Map(g.sources.map((x) => [host(x), x]))].map(([h, x], i) => <span key={h}>{i > 0 && ', '}<a href={x} target="_blank" rel="noreferrer">{h}</a></span>)}. {g.verified && s.checked(day(lang))}</p>
      </article>
      <section class="alike">
        <h2>{s.more}</h2>
        <ul>{alike(g).map((x) => <li key={x.slug}><a href={url(lang, 'games', x.slug)}><Coaster g={x} d={96} /><b>{x.name[lang]}</b></a></li>)}</ul>
      </section>
    </Frame>
  );
}
