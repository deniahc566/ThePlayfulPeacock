import { everything } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { site } from '../i18n/site';
import { Poster } from '../posters/Poster';
import { Title } from '../posters/type';
import { Facts, Frame } from './bits';
import { playUrl, url } from './nav';

const g = everything.find((x) => x.slug === 'the-informant')!;

/** The Informant under the name most people know it by, with what its rule page has no room for: a round told out, clue tips and words for paper. */
export function Imposter({ lang }: { lang: Lang }) {
  const t = pages[lang].imposter;
  const s = site[lang];
  return (
    <Frame lang={lang} path={['imposter-game']} class="plain-page guide" paper="cream">
      <div class="page-head"><Title size="hero">{t.h1}</Title><p class="lead">{t.lead}</p></div>
      <ul class="picked">
        <li>
          <a class="pic" href={url(lang, 'games', g.slug)} tabIndex={-1} aria-hidden="true"><Poster g={g} lang={lang} bare /></a>
          <div>
            <p>{t.name}</p>
            <Facts g={g} lang={lang} />
            <p class="ways-out"><a class="btn main" href={playUrl(lang, g.slug)}>{s.play}</a><a class="btn plain" href={url(lang, 'games', g.slug)}>{s.rulesBtn}</a></p>
          </div>
        </li>
      </ul>
      <article class="prose">
        <section><h2>{t.stepsH}</h2><ol>{g.steps.map((x) => <li key={x.en}>{x[lang]}</li>)}</ol></section>
        <section><h2>{t.exampleH}</h2>{t.example.map((p) => <p key={p}>{p}</p>)}</section>
        <section><h2>{t.sizeH}</h2>{t.size.map((p) => <p key={p}>{p}</p>)}</section>
        <section><h2>{t.tipsH}</h2><ul>{t.tips.map((p) => <li key={p}>{p}</li>)}</ul></section>
        <section><h2>{t.wordsH}</h2><p>{t.words}</p><dl>{t.lists.map(([kind, words]) => <div key={kind}><dt>{kind}</dt><dd>{words}</dd></div>)}</dl></section>
        <section><h2>{t.pairsH}</h2><p>{t.pairs}</p><ul>{t.pairList.map((p) => <li key={p}>{p}</li>)}</ul></section>
        <section><h2>{t.faqH}</h2><dl>{t.faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl></section>
      </article>
    </Frame>
  );
}
