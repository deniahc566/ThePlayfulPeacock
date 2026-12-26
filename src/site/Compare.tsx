import { everything, type GameInfo, type Kit } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { Title } from '../posters/type';
import { Frame, people } from './bits';
import { url } from './nav';

const KITS: Kit[] = ['phone', 'cards', 'dice', 'hands', 'cups'];
const QUICK: Record<'two' | 'big' | 'fast' | 'bold', (g: GameInfo) => boolean> = {
  two: (g) => g.minPlayers === 2,
  big: (g) => g.maxPlayers > 12,
  fast: (g) => g.minutes <= 5,
  bold: (g) => g.spice === 5,
};

/** Every game side by side, grouped by what has to be on the table. */
export function Compare({ lang }: { lang: Lang }) {
  const t = pages[lang].compare;
  const list = [...everything].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
  const link = (g: GameInfo) => <a href={url(lang, 'games', g.slug)}>{g.name[lang]}</a>;
  return (
    <Frame lang={lang} path={['compare']} class="plain-page compare" paper="cream">
      <div class="page-head"><Title size="hero">{t.h1(everything.length)}</Title><p class="lead">{t.lead}</p></div>
      <article class="prose">
        {KITS.map((k) => (
          <section key={k}>
            <h2 id={k}>{t.kit[k][0]}</h2>
            {t.kit[k][1] && <p>{t.kit[k][1]}</p>}
            <table aria-labelledby={k}>
              <thead><tr><th scope="col">{t.game}</th><th scope="col">{t.people}</th><th scope="col">{t.min}</th><th scope="col">{t.level}</th></tr></thead>
              <tbody>{list.filter((g) => g.kit === k).map((g) => <tr key={g.slug}><th scope="row">{link(g)}</th><td>{people(g)}</td><td>{g.minutes}</td><td>{g.spice}</td></tr>)}</tbody>
            </table>
          </section>
        ))}
        <section>
          <h2>{t.quickH}</h2>
          <dl>{(['two', 'big', 'fast', 'bold'] as const).map((q) => <div key={q}><dt>{t.quick[q]}</dt><dd>{list.filter(QUICK[q]).map((g) => g.name[lang]).join(', ')}</dd></div>)}</dl>
        </section>
      </article>
    </Frame>
  );
}
