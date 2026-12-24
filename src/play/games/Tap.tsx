import { decks, find } from '../../data/decks';
import { present } from '../../engine/house';
import type { Tap } from '../../engine/tap';
import { Bill, Btn, NamePicker, Say, Who, nameOf } from '../parts';
import { INK as C } from '../../posters/ink';
import { Block, Line, Word } from '../../posters/type';
import type { View, ViewProps } from './view';

/** The poster's own words start the sentence. As soon as somebody owns up, NEVER is struck out. Tall phones get the poster's three lines, short ones a single line. */
const NeverHead = ({ lang, struck, fill }: { lang: string; struck: boolean; fill: string }) => {
  const words = lang === 'vi' ? ['TÔI', 'CHƯA', 'TỪNG'] : ['I', 'NEVER', 'HAVE'];
  return (
    <>
      <span class="poster motif tall" aria-hidden="true"><svg viewBox="0 0 900 860">
        <Block lines={words} x={0} w={900} y={0} h={850} fill={fill} />
        {struck && <path class="stroke" pathLength="1" d="M0 548L900 392" stroke={C.red} stroke-width="70" />}
      </svg></span>
      <span class="poster motif flat" aria-hidden="true"><svg viewBox="0 0 900 200">
        <Line x={0} y={188} w={900} max={400} fill={fill}>{words.join(' ')}</Line>
        {struck && <path class="stroke" pathLength="1" d="M222 166L560 92" stroke={C.red} stroke-width="32" />}
      </svg></span>
    </>
  );
};
/** Every finger at the table, and whoever they land on. It takes the room that is left and no more. */
const Pointing = ({ names }: { names: string[] }) => {
  const show = names.length > 2 ? [String(names.length)] : names.length ? names : ['?'];
  const size = Math.min(names.length > 2 || !names.length ? 150 : 104, 560 / Math.max(...show.map((n) => n.length)));
  return (
    <span class="poster motif aim" data-on={names.length ? '' : undefined} aria-hidden="true"><svg viewBox="0 0 900 560">
      {[[30, 70], [250, 0], [650, 0], [870, 70], [880, 330], [790, 550], [110, 550], [20, 320]].map(([x, y], i) => { const [tx, ty] = [450, 280]; const a = (Math.atan2(ty - y!, tx - x!) * 180) / Math.PI; const d = Math.hypot(tx - x!, ty - y!) - 178; return <g key={i} transform={`translate(${x} ${y}) rotate(${a})`} fill={C.night}><g class="finger" style={{ '--i': i }}><rect x="-60" y="-14" width={d + 20} height="28" /><path d={`M${d - 54}-40L${d} 0L${d - 54} 40Z`} /></g></g>; })}
      <circle cx="450" cy="280" r="164" fill={C.red} />
      <g key={show.join()} class="name">      {show.map((n, i) => <Word key={n} x={450} y={280 + size * 0.36 + (i - (show.length - 1) / 2) * size * 1.15} s={size} a="middle" fill={C.bright}>{n}</Word>)}</g>
    </svg></span>
  );
};

export function tapView({ s, ctx, ledger, t, lang, send }: ViewProps<Tap>): View {
  const never = s.id !== 'most-likely-to';
  const deck = { 'never-have-i-ever': decks.never, 'never-after-dark': decks.neverDark, 'most-likely-to': decks.likely }[s.id];
  const p = find(deck, s.promptId)?.[lang] ?? '';
  // "Most likely" cards are whole questions, because Vietnamese puts the last word of the frame in the middle.
  const text = never ? `${t.neverLead} ${p}.` : p;
  return {
    say: text,
    body: (
      <Bill key={s.promptId}>
        <Who name={nameOf(ctx.players, s.turn)} does={t.reads} />
        {never ? <><NeverHead lang={lang} struck={s.payers.length > 0} fill={s.id === 'never-after-dark' ? C.rose : C.night} /><h1 class="prompt carried" data-fit="m"><span>{t.neverLead} </span>{p}.</h1></> : <Say>{text}</Say>}
        {s.id === 'most-likely-to' && <Pointing names={s.payers.map((id) => nameOf(ctx.players, id).split(' ').pop()!.toLocaleUpperCase())} />}
        {!never && <p class="line">{t.countPoint}</p>}
        <NamePicker ask={never ? t.neverAsk : t.likelyAsk} people={present(ctx.players)} on={s.payers} ledger={ledger} t={t} onTap={(player) => send({ type: 'payer', player })} />
      </Bill>
    ),
    actions: (
      <>
        <Btn onClick={() => send({ type: 'skip' })}>{t.skip}</Btn>
        <Btn kind="main" onClick={() => send({ type: 'settle' })}>{t.took}</Btn>
      </>
    ),
  };
}
