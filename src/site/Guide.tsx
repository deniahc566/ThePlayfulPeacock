import { everything, onPhone, type GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { site } from '../i18n/site';
import { Poster } from '../posters/Poster';
import { Title } from '../posters/type';
import { Facts, Frame } from './bits';
import { playUrl, url } from './nav';

const game = (slug: string): GameInfo => everything.find((g) => g.slug === slug)!;

/** Pages that gather a few games under one subject, and the address each one lives at. */
export const GUIDES = { vietnam: 'vietnamese-drinking-games', tet: 'tet-games', two: 'drinking-games-for-two', hands: 'no-equipment-drinking-games' } as const;
export type GuideKey = keyof typeof GUIDES;

/** The guides that mention a game, so its rule page can point back to them. */
export const guidesWith = (slug: string): GuideKey[] => (Object.keys(GUIDES) as GuideKey[]).filter((k) => slug in pages.en[k].five || slug in pages.en[k].others);

export function Guide({ lang, of }: { lang: Lang; of: GuideKey }) {
  const t = pages[lang][of];
  const s = site[lang];
  return (
    <Frame lang={lang} path={[GUIDES[of]]} class="plain-page guide" paper="cream">
      <div class="page-head"><Title size="hero">{t.h1}</Title><p class="lead">{t.lead}</p></div>
      <ul class="picked">
        {Object.entries(t.five).map(([slug, [name, about]]) => {
          const g = game(slug);
          return (
            <li key={slug}>
              <a class="pic" href={url(lang, 'games', slug)} tabIndex={-1} aria-hidden="true"><Poster g={g} lang={lang} bare /></a>
              <div>
                <Title as="h2">{name}</Title>
                <p>{about}</p>
                <Facts g={g} lang={lang} />
                <p class="ways-out">{onPhone(g) && <a class="btn main" href={playUrl(lang, slug)}>{s.play}<span class="sr">: {name}</span></a>}<a class="btn plain" href={url(lang, 'games', slug)}>{s.rulesBtn}<span class="sr">: {name}</span></a></p>
              </div>
            </li>
          );
        })}
      </ul>
      <article class="prose">
        <section>
          <h2>{t.moreH}</h2>
          <p>{t.more}</p>
          <dl>{Object.entries(t.others).map(([slug, how]) => <div key={slug}><dt><a href={url(lang, 'games', slug)}>{game(slug).name[lang]}</a></dt><dd>{how}</dd></div>)}</dl>
        </section>
        {t.parts.map(([head, body]) => <section key={head}><h2>{head}</h2>{body.map((p) => <p key={p}>{p}</p>)}</section>)}
      </article>
    </Frame>
  );
}
