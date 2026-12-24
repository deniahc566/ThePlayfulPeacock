import { decks, find } from '../../data/decks';
import type { Loaded } from '../../engine/loaded';
import { Btn, Card, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function loadedView({ s, ctx, t, lang, send }: ViewProps<Loaded>): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'idle') {
    return {
      say: name,
      body: (
        <Card>
          <h1 class="title">{name}</h1>
          <div class="worddice" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} data-blank>?</span>)}</div>
        </Card>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'roll' })}>{t.rollThree}</Btn>
        </>
      ),
    };
  }
  const deed = find(decks.dice.deeds, s.deed)!;
  const spot = find(decks.dice.spots, s.spot)![lang];
  const whom = nameOf(ctx.players, s.whom);
  const text = deed[lang].replace('{p}', whom).replace('{s}', spot);
  return {
    say: `${text}. ${t.askFirst(whom)}`,
    lit: s.whom,
    body: (
      <Card key={s.roll}>
        <p class="who drawn-by"><b>{name}</b></p>
        <div class="worddice" aria-hidden="true">{[deed.short![lang], spot, whom].map((w, i) => <span key={i} style={{ '--i': i }}>{w}</span>)}</div>
        <h1 class="prompt big">{text}.</h1>
        <p class="fine">{t.askFirst(whom)}</p>
      </Card>
    ),
    actions: (
      <div class="three">
        <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.bothYes}</Btn>
        <Btn onClick={() => send({ type: 'reroll' })}>{t.reroll}</Btn>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
      </div>
    ),
  };
}
