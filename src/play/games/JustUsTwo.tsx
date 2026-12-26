import { decks, find } from '../../data/decks';
import { LAST, type Duo } from '../../engine/duo';
import { present } from '../../engine/house';
import { Title } from '../../posters/type';
import { Bill, Btn, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function duoView({ s, ctx, t, lang, send, onExit, onRestart }: ViewProps<Duo>): View {
  if (s.phase === 'end') {
    return {
      say: `${t.juEnd} ${t.juEndBody}`,
      body: <Bill key="end"><Title class="title" size="hero">{t.juEnd}</Title><Say as="p">{t.juEndBody}</Say></Bill>,
      actions: <><Btn onClick={onRestart}>{t.playAgain}</Btn><Btn kind="main" onClick={onExit}>{t.juBye}</Btn></>,
    };
  }
  const me = nameOf(ctx.players, s.turn);
  const you = present(ctx.players).find((p) => p.id !== s.turn)?.name ?? '';
  const card = (id?: string) => (find(decks.duo, id)?.[lang] ?? '').replaceAll('{p}', you);
  if (s.phase === 'pick') {
    return {
      say: `${me} ${t.juAsk}`,
      body: (
        <Bill key={s.offers.join()}>
          <Who name={me} does={t.juAsk} />
          <div class="orders cards">
            {s.offers.map((id) => <button key={id} type="button" onClick={() => send({ type: 'card', id })}>{card(id)}</button>)}
          </div>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn onClick={() => send({ type: 'reshuffle' })}>{t.juOther}</Btn></>,
    };
  }
  return {
    say: card(s.cardId),
    body: (
      <Bill key={s.cardId}>
        <Who name={me} />
        <Say>{card(s.cardId)}</Say>
        <p class="line">{t.juLeft(LAST - s.played - 1)}</p>
      </Bill>
    ),
    actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'done' })}>{t.did}</Btn></>,
  };
}
