import { Minus, Plus, Search, SlidersHorizontal, X } from 'lucide-preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { everything, games } from '../data';
import type { Lang } from '../engine/types';
import { site } from '../i18n/site';
import { ui } from '../i18n/ui';
import { Coaster, Facts, Frame } from './bits';
import { KITS, NONE, TIMES, parse, parts, search, serialize, type Filters } from './filter';
import { nav, url } from './nav';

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
          <button type="button" aria-label={s.fewer} disabled={!f.n} onClick={() => set({ ...f, n: f.n && f.n > 2 ? f.n - 1 : undefined })}><Minus aria-hidden="true" /></button>
          <output aria-live="polite">{f.n ?? s.any}</output>
          <button type="button" aria-label={s.moreP} disabled={f.n === 20} onClick={() => set({ ...f, n: f.n ? f.n + 1 : 4 })}><Plus aria-hidden="true" /></button>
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
        <div class="picks">{t.levels.map((name, i) => <Pick key={name} on={f.lv.includes(i + 1)} onClick={() => set({ ...f, lv: flip(f.lv, i + 1).sort() })}>{i + 1} {name}</Pick>)}</div>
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
  const active = parts(f);
  const name = (k: keyof Filters): string =>
    ({
      q: `“${f.q.trim()}”`, n: s.people(f.n ?? 0), kit: f.kit.map((k2) => s.kit[k2]).join(', '), t: s.upTo(f.t ?? 0),
      lv: f.lv.map((l) => t.levels[l - 1]).join(', '), light: `${s.fSips}: ${s.light.toLocaleLowerCase()}`, room: f.room ? s.rooms[f.room].name : '',
    })[k];

  return (
    <Frame lang={lang} path={['games']} class="catalogue">
      <h1>{s.catTitle}</h1>
      <p class="lead">{s.catLead(everything.length, games.length)} {s.noAlcohol}</p>
      <div class="cat">
        <aside aria-label={s.filters}><Panel f={f} set={set} lang={lang} /></aside>
        <div>
          <div class="finder">
            <label class="search"><Search size={20} aria-hidden="true" /><span class="sr">{s.search}</span>
              <input type="search" value={f.q} placeholder={s.searchPh} autocomplete="off" enterkeyhint="search" onInput={(e) => set({ ...f, q: e.currentTarget.value })} />
            </label>
            <button type="button" class="filter-btn" onClick={() => setOpen(true)}><SlidersHorizontal size={20} aria-hidden="true" />{s.filters}{active.filter((a) => a.key !== 'q').length > 0 && <b>{active.filter((a) => a.key !== 'q').length}</b>}</button>
          </div>
          <div class="active">
            <p role="status">{s.count(list.length)}</p>
            {active.map((a) => <button key={a.key} type="button" aria-label={s.drop(name(a.key))} onClick={() => set(a.without)}>{name(a.key)}<X size={16} aria-hidden="true" /></button>)}
            {active.length > 1 && <button type="button" class="all" onClick={() => set(NONE)}>{s.clear}</button>}
          </div>
          {list.length ? (
            <ul class="games">
              {list.map((g) => (
                <li key={g.slug}>
                  <a href={url(lang, 'games', g.slug)}>
                    <Coaster g={g} />
                    <span class="words">
                      <b>{g.name[lang]}</b>
                      <span>{g.hook[lang]}</span>
                      <Facts g={g} lang={lang} />
                      <span class="kit" data-phone={g.kit === 'phone' ? '' : undefined}>{g.kit === 'phone' ? s.phone : s.kit[g.kit]}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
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
        </div>
      </div>
      <dialog ref={dialog} class="sheet filter-sheet" aria-label={s.filters} onClose={() => setOpen(false)} onClick={(e) => e.target === dialog.current && setOpen(false)}>
        <div class="sheet-in">
          <header><h2>{s.filters}</h2><button type="button" class="chip" onClick={() => set({ ...NONE, q: f.q })}>{s.clear}</button></header>
          <Panel f={f} set={set} lang={lang} />
          <div class="dock"><button type="button" class="btn main" onClick={() => setOpen(false)}>{s.show(list.length)}</button></div>
        </div>
      </dialog>
    </Frame>
  );
}
