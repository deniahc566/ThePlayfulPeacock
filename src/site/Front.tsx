import { useState } from 'preact/hooks';
import wallEn from '../assets/art/wall-en.webp?url';
import wallVi from '../assets/art/wall-vi.webp?url';
import wallTallEn from '../assets/art/wall-tall-en.webp?url';
import wallTallVi from '../assets/art/wall-tall-vi.webp?url';
import { everything, onPhone, type GameInfo } from '../data';
import { BY_MOOD, FIRST } from '../data/mood';
import type { Lang } from '../engine/types';
import { site } from '../i18n/site';
import { INK as C } from '../posters/ink';
import { Poster } from '../posters/Poster';
import { Slot } from '../posters/Slot';
import { Title } from '../posters/type';
import { playUrl, url } from './nav';
import './front.css';

const words = {
  vi: {
    h1: 'Trò chơi bàn\u00a0nhậu, mấy\u00a0người cũng chơi được', warm: 'Khởi động', warmLine: (n: number) => `${n} trò để làm nóng.`, warmGo: 'Vào chơi',
    brave: 'Dám chơi lớn', braveLine: (n: number) => `${n}\u00a0trò 18+. Cả bàn đồng ý mới vào.`, braveGo: 'Gõ cửa', back: 'Quay lại', all: (n: number) => `Xem cả ${n} trò`, other: 'Trò khác', play: 'Chơi trò này', people: 'người', min: 'phút',
  },
  en: {
    h1: 'Drinking games for whoever’s at the table', warm: 'Warm up', warmLine: (n: number) => `${n} games to get going.`, warmGo: 'Let’s play',
    brave: 'Feeling brave', braveLine: (n: number) => `${n}\u00a0games, 18+. The whole table has to agree.`, braveGo: 'Knock', back: 'Back', all: (n: number) => `See all ${n} games`, other: 'Others', play: 'Play this', people: 'players', min: 'min',
  },
};
type Way = 'warm' | 'brave';

const at = (g: (typeof PIPS)[number], i: number) => <circle key={i} cx={g[0]} cy={g[1]} r="17" fill={C.amber} />;
const PIPS = [[50, 50], [150, 50], [50, 150], [150, 150], [100, 100]] as const;
/** Two dice on their way down. */
const Dice = () => (
  <span class="poster dice" data-paper="amber" aria-hidden="true"><svg viewBox="100 0 740 470">
    <g transform="translate(150 142) rotate(-14 100 100) scale(1.36)"><rect width="200" height="200" fill={C.night} />{PIPS.map(at)}</g>
    <g transform="translate(516 40) rotate(12 100 100) scale(1.36)"><rect width="200" height="200" fill={C.night} />{[PIPS[0], PIPS[3]].map(at)}</g>
  </svg></span>
);

const people = (g: GameInfo) => (g.minPlayers === g.maxPlayers ? `${g.minPlayers}` : `${g.minPlayers}–${g.maxPlayers}`);

/** What is behind a door: one game in front, two beside it. */
function Inside({ way, lang, onBack }: { way: Way; lang: Lang; onBack: () => void }) {
  const w = words[lang];
  const list = (way === 'brave' ? BY_MOOD.brave : [...new Set([...FIRST, ...everything.filter((g) => g.spice <= 3 && onPhone(g)).map((g) => g.slug)])]).map((x) => everything.find((g) => g.slug === x)!);
  const [from, setFrom] = useState(0);
  const [lead, ...rest] = list.slice(from, from + 3);
  const facts = (g: GameInfo) => `${people(g)} ${w.people}, ${g.minutes} ${w.min}`;
  return (
    <section class="inside paper stamped" data-paper={way === 'brave' ? 'plum' : 'cream'} data-way={way}>
      <div class="inside-head">
        <button type="button" class="chip" onClick={onBack}>{w.back}</button>
        {way === 'brave' && <Slot look="wink" class="gate" />}
        <Title as="h2" size="hero">{way === 'brave' ? w.brave : w.warm}</Title>
        {way === 'brave' && <p>{w.braveLine(list.length)}</p>}
      </div>
      <div class="dealt stamped" key={lead!.slug}>
        <div class="first">
          <Poster g={lead!} lang={lang} />
          <div><b class="big">{lead!.name[lang]}</b><p>{lead!.hook[lang]}</p><small>{facts(lead!)}</small></div>
          <a class="btn main" href={playUrl(lang, lead!.slug)}>{w.play}</a>
        </div>
        <ul>{rest.map((g) => <li key={g.slug}><a href={url(lang, 'games', g.slug)}><Poster g={g} lang={lang} /><span><b class="big">{g.name[lang]}</b><small>{facts(g)}</small></span></a></li>)}</ul>
      </div>
      <div class="turn">
        <button type="button" class="btn plain" onClick={() => setFrom(from + 3 < list.length ? from + 3 : 0)}>{w.other}</button>
        <button type="button" class="btn plain leave" onClick={onBack}>{w.back}</button>
      </div>
    </section>
  );
}

export function Front({ lang, look }: { lang: Lang; look: 'a' | 'b' }) {
  const w = words[lang];
  const [way, go] = useState<Way>();
  const [wide, tall] = lang === 'vi' ? [wallVi, wallTallVi] : [wallEn, wallTallEn];
  const brave = BY_MOOD.brave.length;
  const door = (k: Way) => (
    <button type="button" class="way paper" data-paper={k === 'brave' ? 'plum' : 'amber'} data-way={k} onClick={() => go(k)}>
      {k === 'brave' ? <Slot class="gate" /> : <Dice />}
      <span class="say"><b>{w[k]}</b><span>{k === 'brave' ? w.braveLine(brave) : w.warmLine(everything.length - brave)}</span></span>
      <span class="btn main">{k === 'brave' ? w.braveGo : w.warmGo}</span>
    </button>
  );
  return (
    <section class="front" data-look={look} data-in={way}>
      <picture class="sign"><source media="(min-width: 960px)" srcset={wide} width="1920" height="1200" /><img src={tall} width="1168" height="888" alt={site[lang].sign} /></picture>
      <div class="front-words"><Title size="hero">{w.h1}</Title></div>
      {way ? <Inside way={way} lang={lang} onBack={() => go(undefined)} /> : <div class="doors">{look === 'b' ? <>{door('warm')}{door('brave')}</> : <>{door('brave')}{door('warm')}</>}</div>}
      <p class="rest"><a href={url(lang, 'games')}>{w.all(everything.length)}</a></p>
    </section>
  );
}
