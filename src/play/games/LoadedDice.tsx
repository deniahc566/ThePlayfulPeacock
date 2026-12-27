import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Die, Loaded } from '../../engine/loaded';
import { Title } from '../../posters/type';
import { Bill, Btn, Name, PayList, Say, Settle, Who, nameOf } from '../parts';
import type { View, ViewProps } from './view';

const DICE: Die[] = ['deed', 'spot', 'whom'];

export function loadedView({ s, ctx, ledger, t, lang, send }: ViewProps<Loaded>): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'idle') {
    return {
      say: name,
      body: (
        <Bill key={`${s.turn}-idle`}>
          <Title class="title">{name}</Title>
          <div class="worddice" data-idle aria-hidden="true">{t.diceAsk.map((w) => <span key={w}><Title as="b" size="sub">{w}</Title></span>)}</div>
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
  const text = deed[lang].replaceAll('{p}', whom).replaceAll('{s}', spot);
  if (s.phase === 'rolled') {
    const words = [deed.short![lang], spot, whom];
    return {
      say: `${text}.`,
      body: (
        <Bill key={s.roll}>
          <Who name={name} />
          <div class="worddice" role="group" aria-label={t.ldKeep}>
            {words.map((w, i) => {
              const held = s.held.includes(DICE[i]!);
              const face = <Title as="b" size="sub">{w!}</Title>;
              return s.again ? <span key={i} data-held={held ? '' : undefined} style={{ '--i': i }}>{face}</span>
                : <button key={i} type="button" aria-pressed={held} style={{ '--i': i }} onClick={() => send({ type: 'keep', die: DICE[i]! })}>{face}</button>;
            })}
          </div>
          <Say>{`${text}.`}</Say>
          {!s.again && <p class="line">{t.ldKeep}</p>}
        </Bill>
      ),
      actions: s.again ? (
        <><Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn><Btn kind="main" onClick={() => send({ type: 'lock' })}>{t.ldLock}</Btn></>
      ) : (
        <div class="three">
          <Btn kind="main" onClick={() => send({ type: 'lock' })}>{t.ldLock}</Btn>
          <Btn disabled={s.held.length === 3} onClick={() => send({ type: 'reroll' })}>{t.reroll}</Btn>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        </div>
      ),
    };
  }
  const two = t.whoAre(name, whom);
  if (s.phase === 'bet') {
    const rest = present(ctx.players).filter((p) => p.id !== s.turn && p.id !== s.whom);
    return {
      say: `${name}. ${text}. ${t.askFirst(whom)}`,
      body: (
        <Bill key="bet">
          <Who name={name} />
          <Say>{`${text}.`}</Say>
          {rest.length > 0 && <p class="line">{t.ldBet(two)}</p>}
          {rest.length > 0 && (
            <ul class="calls">
              {rest.map((p) => (
                <li key={p.id}>
                  <span class="nm"><Name of={p.name} among={ctx.players} /></span>
                  {([true, false] as const).map((yes) => (
                    <button key={String(yes)} type="button" class="call" aria-pressed={s.calls[p.id] === yes} aria-label={`${p.name}: ${yes ? t.ldYes : t.ldNo}`} onClick={() => send({ type: 'side', player: p.id, yes })}>{yes ? t.ldYes : t.ldNo}</button>
                  ))}
                </li>
              ))}
            </ul>
          )}
          <p class="fine">{t.askFirst(whom)}</p>
        </Bill>
      ),
      actions: <><Btn onClick={() => send({ type: 'refuse' })}>{t.ldRefuse}</Btn><Btn kind="main" onClick={() => send({ type: 'done' })}>{t.bothYes}</Btn></>,
    };
  }
  const line = s.payers.length ? t.ldMiss : t.ldHit;
  return {
    say: `${s.did ? t.ldDid(two) : t.ldDidnt(two)}. ${line}`,
    body: (
      <Bill key="result">
        <Title class="title" size="hero">{s.did ? t.ldDid(two) : t.ldDidnt(two)}</Title>
        <p class="line">{line}</p>
        {s.payers.length > 0 && <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} />}
      </Bill>
    ),
    actions: <Settle due={s.payers.length > 0} t={t} send={send} />,
  };
}
