import { ANSWERS, MISSES, QUESTIONS, TOWER, type Bus, type Guess } from '../../engine/bus';
import { SUITS } from '../../engine/decks';
import { present } from '../../engine/house';
import type { Card, Suit } from '../../engine/types';
import type { UI } from '../../i18n/ui';
import { Title } from '../../posters/type';
import { Bill, Btn, CardFace, Name, NamePicker, PayList, RANK, Settle, SuitMark, Who, nameOf } from '../parts';
import { Tower } from './Pyramid';
import type { View, ViewProps } from './view';

const Hand = ({ cards, empty = 0 }: { cards: Card[]; empty?: number }) => (
  <div class="hand four">
    {cards.map((c) => <CardFace key={`${c.rank}${c.suit}`} card={c} />)}
    {Array.from({ length: empty }, (_, i) => <i key={i} class="blank" />)}
  </div>
);

/** Four suits need room, so they sit on the sheet. The other questions have two answers and use the buttons. */
const Suits = ({ t, pick }: { t: UI; pick: (g: Guess) => void }) => (
  <div class="board" data-suits>
    {SUITS.map((x: Suit) => <button key={x} type="button" data-suit={x} onClick={() => pick(x)}><SuitMark suit={x} /><span>{t.suits[x]}</span></button>)}
  </div>
);

/** What the cards before this one were, lowest first. An ace is high here. */
const named = (cards: Card[]) => [...cards].sort((a, b) => (a.rank === 1 ? 14 : a.rank) - (b.rank === 1 ? 14 : b.rank)).map((c) => RANK[c.rank]!);
const helpFor = (t: UI, q: number, cards: Card[]) => {
  if (q !== 2) return t.busHelp[q];
  const [a, b] = named(cards);
  return a === b ? t.busSame : t.busBetween(a!, b!);
};
/** Higher, lower and in between only make sense next to the cards they were measured against. */
const Was = ({ t, q, cards }: { t: UI; q: number; cards: Card[] }) => (q === 1 || q === 2 ? <p class="line">{t.busWas(named(cards.slice(0, q)))}</p> : null);

export function busView({ s, ctx, ledger, t, send, onExit, onRestart }: ViewProps<Bus>): View {
  const name = nameOf(ctx.players, s.turn);
  const others = present(ctx.players).filter((p) => p.id !== s.turn);
  const pick = (g: Guess) => send({ type: 'answer-card', pick: g });
  const answers = s.q < 3 && ANSWERS[s.q]!.map((g) => <Btn key={g} onClick={() => pick(g)}>{t.busPick[g as keyof UI['busPick']]}</Btn>);
  const give = <NamePicker ask={t.giveAsk} people={others} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />;

  switch (s.phase) {
    case 'guess':
      return {
        say: `${name}. ${t.busAsk[s.q]}`,
        body: (
          <Bill key={`${s.q}-${s.turn}`}>
            <Who name={name} does={t.busCard(s.q + 1)} />
            <Title class="title">{t.busAsk[s.q]!}</Title>
            <Hand cards={s.hands[s.turn]!} empty={QUESTIONS - s.hands[s.turn]!.length} />
            {s.q < 3 ? <p class="line">{helpFor(t, s.q, s.hands[s.turn]!)}</p> : <Suits t={t} pick={pick} />}
          </Bill>
        ),
        actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>{answers}</>,
      };
    case 'shown': {
      const title = s.right ? t.busRight : t.busWrong;
      return {
        say: `${title} ${RANK[s.card!.rank]} ${t.suits[s.card!.suit]}`,
        body: (
          <Bill key={`shown-${s.q}-${s.turn}`}>
            <Who name={name} does={s.right ? t.give : undefined} />
            <div class={s.right ? 'turned low' : 'turned'}><CardFace card={s.card!} /><div><Title class="title">{title}</Title><Was t={t} q={s.q} cards={s.hands[s.turn]!} /></div></div>
            {s.right ? give : s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
          </Bill>
        ),
        actions: <Settle due t={t} send={send} />,
      };
    }
    case 'tower':
      return {
        say: s.at < 0 ? t.busTower : `${RANK[s.tower[s.at]!.rank]}`,
        body: (
          <Bill key={`tower-${s.at}`}>
            <Title class="title">{s.at < 0 ? t.busTower : (s.laid ? t.busDone : t.busTurned)(RANK[s.tower[s.at]!.rank]!)}</Title>
            <Tower s={s} />
            <p class="line">{t.busTowerBody}</p>
            <ul class="held-list">{present(ctx.players).filter((p) => p.id in s.hands).map((p) => <li key={p.id}><b><Name of={p.name} among={ctx.players} max={12} /></b> {t.busHeld(s.hands[p.id]!.length)}</li>)}</ul>
          </Bill>
        ),
        actions: <Btn kind="main" onClick={() => send({ type: 'next-card' })}>{s.at + 1 < TOWER ? t.nextCard : t.busWho}</Btn>,
      };
    case 'lay':
      return {
        say: t.busLay(name, RANK[s.tower[s.at]!.rank]!),
        body: <Bill key={`lay-${s.at}-${s.givers.length}`}><div class="turned low"><CardFace card={s.tower[s.at]!} /><Title class="title">{t.busLay(name, RANK[s.tower[s.at]!.rank]!)}</Title></div>{give}</Bill>,
        actions: <Settle due t={t} send={send} />,
      };
    case 'stop':
      return {
        say: t.busRider(name),
        body: (
          <Bill key="stop">
            <Title class="title">{t.busRider(name)}</Title>
            <p class="line">{s.tie ? t.busTie : t.busMost(s.hands[s.turn]!.length)}</p>
            {s.tie && <ul class="held-list">{Object.entries(s.tie).map(([id, c]) => <li key={id}><b><Name of={nameOf(ctx.players, id)} among={ctx.players} max={12} /></b> {RANK[c.rank]} <SuitMark suit={c.suit} /></li>)}</ul>}
            <p class="line">{t.busRules}</p>
          </Bill>
        ),
        actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'board' })}>{t.busBoard}</Btn></>,
      };
    case 'ride':
      return {
        say: t.busAsk[s.q]!,
        body: (
          <Bill key={`ride-${s.q}-${s.misses}`}>
            <Who name={name} does={t.busMisses(s.misses, MISSES)} />
            <Title class="title">{t.busAsk[s.q]!}</Title>
            <Hand cards={s.run} empty={QUESTIONS - s.run.length} />
            {s.q < 3 ? <p class="line">{helpFor(t, s.q, s.run)}</p> : <Suits t={t} pick={pick} />}
          </Bill>
        ),
        actions: <><Btn onClick={() => send({ type: 'skip' })}>{t.busOff}</Btn>{answers}</>,
      };
    case 'rode': {
      const title = s.right ? t.busRight : t.busWrong;
      return {
        say: title,
        body: (
          <Bill key={`rode-${s.q}-${s.misses}`}>
            <Who name={name} does={t.busMisses(s.misses, MISSES)} />
            <div class="turned"><CardFace card={s.card!} /><div><Title class="title">{title}</Title><Was t={t} q={s.q} cards={s.run} /></div></div>
            {!s.right && <p class="line">{s.misses >= MISSES ? t.busOver : t.busBack}</p>}
            {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
          </Bill>
        ),
        actions: <Settle due={s.payers.length > 0} t={t} send={send} next={t.onward} />,
      };
    }
    case 'end': {
      const made = s.right && s.run.length === QUESTIONS;
      const title = made ? t.busMade(name) : t.busEnd;
      return {
        say: title,
        body: <Bill key="end"><Title class="title">{title}</Title>{made && <Hand cards={s.run} />}<p class="line">{made ? t.busMadeBody : t.busEndBody}</p></Bill>,
        actions: <><Btn onClick={onExit}>{t.otherGame}</Btn><Btn kind="main" onClick={onRestart}>{t.playAgain}</Btn></>,
      };
    }
  }
}
