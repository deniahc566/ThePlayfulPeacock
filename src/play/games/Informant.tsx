import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Informant } from '../../engine/informant';
import { Private, type Eyes } from '../Private';
import { Btn, Card, PayList, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function InformantDeal({ s, ...eyes }: { s: Informant } & Eyes) {
  const { t, lang } = eyes;
  const word = find(decks.words, s.wordId)!;
  return (
    <Private {...eyes} turn={s.turn} actions={<Btn kind="main" onClick={() => eyes.send({ type: 'seen' })}>{t.hidePass}</Btn>}>
      {s.informant === s.turn ? (
        <><h1 class="title">{t.youAre}</h1><p class="prompt">{t.youAreBody(t.kinds[word.kind!]!)}</p></>
      ) : (
        <><p class="line">{t.yourWord}</p><h1 class="title">{word[lang]}</h1></>
      )}
    </Private>
  );
}

export function informantView({ s, ctx, ledger, t, lang, send }: ViewProps<Informant>): View {
  const word = find(decks.words, s.wordId)?.[lang] ?? '';
  const who = nameOf(ctx.players, s.informant);
  if (s.phase === 'talk') {
    return {
      say: t.clues,
      body: (
        <Card class="dealt">
          <p class="who"><b>{nameOf(ctx.players, s.turn)}</b> <span>{t.starts}</span></p>
          <h1 class="prompt">{t.clues}</h1>
          <p class="ask">{t.accuse}</p>
          <div class="chips">
            {present(ctx.players).map((p) => <button key={p.id} type="button" onClick={() => send({ type: 'accuse', player: p.id })}>{p.name}</button>)}
          </div>
        </Card>
      ),
      actions: <Btn onClick={() => send({ type: 'skip' })}>{t.newWord}</Btn>,
    };
  }
  if (s.phase === 'caught') {
    return {
      say: `${t.caught} ${t.caughtBody(who)}`,
      lit: s.informant,
      body: <Card class="dealt"><h1 class="title">{t.caught}</h1><p class="prompt">{t.caughtBody(who)}</p></Card>,
      actions: (
        <>
          <Btn onClick={() => send({ type: 'guessed', right: true })}>{t.rightGuess}</Btn>
          <Btn onClick={() => send({ type: 'guessed', right: false })}>{t.wrongGuess}</Btn>
        </>
      ),
    };
  }
  const title = s.ending === 'escaped' ? t.wrongMan(nameOf(ctx.players, s.accused), who) : s.ending === 'guessed' ? t.slipped : t.itWas(word);
  return {
    say: `${title} ${t.itWas(word)}`,
    lit: s.informant,
    body: (
      <Card class="dealt">
        <h1 class="title">{title}</h1>
        {s.ending !== 'caught' && <p class="line">{t.itWas(word)}</p>}
        {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
      </Card>
    ),
    actions: s.payers.length ? (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ) : (
      <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.nextRound}</Btn>
    ),
  };
}
