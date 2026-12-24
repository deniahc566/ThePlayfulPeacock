import { decks } from '../../data/decks';
import { callers, type Split } from '../../engine/split';
import { Shout } from '../../posters/type';
import { Bill, Btn, PayList, Who, nameOf } from '../parts';
import { Die } from './ShipCrew';
import type { View, ViewProps } from './view';

/** Two-way picks: a question with two sides, or big and small on three dice. */
export function splitView({ s, ctx, ledger, t, lang, send }: ViewProps<Split>): View {
  const dice = s.id === 'big-or-small';
  const q = decks.rather.find((p) => p.id === s.promptId);
  const label = dice ? { a: t.small, b: t.big } : { a: t.a, b: t.b };

  if (s.phase === 'call') {
    return {
      say: dice ? t.smallBig : `${t.a}: ${q?.[lang]}. ${t.b}: ${q?.or?.[lang]}`,
      body: (
        <Bill key={s.promptId ?? s.turn}>
          <Who name={nameOf(ctx.players, s.turn)} does={dice ? t.shakes : t.reads} />
          {dice ? (
            <>
              <Shout class="title" max={112} box={0.5}>{t.smallBig}</Shout>
              <p class="help">{t.small}: {t.smallRange}. {t.big}: {t.bigRange}.</p>
            </>
          ) : (
            <h1 class="sides"><span><b>A</b>{q?.[lang]}</span><span><b>B</b>{q?.or?.[lang]}</span></h1>
          )}
          <ul class="calls">
            {callers(s, ctx).map((p) => (
              <li key={p.id}>
                <span class="nm">{p.name}</span>
                {(['a', 'b'] as const).map((side) => (
                  <button key={side} type="button" class="call" data-side={side} aria-pressed={s.calls[p.id] === side} aria-label={`${p.name}: ${label[side]}`} onClick={() => send({ type: 'call', player: p.id, side })}>
                    {label[side]}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </Bill>
      ),
      actions: (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: dice ? 'roll' : 'reveal' })}>{dice ? t.shake : t.reveal}</Btn>
        </>
      ),
    };
  }

  const sum = s.dice?.reduce((a, b) => a + b, 0) ?? 0;
  const title = dice ? (s.outcome === 'triple' ? t.total(sum) : `${s.outcome === 'a' ? t.small : t.big}, ${t.total(sum)}`) : s.outcome === 'a' ? t.fewA : s.outcome === 'b' ? t.fewB : t.even;
  const triple = s.outcome === 'triple';
  const line = triple ? t.triple : dice ? (Object.keys(s.calls).length === 0 ? t.rbNone : s.payers.length ? t.rbMiss : t.rbHit) : '';
  return {
    say: `${title}. ${line}`,
    body: (
      <Bill key="result">
        {dice ? (
          <>
            <Shout class="title" max={330} box={0.8}>{triple ? t.total(sum) : s.outcome === 'a' ? t.small : t.big}</Shout>
            <div class="rolled">{s.dice!.map((v, i) => <Die key={i} v={v} tumble i={i} />)}{!triple && <b class="big">{t.total(sum)}</b>}</div>
          </>
        ) : (
          <>
            {(s.outcome === 'a' || s.outcome === 'b') && <p class="side-big" aria-hidden="true">{s.outcome === 'a' ? t.a : t.b}</p>}
            <Shout class="title" max={72}>{title}</Shout>
          </>
        )}
        {line && <p class="line">{line}</p>}
        {s.payers.length > 0 && !triple ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : <p class="fine">{triple ? t.payNote : dice ? t.nobody : ''}</p>}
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
