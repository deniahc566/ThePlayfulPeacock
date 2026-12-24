import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Informant } from '../../engine/informant';
import { Private, type Eyes } from '../Private';
import { Title } from '../../posters/type';
import { Bill, Btn, PayList, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

export function InformantDeal({ s, ...eyes }: { s: Informant } & Eyes) {
  const { t, lang } = eyes;
  const word = find(decks.words, s.wordId)!;
  return (
    <Private {...eyes} turn={s.turn} actions={<Btn kind="main" onClick={() => eyes.send({ type: 'seen' })}>{t.hidePass}</Btn>}>
      {s.informant === s.turn ? (
        <><Title class="title key">{t.youAre}</Title><Say as="p">{t.youAreBody(t.kinds[word.kind!]!)}</Say></>
      ) : (
        <><p class="line">{t.yourWord}</p><Title class="title" size="result">{word[lang]}</Title></>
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
        <Bill key="talk">
          <Who name={nameOf(ctx.players, s.turn)} does={t.starts} />
          <Title class="title">{t.clues}</Title>
          <p class="ask">{t.accuse}</p>
          <div class="chips">
            {present(ctx.players).map((p) => <button key={p.id} type="button" onClick={() => send({ type: 'accuse', player: p.id })}>{p.name}</button>)}
          </div>
        </Bill>
      ),
      actions: <Btn onClick={() => send({ type: 'skip' })}>{t.newWord}</Btn>,
    };
  }
  if (s.phase === 'caught') {
    return {
      say: `${t.caught} ${t.caughtBody(who)}`,
      body: <Bill key="caught"><Title class="title">{t.caught}</Title><Say as="p">{t.caughtBody(who)}</Say></Bill>,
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
    body: (
      <Bill key="over">
        <Title class="title">{title}</Title>
        {s.ending !== 'caught' && <p class="line">{t.itWas(word)}</p>}
        {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
      </Bill>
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
