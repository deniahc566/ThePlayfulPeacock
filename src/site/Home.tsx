import { useEffect, useState } from 'preact/hooks';
import { everything, gameById, games, type GameInfo } from '../data';
import type { GameId, Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { loadRound } from '../play/store';
import { Title } from '../posters/type';
import { Frame } from './bits';
import { Front } from './Front';
import { nav, url } from './nav';
import { OtherPhone } from './Share';

const HOW = ['amber', 'sage', 'red'] as const;

export default function Home({ lang }: { lang: Lang }) {
  const s = site[lang];
  const t = ui[lang];
  const [left, setLeft] = useState<GameInfo>();
  useEffect(() => {
    const r = loadRound();
    if (r) setLeft(gameById(r.game.id as GameId));
  }, []);

  const forTwo = everything.filter((g) => g.minPlayers <= 2);

  return (
    <Frame lang={lang} path={[]} class="home">
      <Front lang={lang} />

      {left && (
        <section class="left-running" data-paper="amber">
          <p>{s.resume}</p>
          <button type="button" class="btn main" onClick={() => nav.go(`${url(lang, 'play')}?resume=1`)}>{s.resumeGo(left.name[lang])}</button>
        </section>
      )}

      <section class="how" aria-labelledby="how">
        <h2 id="how" class="sr">{s.howH}</h2>
        <ol>{s.how.map(([what, more], i) => <li key={what} class="paper" data-paper={HOW[i]}><Title as="h3" size="sub">{what!}</Title><p>{more}</p></li>)}</ol>
      </section>

      <section class="house paper" data-paper="cream" id="house-rules">
        <div>
          <Title as="h2">{t.houseRules}</Title>
          <ul class="law">{t.hr.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <figure>
          <figcaption>{s.rulesLine}</figcaption>
          <ul class="pays">
            <li data-kind="sip"><strong>Lan</strong><span>{t.pays('sip')}</span></li>
            <li data-kind="soft"><strong>Minh</strong><span>{t.pays('soft')}, {t.driving}</span></li>
            <li data-kind="rest"><strong>Tuấn</strong><span>{t.pays('rest')}</span></li>
          </ul>
        </figure>
      </section>

      <section class="faq">
        <Title as="h2">{s.faqH}</Title>
        <div>
          {s.faq(everything.length, games.length).map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}
          <div>
            <h3>{s.faqTwo}</h3>
            <p>{s.faqTwoA(forTwo.length)} {forTwo.map((g, i) => <span key={g.slug}>{i > 0 && ', '}<a href={url(lang, 'games', g.slug)}>{g.name[lang]}</a></span>)}.</p>
          </div>
        </div>
      </section>

      <OtherPhone lang={lang} />
    </Frame>
  );
}
