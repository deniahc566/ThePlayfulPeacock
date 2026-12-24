import { decks, find } from '../../data/decks';
import type { Prompt } from '../../engine/types';
import { present } from '../../engine/house';
import type { Informant } from '../../engine/informant';
import { Private, type Eyes } from '../Private';
import { briefAt } from '../names';
import { Badge } from '../things';
import { Scene } from '../../posters/Scene';
import { Title } from '../../posters/type';
import { Bill, Btn, Names, PayList, Say, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

/** The word as people say it when they guess it: "library", not "a library". */
const bare = (w: Prompt | undefined, lang: 'en' | 'vi') => (lang === 'en' ? w?.en.replace(/^an? /, '') : w?.vi) ?? '';

export function InformantDeal({ s, ...eyes }: { s: Informant } & Eyes) {
  const { t, lang } = eyes;
  const word = find(decks.words, s.wordId)!;
  return (
    <Private {...eyes} turn={s.turn} actions={<Btn kind="main" onClick={() => eyes.send({ type: 'seen' })}>{t.hidePass}</Btn>}>
      {s.informant === s.turn ? (
        <><Title class="title key">{t.youAre}</Title><Say as="p">{t.youAreBody(t.kinds[word.kind!]!)}</Say></>
      ) : (
        <><p class="line">{t.yourWord}</p><Title class="title" size="result">{bare(word, lang)}</Title><p class="line" lang={lang === 'vi' ? 'en' : 'vi'}>{bare(word, lang === 'vi' ? 'en' : 'vi')}</p><p class="line">{t.oneHasNone}</p></>
      )}
    </Private>
  );
}

export function informantView({ s, ctx, ledger, t, lang, send }: ViewProps<Informant>): View {
  const word = bare(find(decks.words, s.wordId), lang);
  const who = nameOf(ctx.players, s.informant);
  const badge = <Badge name={briefAt(who, ctx.players.map((p) => p.name), 10)} />;
  if (s.phase === 'talk') {
    return {
      say: t.clues,
      body: (
        <Bill key="talk">
          <Who name={nameOf(ctx.players, s.turn)} does={t.starts} />
          <Scene slug="the-informant" lang={lang} />
          <Title class="title">{t.clues}</Title>
          <p class="ask">{t.accuse}</p>
          <Names ask={t.accuse} people={present(ctx.players)} on={s.suspect ? [s.suspect] : []} onTap={(player) => send({ type: 'suspect', player })} />
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.newWord}</Btn>
          <Btn kind="main" disabled={!s.suspect} onClick={() => s.suspect && send({ type: 'accuse', player: s.suspect })}>{t.accuseGo}</Btn>
        </>
      ),
    };
  }
  if (s.phase === 'caught') {
    return {
      say: `${t.caught} ${t.caughtBody(who)}`,
      body: <Bill key="caught">{badge}<Title class="title">{t.caught}</Title><Say as="p">{t.caughtBody(who)}</Say></Bill>,
      actions: (
        <>
          <Btn onClick={() => send({ type: 'guessed', right: true })}>{t.rightGuess}</Btn>
          <Btn onClick={() => send({ type: 'guessed', right: false })}>{t.wrongGuess}</Btn>
        </>
      ),
    };
  }
  const title = s.ending === 'escaped' ? t.wrongMan(nameOf(ctx.players, s.accused), who) : s.ending === 'guessed' ? t.slipped(who) : t.itWas(word);
  return {
    say: `${title} ${t.itWas(word)}`,
    body: (
      <Bill key="over">
        {s.ending === 'escaped' && badge}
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
