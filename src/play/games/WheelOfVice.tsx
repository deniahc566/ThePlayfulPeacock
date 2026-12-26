import { useEffect, useRef, useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import { SEGMENTS, type Vice, type Wheel } from '../../engine/wheel';
import type { Paper } from '../../posters/ink';
import { Title } from '../../posters/type';
import { Bill, Btn, PayList, Say, Who, nameOf, reducedMotion } from '../parts';
import { SPIN, WHEEL, curve, passes } from '../motion';
import type { View, ViewProps } from './view';

/** True once the wheel or bottle has come to rest and the prompt may be shown. */
export function useSettled(landed: boolean, angle: number | undefined): boolean {
  const [settled, set] = useState(landed);
  useEffect(() => {
    if (!landed) return set(false);
    if (reducedMotion()) return set(true);
    const id = setTimeout(() => set(true), SPIN + 250);
    return () => clearTimeout(id);
  }, [landed, angle]);
  return landed && settled;
}

const FILL: Record<Vice, [paper: string, ink: string]> = { dare: ['--red', '--bright'], truth: ['--rose', '--night'], toast: ['--amber', '--night'], water: ['--sage', '--night'], free: ['--cream', '--night'] };
const point = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(200 + r * Math.cos(a)).toFixed(2)} ${(200 + r * Math.sin(a)).toFixed(2)}`;
};

/** The wheel off the poster. Whatever stops under the arrow is yours. */
const Dial = ({ s, labels }: { s: Wheel; labels: Record<Vice, string> }) => {
  const half = 360 / SEGMENTS.length / 2;
  const arrow = useRef<HTMLSpanElement>(null);
  const from = useRef(s.angle);
  // Every edge that goes by knocks the arrow aside, at the same moments as it is heard.
  useEffect(() => {
    const start = from.current;
    from.current = s.angle;
    if (s.phase !== 'landed' || start === s.angle || reducedMotion()) return;
    const at = passes(start, s.angle, SEGMENTS.length);
    const frames = at.flatMap((ms, i) => {
      const back = Math.min(ms + 90, (at[i + 1] ?? SPIN) - 1);
      return [{ offset: Math.max(0, ms - 1) / SPIN, transform: 'none' }, { offset: ms / SPIN, transform: 'rotate(-16deg)' }, { offset: back / SPIN, transform: 'none' }];
    });
    const knock = arrow.current?.animate(frames, SPIN);
    return () => knock?.cancel();
  }, [s.angle, s.phase]);
  return (
    <div class="floor">
      <svg viewBox="0 0 400 400" style={{ transform: `rotate(${s.angle}deg)`, transition: `transform ${SPIN}ms ${curve(WHEEL)}` }} data-still={s.phase === 'idle' ? '' : undefined} aria-hidden="true">
        {SEGMENTS.map((v, i) => {
          const mid = i * half * 2;
          return (
            <g key={i}>
              <path d={`M200 200L${point(198, mid - half)}A198 198 0 0 1 ${point(198, mid + half)}Z`} fill={`var(${FILL[v][0]})`} stroke="var(--night)" stroke-width="5" />
              <text x="200" y="54" transform={`rotate(${mid} 200 200)`} text-anchor="middle" fill={`var(${FILL[v][1]})`}>{labels[v]}</text>
            </g>
          );
        })}
        <circle cx="200" cy="200" r="34" fill="var(--night)" />
      </svg>
      <span class="pointer" ref={arrow} />
    </div>
  );
};

/** The sheet that follows is printed on the colour the wheel stopped at. */
const LANDS: Record<Vice, Paper> = { dare: 'red', truth: 'rose', toast: 'amber', water: 'sage', free: 'cream' };

export function wheelView({ s, ctx, ledger, t, lang, send }: ViewProps<Wheel>, settled: boolean): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'landed' && settled) {
    const vice = SEGMENTS[s.segment!]!;
    const deck = { truth: decks.wheel.truths, dare: decks.wheel.dares, toast: decks.wheel.toasts, water: [], free: [] }[vice];
    const text = find(deck, s.promptId)?.[lang].replaceAll('{p}', nameOf(ctx.players, s.whom)) ?? (vice === 'water' ? t.viceWater : t.viceFree);
    return {
      say: `${t.vice[vice]}. ${text}`,
      paper: LANDS[vice],
      body: (
        <Bill key={s.promptId ?? vice}>
          <Who name={name} />
          <Title class="title" size="result">{t.vice[vice]}</Title>
          <Say as="p">{text}</Say>
          {vice === 'toast' && <PayList ids={present(ctx.players).map((p) => p.id)} players={ctx.players} ledger={ledger} t={t} />}
        </Bill>
      ),
      actions: vice === 'free' ? (
        <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.next}</Btn>
      ) : (
        <>
          <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
          <Btn kind="main" onClick={() => send({ type: 'done' })}>{t.did}</Btn>
        </>
      ),
    };
  }
  const spinning = s.phase === 'landed';
  return {
    say: spinning ? '' : name,
    body: (
      <Bill key={s.turn} class="wheel">
        <Title class="title">{name}</Title>
        <Dial s={s} labels={t.vice} />
      </Bill>
    ),
    actions: (
      <>
        <Btn disabled={spinning} onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn disabled={spinning} kind="main" onClick={() => send({ type: 'spin' })}>{t.spin}</Btn>
      </>
    ),
  };
}
