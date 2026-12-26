import { useEffect, useRef, useState } from 'preact/hooks';
import wallEn from '../assets/art/wall-en.webp?url';
import wallVi from '../assets/art/wall-vi.webp?url';
import wallTallEn from '../assets/art/wall-tall-en.webp?url';
import wallTallVi from '../assets/art/wall-tall-vi.webp?url';
import { everything, type GameInfo } from '../data';
import { behind, moodText, wayOf, type Way } from '../data/mood';
import { order } from '../data/order';
import type { Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { Garnish } from '../posters/Garnish';
import { Poster } from '../posters/Poster';
import { Title } from '../posters/type';
import { people } from './bits';
import { playUrl, url } from './nav';
import { tonight } from './tonight';
import './front.css';

const PAPER = { easy: 'amber', brave: 'plum' } as const;
/** Each way in has its own address, so the phone's back button returns to the choice instead of leaving the site. */
const asked = (): Way | undefined => (['easy', 'brave'] as const).find((w) => location.hash === `#${w}`);

/** What is behind a way in: one game ready to play, two beside it. */
function Inside({ way, lang, line, onBack }: { way: Way; lang: Lang; line?: string; onBack: () => void }) {
  const s = site[lang];
  const t = ui[lang];
  // Dealt once, when somebody comes in: only games that seat everybody whose name is typed in, best suited first.
  const [list] = useState(() => {
    const table = tonight();
    const fits = behind(way, table.n);
    const pool = fits.length ? fits : behind(way);
    return way === 'easy' ? order(pool, table) : pool;
  });
  const [at, setAt] = useState(0);
  // In threes to the end of the list, so nothing comes round again before everything has been seen.
  const from = at < list.length ? at : 0;
  const [lead, ...rest] = list.slice(from, from + 3);
  const facts = (g: GameInfo) => `${people(g)} ${t.players}, ${g.minutes} ${t.min}`;
  return (
    <div class="inside paper stamped" data-paper={PAPER[way]} data-way={way}>
      <div class="inside-head">
        <button type="button" class="chip" onClick={onBack}>{s.back}</button>
        <Garnish of={way} />
        <Title as="h2" size="hero" id="way-in">{way === 'brave' ? moodText[lang].brave : s.easy}</Title>
        {line && <p>{line}</p>}
      </div>
      <div class="dealt stamped" key={lead!.slug}>
        <div class="first">
          <Poster g={lead!} lang={lang} />
          <div><b class="big">{lead!.name[lang]}</b><p>{lead!.hook[lang]}</p><small>{facts(lead!)}</small></div>
          <a class="btn main" href={playUrl(lang, lead!.slug)}>{s.playThis}</a>
        </div>
        {rest.length > 0 && <ul>{rest.map((g) => <li key={g.slug}><a href={url(lang, 'games', g.slug)}><Poster g={g} lang={lang} /><span><b class="big">{g.name[lang]}</b><small>{facts(g)}</small></span></a></li>)}</ul>}
      </div>
      <div class="turn">
        {list.length > 3 && <button type="button" class="btn plain" onClick={() => setAt(from + 3 < list.length ? from + 3 : 0)}>{s.others}</button>}
        <button type="button" class="btn plain leave" onClick={onBack}>{s.back}</button>
      </div>
    </div>
  );
}

/** The first screen: the sign, one sentence and two ways in. */
export function Front({ lang }: { lang: Lang }) {
  const s = site[lang];
  const [way, setWay] = useState<Way>();
  const box = useRef<HTMLElement>(null);
  const was = useRef<Way | undefined>(undefined);
  const came = useRef(false);
  useEffect(() => {
    // Links to other parts of the page, like the house rules, leave the choice as it is.
    const read = () => { if (!location.hash || asked()) setWay(asked()); };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  // The choice and what is behind it take each other's place, so the reader is moved along with them.
  useEffect(() => {
    const before = was.current;
    was.current = way;
    if (before === way || (!before && !came.current)) return;
    const to = box.current?.querySelector<HTMLElement>(way ? '#way-in' : `.way[data-way='${before}']`);
    if (way) to?.setAttribute('tabindex', '-1');
    to?.focus({ preventScroll: true });
    if (box.current && box.current.getBoundingClientRect().top < 0) box.current.scrollIntoView();
  }, [way]);
  const back = () => {
    if (came.current && asked()) return history.back();
    history.replaceState(null, '', location.pathname + location.search);
    setWay(undefined);
  };
  const [wide, tall] = lang === 'vi' ? [wallVi, wallTallVi] : [wallEn, wallTallEn];
  const brave = everything.filter((g) => wayOf(g) === 'brave').length;
  const line = { easy: s.easyLine(everything.length - brave), brave: s.braveLine(brave) };
  return (
    <section class="front" data-in={way} ref={box}>
      <picture class="sign">
        <source media="(min-width: 620px)" srcset={wide} width="1920" height="1200" />
        <img src={tall} width="1168" height="888" alt={s.sign} fetchpriority="high" />
      </picture>
      <div class="front-words"><Title size="hero">{s.h1}</Title></div>
      {way ? <Inside key={way} way={way} lang={lang} line={way === 'brave' ? line.brave : undefined} onBack={back} /> : (
        <div class="ways-in">
          {(['easy', 'brave'] as const).map((k) => (
            <a key={k} class="way paper" href={`#${k}`} data-paper={PAPER[k]} data-way={k} onClick={() => { came.current = true; }}>
              <Garnish of={k} />
              <span class="say"><b>{k === 'brave' ? moodText[lang].brave : s.easy}</b><span>{line[k]}</span></span>
              <span class="btn main">{s.letsPlay}</span>
            </a>
          ))}
        </div>
      )}
      <p class="all-of-them"><a href={url(lang, 'games')}>{s.seeAll(everything.length)}</a></p>
    </section>
  );
}
