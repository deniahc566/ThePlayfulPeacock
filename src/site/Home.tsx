import { useEffect, useState } from 'preact/hooks';
import wallEn from '../assets/art/wall-en.webp?url';
import wallVi from '../assets/art/wall-vi.webp?url';
import wallTallEn from '../assets/art/wall-tall-en.webp?url';
import wallTallVi from '../assets/art/wall-tall-vi.webp?url';
import { everything, gameById, games, type GameInfo, type Kit, type Room } from '../data';
import type { GameId, Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { loadPlayers, loadRound } from '../play/store';
import { Poster } from '../posters/Poster';
import { Crop } from '../posters/Crop';
import { Title } from '../posters/type';
import { Frame, Hung } from './bits';
import { nav, playUrl, url } from './nav';

/** Levels 1-3 that fit the table. The Back Room is never dealt by chance. */
export const dealable = (n: number, not?: string): GameInfo[] => games.filter((g) => g.spice <= 3 && n >= g.minPlayers && n <= g.maxPlayers && g.slug !== not);

/** Say how many you are, get a poster pulled off the wall. */
function Deal({ lang }: { lang: Lang }) {
  const s = site[lang];
  const [n, setN] = useState(5);
  const [g, setG] = useState<GameInfo>();
  useEffect(() => {
    const here = loadPlayers()?.filter((p) => !p.away).length;
    if (here) setN(Math.min(here, 12));
  }, []);
  const deal = () => {
    const from = dealable(n, g?.slug);
    setG(from[Math.floor(Math.random() * from.length)]);
  };
  const count = (to: number) => {
    setN(to);
    setG(undefined);
  };
  return (
    <div class="deal" data-paper="cream">
      <div class="counter">
        <p>{s.howMany}</p>
        <button type="button" aria-label={s.fewer} disabled={n <= 2} onClick={() => count(n - 1)}>−</button>
        <output>{n}</output>
        <button type="button" aria-label={s.moreP} disabled={n >= 12} onClick={() => count(n + 1)}>+</button>
      </div>
      <div class="dealt-game" aria-live="polite">
        {g && (
          <div class="paper stamped" key={g.slug}>
            <Poster g={g} lang={lang} />
            <div><h2 class="title">{g.name[lang]}</h2><p>{g.hook[lang]}</p></div>
          </div>
        )}
      </div>
      <div class="deal-actions">
        {g ? (
          <>
            <button type="button" class="btn plain" onClick={deal}>{s.another}</button>
            <a class="btn main" href={playUrl(lang, g.slug, n)}>{s.playThis}</a>
          </>
        ) : (
          <button type="button" class="btn main" onClick={deal}>{s.deal}</button>
        )}
      </div>
      <a class="btn main to-back" href={`${url(lang, 'games')}?room=back-room`}>{s.backIn}</a>
    </div>
  );
}

const TOOL = { cards: ['xi-dach', '20 253 860 642'], dice: ['liars-dice', '40 860 340 255'], cups: ['flip-cup', '40 400 820 615'], hands: ['five-fingers', '36 186 480 360'] } as const;
const HOW = ['amber', 'sage', 'red'] as const;
/** What each row of the props index is printed on when somebody points at it. */
const KIT_PAPER: Record<Exclude<Kit, 'phone'>, string> = { cards: 'red', dice: 'amber', cups: 'teal', hands: 'rose' };

export default function Home({ lang }: { lang: Lang }) {
  const s = site[lang];
  const t = ui[lang];
  const [left, setLeft] = useState<GameInfo>();
  useEffect(() => {
    const r = loadRound();
    if (r) setLeft(gameById(r.game.id as GameId));
  }, []);

  const inRoom = (r: Room) => games.filter((g) => g.room === r);
  const Head = ({ r }: { r: Room }) => (
    <header>
      <Title as="h2">{s.rooms[r].name}</Title>
      <p>{s.rooms[r].line}</p>
    </header>
  );
  const forTwo = everything.filter((g) => g.minPlayers <= 2);
  const table: Exclude<Kit, 'phone'>[] = ['cards', 'dice', 'cups', 'hands'];
  const [wide, tall] = lang === 'vi' ? [wallVi, wallTallVi] : [wallEn, wallTallEn];

  return (
    <Frame lang={lang} path={[]} class="home">
      <section class="hero">
        <picture class="wall">
          <source media="(min-width: 620px)" srcset={wide} width="1920" height="1200" />
          <img src={tall} width="1168" height="888" alt={s.sign} fetchpriority="high" />
        </picture>
        <div class="hero-words paper" data-paper="cream">
          <Title size="hero">{s.h1}</Title>
          <p>{s.sub(everything.length)}</p>
        </div>
        <Deal lang={lang} />
      </section>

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

      {(['bar', 'card-room'] as const).map((r) => (
        <section key={r} class="room-row" data-room={r}>
          <Head r={r} />
          <ul class="wall-grid">{inRoom(r).map((g, i, all) => <li key={g.slug}><Hung g={g} lang={lang} as="h3" hook={i === 0 && all.length % 2 === 1} /></li>)}</ul>
        </section>
      ))}

      <section class="back paper" data-paper="plum">
        <Head r="back-room" />
        <ul class="peek" aria-hidden="true">{inRoom('back-room').map((g) => <li key={g.slug}><Crop slug={g.slug} lang={lang} box="0 0 900 1200" /></li>)}</ul>
        <p><a class="btn main" href={`${url(lang, 'games')}?room=back-room`}>{s.backGo(inRoom('back-room').length)}</a></p>
      </section>

      <section class="on-table">
        <header><Title as="h2">{s.kitAsk}</Title><p>{s.kitLine}</p></header>
        <ul>
          {table.map((k) => (
            <li key={k} data-paper={KIT_PAPER[k]}><a href={`${url(lang, 'games')}?kit=${k}`}><Crop slug={TOOL[k][0]} lang={lang} box={TOOL[k][1]} /><b>{s.kit[k]}</b><span>{s.count(everything.filter((g) => g.kit === k).length)}</span></a></li>
          ))}
        </ul>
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
    </Frame>
  );
}
