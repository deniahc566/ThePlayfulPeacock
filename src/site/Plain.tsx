import { everything, games } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { Shout } from '../posters/type';
import { Frame } from './bits';
import { url } from './nav';

export function About({ lang }: { lang: Lang }) {
  const t = pages[lang].about;
  return (
    <Frame lang={lang} path={['about']} class="plain-page" paper="rose">
      <div class="page-head"><Shout max={180} box={0.62}>{t.h1}</Shout><p class="lead">{t.lead(everything.length, games.length)}</p></div>
      <article class="prose">
        {t.parts.map(([head, body]) => <section key={String(head)}><h2>{head}</h2>{(body as string[]).map((p) => <p key={p}>{p}</p>)}</section>)}
        <section>
          <h2>{t.agentsH}</h2>
          <p>{t.agentsP}</p>
          <ul>
            <li><a href="/llms.txt">llms.txt</a></li>
            <li><a href="/api/games.json">api/games.json</a></li>
            <li><a href="/SKILL.md">SKILL.md</a></li>
          </ul>
        </section>
      </article>
    </Frame>
  );
}

export function Privacy({ lang }: { lang: Lang }) {
  const t = pages[lang].privacy;
  return (
    <Frame lang={lang} path={['privacy']} class="plain-page" paper="sage">
      <div class="page-head"><Shout max={180} box={0.62}>{t.h1}</Shout><p class="lead">{t.lead}</p></div>
      <article class="prose">
        <section><h2>{t.onH}</h2><dl>{t.on.map(([what, more]) => <div key={what}><dt>{what}</dt><dd>{more}</dd></div>)}</dl></section>
        <section><h2>{t.neverH}</h2><ul>{t.never.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section><h2>{t.clearH}</h2><p>{t.clear}</p></section>
        <section><h2>{t.hostH}</h2><p>{t.host}</p></section>
      </article>
    </Frame>
  );
}

/** One page for both languages: whoever lands here gave us no language to go by. */
export function Missing() {
  return (
    <Frame lang="en" path={[]} class="plain-page missing" paper="red">
      {(['en', 'vi'] as const).map((lang) => {
        const t = pages[lang].missing;
        const Head = lang === 'en' ? 'h1' : 'h2';
        return (
          <div class="page-head" lang={lang} key={lang}>
            <Shout as={Head} max={200} box={0.62}>{t.h1}</Shout>
            <p class="lead">{t.lead}</p>
            <p class="ways-out"><a class="btn main" href={url(lang, 'games')}>{t.games}</a><a class="btn plain" href={url(lang)}>{t.home}</a></p>
          </div>
        );
      })}
    </Frame>
  );
}
