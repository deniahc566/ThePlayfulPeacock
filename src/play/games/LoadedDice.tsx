import { decks, find } from '../../data/decks';
import type { Loaded } from '../../engine/loaded';
import { Shout } from '../../posters/type';
import { Bill, Btn, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function loadedView({ s, ctx, t, lang, send }: ViewProps<Loaded>): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'idle') {
    return {
      say: name,
      body: (
        <Bill key={`${s.turn}-idle`}>
          <Shout class="title" max={120} box={0.4}>{name}</Shout>
          <div class="worddice" data-idle aria-hidden="true">{t.diceAsk.map((w) => <span key={w}><Shout as="b" max={92} box={0.4}>{w}</Shout></span>)}</div>
        </Bill>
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
    body: (
      <Bill key={s.roll}>
        <Who name={name} />
        <div class="worddice" aria-hidden="true">{[deed.short![lang], spot, whom].map((w, i) => <span key={i} style={{ '--i': i }}><Shout as="b" max={46} box={0.9}>{w!}</Shout></span>)}</div>
        <Say tall={170}>{`${text}.`}</Say>
        <p class="fine">{t.askFirst(whom)}</p>
      </Bill>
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
