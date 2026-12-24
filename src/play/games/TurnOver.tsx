import { decks, find } from '../../data/decks';
import type { Call } from '../../engine/call';
import { present } from '../../engine/house';
import { Scene } from '../../posters/Scene';
import { Title } from '../../posters/type';
import { Pair, Trail } from '../things';
import { Bill, Btn, NamePicker, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** The phone lies in the middle, and everybody sees the letters or the number at the same moment. */
export function callView({ s, ctx, ledger, t, lang, send }: ViewProps<Call>): View {
  const letters = s.id === 'two-letters';
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'ready') {
    const [title, body] = letters ? [t.tlReady, t.tlReadyBody] : [t.countPoint, t.ffReadyBody];
    return {
      say: `${name}. ${title} ${body}`,
      body: (
        <Bill key={s.turn}>
          <Who name={name} does={t.turnsOver} />
          {letters ? <Pair /> : <Scene slug={s.id} lang={lang} />}
          <Title class="title">{title}</Title>
          <p class="line">{body}</p>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'turn-over' })}>{letters ? t.tlTurn : t.ffTurn}</Btn></>,
    };
  }
  const [x, y] = (find(decks.letters, s.promptId)?.[lang] ?? ' ').split(' ');
  const body = letters ? t.tlBody(x!, y!) : t.ffBody(name, s.number!);
  return {
    say: `${letters ? `${x}, ${y}` : s.number}. ${body}`,
    body: (
      <Bill key={s.promptId ?? s.number}>
        {letters ? <Pair up={[x!, y!]} /> : <Trail n={s.number!} />}
        <p class="line">{body}</p>
        <NamePicker ask={letters ? t.tlAsk : t.ffAsk} people={present(ctx.players)} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
      </Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn></>,
  };
}
