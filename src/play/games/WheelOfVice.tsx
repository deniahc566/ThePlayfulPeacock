import { useEffect, useState } from 'preact/hooks';
import { decks, find } from '../../data/decks';
import { SEGMENTS, type Vice, type Wheel } from '../../engine/wheel';
import { Btn, Card, nameOf, reducedMotion } from '../parts';
import type { View, ViewProps } from './view';

export const SPIN_MS = 3200;

/** True once the wheel or bottle has come to rest and the prompt may be shown. */
export function useSettled(landed: boolean, angle: number | undefined): boolean {
  const [settled, set] = useState(landed);
  useEffect(() => {
    if (!landed) return set(false);
    if (reducedMotion()) return set(true);
    const id = setTimeout(() => set(true), SPIN_MS + 250);
    return () => clearTimeout(id);
  }, [landed, angle]);
  return landed && settled;
}

const FILL: Record<Vice, string> = { dare: '#7a1f2d', truth: '#3d2947', toast: '#6b4226', water: '#1d5547', free: '#c6c9c4' };
const point = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(200 + r * Math.cos(a)).toFixed(2)} ${(200 + r * Math.sin(a)).toFixed(2)}`;
};

/** A round dance floor. Whatever stops under the lamp is yours. */
const Floor = ({ s, labels }: { s: Wheel; labels: Record<Vice, string> }) => {
  const half = 360 / SEGMENTS.length / 2;
  return (
    <div class="floor">
      <svg viewBox="0 0 400 400" style={{ transform: `rotate(${s.angle}deg)`, transitionDuration: `${SPIN_MS}ms` }} data-still={s.phase === 'idle' ? '' : undefined} aria-hidden="true">
        <circle cx="200" cy="200" r="198" fill="#c6c9c4" />
        <circle cx="200" cy="200" r="190" fill="#120f14" />
        {SEGMENTS.map((v, i) => {
          const mid = i * half * 2;
          return (
            <g key={i}>
              <path d={`M200 200L${point(186, mid - half)}A186 186 0 0 1 ${point(186, mid + half)}Z`} fill={FILL[v]} stroke="#120f14" stroke-width="3" />
              <text x="200" y="66" transform={`rotate(${mid} 200 200)`} text-anchor="middle" fill={v === 'free' ? '#1a1220' : '#efe6d2'}>{labels[v]}</text>
            </g>
          );
        })}
        <g fill="none" stroke="#c6c9c4">
          <circle cx="200" cy="200" r="96" stroke-width="1.500" opacity=".55" />
          <circle cx="200" cy="200" r="88" stroke-width="1.500" opacity=".55" />
          <circle cx="200" cy="200" r="80" stroke-width="1.500" opacity=".55" />
        </g>
        <circle cx="200" cy="200" r="46" fill="#c6c9c4" />
        <circle cx="200" cy="200" r="38" fill="#1a1220" />
        <path d="M200 168l7 25 25 7-25 7-7 25-7-25-25-7 25-7z" fill="#c6c9c4" />
      </svg>
      <span class="pointer" />
    </div>
  );
};

export function wheelView({ s, ctx, t, lang, send }: ViewProps<Wheel>, settled: boolean): View {
  const name = nameOf(ctx.players, s.turn);
  if (s.phase === 'landed' && settled) {
    const vice = SEGMENTS[s.segment!]!;
    const deck = { truth: decks.wheel.truths, dare: decks.wheel.dares, toast: decks.wheel.toasts, water: [], free: [] }[vice];
    const text = find(deck, s.promptId)?.[lang] ?? (vice === 'water' ? t.viceWater : t.viceFree);
    return {
      say: `${t.vice[vice]}. ${text}`,
      body: (
        <Card class="dealt">
          <p class="who"><b>{name}</b></p>
          <h1 class="title">{t.vice[vice]}</h1>
          <p class="prompt big">{text}</p>
          {vice === 'toast' && <p class="fine">{t.payNote}</p>}
        </Card>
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
      <div class="wheel">
        <h1 class="title on-dark">{name}</h1>
        <Floor s={s} labels={t.vice} />
      </div>
    ),
    actions: (
      <>
        <Btn disabled={spinning} onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn disabled={spinning} kind="main" onClick={() => send({ type: 'spin' })}>{t.spin}</Btn>
      </>
    ),
  };
}
