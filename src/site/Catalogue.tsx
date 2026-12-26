import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { everything, games } from '../data';
import type { Lang } from '../engine/types';
import { pages } from '../i18n/pages';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { Title } from '../posters/type';
import { Frame, Hung } from './bits';
import { KITS, LEVELS, NONE, TIMES, has, parse, parts, search, serialize, towards, wantsSoft, type Filters } from './filter';
import { nav, url } from './nav';
import { BY_MOOD, MOODS, WAYS, moodText } from '../data/mood';
import { Row } from './Row';

const flip = <T,>(list: T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

function Panel({ f, set, lang }: { f: Filters; set: (f: Filters) => void; lang: Lang }) {
  const s = site[lang];
  const t = ui[lang];
  const Pick = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: preact.ComponentChildren }) => (
    <button type="button" class="pick-chip" aria-pressed={on} onClick={onClick}>{children}</button>
  );
  return (
    <div class="panel">
      <fieldset>
        <legend>{s.fPlayers}</legend>
        <div class="counter">
          <button type="button" aria-label={s.fewer} disabled={!f.n} onClick={() => set({ ...f, n: f.n && f.n > 2 ? f.n - 1 : undefined })}>−</button>
          <output aria-live="polite">{f.n ?? s.any}</output>
          <button type="button" aria-label={s.moreP} disabled={f.n === 20} onClick={() => set({ ...f, n: f.n ? f.n + 1 : 4 })}>+</button>
        </div>
      </fieldset>
      <fieldset>
        <legend>{s.fKit}</legend>
        <div class="picks">{KITS.map((k) => <Pick key={k} on={f.kit.includes(k)} onClick={() => set({ ...f, kit: flip(f.kit, k) })}>{s.kit[k]}</Pick>)}</div>
      </fieldset>
      <fieldset>
        <legend>{s.fTime}</legend>
        <div class="picks">
          <Pick on={!f.t} onClick={() => set({ ...f, t: undefined })}>{s.any}</Pick>
          {TIMES.map((m) => <Pick key={m} on={f.t === m} onClick={() => set({ ...f, t: m })}>{s.upTo(m)}</Pick>)}
        </div>
      </fieldset>
      <fieldset>
        <legend>{s.fLevel}</legend>
        <div class="picks">{t.levels.map((name, i) => (!f.way || LEVELS[f.way].includes(i + 1)) && <Pick key={name} on={f.lv.includes(i + 1)} onClick={() => set({ ...f, lv: flip(f.lv, i + 1).sort() })}>{i + 1} {name}</Pick>)}</div>
      </fieldset>
      <fieldset>
        <legend>{s.fSips}</legend>
        <div class="picks">
          <Pick on={!f.light} onClick={() => set({ ...f, light: false })}>{s.any}</Pick>
          <Pick on={f.light} onClick={() => set({ ...f, light: true })}>{s.light}</Pick>
        </div>
      </fieldset>
    </div>
  );
}

export default function Catalogue({ lang }: { lang: Lang }) {
  const s = site[lang];
  const t = ui[lang];
  const [f, setF] = useState<Filters>(NONE);
  const [open, setOpen] = useState(false);
  const m = moodText[lang];
  const dialog = useRef<HTMLDialogElement>(null);

  // The page arrives complete; the address narrows it once the script is up.
  useEffect(() => {
    setF(parse(nav.query()));
    document.documentElement.classList.remove('narrowing');
  }, []);
  const set = (next: Filters) => {
    setF(next);
    nav.replace(url(lang, 'games') + serialize(next));
  };
  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const list = useMemo(() => search(everything, f, lang), [f, lang]);
  const shelves = !f.mood && f.way !== 'brave' && !f.room && !f.q.trim() && list.length > 6;
  const active = parts(f);
  const name = (k: keyof Filters): string =>
    ({
      q: `“${f.q.trim()}”`, n: s.people(f.n ?? 0), kit: f.kit.map((k2) => s.kit[k2]).join(', '), t: s.upTo(f.t ?? 0),
      lv: f.lv.map((l) => t.levels[l - 1]).join(', '), light: `${s.fSips}: ${s.light.toLocaleLowerCase()}`, room: f.room ? s.rooms[f.room].name : '', mood: f.mood ? m[f.mood] : '', way: f.way ? m[f.way] : '',
    })[k];

  return (
    <Frame lang={lang} path={['games']} class="catalogue">
      <div class="cat-head"><Title size="hero">{s.catTitle}</Title><p class="lead">{s.catLead(everything.length, games.length)} {s.noAlcohol}</p><p><a href={url(lang, 'compare')}>{pages[lang].compare.link}</a></p></div>
          <div class="two-ways" role="group" aria-label={s.fLevel}>{WAYS.map((k) => <button key={k} type="button" data-way={k} aria-pressed={f.way === k} onClick={() => set(towards(f, f.way === k ? undefined : k))}>{m[k]}</button>)}</div>
          <div class="finder">
            <label class="search"><span class="sr">{s.search}</span>
              <input type="search" value={f.q} placeholder={s.searchPh} autocomplete="off" enterkeyhint="search" onInput={(e) => set({ ...f, q: e.currentTarget.value })} />
            </label>
            <div class="quick" role="group" aria-label={m.ask}>{MOODS.map((k) => <button key={k} type="button" aria-pressed={f.mood === k} disabled={!has(k, f.way)} onClick={() => set({ ...f, mood: f.mood === k ? undefined : k })}>{m[k]}</button>)}</div>
            <button type="button" class="filter-btn" onClick={() => setOpen(true)}>{s.filters}{active.filter((a) => a.key !== 'q').length > 0 && <b>{active.filter((a) => a.key !== 'q').length}</b>}</button>
          </div>
          <div class="active">
            <p role="status">{s.count(list.length)}{wantsSoft(f.q) && `. ${s.noAlcohol}`}</p>
            {active.map((a) => <button key={a.key} type="button" aria-label={s.drop(name(a.key))} onClick={() => set(a.without)}>{name(a.key)}<span aria-hidden="true"> ×</span></button>)}
            {active.length > 1 && <button type="button" class="all" onClick={() => set(NONE)}>{s.clear}</button>}
          </div>
          {shelves ? MOODS.map((k) => {
            const all = BY_MOOD[k].flatMap((x) => list.filter((g) => g.slug === x));
            return all.length > 0 && (
              <section key={k} class="shelf">
                <header><Title as="h2">{m[k]}</Title></header>
                <ul>{all.map((g, i) => <li key={g.slug} hidden={i > 2}><Row g={g} lang={lang} /></li>)}</ul>
                {all.length > 3 && <button type="button" class="btn plain" onClick={() => { set({ ...f, mood: k }); scrollTo(0, 0); }}>{m.all(all.length)}</button>}
              </section>
            );
          }) : list.length ? (
            <ul class="games wall-grid">{list.map((g) => <li key={g.slug}><Hung g={g} lang={lang} line /></li>)}</ul>
          ) : (
            <div class="empty">
              <h2>{s.none}</h2>
              <p>{s.loosen}</p>
              <p>{active.map((a) => [a, search(everything, a.without, lang).length] as const).filter(([, n]) => n > 0).map(([a, n]) => (
                <button key={a.key} type="button" class="btn plain" onClick={() => set(a.without)}>{name(a.key)} <small>{s.count(n)}</small></button>
              ))}
                <button type="button" class="btn plain" onClick={() => set(NONE)}>{s.clear}</button>
              </p>
            </div>
          )}
      <dialog ref={dialog} class="sheet filter-sheet" data-paper="cream" aria-label={s.filters} onClose={() => setOpen(false)} onClick={(e) => e.target === dialog.current && setOpen(false)}>
        <div class="sheet-in">
          <header><h2>{s.filters}</h2><button type="button" class="chip" onClick={() => set({ ...NONE, q: f.q })}>{s.clear}</button></header>
          <Panel f={f} set={set} lang={lang} />
          <div class="dock"><button type="button" class="btn main" onClick={() => setOpen(false)}>{s.show(list.length)}</button></div>
        </div>
      </dialog>
    </Frame>
  );
}
