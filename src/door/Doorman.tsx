import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import './door.css';
import type { Lang } from '../engine/types';
import { ui } from '../i18n/ui';
import { Lamp } from '../play/parts';
import { Lockup } from '../site/Lockup';
import { nav, url } from '../site/nav';
import { COUNTRIES, ageOn, guessCountry, minAge, readDate, today, type Field, type Problem } from './age';
import { words } from './words';
import { door, remember, type Door } from './pass';

/** Same page in the other language. */
export const otherLanguage = (path: string, to: Lang): string => {
  const bare = path.replace(/^\/vi(?=\/|$)/, '') || '/';
  return to === 'vi' ? `/vi${bare}` : bare;
};

/**
 * The age check. It ships closed in every page's HTML and only a real, old-enough date opens it,
 * so a script that never loads leaves people outside rather than letting them in.
 */
export default function Doorman({ lang, onOpen }: { lang: Lang; onOpen?: () => void }) {
  const w = words[lang];
  const t = ui[lang];
  const [state, setState] = useState<Door | 'opening'>('ask');
  const [d, setD] = useState('');
  const [m, setM] = useState('');
  const [y, setY] = useState('');
  const [country, setCountry] = useState('');
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setState(door());
    setCountry(guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages));
    setReady(true);
  }, []);
  useEffect(() => {
    if (state === 'refused') heading.current?.focus();
  }, [state]);

  const list = useMemo(() => {
    if (!ready) return [];
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    return COUNTRIES.map((c) => [c, names.of(c) ?? c] as const).sort((a, b) => a[1].localeCompare(b[1], lang));
  }, [lang, ready]);
  const months = useMemo(() => {
    // Vietnamese months are numbers, and the label above already says "Tháng".
    if (lang === 'vi') return Array.from({ length: 12 }, (_, i) => String(i + 1));
    const f = new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' });
    return Array.from({ length: 12 }, (_, i) => f.format(new Date(Date.UTC(2000, i, 1))));
  }, [lang]);

  const letIn = () => {
    remember('open');
    setState('opening');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('opening');
    setTimeout(() => {
      document.documentElement.classList.add('let-in');
      document.documentElement.classList.remove('opening');
      const inside = document.getElementById('inside');
      inside?.removeAttribute('inert');
      inside?.querySelector<HTMLElement>('h1')?.setAttribute('tabindex', '-1');
      inside?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
      setState('open');
      onOpen?.();
    }, still ? 0 : 900);
  };
  const submit = (e: Event) => {
    e.preventDefault();
    const on = today();
    const read = readDate(d, m, y, country, on);
    if ('field' in read) {
      setProblem(read);
      form.current?.querySelector<HTMLElement>(`[name="${read.field}"]`)?.focus();
      return;
    }
    const old = ageOn(read, on) >= minAge(country);
    // The date has done its job. Nothing keeps it from here on.
    setD(''); setM(''); setY(''); setProblem(undefined);
    if (old) return letIn();
    remember('refused');
    setState('refused');
  };
  const wrong = (f: Field) => (problem?.field === f ? { 'aria-invalid': true, 'aria-describedby': 'door-problem' } : {});
  const other: Lang = lang === 'vi' ? 'en' : 'vi';

  if (state === 'open') return null;
  return (
    <div id="door" data-state={state} role="dialog" aria-modal="true" aria-labelledby="door-title">
      <span class="leaf left" aria-hidden="true" /><span class="leaf right" aria-hidden="true" />
      <div class="step">
        <p class="mark"><Lockup /></p>
        <button type="button" class="chip tongue" lang={other} onClick={() => nav.go(otherLanguage(nav.path(), other) + nav.query())}>{other === 'vi' ? 'Tiếng Việt' : 'English'}</button>
        <div class="porch" aria-hidden="true"><Lamp /></div>
        <div class="card-shadow">
          <section class="card">
            <div class="card-in">
              {state === 'refused' ? (
                <>
                  <h2 id="door-title" class="title" ref={heading} tabIndex={-1}>{w.no}</h2>
                  <p class="line">{w.noBody}</p>
                  <p class="line">{w.talk} <a href="https://www.responsibility.org/" rel="noreferrer">responsibility.org</a>.</p>
                  <details class="trouble"><summary>{t.trouble}</summary><p>{t.troubleBody}</p><p><b>{t.troubleTel}</b></p></details>
                </>
              ) : (
                <form ref={form} onSubmit={submit} noValidate autocomplete="off">
                  <p class="who"><span>{w.role}</span></p>
                  <h2 id="door-title" class="title">{w.ask}</h2>
                  <div class="date">
                    <label><span>{w.day}</span><input name="d" type="text" inputMode="numeric" maxLength={2} value={d} onInput={(e) => setD(e.currentTarget.value)} {...wrong('d')} /></label>
                    <label><span>{w.month}</span>
                      <select name="m" value={m} onChange={(e) => setM(e.currentTarget.value)} {...wrong('m')}>
                        <option value="">–</option>
                        {months.map((name, i) => <option key={i} value={String(i + 1)}>{name}</option>)}
                      </select>
                    </label>
                    <label><span>{w.year}</span><input name="y" type="text" inputMode="numeric" maxLength={4} value={y} onInput={(e) => setY(e.currentTarget.value)} {...wrong('y')} /></label>
                  </div>
                  <label class="where"><span>{w.country}</span>
                    <select name="country" value={country} onChange={(e) => setCountry(e.currentTarget.value)} {...wrong('country')}>
                      <option value="">{w.choose}</option>
                      {list.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
                    </select>
                  </label>
                  <p id="door-problem" class="problem" role="alert">{problem ? w.problem[problem.field][problem.why] ?? w.problem.d.unreal : ''}</p>
                  <button type="submit" class="btn main" disabled={!ready}>{w.open}</button>
                  <p class="fine">{w.keep} <a href={url(lang, 'privacy')}>{w.more}</a>.</p>
                  <noscript><p class="problem">{w.script}</p></noscript>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
