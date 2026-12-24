import type { GameInfo } from '../data';
import type { Player } from '../engine/types';
import { words } from '../door/words';
import { site } from '../i18n/site';
import type { UI } from '../i18n/ui';
import { Poster } from '../posters/Poster';
import { Shout } from '../posters/type';
import { url } from '../site/nav';
import type { Settings } from './store';
import { LangPicker, RolePicker, SettingsRows } from './TableSheet';

export const blank = (): Player => ({ id: Math.random().toString(36).slice(2, 9), name: '', role: 'drinks' });
const MAX = 12;

/** Names, who is driving and who isn't drinking. Asked once a night. */
export function CoatCheck(props: { players: Player[]; setPlayers: (p: Player[]) => void; onDone: () => void; t: UI; settings: Settings; setSettings: (s: Settings) => void; game?: GameInfo }) {
  const { players, setPlayers, t, game } = props;
  const lang = props.settings.lang;
  const s = site[lang];
  const short = game && players.length < game.minPlayers;
  const full = Math.min(MAX, game?.maxPlayers ?? MAX);
  const edit = (id: string, patch: Partial<Player>) => setPlayers(players.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <main class="page paper" data-paper="sage">
      <div class="coat-side">
        <div class="page-top">
          <a class="chip" href={url(lang, 'games')}>{t.backList}</a>
          <LangPicker t={t} s={props.settings} set={props.setSettings} name="lang" />
      </div>
        {game && <p class="next-up"><Poster g={game} lang={lang} bare /><span>{s.next}<b>{game.name[lang]}</b></span></p>}
        {short && <p class="short" role="status">{s.need(game.minPlayers, game.name[lang])}</p>}
        <div class="coat-head"><Shout max={170} box={0.25}>{t.coat}</Shout><p class="lead">{t.coatLead} {words[lang].everyone}</p></div>
      </div>
      <div class="coat-list">
        <form onSubmit={(e) => { e.preventDefault(); props.onDone(); }}>
          <ul class="tickets">
            {players.map((p, i) => (
              <li key={p.id}>
                <span class="no" aria-hidden="true">{i + 1}</span>
                <input
                  type="text" value={p.name} maxLength={24} autocomplete="off" placeholder={`${t.guest} ${i + 1}`} aria-label={`${t.namePh} ${i + 1}`}
                  onInput={(e) => edit(p.id, { name: e.currentTarget.value })}
                />
                {players.length > 2 && <button type="button" class="remove" aria-label={`${t.remove} ${p.name || i + 1}`} onClick={() => setPlayers(players.filter((x) => x.id !== p.id))}>{t.remove}</button>}
                <RolePicker p={{ ...p, name: p.name || `${t.guest} ${i + 1}` }} t={t} onRole={(role) => edit(p.id, { role })} />
              </li>
            ))}
          </ul>
          {players.length < full && <button type="button" class="add" onClick={() => setPlayers([...players, blank()])}>{t.addPlayer}</button>}
          <div class="dock"><button type="submit" class="btn main" disabled={short}>{game ? s.start : t.toGames}</button></div>
        </form>
        <SettingsRows t={t} s={props.settings} set={props.setSettings} />
      </div>
    </main>
  );
}
