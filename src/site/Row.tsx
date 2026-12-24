import type { GameInfo } from '../data';
import type { Lang } from '../engine/types';
import { ui } from '../i18n/ui';
import { onPhone } from '../data';
import { site } from '../i18n/site';
import { moodText } from '../data/mood';
import { Poster } from '../posters/Poster';
import { url } from './nav';

/** One game in a short list: small poster, name, one sentence, how long. */
export function Row({ g, lang, real }: { g: GameInfo; lang: Lang; real?: boolean }) {
  const m = moodText[lang];
  return (
    <a class="row" href={url(lang, 'games', g.slug)}>
      <Poster g={g} lang={lang} />
      <span><b class="big">{g.name[lang]}</b><span>{g.hook[lang]}</span><small>{g.minutes} {ui[lang].min}, {!onPhone(g) ? m.rulesOnly : real && g.kit !== 'phone' ? site[lang].phoneOr[g.kit].toLocaleLowerCase() : m.onPhone}</small></span>
    </a>
  );
}
