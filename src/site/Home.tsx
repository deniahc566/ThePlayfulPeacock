import { Minus, Plus } from 'lucide-preact';
import { useEffect, useState } from 'preact/hooks';
import { everything, gameById, games, rulebook, type GameInfo, type Kit, type Room } from '../data';
import type { GameId, Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { loadPlayers, loadRound } from '../play/store';
import { Coaster, Facts, Frame } from './bits';
import { Night } from './Night';
import { Sign } from './Sign';
import { nav, playUrl, url } from './nav';

/** Levels 1-3 that fit the table. The Back Room is never dealt by chance. */
export const dealable = (n: number, not?: string): GameInfo[] => games.filter((g) => g.spice <= 3 && n >= g.minPlayers && n <= g.maxPlayers && g.slug !== not);

/** The lit card on the table: say how many you are, get a game. */
function DealCard({ lang }: { lang: Lang }) {
  const s = site[lang];
  const [n, setN] = useState(5);
  const [g, setG] = useState<GameInfo>();
  useEffect(() => {
    const here = loadPlayers()?.length;
    if (here) setN(here);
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
    <div class="deal">
      <div class="card-shadow">
        <section class={`card ${g ? 'dealt' : ''}`} key={g?.slug ?? 'ask'} aria-live="polite">
          <div class="card-in">
            {g ? (
              <div class="dealt-game">
                <Coaster g={g} d={92} />
                <div><h2 class="title">{g.name[lang]}</h2><p class="line">{g.hook[lang]}</p></div>
                <Facts g={g} lang={lang} />
              </div>
            ) : (
              <>
                <h2 class="title">{s.howMany}</h2>
                <div class="counter">
                  <button type="button" aria-label={s.fewer} disabled={n <= 2} onClick={() => count(n - 1)}><Minus aria-hidden="true" /></button>
                  <output>{n}</output>
                  <button type="button" aria-label={s.moreP} disabled={n >= 12} onClick={() => count(n + 1)}><Plus aria-hidden="true" /></button>
                </div>
              </>
            )}
          </div>
        </section>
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
    </div>
  );
}

function Shelf({ list, lang }: { list: GameInfo[]; lang: Lang }) {
  return (
    <ul class="shelf">
      {list.map((g) => (
        <li key={g.slug}><a href={url(lang, 'games', g.slug)}><Coaster g={g} d={124} /><b>{g.name[lang]}</b><span>{g.hook[lang]}</span></a></li>
      ))}
    </ul>
  );
}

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
      <h2>{s.rooms[r].name} <small>{s.rooms[r].plain}</small></h2>
      <p>{s.rooms[r].line}</p>
    </header>
  );
  const forTwo = everything.filter((g) => g.minPlayers <= 2);
  const table: Kit[] = ['cards', 'dice', 'cups', 'hands'];

  return (
    <Frame lang={lang} path={[]} class="home">
      <section class="hero">
        <Night />
        <Sign label={s.sign} />
        <div class="wall">
          <div class="hero-words">
            <h1>{s.h1}</h1>
            <p>{s.sub(everything.length)}</p>
          </div>
          <DealCard lang={lang} />
        </div>
      </section>

      {left && (
        <section class="left-running">
          <p>{s.resume}</p>
          <button type="button" class="btn main" onClick={() => nav.go(`${url(lang, 'play')}?resume=1`)}>{s.resumeGo(left.name[lang])}</button>
        </section>
      )}

      <section class="how">
        <h2>{s.howH}</h2>
        <ol>{s.how.map(([what, more]) => <li key={what}><h3>{what}</h3><p>{more}</p></li>)}</ol>
      </section>

      <section class="room-row" data-room="bar"><Head r="bar" /><Shelf list={inRoom('bar')} lang={lang} /></section>
      <section class="room-row" data-room="card-room"><Head r="card-room" /><Shelf list={inRoom('card-room')} lang={lang} /></section>

      <section class="back" data-room="back-room">
        <div class="doorway" aria-hidden="true"><span class="leaf" /><span class="light" /></div>
        <div>
          <Head r="back-room" />
          <div class="face-down" aria-hidden="true">{inRoom('back-room').map((g) => <Coaster key={g.slug} g={g} shut d={62} />)}</div>
          <a class="btn plain" href={`${url(lang, 'games')}?room=back-room`}>{s.backGo(inRoom('back-room').length)}</a>
        </div>
      </section>

      <section class="on-table">
        <h2>{s.kitAsk}</h2>
        <p>{s.kitLine}</p>
        <ul>
          {table.map((k) => {
            const list = rulebook.filter((g) => g.kit === k);
            return (
              <li key={k}>
                <a href={`${url(lang, 'games')}?kit=${k}`}>
                  <span class="fan">{list.slice(0, 3).map((g) => <Coaster key={g.slug} g={g} d={74} />)}</span>
                  <b>{s.kit[k]}</b>
                  <span>{s.count(list.length)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section class="house" id="house-rules">
        <div>
          <h2>{t.houseRules}</h2>
          <ul>{t.hr.map((r) => <li key={r}>{r}</li>)}</ul>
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
        <h2>{s.faqH}</h2>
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
