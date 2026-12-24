import { decks } from '../../data/decks';
import { callers, type Split } from '../../engine/split';
import { Title } from '../../posters/type';
import { Camps } from '../things';
import { Bill, Btn, Name, PayList, Who, nameOf } from '../parts';
import { Die } from './ShipCrew';
import type { View, ViewProps } from './view';

/** Two-way picks: a question with two sides, or big and small on three dice. */
export function splitView({ s, ctx, ledger, t, lang, send }: ViewProps<Split>): View {
  const dice = s.id === 'big-or-small';
  const q = decks.rather.find((p) => p.id === s.promptId);
  // Vietnamese says "tài xỉu", big before small, so that is the order on the buttons.
  const sides = dice && lang === 'vi' ? (['b', 'a'] as const) : (['a', 'b'] as const);
  const range = { a: `${t.small}: ${t.smallRange}.`, b: `${t.big}: ${t.bigRange}.` };
  const label = dice ? { a: t.small, b: t.big } : { a: t.a, b: t.b };

  if (s.phase === 'call') {
    return {
      say: dice ? t.smallBig : `${t.a}: ${q?.[lang]}. ${t.b}: ${q?.or?.[lang]}`,
      body: (
        <Bill key={s.promptId ?? s.turn}>
          <Who name={nameOf(ctx.players, s.turn)} does={dice ? t.shakes : t.rather} />
          {dice ? (
            <>
              <Title class="title" size="hero">{t.smallBig}</Title>
              <p class="help">{sides.map((x) => range[x]).join(' ')} {t.callHelp}</p>
            </>
          ) : (
            <h1 class="sides"><span><b>A</b>{q?.[lang]}</span><span><b>B</b>{q?.or?.[lang]}</span></h1>
          )}
          {!dice && <p class="help">{t.splitHelp}</p>}
          <ul class="calls">
            {callers(s, ctx).map((p) => (
              <li key={p.id}>
                <span class="nm"><Name of={p.name} among={ctx.players} /></span>
                {sides.map((side) => (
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
  const said = Object.values(s.calls);
  const title = dice ? (s.outcome === 'triple' ? t.total(sum) : `${s.outcome === 'a' ? t.small : t.big}, ${t.total(sum)}`) : s.outcome === 'a' ? t.fewA : s.outcome === 'b' ? t.fewB : !said.length ? t.bcNone : new Set(said).size === 1 ? t.oneSide : t.even;
  const triple = s.outcome === 'triple';
  const line = triple ? t.triple : dice ? (!said.length ? t.rbNone : s.payers.length ? t.rbMiss : t.rbHit) : '';
  return {
    say: `${title}. ${line}`,
    body: (
      <Bill key="result">
        {dice ? (
          <div class="throw">
            <Title class="title" size="result">{triple ? t.total(sum) : s.outcome === 'a' ? t.small : t.big}</Title>
            <div class="rolled">{s.dice!.map((v, i) => <Die key={i} v={v} tumble i={i} />)}{!triple && <b class="big">{t.total(sum)}</b>}</div>
          </div>
        ) : (
          <>
            {said.length > 0 && <Camps sides={sides.map((side) => ({ side, letter: t[side], n: said.filter((x) => x === side).length }))} few={s.outcome === 'a' || s.outcome === 'b' ? s.outcome : undefined} />}
            <Title class="title">{title}</Title>
          </>
        )}
        {line && <p class="line">{line}</p>}
        {s.payers.length > 0 ? <PayList ids={s.payers} players={ctx.players} ledger={ledger} t={t} /> : <p class="fine">{dice && said.length > 0 ? t.nobody : ''}</p>}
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
