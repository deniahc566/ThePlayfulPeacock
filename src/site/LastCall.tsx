import { useEffect, useState } from 'preact/hooks';
import type { Lang, Player } from '../engine/types';
import { pages } from '../i18n/pages';
import { loadNight, loadPlayers } from '../play/store';
import { Title } from '../posters/type';
import { Frame } from './bits';
import { url } from './nav';

type Way = 'gone' | 'car' | 'with' | 'walk' | 'stay' | 'drive';

/** Who goes home how. Kept on screen only, never saved. */
export default function LastCall({ lang }: { lang: Lang }) {
  const t = pages[lang].lastCall;
  const [people, setPeople] = useState<Player[]>([]);
  const [way, setWay] = useState<Record<string, Way>>({});
  const [drank, setDrank] = useState<Set<string>>(new Set());
  useEffect(() => {
    setPeople((loadPlayers() ?? []).filter((p) => p.name.trim()));
    setDrank(new Set(loadNight().ledger.filter((x) => x.kind === 'sip').map((x) => x.playerId)));
  }, []);
  // Only someone marked as driving or off alcohol is offered the keys, and only if no game handed them a drink tonight.
  const sober = (p: Player) => p.role !== 'drinks' && !drank.has(p.id);
  const drives = (p: Player, w = way) => w[p.id] === 'drive' || (!w[p.id] && !p.away && p.role === 'driver' && sober(p));
  const ways = (p: Player): Way[] => [
    ...(p.away ? ['gone' as const] : []), ...(sober(p) ? ['drive' as const] : []), 'car',
    ...(people.some((x) => x.id !== p.id && drives(x)) ? ['with' as const] : []), 'walk', 'stay',
  ];
  const choose = (p: Player, w: Way) => {
    const next = { ...way, [p.id]: w };
    // The driver found another way home, so whoever was riding along needs one too.
    if (!people.some((x) => drives(x, next))) for (const x of people) if (next[x.id] === 'with') delete next[x.id];
    setWay(next);
  };
  const left = people.filter((p) => !way[p.id]).length;
  return (
    <Frame lang={lang} path={['last-call']} class="plain-page last-call" paper="teal">
      <div class="page-head">
        <Title size="hero">{t.h1}</Title>
        <p class="lead">{t.lead}</p>
      </div>
      <ol class="four">{t.list.map(([what, more]) => <li key={what}><h2>{what}</h2><p>{more}</p></li>)}</ol>
      <section class="ways">
        <Title as="h2">{t.how}</Title>
        {people.length ? (
          <>
            <p>{t.howLead}</p>
            {people.map((p) => (
              <fieldset key={p.id}>
                <legend>{p.name}</legend>
                <div class="picks">{ways(p).map((w) => <button type="button" key={w} class="pick-chip" aria-pressed={way[p.id] === w} onClick={() => choose(p, w)}>{t.ways[w]}</button>)}</div>
                {p.role !== 'drinks' && drank.has(p.id) && <p class="had">{t.had}</p>}
              </fieldset>
            ))}
            <p class="tally" role="status">{left ? t.left(left) : t.done}</p>
          </>
        ) : (
          <>
            <p>{t.empty}</p>
            <p><a class="btn plain" href={url(lang, 'play')}>{t.toCoat}</a></p>
          </>
        )}
      </section>
      <p class="source">{t.source} <a href="https://www.niaaa.nih.gov/publications/brochures-and-fact-sheets/truth-about-holiday-spirits" rel="noreferrer">{t.sourceName}</a>.</p>
    </Frame>
  );
}
