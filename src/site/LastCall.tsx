import { useEffect, useState } from 'preact/hooks';
import type { Lang, Player } from '../engine/types';
import { pages } from '../i18n/pages';
import { loadPlayers } from '../play/store';
import { Shout } from '../posters/type';
import { Frame } from './bits';
import { url } from './nav';

type Way = 'car' | 'with' | 'walk' | 'stay' | 'drive';

/** Who goes home how. Kept on screen only, never saved. */
export default function LastCall({ lang }: { lang: Lang }) {
  const t = pages[lang].lastCall;
  const [people, setPeople] = useState<Player[]>([]);
  const [way, setWay] = useState<Record<string, Way>>({});
  useEffect(() => setPeople((loadPlayers() ?? []).filter((p) => p.name.trim())), []);
  const driver = people.some((p) => way[p.id] === 'drive' || p.role === 'driver');
  // Only someone who was marked as driving or off alcohol all night is offered the keys.
  const ways = (p: Player): Way[] => [...(p.role === 'drinks' ? [] : ['drive' as const]), 'car', ...(driver && p.role !== 'driver' ? ['with' as const] : []), 'walk', 'stay'];
  const left = people.filter((p) => !way[p.id]).length;
  return (
    <Frame lang={lang} path={['last-call']} class="plain-page last-call" paper="teal">
      <div class="page-head">
        <Shout max={300} box={0.5}>{t.h1}</Shout>
        <p class="lead">{t.lead}</p>
      </div>
      <ol class="four">{t.list.map(([what, more]) => <li key={what}><h2>{what}</h2><p>{more}</p></li>)}</ol>
      <section class="ways">
        <Shout as="h2" max={130} box={0.4}>{t.how}</Shout>
        {people.length ? (
          <>
            <p>{t.howLead}</p>
            {people.map((p) => (
              <fieldset key={p.id}>
                <legend>{p.name}</legend>
                <div class="picks">{ways(p).map((w) => <button type="button" key={w} class="pick-chip" aria-pressed={way[p.id] === w} onClick={() => setWay({ ...way, [p.id]: w })}>{t.ways[w]}</button>)}</div>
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
