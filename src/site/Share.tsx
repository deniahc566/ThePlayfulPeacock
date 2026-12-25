import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { encode } from 'uqr';
import type { Lang } from '../engine/types';
import { site } from '../i18n/site';
import { paperOf } from '../posters/ink';
import { Title } from '../posters/type';
import { url } from './nav';

/** The live address, also in a preview or a test: a code photographed there still has to lead somewhere. */
const address = (lang: Lang, slug?: string) => new URL(slug ? url(lang, 'games', slug) : url(lang), import.meta.env.SITE || 'https://theplayfulpeacock.app').href;
const spoken = (href: string) => href.replace(/^https:\/\//, '').replace(/\/$/, '');

/** Drawn here, so it needs no signal and nobody else learns what was shared. The four empty squares round it are part of the standard. */
function Code({ href, label }: { href: string; label: string }) {
  const { data, size } = encode(href, { ecc: 'M', border: 4 });
  const d = data.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('');
  return <svg class="code" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shape-rendering="crispEdges"><path d={d} /></svg>;
}

/** The code, the address in words, and two ways to send it. Without a game it leads to the front page. */
function Pass({ lang, slug, name }: { lang: Lang; slug?: string; name?: string }) {
  const s = site[lang];
  const href = address(lang, slug);
  /** Greyed out until the script is here. A tap before that would be lost without a word. */
  const [ready, setReady] = useState(false);
  const [can, setCan] = useState(false);
  const [told, setTold] = useState<'copied' | 'failed'>();
  useEffect(() => {
    setReady(true);
    setCan(typeof navigator.share === 'function');
  }, []);
  useEffect(() => {
    if (told !== 'copied') return;
    const id = setTimeout(() => setTold(undefined), 2500);
    return () => clearTimeout(id);
  }, [told]);
  const copy = () => Promise.resolve().then(() => navigator.clipboard.writeText(href)).then(() => setTold('copied'), () => setTold('failed'));
  // Closing the phone's own share list is a choice, not a failure.
  const send = () => navigator.share({ title: name ?? s.brand, url: href }).catch((e: Error) => { if (e.name !== 'AbortError') void copy(); });
  return (
    <div class="pass">
      <Code href={href} label={s.codeLabel(spoken(href))} />
      <p class="address">{spoken(href).split(/(?<=\/)/).map((x) => <Fragment key={x}><span>{x}</span><wbr /></Fragment>)}</p>
      <div class="sends">
        {can && <button type="button" class="btn main" onClick={send}>{s.sendLink}</button>}
        <button type="button" class={`btn ${can ? 'plain' : 'main'}`} disabled={!ready} onClick={copy}>{told === 'copied' ? s.copied : s.copyLink}</button>
      </div>
      <p class={told === 'failed' ? 'told' : 'sr'} role="status">{told === 'failed' ? s.copyFailed : told === 'copied' ? s.copied : ''}</p>
    </div>
  );
}

/** A button that opens the code on a sheet of its own, big enough to hold up to somebody else's camera. */
export function Share({ lang, slug, name, playing }: { lang: Lang; slug: string; name: string; playing?: boolean }) {
  const s = site[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const id = `share-${slug}`;
  const close = () => ref.current?.close();
  return (
    <>
      {/* The browser opens it by itself, so a tap before the script has arrived still counts. Older browsers wait for the script. */}
      <button type="button" class="btn plain share" commandfor={id} command="show-modal" onClick={() => { if (!ref.current?.open) ref.current?.showModal(); }}>{s.share}</button>
      <dialog ref={ref} id={id} class="sheet share-sheet" data-paper={paperOf(slug)} aria-labelledby="share-title" onClick={(e) => e.target === ref.current && close()}>
        <div class="sheet-in">
          <header>
            <h2 id="share-title">{name}</h2>
            <button type="button" class="chip" commandfor={id} command="close" onClick={close}>{s.closeShare}</button>
          </header>
          <p>{playing ? s.scanPlaying : s.scan}</p>
          <Pass lang={lang} slug={slug} name={name} />
        </div>
      </dialog>
    </>
  );
}

/** On the front page the code is simply there: for the phone beside the laptop, and for whoever asks what this is. */
export function OtherPhone({ lang }: { lang: Lang }) {
  const s = site[lang];
  return (
    <section class="other-phone paper" data-paper="amber">
      <div><Title as="h2">{s.otherPhone}</Title><p>{s.otherPhoneLine}</p></div>
      <Pass lang={lang} />
    </section>
  );
}
