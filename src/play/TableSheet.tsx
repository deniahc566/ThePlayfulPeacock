import { useEffect, useRef } from 'preact/hooks';
import type { GameInfo } from '../data';
import { present } from '../engine/house';
import type { Player, Role } from '../engine/types';
import { site } from '../i18n/site';
import { roleLabel, type UI } from '../i18n/ui';
import { url } from '../site/nav';
import type { Settings } from './store';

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
  return (
    <div class="settings">
      <label><span>{t.sound}</span><input type="checkbox" role="switch" checked={s.sound} onChange={() => set({ ...s, sound: !s.sound })} /></label>
      <label><span>{t.slow}</span><input type="checkbox" role="switch" checked={s.slow} onChange={() => set({ ...s, slow: !s.slow })} /></label>
    </div>
  );
}

export function TableSheet(props: {
  open: boolean;
  onClose: () => void;
  onLeave: () => void;
  game: GameInfo;
  players: Player[];
  setPlayers: (p: Player[]) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  t: UI;
}) {
  const { t, game, players, settings } = props;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);
  const few = present(players).length <= 2;
  const edit = (id: string, patch: Partial<Player>) => props.setPlayers(players.map((p) => (p.id === id ? { ...p, ...patch } : p)));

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
        </section>

        <section>
          <h3>{t.whoHere}</h3>
          {players.map((p) => (
            <div class="row" key={p.id} data-away={p.away ? '' : undefined}>
              <span class="nm">{p.name}</span>
              <button type="button" class="chip" disabled={!p.away && few} onClick={() => edit(p.id, { away: !p.away })}>{p.away ? t.back : t.here}</button>
              {!p.away && <RolePicker p={p} t={t} onRole={(role) => edit(p.id, { role })} />}
            </div>
          ))}
        </section>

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
