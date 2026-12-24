import { decks, find } from '../../data/decks';
import { payersOf, type Dealer } from '../../engine/dealer';
import { present } from '../../engine/house';
import { Btn, Card, NamePicker, PayList, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const D = decks.dealer;
const SIDE = { 6: D.categories, 9: D.rhymes, 11: D.likely, 13: D.kings } as Record<number, typeof D.kings>;

const DeckBack = () => (
  <svg class="deck" viewBox="0 0 120 168" width="120" height="168" aria-hidden="true">
    <rect x="9" y="9" width="108" height="156" rx="8" fill="#120f14" opacity=".35" />
    <rect x="5" y="5" width="108" height="156" rx="8" fill="#efe6d2" stroke="#1a1220" stroke-opacity=".4" />
    <rect x="1" y="1" width="108" height="156" rx="8" fill="#efe6d2" stroke="#1a1220" stroke-opacity=".5" />
    <rect x="7" y="7" width="96" height="144" rx="4" fill="#2a1d30" />
    <g fill="none" stroke="#c6c9c4" stroke-width="1.500">
      {[14, 24, 34, 44].map((r) => <path key={r} d={`M${55 - r} 79a${r} ${r} 0 0 1 ${r * 2} 0M${55 - r} 79a${r} ${r} 0 0 0 ${r * 2} 0`} />)}
      <path d="M11 79h88M55 35v88M24 48l62 62M86 48 24 110" opacity=".55" />
      <path d="M15 21h80M15 26h80M15 31h80M15 127h80M15 132h80M15 137h80" />
    </g>
    <circle cx="55" cy="79" r="7" fill="#f2b45c" />
  </svg>
);

export function houseDealerView({ s, ctx, ledger, t, lang, send, onExit, onRestart }: ViewProps<Dealer>): View {
  if (s.phase === 'end') {
    return {
      say: t.dealerEnd,
      body: (
        <Card>
          <h1 class="title">{t.dealerEnd}</h1>
          <p class="line">{t.dealerEndBody}</p>
        </Card>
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
      {s.asker && <div><dt>{t.askerNow}</dt><dd>{nameOf(ctx.players, s.asker)}</dd></div>}
      {s.pair && <div><dt>{t.pairNow}</dt><dd>{s.pair.map((id) => nameOf(ctx.players, id)).join(' + ')}</dd></div>}
    </dl>
  );

  if (s.phase === 'back') {
    const line = find(D.lines, s.lineId)?.[lang] ?? '';
    return {
      say: `${name}. ${line}`,
      body: (
        <Card>
          <h1 class="title">{name}</h1>
          <p class="line">{line}</p>
          <DeckBack />
          <p class="fine center">{s.deck.length} {t.drawn}</p>
          {standing}
        </Card>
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
  const chips = [2, 4, 6, 7, 9, 11, 12, 13].includes(rank) && !last;
  const people = present(ctx.players);

  return {
    say: `${name}. ${title}. ${rank === 11 ? prompt : ''} ${body}`,
    body: (
      <Card face={s.card} class="dealt">
        <h1 class="title">{title}</h1>
        <p class="who drawn-by"><b>{name}</b></p>
        {rank === 11 && <p class="prompt">{prompt}</p>}
        {rank === 6 || rank === 9 ? (
          <><p class="line">{t.dBody[rank]}</p><p class="prompt">{prompt}</p></>
        ) : (
          <p class={rank === 11 ? 'line' : 'prompt'}>{body}</p>
        )}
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
          <div class="chips" role="group" aria-label={title}>
            {people.filter((p) => p.id !== s.turn).map((p) => (
              <button key={p.id} type="button" aria-pressed={!!s.pair?.includes(p.id) && s.pair.includes(s.turn)} onClick={() => send({ type: 'partner', player: p.id })}>
                {p.name}
              </button>
            ))}
          </div>
        )}
        {chips && <NamePicker ask={t.whoPays} people={people} on={paying} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />}
        {rank === 3 && <PayList ids={paying} players={ctx.players} ledger={ledger} t={t} />}
        {(rank === 1 || last) && <p class="fine">{t.payNote}</p>}
      </Card>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ),
  };
}
