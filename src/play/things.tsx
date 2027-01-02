import { blanks, holder, type Loto } from '../engine/loto';
import type { Player } from '../engine/types';
import { INK as C } from '../posters/ink';
import { Peg } from '../posters/pieces';
import { Word } from '../posters/type';
import { FINGERS, barAt } from './motion';
import { briefAt } from './names';

/*
 * Things that lie on the sheet and move. Each is drawn at rest, so with less motion nothing is missing.
 * What makes them move, and when, is under "What moves" in play.css.
 */

/** Read Me: the answer lies face down until the table has guessed. */
export const Slip = ({ side, letter, children }: { side: 'a' | 'b'; letter: string; children: string }) => (
  <h1 class="slip thing" data-side={side}><b>{letter}</b> <span>{children}</span><i aria-hidden="true">?</i></h1>
);

/** Straight Face: the mouth from the poster. It holds until somebody is caught laughing. */
export const Mouth = ({ laughs }: { laughs: boolean }) => (
  <svg class="mouth thing" viewBox="0 0 440 72" data-laughs={laughs ? '' : undefined} aria-hidden="true"><path d="M0 10Q220 110 440 10" /></svg>
);

/** A word made to fit a space, the way the posters do it. */
const fit = (t: string, w: number, max: number) => Math.min(max, w / Math.max(1, [...t].length * 0.5));

/** Secret Mission: the hook comes up with whoever fell for it, or with whoever was found out. */
export const Hooked = ({ who }: { who: string }) => {
  const size = fit(who, 440, 190);
  return (
    <svg class="hooked thing tall" viewBox="60 0 800 780" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      <g class="cord">
        <path d="M560-900V560A190 190 0 0 1 180 560V500" fill="none" stroke={C.night} stroke-width="54" /><path d="M96 560L180 372L252 536Z" fill={C.night} />
        <circle cx="560" cy="66" r="52" fill="none" stroke={C.night} stroke-width="26" />
        <g class="tag"><g transform="rotate(-8 590 440)"><rect x="330" y="300" width="520" height="250" fill={C.red} /><Word x={590} y={425 + size * 0.36} s={size} a="middle" fill={C.bright}>{who}</Word></g></g>
      </g>
    </svg>
  );
};

/** On a Scale: the bars of the poster, up to the real number. The arrow stands over the guess. */
export const Bars = ({ of, n, guess }: { of: number; n: number; guess: number }) => {
  const x = (i: number) => i * 81;
  const top = (i: number) => 570 - i * 62;
  return (
    <div class="gauge thing tall">
      <svg class="bars" viewBox="0 -70 802 712" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
        {/* All ten are there from the start, or the empty ones would give the number away. */}
        {Array.from({ length: of }, (_, i) => <rect key={i} x={x(i) + 3} y={top(i) + 3} width="66" height={64 + i * 62} fill="none" stroke={C.night} stroke-width="6" />)}
        {Array.from({ length: n }, (_, i) => <rect key={i} class="bar" style={{ '--at': `${barAt(i, n)}ms` }} x={x(i)} y={top(i)} width="72" height={70 + i * 62} fill={i === n - 1 ? C.red : C.night} />)}
        <path class="mark" d={`M${x(guess - 1) - 2} ${top(guess - 1) - 66}h76l-38 52Z`} fill={C.night} />
      </svg>
      <h1 class="side-big">{n}</h1>
    </div>
  );
};

/** Two Letters: two cards on the table. Face down they both say the same. */
export const Pair = ({ up }: { up?: [string, string] }) => {
  const cards = (up ?? ['?', '?']).map((x, i) => <>{i ? ' ' : ''}<span><b>{x}</b>{up && <i aria-hidden="true">?</i>}</span></>);
  return up ? <h1 class="side-big pair thing">{cards}</h1> : <p class="side-big pair" aria-hidden="true">{cards}</p>;
};

/** Finger of Fate: one finger points to the next, up to the number that came out. */
export const Trail = ({ n }: { n: number }) => {
  const at = Array.from({ length: FINGERS.count + 1 }, (_, i): [number, number] => [54 + i * 128, i % 2 ? 54 : 186]);
  return (
    <div class="trail thing">
      <svg viewBox="0 0 552 240" aria-hidden="true">
        {at.slice(0, FINGERS.count).map(([x, y], i) => {
          const [tx, ty] = at[i + 1]!;
          const last = i === FINGERS.count - 1;
          const d = Math.hypot(tx - x, ty - y) - (last ? 70 : 60);
          return (
            <g key={i} class="finger" style={{ '--i': i }}>
              <circle cx={x} cy={y} r="42" fill={C.rose} /><Word x={x} y={y + 22} s={62} a="middle" fill={C.plum}>{i + 1}</Word>
              <g transform={`translate(${x} ${y}) rotate(${(Math.atan2(ty - y, tx - x) * 180) / Math.PI})`} fill={C.rose}><g class="reach">{last ? <path d={`M52-7h18v14h-18ZM80-7h18v14h-18Z`} /> : <rect x="50" y="-7" width={d - 74} height="14" />}<path d={`M${d - 30}-22L${d} 0L${d - 30} 22Z`} /></g></g>
            </g>
          );
        })}
      </svg>
      <h1 class="side-big">{n}</h1>
    </div>
  );
};

/** Secret Ballot: an envelope for everybody who has voted, an empty place for everybody who hasn't, and at the count the phone's own two. */
export const Envelopes = ({ of: all, in: done, yes }: { of: number; in: number; yes?: number }) => {
  const cols = Math.ceil(all / (all > 12 ? 3 : all > 4 ? 2 : 1));
  const rows = Math.ceil(all / cols);
  // The last one to vote has just dropped theirs. At the count the box is tipped out: everything comes down together, so nobody can pick out the phone's two, and then the yes votes light up.
  const count = yes !== undefined;
  return (
    <svg class="envelopes thing tall" viewBox={`0 0 ${cols * 206 - 20} ${rows * 184 - 20}`} preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      {Array.from({ length: all }, (_, i) => (
        <g key={i} transform={`translate(${(i % cols) * 206} ${Math.floor(i / cols) * 184})`}>
          {i < done
            ? <g class={count || i === done - 1 ? 'falls' : undefined} style={{ '--i': count ? i % 3 : 0 }}><rect width="186" height="164" fill={C.cream} />{i < (yes ?? 0) && <rect class="lit" width="186" height="164" fill={C.amber} />}<path d="M0 0L93 84L186 0" fill="none" stroke={C.plum} stroke-width="8" /></g>
            : <rect x="4" y="4" width="178" height="156" fill="none" stroke={C.rose} stroke-width="8" />}
        </g>
      ))}
    </svg>
  );
};

/** How Far: the ladder on its side. The rungs they have done are filled in, and once they stop, the ones they left hang loose. */
export const Rungs = ({ of, n, over }: { of: number; n: number; over?: boolean }) => (
  <ol class="ladderway thing" data-over={over ? '' : undefined} aria-hidden="true">
    {Array.from({ length: of }, (_, i) => <li key={i} data-done={i < n ? '' : undefined} data-new={!over && i === n - 1 ? '' : undefined} style={{ '--i': i - n }}>{i + 1}</li>)}
  </ol>
);

/** Bịt mắt: the name lies under a scarf, whoever it is and whether or not they were caught. Then it slides off. */
export const Veil = ({ name }: { name: string }) => (
  <p class="veil thing" data-long={[...name].length > 8 ? '' : undefined} aria-hidden="true"><b>{name}</b><i /></p>
);

/** Strip or Spill: one shirt off the poster's line. It is always a shirt, because what came off is their business. */
export const Shirt = () => (
  <svg class="shirt thing" viewBox="0 0 320 170" aria-hidden="true">
    <g><path d="M96 16L128 4Q160 34 192 4L224 16L306 72L268 116L236 96V166H84V96L52 116L14 72Z" fill={C.red} /><path d="M160 34V166" stroke={C.night} stroke-width="6" /></g>
  </svg>
);

/** It's Mutual: the two rings from the poster come at each other the same way every time. Only at the last moment do they link, or miss. */
export const Rings = ({ linked }: { linked: boolean }) => (
  <svg class="rings thing" data-linked={linked ? '' : undefined} viewBox="0 0 600 200" aria-hidden="true">
    <circle class="left" cx={linked ? 245 : 110} cy="100" r="78" fill="none" stroke={C.amber} stroke-width="26" />
    <circle class="right" cx={linked ? 355 : 490} cy="100" r="78" fill="none" stroke={C.bright} stroke-width="26" />
    {linked && <path class="over" d="M245 22A78 78 0 0 1 323 100" fill="none" stroke={C.amber} stroke-width="26" />}
  </svg>
);

/** Green Light: the traffic light from the poster, on its side. Each of the two owns half of the green lamp, and `first` is the side that went first. */
export const Lamp = ({ on, shut, first, look }: { on: 0 | 1 | 2; shut?: boolean; first: 'l' | 'r'; look: 'wait' | 'open' }) => (
  <svg class="lamp thing" data-shut={shut ? '' : undefined} viewBox="0 0 560 190" aria-hidden="true">
    <rect width="560" height="190" fill={C.night} />
    {[[96, 62], [252, 62], [446, 76]].map(([x, r]) => <circle key={x} cx={x} cy="95" r={r} fill="none" stroke={C.cream} stroke-opacity=".45" stroke-width="5" stroke-dasharray="12 10" />)}
    {look === 'wait' && <circle cx="252" cy="95" r="65" fill={C.amber} />}
    {shut && <circle class="stop" cx="96" cy="95" r="65" fill={C.red} />}
    {(on === 2 || (on === 1 && first === 'l')) && <path class="left" d={on === 2 ? `M${shut ? 446 : 449} 23A72 72 0 0 0 ${shut ? 446 : 449} 167Z` : 'M442 23A72 72 0 0 0 442 167Z'} fill={C.sage} />}
    {(on === 2 || (on === 1 && first === 'r')) && <path class="right" d={on === 2 ? 'M446 23A72 72 0 0 1 446 167Z' : 'M450 23A72 72 0 0 1 450 167Z'} fill={C.sage} />}
  </svg>
);

/** The Informant: the ??? from the poster is stuck over a name, and comes off. */
export const Badge = ({ name }: { name: string }) => (
  <p class="badge thing" data-long={[...name].length > 8 ? '' : undefined} aria-hidden="true"><b>{name}</b><i>???</i></p>
);

/** Would You Rather: both sides hang from the same rail, then the one with fewer people comes off it. One dot is one person. */
export const Camps = ({ sides, few }: { sides: { side: 'a' | 'b'; letter: string; n: number }[]; few?: 'a' | 'b' }) => (
  <div class="camps thing" aria-hidden="true">
    {sides.map(({ side, letter, n }) => <span key={side} data-side={side} data-few={side === few ? '' : undefined}><b>{letter}</b><i>{Array.from({ length: n }, (_, i) => <u key={i} />)}</i></span>)}
  </div>
);

/** Werewolf: the moon goes down and the sun comes up over the village. */
export const Sky = () => (
  <svg class="sky thing tall" viewBox="0 0 800 330" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
    <clipPath id="above"><rect width="800" height="300" /></clipPath>
    <g clip-path="url(#above)">
      <g class="moon"><path d="M190 40A110 110 0 1 0 282 208A92 92 0 0 1 190 40Z" fill={C.sage} /></g>
      <g class="sun"><circle cx="540" cy="250" r="96" fill={C.amber} /><path d="M540 122V56M449 159L402 112M631 159L678 112M412 250H346M668 250H734" stroke={C.amber} stroke-width="24" /></g>
    </g>
    <path d="M0 312H800" stroke={C.cream} stroke-width="24" />
  </svg>
);

/** Loto: a hand goes into the bag, and one numbered piece comes out. The bag is only there while it does. */
export const Pouch = ({ n }: { n: number }) => (
  <svg class="pouch thing" viewBox="0 0 110 110" aria-hidden="true">
    <g class="bag"><path d="M22 34C4 62 2 108 55 108S106 62 88 34Z" fill={C.night} /><path d="M18 14L34 22L55 12L76 22L92 14L86 36H24Z" fill={C.night} /><path d="M22 35H88" stroke={C.amber} stroke-width="6" /></g>
    <g class="ball"><g transform="translate(55 55)"><Peg s={104} n={n} /><circle class="blind" r="37" fill={C.amber} /></g></g>
  </svg>
);
/** A row for everybody. The number that has just come out is stamped into it, and one that is nearly full lights up. With `tap`, a whole row is a button. */
export function Rows({ s, people, tap }: { s: Loto; people: Player[]; tap?: { say: (name: string) => string; to: (id: string) => void } }) {
  const now = s.called.at(-1);
  const who = holder(s, now);
  const seats = people.filter((p) => s.rows[p.id]);
  return (
    <ul class="tally thing" style={{ '--n': seats.length }} data-phase={s.phase}>
      {seats.map((p) => {
        const left = blanks(s, p.id);
        return (
          <li key={p.id} data-near={left === 1 ? '' : undefined} data-now={p.id === who ? '' : undefined} data-full={left === 0 ? '' : undefined} data-low={s.payers.includes(p.id) ? '' : undefined}>
            <strong>{briefAt(p.name, people.map((x) => x.name), 9)}</strong>
            {tap && <button type="button" aria-label={tap.say(p.name)} onClick={() => tap.to(p.id)} />}
            {s.rows[p.id]!.map((x, i) => <b key={x} style={{ '--i': i }} data-out={s.called.includes(x) ? '' : undefined} data-new={x === now ? '' : undefined} data-bonus={x === s.bonus?.n ? '' : undefined}><i>{x}</i></b>)}
          </li>
        );
      })}
    </ul>
  );
}
