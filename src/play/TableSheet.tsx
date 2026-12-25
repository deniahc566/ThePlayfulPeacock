import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameInfo } from '../data';
import { present } from '../engine/house';
import type { Player, Role } from '../engine/types';
import { site } from '../i18n/site';
import { roleLabel, type UI } from '../i18n/ui';
import { url } from '../site/nav';
import { Share } from '../site/Share';
import { sameName, tidy } from './names';
import type { Settings } from './store';

export const NAME_MAX = 32;
export const blank = (): Player => ({ id: Math.random().toString(36).slice(2, 9), name: '', role: 'drinks' });

export const RolePicker = ({ p, t, onRole }: { p: Player; t: UI; onRole: (r: Role) => void }) => (
  <div class="roles" role="radiogroup" aria-label={p.name}>
    {(['drinks', 'dry', 'driver'] as Role[]).map((r) => (
      <label key={r}>
        <input type="radio" name={`role-${p.id}`} checked={p.role === r} onChange={() => onRole(r)} />
        <span>{roleLabel(t, r)}</span>
      </label>
    ))}
  </div>
);

export const LangPicker = ({ t, s, set, name }: { t: UI; s: Settings; set: (s: Settings) => void; name: string }) => (
  <div class="langs" role="radiogroup" aria-label={t.language}>
    {(['en', 'vi'] as const).map((l) => (
      <label key={l}><input type="radio" name={name} checked={s.lang === l} onChange={() => set({ ...s, lang: l })} /><span lang={l}>{l === 'vi' ? 'Tiếng Việt' : 'English'}</span></label>
    ))}
  </div>
);

export function SettingsRows({ t, s, set }: { t: UI; s: Settings; set: (s: Settings) => void }) {
  // What this phone can do is only known once the page is running on it.
  const [can, setCan] = useState({ buzz: false, silent: false });
  useEffect(() => setCan({ buzz: 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches, silent: /iP(hone|od|ad)/.test(navigator.userAgent) }), []);
  const flip = (k: 'sound' | 'music' | 'buzz' | 'slow') => {
    const next = { ...s, [k]: !s[k] };
    if (k === 'sound' || k === 'music') next.likes = next.sound || next.music ? { sound: next.sound, music: next.music } : undefined;
    set(next);
  };
  const rows = (['sound', 'music', 'buzz', 'slow'] as const).filter((k) => k !== 'buzz' || can.buzz);
  return (
    <>
      <div class="settings">
        {rows.map((k) => <label key={k}><span>{t[k]}</span><input type="checkbox" role="switch" checked={s[k]} onChange={() => flip(k)} /></label>)}
      </div>
      {can.silent && (s.sound || s.music) && <p class="fine hush">{t.silent}</p>}
    </>
  );
}

/** Keeps what is being typed to itself until it is done, so that a redraw of the table can't wipe it. */
function NameField({ p, t, onName }: { p: Player; t: UI; onName: (name: string) => string }) {
  const [typed, setTyped] = useState<string>();
  return (
    <input
      type="text" value={typed ?? p.name} maxLength={NAME_MAX} autocomplete="off" enterkeyhint="done" aria-label={t.rename(p.name)}
      onInput={(e) => setTyped(e.currentTarget.value)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      onBlur={(e) => {
        const name = e.currentTarget.value.trim();
        if (name && name !== p.name) e.currentTarget.value = onName(name);
        else e.currentTarget.value = p.name;
        setTyped(undefined);
      }}
    />
  );
}

export function TableSheet(props: {
  open: boolean;
  onClose: () => void;
  onLeave: () => void;
  game: GameInfo;
  players: Player[];
  setPlayers: (p: Player[] | ((now: Player[]) => Player[])) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  t: UI;
  /** Most people this game takes. */
  max: number;
  /** Somebody sat down in the middle of a game. */
  onJoin: () => void;
  /** Back Room only: change your limits, or stop, without telling the table. */
  onMind?: () => void;
}) {
  const { t, game, players, settings } = props;
  const [late, setLate] = useState<Player>();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);
  const lateName = useRef<HTMLInputElement>(null);
  useEffect(() => lateName.current?.focus(), [!!late]);
  const few = present(players).length <= 2;
  const full = present(players).length >= props.max;
  const edit = (id: string, patch: Partial<Player>) => props.setPlayers((now) => now.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  return (
    <dialog ref={ref} class="sheet" data-paper="cream" aria-labelledby="sheet-title" onClose={props.onClose} onClick={(e) => e.target === ref.current && props.onClose()}>
      <div class="sheet-in">
        <header>
          <h2 id="sheet-title">{game.name[settings.lang]}</h2>
          <button type="button" class="chip" onClick={props.onClose}>{t.close}</button>
        </header>

        <section>
          <h3>{t.howTo}</h3>
          <ol class="steps">{game.steps.map((s, i) => <li key={i}>{s[settings.lang]}</li>)}</ol>
          <ul class="rules">{game.rules.map((r, i) => <li key={i}>{r[settings.lang]}</li>)}</ul>
          <Share lang={settings.lang} slug={game.slug} name={game.name[settings.lang]} playing />
        </section>

        <section>
          <h3>{t.whoHere}</h3>
          {players.map((p) => (
            <div class="row" key={p.id} data-away={p.away ? '' : undefined}>
              <NameField
                p={p} t={t}
                onName={(name) => {
                  const named = (now: Player[]) => tidy(now.map((x) => (x.id === p.id ? { ...x, name } : x)), t.guest);
                  props.setPlayers(named);
                  return named(players).find((x) => x.id === p.id)!.name;
                }}
              />
              <button type="button" class="chip" disabled={p.away ? full : few} onClick={() => edit(p.id, { away: !p.away })}>{p.away ? t.back : t.here}</button>
              {!p.away && <RolePicker p={p} t={t} onRole={(role) => edit(p.id, { role })} />}
            </div>
          ))}
          {late ? (
            <form
              class="row late"
              onSubmit={(e) => {
                e.preventDefault();
                props.setPlayers(tidy([...players, late], t.guest));
                setLate(undefined);
                props.onJoin();
              }}
            >
              <input
                type="text" value={late.name} maxLength={NAME_MAX} autocomplete="off" enterkeyhint="done" placeholder={`${t.guest} ${players.length + 1}`} aria-label={t.namePh} ref={lateName}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
                onInput={(e) => setLate({ ...late, name: e.currentTarget.value })}
              />
              <button type="button" class="chip" onClick={() => setLate(undefined)}>{t.remove}</button>
              <RolePicker p={{ ...late, name: late.name || t.namePh }} t={t} onRole={(role) => setLate({ ...late, role })} />
              {players.some((p) => sameName(p.name, late.name)) && <p class="fine">{t.twice}</p>}
              <button type="submit" class="btn main">{t.sitDown}</button>
            </form>
          ) : full ? <p class="fine">{t.fullTable(props.max)}</p> : (
            <button type="button" class="add" onClick={() => setLate(blank())}>{t.addPlayer}</button>
          )}
        </section>

        {props.onMind && (
          <section>
            <h3>{t.backRoom}</h3>
            <p class="fine">{t.cMindNote}</p>
            <button type="button" class="btn plain" onClick={props.onMind}>{t.cMind}</button>
          </section>
        )}

        <section>
          <h3>{t.houseRules}</h3>
          <ul class="rules">{t.hr.map((r) => <li key={r}>{r}</li>)}</ul>
          <details class="trouble">
            <summary>{t.trouble}</summary>
            <p>{t.troubleBody}</p>
            <p><b>{t.troubleTel}</b></p>
          </details>
        </section>

        <section>
          <h3>{t.settings}</h3>
          <LangPicker t={t} s={settings} set={props.setSettings} name="lang-sheet" />
          <SettingsRows t={t} s={settings} set={props.setSettings} />
        </section>

        <div class="ends">
          <button type="button" class="btn plain" onClick={props.onLeave}>{t.leaveGame}</button>
          <a class="btn plain" href={url(settings.lang, 'last-call')}>{site[settings.lang].last}</a>
        </div>
      </div>
    </dialog>
  );
}
