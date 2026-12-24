import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameInfo } from '../data';
import type { Player } from '../engine/types';
import { words } from '../door/words';
import { site } from '../i18n/site';
import type { UI } from '../i18n/ui';
import { Poster } from '../posters/Poster';
import { Title } from '../posters/type';
import { url } from '../site/nav';
import type { Settings } from './store';
import { present } from '../engine/house';
import { sameName } from './names';
import { LangPicker, NAME_MAX, RolePicker, SettingsRows, blank } from './TableSheet';

const MAX = 18;

/** Names, who is driving and who isn't drinking. Asked once a night. */
export function CoatCheck(props: { players: Player[]; setPlayers: (p: Player[]) => void; onDone: () => void; t: UI; settings: Settings; setSettings: (s: Settings) => void; game?: GameInfo }) {
  const { players, setPlayers, t, game } = props;
  const lang = props.settings.lang;
  const s = site[lang];
  const here = present(players).length;
  const short = game && here < game.minPlayers;
  const full = Math.min(MAX, game?.maxPlayers ?? MAX);
  const over = here > full;
  const list = useRef<HTMLUListElement>(null);
  const [added, setAdded] = useState(0);
  // The button may be far from the row it makes.
  useEffect(() => { added && list.current?.lastElementChild?.scrollIntoView({ block: 'center' }); }, [added]);
  const lastAdd = useRef(0);
  const add = () => { lastAdd.current = Date.now(); setPlayers([...players, blank()]); setAdded(added + 1); };
  // The same button adds the last person needed and then starts the game, so a quick extra tap must not start it.
  const start = () => Date.now() - lastAdd.current > 700 && props.onDone();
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
        {game && over && <p class="short" role="status">{s.tooMany(full, game.name[lang])}</p>}
        <div class="coat-head"><Title size="hero">{t.coat}</Title><p class="lead">{t.coatLead} {words[lang].everyone} {t.seatOrder}</p></div>
      </div>
      <div class="coat-list">
        {/* Only the button takes the seats. Enter on a phone keyboard comes long before anyone has said who is driving. */}
        <form onSubmit={(e) => e.preventDefault()}>
          <ul class="tickets" ref={list}>
            {players.map((p, i) => (
              <li key={p.id} data-away={p.away ? '' : undefined}>
                <span class="no" aria-hidden="true">{i + 1}</span>
                <input
                  type="text" value={p.name} maxLength={NAME_MAX} autocomplete="off" enterkeyhint={i < players.length - 1 ? 'next' : 'done'} placeholder={`${t.guest} ${i + 1}`} aria-label={`${t.namePh} ${i + 1}`}
                  onInput={(e) => edit(p.id, { name: e.currentTarget.value })}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' || e.isComposing) return;
                    e.preventDefault();
                    const next = e.currentTarget.closest('li')!.nextElementSibling?.querySelector<HTMLInputElement>('input[type=text]');
                    next ? next.focus() : e.currentTarget.blur();
                  }}
                />
                {players.length > 2 && <button type="button" class="remove" aria-label={`${t.remove} ${p.name || i + 1}`} onClick={() => setPlayers(players.filter((x) => x.id !== p.id))}>{t.remove}</button>}
                {players.slice(0, i).some((x) => sameName(x.name, p.name)) && <p class="twice" role="status">{t.twice}</p>}
                {(p.away || over) && <button type="button" class="chip away" onClick={() => edit(p.id, { away: !p.away })}>{p.away ? `${t.away}. ${t.back}` : t.here}</button>}
                {!p.away && <RolePicker p={{ ...p, name: p.name || `${t.guest} ${i + 1}` }} t={t} onRole={(role) => edit(p.id, { role })} />}
              </li>
            ))}
          </ul>
          {here < full && players.length < 20 && !short && <button type="button" class="add" onClick={add}>{t.addPlayer}</button>}
          {/* While there are too few, the one thing to do is find more people. */}
          <div class="dock">{short && players.length < 20 ? <button type="button" class="btn main" onClick={add}>{t.addMore(game.minPlayers - here)}</button> : <button type="button" class="btn main" disabled={short || over || here < 2} onClick={start}>{game ? s.start : t.toGames}</button>}</div>
        </form>
        <SettingsRows t={t} s={props.settings} set={props.setSettings} />
      </div>
    </main>
  );
}
