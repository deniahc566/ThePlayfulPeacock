import { decks, find } from '../../data/decks';
import { payersOf, type Dealer } from '../../engine/dealer';
import { present } from '../../engine/house';
import { Title } from '../../posters/type';
import { Bill, Btn, CardFace, NamePicker, Names, PayList, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const D = decks.dealer;
const SIDE = { 6: D.categories, 9: D.rhymes, 11: D.likely, 13: D.kings } as Record<number, typeof D.kings>;

/** The deck as it is on the poster: every card still to come, the Kings in amber. */
const Deck = ({ left }: { left: number }) => (
  <svg class="deck" viewBox="0 0 804 540" aria-hidden="true">
    {Array.from({ length: 52 }, (_, i) => <rect key={i} x={(i % 13) * 62} y={Math.floor(i / 13) * 138} width="54" height="126" fill={i >= left ? 'none' : 'var(--sage)'} stroke="var(--sage)" stroke-width="4" stroke-opacity={i >= left ? 0.35 : 1} />)}
  </svg>
);

export function houseDealerView({ s, ctx, ledger, t, lang, send, onExit, onRestart }: ViewProps<Dealer>): View {
  if (s.phase === 'end') {
    return {
      say: t.dealerEnd,
      body: (
        <Bill key="end">
          <Title class="title">{t.dealerEnd}</Title>
          <p class="line">{t.dealerEndBody}</p>
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={onExit}>{t.otherGame}</Btn>
          <Btn kind="main" onClick={onRestart}>{t.again}</Btn>
        </>
      ),
    };
  }

  const name = nameOf(ctx.players, s.turn);
  const standing = (s.rule || s.asker || s.pair) && (
    <dl class="standing">
      {s.rule && <div><dt>{t.ruleNow}</dt><dd>{find(D.rules, s.rule.id)?.[lang]}</dd></div>}
      {s.asker && <div><dt>{t.askerNow}</dt><dd>{t.dontAnswer(nameOf(ctx.players, s.asker))}</dd></div>}
      {s.pair && <div><dt>{t.pairNow}</dt><dd>{s.pair.map((id) => nameOf(ctx.players, id)).join(' + ')}</dd></div>}
    </dl>
  );

  if (s.phase === 'foul') {
    return {
      say: t.foulAsk,
      body: (
        <Bill key="foul">
          <Title class="title">{t.foulAsk}</Title>
          {standing}
          <NamePicker ask={t.whoPays} people={present(ctx.players)} on={payersOf(s, ctx)} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
        </>
      ),
    };
  }

  if (s.phase === 'back') {
    const line = find(D.lines, s.lineId)?.[lang] ?? '';
    return {
      say: `${name}. ${line}`,
      body: (
        <Bill key={`${s.turn}-back`}>
          <Title class="title">{name}</Title>
          <p class="line">{line}</p>
          <Deck left={s.deck.length} />
          <p class="big">{s.deck.length} {t.drawn}</p>
          {s.kings > 0 && <p class="line">{t.kingsLeft(s.kings)}</p>}
          {standing}
          {(s.rule || s.asker) && <button type="button" class="text" onClick={() => send({ type: 'foul' })}>{t.foul}</button>}
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'draw' })}>{t.draw}</Btn>
        </>
      ),
    };
  }

  const rank = s.card!.rank;
  const last = rank === 13 && s.kings === 4;
  const key = last ? 14 : rank;
  const prompt = find(SIDE[rank] ?? [], s.promptId)?.[lang];
  const title = t.dTitle[key]!;
  const body = [t.dBody[key], rank === 11 ? '' : prompt].filter(Boolean).join(' ');
  const paying = payersOf(s, ctx);
  const chips = [2, 4, 6, 7, 9, 11, 13].includes(rank) && !last;
  const people = present(ctx.players);

  return {
    say: `${name}. ${title}. ${rank === 11 ? prompt : ''} ${body}`,
    body: (
      <Bill key={`${s.turn}-${s.deck.length}`}>
        <div class="turned"><CardFace card={s.card!} /><div><Who name={name} /><Title class="title">{title}</Title></div></div>
        {rank === 11 && <Say as="p">{prompt ?? ''}</Say>}
        {rank === 6 || rank === 9 ? (
          <><p class="line">{t.dBody[rank]}</p><Say as="p">{prompt ?? ''}</Say></>
        ) : rank === 11 ? <p class="line">{body}</p> : body && <Say as="p">{body}</Say>}
        {rank === 5 && (
          <div class="pick" role="group" aria-label={title}>
            {s.offers.map((id) => (
              <button key={id} type="button" aria-pressed={s.rule?.id === id} onClick={() => send({ type: 'rule', ruleId: id })}>
                {find(D.rules, id)?.[lang]}
              </button>
            ))}
          </div>
        )}
        {rank === 8 && (
          <Names ask={title} people={people.filter((p) => p.id !== s.turn)} on={s.pair?.includes(s.turn) ? s.pair : []} onTap={(player) => send({ type: 'partner', player })} />
        )}
        {chips && <NamePicker ask={t.whoPays} people={people} on={paying} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />}
        {rank === 3 && <PayList ids={paying} players={ctx.players} ledger={ledger} t={t} />}
        {rank === 12 && <p class="line">{t.askerLater}</p>}
        {(rank === 1 || last) && <p class="fine">{t.payNote}</p>}
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" disabled={rank === 5 && !(s.rule && s.offers.includes(s.rule.id))} onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ),
  };
}
