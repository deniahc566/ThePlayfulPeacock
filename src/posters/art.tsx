import type { ComponentChildren } from 'preact';
import type { Lang } from '../engine/types';
import { SYMBOL } from './symbols';
import { INK as C } from './ink';
import { Gem, Knight, Peg, Peril } from './pieces';
import { Block, Head, Line, Word } from './type';

/**
 * One poster for every game. On each one the drawing is the rule: the range closing in, the word that is a lie, the clap where a number should be.
 * All of them share a 900 x 1200 sheet. The bottom 90 belongs to the footer.
 */
type Art = (l: (en: string, vi: string) => string, lang: Lang) => ComponentChildren;
const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => [Math.round((cx + r * Math.sin((deg * Math.PI) / 180)) * 10) / 10, Math.round((cy - r * Math.cos((deg * Math.PI) / 180)) * 10) / 10];
const range = (k: number) => Array.from({ length: k }, (_, i) => i);
const Clap = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}><rect x="-54" y="-50" width="44" height="104" rx="22" transform="rotate(-12)" /><rect x="10" y="-50" width="44" height="104" rx="22" transform="rotate(12)" /></g>
);
const DOTS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
export const Face = ({ x, y, s, v, bg, ink }: { x: number; y: number; s: number; v?: number; bg: string; ink: string }) => (
  <g transform={`translate(${x} ${y})`}><rect width={s} height={s} rx={s * 0.12} fill={bg} />{v && DOTS[v]!.map(([a, b]) => <circle key={`${a}${b}`} cx={s / 2 + a * s * 0.26} cy={s / 2 + b * s * 0.26} r={s * 0.1} fill={ink} />)}</g>
);
const Suit = ({ k, x, y, s, fill }: { k: 'h' | 's' | 'd' | 'c'; x: number; y: number; s: number; fill: string }) => <path transform={`translate(${x} ${y}) scale(${s / 24}) translate(-12 -12)`} d={SYMBOL.suit[k]} fill={fill} />;

/** The hat passes from head to head during Three Man, so it also appears without the 3. */
export const Hat = () => <g transform="translate(470 250) rotate(-9)"><path d="M-330 40C-200 110 200 110 330 40C250 20 214 10 206-10C200-120 190-200 110-200C60-200 40-170 0-170C-40-170-60-200-110-200C-190-200-200-120-206-10C-214 10-250 20-330 40Z" fill={C.red} /><path d="M-206-14C-80 34 80 34 206-14L200-66C80-22-80-22-200-66Z" fill={C.night} /></g>;

/** The Informant's poster while a real word is in play: everybody's word is inked over, and one person never had one. */
export const Hidden = () => <>{range(18).map((i) => { const x = 48 + (i % 3) * 277; const y = 380 + Math.floor(i / 3) * 142; return i === 10 ? <Line key={i} x={x} y={y} w={250} max={136} fill={C.red}>???</Line> : <rect key={i} x={x} y={y - 96} width="250" height="96" fill={C.sage} />; })}</>;

export const ART: Record<string, Art> = {
  // Thirteen ranks, one ring, nothing in the middle.
  'kings-cup': (l) => (
    <>
      <Head h={196} fill={C.night}>KINGS CUP</Head>
      {['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'].map((r, i) => (
        <g key={i} transform={`translate(450 660) rotate(${(i / 13) * 360}) translate(0 -300)`}><rect x="-58" y="-88" width="116" height="170" rx="8" fill={r === 'K' ? C.red : C.night} /><Word x={0} y={26} s={r === 10 ? 92 : 108} a="middle" fill={r === 'K' ? C.bright : C.amber}>{r}</Word></g>
      ))}
      <Word x={450} y={650} s={62} a="middle" fill={C.night}>{l('NO CUP', 'KHÔNG CÓ')}</Word><Word x={450} y={718} s={62} a="middle" fill={C.night}>{l('IN HERE', 'LY CHUNG')}</Word>
    </>
  ),
  'three-six-nine': (l) => (
    <>
      <Word x={48} y={124} s={104} fill={C.red}>3-6-9</Word><Word x={852} y={124} s={64} a="end" fill={C.red}>{l('CLAP INSTEAD', 'VỖ TAY')}</Word>
      {range(30).map((i) => { const k = i + 1; const [x, y] = [126 + (i % 5) * 162, 274 + Math.floor(i / 5) * 152]; return /[369]/.test(String(k)) ? <Clap key={k} x={x} y={y - 46} fill={C.red} /> : <Word key={k} x={x} y={y} s={132} a="middle" fill={C.night}>{k}</Word>; })}
    </>
  ),
  // Seven to a row, so the claps line up on their own. The strays are 17, 27 and 37.
  sevens: (l) => (
    <>
      <Head h={150} fill={C.cream}>{l('SEVENS', 'BỎ SỐ BẢY')}</Head>
      {range(42).map((i) => { const k = i + 1; const [x, y] = [104 + (i % 7) * 115, 346 + Math.floor(i / 7) * 138]; return k % 7 === 0 || String(k).includes('7') ? <Clap key={k} x={x} y={y - 36} s={0.72} fill={C.amber} /> : <Word key={k} x={x} y={y} s={90} a="middle" fill={C.sage}>{k}</Word>; })}
    </>
  ),
  'count-to-21': (l) => (
    <>
      {([[1, 8, 86, 118], [9, 5, 142, 246], [14, 4, 176, 398], [18, 3, 236, 600]] as const).map(([from, k, s, y]) => range(k).map((i) => <Word key={from + i} x={48 + s * 0.4 + (i * (804 - s * 0.8)) / (k - 1)} y={y} s={s} a="middle" fill={C.sage}>{from + i}</Word>))}
      <Line x={36} y={1092} w={828} max={560} fill={C.amber}>21</Line><Word x={48} y={1092} s={1} fill={C.teal}>{l('Twenty-One', 'Đếm đến 21')}</Word>
    </>
  ),
  // The range closes on the hidden number.
  'number-bomb': (l) => (
    <>
      <Head h={236} fill={C.night}>{l('NUMBER BOMB', 'SỐ BOM')}</Head>
      {([[1, 100], [1, 63], [34, 63], [34, 51], [42, 51], [42, 48]] as const).map(([a, b], i) => { const [x1, x2, y] = [54 + a * 7.92, 54 + b * 7.92, 330 + i * 110]; return <g key={i}><rect x={x1} y={y} width={x2 - x1} height="94" fill={C.teal} />{x2 - x1 > 215 && <><Word x={x1 + 14} y={y + 79} s={88} fill={C.sage}>{a}</Word><Word x={x2 - 14} y={y + 79} s={88} a="end" fill={C.sage}>{b}</Word></>}</g>; })}
      <circle cx="412" cy="1026" r="56" fill={C.red} /><path d="M436 978l26-48" stroke={C.red} stroke-width="16" />
    </>
  ),
  'red-or-black': (l) => (
    <>
      <path d="M0 730L900 470V1200H0Z" fill={C.night} />
      <Block lines={[l('RED', 'ĐỎ')]} y={64} h={410} w={620} fill={C.night} /><Word x={852} y={640} s={84} a="end" fill={C.bright} w={700}>{l('or', 'hay')}</Word><Block lines={[l('BLACK', 'ĐEN')]} x={170} y={700} h={370} w={682} fill={C.red} />
    </>
  ),
  'big-or-small': (l) => (
    <>
      <Block lines={[l('BIG', 'TÀI')]} x={24} w={852} y={30} h={850} fill={C.night} />
      <Word x={846} y={1016} s={66} a="end" fill={C.bright}>{l('small', 'xỉu')}</Word>{[1, 2, 1].map((v, i) => <Face key={i} x={54 + i * 92} y={946} s={76} v={v} bg={C.bright} ink={C.night} />)}
    </>
  ),
  // Three statements. One of them went in upside down.
  'two-truths': (l) => (
    <>
      <Block lines={[l('TRUE', 'THẬT')]} y={44} h={300} face="slab" fill={C.plum} /><Block lines={[l('TRUE', 'THẬT')]} y={394} h={300} face="slab" fill={C.plum} />
      <g transform="rotate(180 450 900)"><Block lines={[l('LIE', 'GIẢ')]} y={744} h={310} face="slab" fill={C.red} /></g>
    </>
  ),
  'the-informant': (l) => (
    <>
      <Head h={150} fill={C.cream}>{l('THE INFORMANT', 'KẺ MẠO DANH')}</Head>
      {range(18).map((i) => { const odd = i === 10; return <Line key={i} x={48 + (i % 3) * 277} y={380 + Math.floor(i / 3) * 142} w={250} max={136} fill={odd ? C.red : C.sage}>{odd ? '???' : l('BEACH', 'BIỂN')}</Line>; })}
    </>
  ),
  'bau-cua': (l) => (
    <>
      <Head h={214} fill={C.night}>{l('BAU CUA', 'BẦU CUA')}</Head>
      {([['deer', C.red, C.bright, l('DEER', 'NAI')], ['gourd', C.teal, C.bright, l('GOURD', 'BẦU')], ['rooster', C.amber, C.night, l('ROOSTER', 'GÀ')], ['fish', C.night, C.sage, l('FISH', 'CÁ')], ['crab', C.red, C.bright, l('CRAB', 'CUA')], ['shrimp', C.teal, C.bright, l('SHRIMP', 'TÔM')]] as const).map(([k, bg, fg, name], i) => {
        const [x, y] = [40 + (i % 2) * 415, 288 + Math.floor(i / 2) * 272];
        return <g key={k}><rect x={x} y={y} width="405" height="262" fill={bg} /><g transform={`translate(${x + 232} ${y + 26}) scale(1.62)`} fill="none" stroke={fg} stroke-width="6" stroke-linecap="round" stroke-linejoin="round">{SYMBOL.beast[k].map((d) => <path key={d} d={d} />)}</g><Word x={x + 20} y={y + 238} s={l('66', '88') === '66' ? 66 : 88} fill={fg}>{name}</Word></g>;
      })}
    </>
  ),
  // Everybody's eyes are open. Two pairs aren't like the rest.
  werewolf: (l) => {
    const eyes = [[150, 640], [330, 600], [520, 630], [720, 596], [820, 690], [110, 760], [290, 722], [470, 750], [650, 716], [200, 860], [390, 838], [580, 868], [780, 820], [100, 950], [310, 966], [500, 972], [690, 950]] as const;
    const name = l('WEREWOLF', 'MA SÓI');
    return (
      <>
        <circle cx="640" cy="270" r="206" fill={C.amber} /><Head h={390} y={100} fill={C.cream}>{name}</Head>
        <clipPath id="moon"><circle cx="640" cy="270" r="206" /></clipPath><g clip-path="url(#moon)"><circle cx="640" cy="270" r="207" fill={C.amber} /><Head h={390} y={100} fill={C.night}>{name}</Head></g>
        {eyes.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`} fill={i === 6 || i === 11 ? C.red : C.cream}><path d="M-50 0C-41-22-19-22-10 0C-19 15-41 15-50 0ZM50 0C41-22 19-22 10 0C19 15 41 15 50 0Z" /><g fill={C.night}><circle cx="-30" cy="-2" r="7" /><circle cx="30" cy="-2" r="7" /></g></g>)}
        <Word x={48} y={1074} s={60} fill={C.amber}>{l('Which of these is the wolf?', 'Ai trong số này là sói?')}</Word>
      </>
    );
  },
  'closing-time': (l) => (
    <>
      <path d="M450 706V306A400 400 0 0 0 50 706Z" fill={C.red} />
      {range(45).map((i) => <rect key={i} x={i % 5 ? -4 : -9} y="-392" width={i % 5 ? 8 : 18} height={i % 5 ? 66 : 116} fill={C.night} transform={`translate(450 706) rotate(${i * 6})`} />)}
      <Head h={206} fill={C.night}>{l('CLOSING TIME', 'GIỜ ĐÓNG CỬA')}</Head><Word x={462} y={790} s={330} a="middle" fill={C.night}>45</Word>
    </>
  ),
  'ride-the-bus': (l) => (
    <>
      <Head h={196} fill={C.night}>{l('RIDE THE BUS', 'LÊN XE BUÝT')}</Head>
      <Line x={48} y={322} w={804} max={84} fill={C.night}>{l('Four right in a row and you may get off', 'Đoán trúng bốn lá thì được xuống')}</Line>
      {([[l('RED', 'ĐỎ'), l('BLACK', 'ĐEN')], [l('HIGHER', 'CAO'), l('LOWER', 'THẤP')], [l('INSIDE', 'TRONG'), l('OUTSIDE', 'NGOÀI')], [l('WHAT', 'CHẤT'), l('SUIT?', 'GÌ?')]] as const).map((row, i) => row.map((t, k) => <g key={`${i}${k}`}><rect x={48 + k * 407} y={362 + i * 178} width="397" height="168" fill={(i + k) % 2 ? C.night : C.red} /><Block lines={[t]} x={70 + k * 407} w={353} y={374 + i * 178} h={134} fill={(i + k) % 2 ? C.sage : C.bright} /></g>))}
    </>
  ),
  // Ten cups a side. One has already been taken off the table.
  'beer-pong': () => {
    const rack = (y: number, dir: number, gone: number) => range(4).flatMap((r) => range(4 - r).map((c) => [450 + (c - (3 - r) / 2) * 150, y + dir * r * 112, r * 10 + c === gone] as const));
    return (
      <>
        {[...rack(92, 1, 10), ...rack(1040, -1, -1)].map(([x, y, gone], i) => <g key={i}><circle cx={x} cy={y} r="58" fill={gone ? 'none' : C.red} stroke={gone ? C.sage : C.bright} stroke-width="9" stroke-dasharray={gone ? '16 14' : undefined} />{!gone && <circle cx={x} cy={y} r="37" fill="none" stroke={C.bright} stroke-width="5" />}</g>)}
        <circle cx="800" cy="250" r="30" fill={C.amber} /><path d="M800 300C800 380 790 420 760 470" fill="none" stroke={C.amber} stroke-width="8" stroke-dasharray="4 26" stroke-linecap="round" />
        <Line x={48} y={628} w={804} max={196} fill={C.bright}>BEER PONG</Line>
      </>
    );
  },
  // Two folded, three to go.
  'five-fingers': (l) => (
    <>
      {[[60, 330, 1], [216, 240, 1], [372, 200, 1], [528, 640, 0], [684, 660, 0]].map(([x, y, up], i) => <g key={i}><rect x={x} y={y} width="140" height={810 - y!} rx="70" fill={up ? C.plum : C.red} />{!!up && <rect x={x! + 34} y={y! + 26} width="72" height="86" rx="34" fill={C.rose} opacity=".5" />}</g>)}
      <path d="M60 730H824V1010A70 70 0 0 1 754 1080H130A70 70 0 0 1 60 1010Z" fill={C.plum} />
      <Block lines={[l('FIVE FINGERS', 'NĂM NGÓN TAY')]} x={96} w={692} y={800} h={220} fill={C.rose} /><Word x={840} y={330} s={250} a="end" fill={C.red}>3</Word>
    </>
  ),
  'five-ten-fifteen': (l) => (
    <>
      {[0, 5, 10, 15, 20].map((v, i) => { const y = 60 + i * 200; const called = v === 15; return <g key={v}><Word x={300} y={y + 154} s={210} a="end" fill={called ? C.red : C.night}>{v}</Word>{range(4).map((h) => { const open = h < v / 5; return open ? range(5).map((f) => <rect key={`${h}${f}`} x={346 + h * 130 + f * 21} y={y + 24} width="14" height="130" rx="7" fill={called ? C.red : C.night} />) : <circle key={h} cx={394 + h * 130} cy={y + 90} r="30" fill="none" stroke={C.night} stroke-width="12" />; })}</g>; })}
      <Word x={48} y={1090} s={1} fill={C.amber}>{l('Five, Ten, Fifteen', '5-10-15')}</Word>
    </>
  ),
  // The relay in four frames.
  'flip-cup': (l) => (
    <>
      <Head h={280} fill={C.night}>{l('FLIP CUP', 'LẬT LY')}</Head>
      {[[170, 0], [360, 62], [555, 122], [735, 180]].map(([x, a], i) => <g key={i} transform={`translate(${x} ${[900, 690, 620, 900][i]}) rotate(${a})`}><path d="M-86-130H86L62 130H-62Z" fill={i === 3 ? C.red : C.night} /><rect x="-96" y="-142" width="192" height="30" rx="12" fill={i === 3 ? C.red : C.night} /><path d="M-74-60H74M-66 20H66" stroke={C.cream} stroke-width="10" /></g>)}
      <rect x="48" y="1032" width="804" height="22" fill={C.night} />
    </>
  ),
  'horse-race': (l) => (
    <>
      <Head h={196} fill={C.night}>{l('HORSE RACE', 'ĐUA NGỰA')}</Head>
      {range(7).map((i) => <path key={i} d={`M${184 + i * 88} 292V1068`} stroke={C.night} stroke-width="4" stroke-dasharray="6 12" />)}
      {([['h', 4, C.red], ['s', 6, C.night], ['d', 2, C.red], ['c', 5, C.night]] as const).map(([k, at, fill], i) => <g key={k}><rect x="48" y={300 + i * 196} width={136 + at * 88} height="176" rx="88" fill={fill} /><Suit k={k} x={96 + at * 88} y={388 + i * 196} s={118} fill={fill === C.red ? C.bright : C.sage} /></g>)}
      {range(16).map((i) => <rect key={i} x={i % 2 ? 826 : 802} y={292 + i * 48.500} width="24" height="48.500" fill={C.night} />)}
    </>
  ),
  // Fifty-two cards. The house shuts on the fourth red one.
  'house-dealer': (l) => (
    <>
      <Head h={190} fill={C.cream}>{l('HOUSE DEALER', 'NHÀ CÁI')}</Head>
      {range(52).map((i) => { const [c, r] = [i % 13, Math.floor(i / 13)]; const king = c === 12; const last = king && r === 3; return <rect key={i} x={48 + c * 62} y={300 + r * 140} width="54" height="126" rx="5" fill={last ? C.red : king ? C.amber : C.sage} opacity={king ? 1 : 0.92 - r * 0.2} />; })}
      <Line x={48} y={980} w={804} max={118} fill={C.amber}>{l('FOUR KINGS', 'ĐỦ BỐN GIÀ')}</Line><Line x={48} y={1080} w={804} max={96} fill={C.cream}>{l('AND THE HOUSE CLOSES', 'LÀ HẾT VÁN')}</Line>
    </>
  ),
  // Everybody's dice are on the table. Only the bottom row is yours.
  'liars-dice': (l) => (
    <>
      <Head h={190} fill={C.bright}>{l('LIAR’S DICE', 'NÓI DỐI')}</Head>
      {range(25).map((i) => { const [c, r] = [i % 5, Math.floor(i / 5)]; return <Face key={i} x={48 + c * 164} y={292 + r * 158} s={146} v={r === 4 ? [4, 1, 4, 6, 4][c] : undefined} bg={r === 4 ? C.amber : C.night} ink={C.night} />; })}
      {[1, 6, 12, 18].map((i) => <Word key={i} x={121 + (i % 5) * 164} y={414 + Math.floor(i / 5) * 158} s={130} a="middle" fill={C.sage}>?</Word>)}
    </>
  ),
  'loaded-dice': (l) => (
    <>
      {([[l('WHAT', 'LÀM GÌ'), C.red, C.bright, -7, 250], [l('WHERE', 'Ở ĐÂU'), C.rose, C.plum, 5, 560], [l('WHO', 'VỚI AI'), C.amber, C.night, -4, 890]] as const).map(([t, bg, fg, a, y], i) => <g key={i} transform={`translate(${[330, 560, 350][i]} ${y}) rotate(${a})`}><rect x="-270" y="-172" width="540" height="344" rx="46" fill={bg} /><Block lines={[t]} x={-222} w={444} y={-128} h={236} fill={fg} /></g>)}
    </>
  ),
  // Look up. If they're looking back, you both pay.
  medusa: () => (
    <>
      {[[300, 0], [800, 180]].map(([y, a], i) => <g key={i} transform={`translate(450 ${y}) rotate(${a})`}><path d="M-400 0C-240-230 240-230 400 0C240 190-240 190-400 0Z" fill={C.night} /><circle r="128" fill={C.sage} /><circle r="66" fill={C.red} /></g>)}
      <rect x="440" y="366" width="20" height="368" fill={C.red} /><Line x={48} y={616} w={360} max={150} fill={C.night}>MED</Line><Line x={492} y={616} w={360} max={150} fill={C.night}>USA</Line>
    </>
  ),
  // The whole order of merit, best at the top.
  mia: () => (
    <>
      <Line x={48} y={560} w={804} max={640} fill={C.red}>21</Line>
      {['66', '55', '44', '33', '22', '11'].map((v, i) => <Word key={v} x={112 + i * 135} y={706} s={122} a="middle" fill={C.night}>{v}</Word>)}
      {['65', '64', '63', '62', '61', '54', '53', '52'].map((v, i) => <Word key={v} x={90 + i * 103} y={810} s={88} a="middle" fill={C.night}>{v}</Word>)}
      {['51', '43', '42', '41', '32', '31'].map((v, i) => <Word key={v} x={84 + i * 88} y={896} s={70} a="middle" fill={C.night}>{v}</Word>)}
      <Line x={48} y={1080} w={804} max={130} fill={C.night}>MIA, MIA, MIA</Line>
    </>
  ),
  'most-likely-to': (l) => {
    const [tx, ty] = [610, 640];
    return (
      <>
        <Head h={170} fill={C.night}>{l('MOST LIKELY TO', 'AI DỄ NHẤT?')}</Head>
        {[[100, 330], [330, 300], [640, 290], [860, 420], [870, 760], [760, 1010], [480, 1040], [200, 960], [60, 720], [250, 560]].map(([x, y], i) => { const a = (Math.atan2(ty - y!, tx - x!) * 180) / Math.PI; const d = Math.hypot(tx - x!, ty - y!) - 118; return <g key={i} transform={`translate(${x} ${y}) rotate(${a})`} fill={C.night}><g class="finger" style={{ '--i': i }}><rect y="-15" width={d - 40} height="30" /><path d={`M${d - 58}-44L${d} 0L${d - 58} 44Z`} /></g></g>; })}
        <circle cx={tx} cy={ty} r="92" fill={C.red} />
      </>
    );
  },
  // Cross the word out and you've owned up.
  'never-have-i-ever': (l) => (
    <>
      <Block lines={l('NEVER|HAVE I|EVER', 'TÔI|CHƯA|TỪNG').split('|')} y={48} h={1010} fill={C.night} />
      <path class="strike" pathLength="1" d={l('M24 330L880 130', 'M24 690L880 470')} stroke={C.red} stroke-width="62" />
    </>
  ),
  'never-after-dark': (l) => (
    <>
      <path d="M640 90A250 250 0 1 0 850 470A210 210 0 0 1 640 90Z" fill={C.rose} />
      <Block lines={l('NEVER|HAVE I|EVER', 'TÔI|CHƯA|TỪNG').split('|')} y={420} h={560} fill={C.rose} />
      <path class="strike" pathLength="1" d={l('M24 640L880 500', 'M24 790L880 690')} stroke={C.red} stroke-width="44" /><Line x={48} y={1080} w={804} max={86} fill={C.amber}>{l('AFTER DARK', 'BẢN KHUYA')}</Line>
    </>
  ),
  // You're allowed to see one word.
  paranoia: (l) => (
    <>
      <Head h={190} fill={C.plum}>{l('PARANOIA', 'HOANG TƯỞNG')}</Head>
      {([[330, 48, 470], [330, 544, 308], [466, 48, 250], [738, 48, 390], [738, 464, 388], [874, 48, 620], [1010, 48, 340]] as const).map(([y, x, w], i) => <rect key={i} x={x} y={y} width={w} height="100" fill={C.night} />)}
      <Block lines={[l('YOUR NAME', 'TÊN BẠN')]} x={326} w={526} y={452} h={130} fill={C.red} /><Line x={48} y={690} w={804} max={92} fill={C.plum}>{l('is all you get to hear', 'chỉ nghe được có vậy thôi')}</Line>
      <Word x={420} y={1098} s={116} fill={C.night}>?</Word>
    </>
  ),
  pyramid: (l) => (
    <>
      {[1, 2, 3, 4, 5].map((k, r) => range(k).map((c) => { const [x, y] = [450 + (c - (k - 1) / 2) * 164 - 74, 52 + r * 172]; const up = r === 4 || (r === 3 && c < 2); return <g key={`${r}${c}`}><rect x={x} y={y} width="148" height="158" rx="10" fill={r === 0 ? C.red : up ? C.bright : C.night} />{up && <Word x={x + 74} y={y + 126} s={130} a="middle" fill={C.night}>{['7', 'Q', '3', '9', 'A', '4', 'J'][r === 4 ? c : 5 + c]}</Word>}</g>; }))}
      <Line x={48} y={1080} w={804} max={190} fill={C.bright}>{l('PYRAMID', 'KIM TỰ THÁP')}</Line>
    </>
  ),
  // One bounce, two bounces, in.
  quarters: (l) => (
    <>
      <Head h={200} fill={C.night}>{l('QUARTERS', 'ĐỒNG XU')}</Head>
      <path d="M560 560H852L800 1050H612Z" fill={C.bright} /><rect x="540" y="540" width="332" height="36" rx="14" fill={C.bright} />
      <path d="M96 420C150 520 200 760 250 1040C330 560 560 300 700 620" fill="none" stroke={C.night} stroke-width="10" stroke-dasharray="2 30" stroke-linecap="round" />
      {([[96, 400, 58], [250, 1000, 58], [430, 500, 58]] as const).map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill={C.amber} /><Word x={x} y={y + 27} s={76} a="middle" fill={C.night}>¢</Word></g>)}
      <circle cx="706" cy="960" r="74" fill={C.amber} /><Word x={706} y={994} s={96} a="middle" fill={C.night}>¢</Word><rect x="0" y="1050" width="900" height="20" fill={C.night} />
    </>
  ),
  // Every ballot looks the same. That's the point.
  'secret-ballot': (l) => (
    <>
      <Head h={190} fill={C.rose}>{l('SECRET BALLOT', 'PHIẾU KÍN')}</Head>
      {range(12).map((i) => <g key={i} transform={`translate(${48 + (i % 4) * 206} ${296 + Math.floor(i / 4) * 184})`}><rect width="186" height="164" fill={C.cream} /><path d="M0 0L93 84L186 0" fill="none" stroke={C.plum} stroke-width="8" /></g>)}
      <Word x={48} y={1086} s={270} fill={C.amber}>7</Word><Line x={210} y={1086} w={642} max={190} fill={C.amber}>{l('SAID YES', 'NGƯỜI NÓI CÓ')}</Line>
    </>
  ),
  'ship-captain-crew': (l) => (
    <>
      {([['6', l('SHIP', 'TÀU'), 0], ['5', l('CAPTAIN', 'THUYỀN TRƯỞNG'), 1], ['4', l('CREW', 'THỦY THỦ'), 2]] as const).map(([k, t, i]) => <g key={k}><Word x={48} y={270 + i * 262} s={300} fill={C.red}>{k}</Word><Block lines={[t]} x={222} w={630} y={48 + i * 262} h={214} fill={C.night} /></g>)}
      <rect x="0" y="838" width="900" height="250" fill={C.teal} /><path d="M0 838q56-46 112 0t112 0t112 0t112 0t112 0t112 0t112 0t112 0t112 0V860H0Z" fill={C.teal} />
      <Face x={48} y={886} s={150} v={6} bg={C.bright} ink={C.night} /><Face x={216} y={886} s={150} v={5} bg={C.bright} ink={C.night} /><Line x={396} y={1010} w={456} max={150} fill={C.bright}>{l('CARGO 11', 'HÀNG 11')}</Line>
    </>
  ),
  'spin-the-bottle': (l) => (
    <>
      <Head h={180} fill={C.night}>{l('SPIN THE BOTTLE', 'XOAY CHAI')}</Head>
      <circle cx="450" cy="680" r="392" fill={C.night} />
      {range(8).map((i) => { const [x, y] = polar(450, 680, 318, i * 45); return <circle key={i} cx={x} cy={y} r={i === 1 ? 60 : 44} fill={i === 1 ? C.amber : C.red} />; })}
      <g transform="translate(450 680) rotate(45)"><path d="M-26-236H26V-120C26-84 74-70 74-14V206A26 26 0 0 1 48 232H-48A26 26 0 0 1-74 206V-14C-74-70-26-84-26-120Z" fill={C.bright} /><rect x="-36" y="-256" width="72" height="34" rx="8" fill={C.amber} /><rect x="-74" y="28" width="148" height="116" fill={C.red} /></g>
    </>
  ),
  // The order goes to two numbers. Nobody knows whose, not even the boss.
  'the-boss': (l) => (
    <>
      <path d="M190 262L160 70L300 164L450 40L600 164L740 70L710 262Z" fill={C.red} />
      <Block lines={[l('THE BOSS', 'ÔNG TRÙM')]} y={290} h={210} fill={C.night} />
      {range(6).map((i) => { const on = i === 1 || i === 5; const [x, y] = [48 + (i % 3) * 274, 548 + Math.floor(i / 3) * 270]; return <g key={i}><rect x={x} y={y} width="256" height="252" fill={on ? C.red : C.night} /><Word x={x + 128} y={y + 212} s={236} a="middle" fill={on ? C.bright : C.amber}>{i + 1}</Word></g>; })}
      <path d="M450 780L726 860" stroke={C.red} stroke-width="34" />
    </>
  ),
  // The hat is the whole game.
  'three-man': (l) => (
    <>
      <Word x={450} y={1000} s={940} a="middle" fill={C.night}>3</Word>
      <Hat />
      <Line x={48} y={1090} w={804} max={96} fill={C.red}>{l('THREES ARE THEIR PROBLEM', 'CỨ RA BA LÀ UỐNG')}</Line>
    </>
  ),
  // Three ways out, all the same size.
  'truth-or-drink': (l) => (
    <>
      {([[l('ANSWER', 'TRẢ LỜI'), C.bright, C.night], [l('SIP', 'UỐNG'), C.night, C.bright], [l('SKIP', 'BỎ QUA'), C.amber, C.night]] as const).map(([t, bg, fg], i) => <g key={t}><rect x="48" y={48 + i * 348} width="804" height="330" fill={bg} /><Block lines={[t]} x={88} w={724} y={76 + i * 348} h={262} fill={fg} /></g>)}
    </>
  ),
  'wheel-of-vice': (l) => {
    const cut = (i: number, t: string, bg: string, fg: string) => { const [a, b] = [polar(450, 560, 400, i * 72 - 36), polar(450, 560, 400, i * 72 + 36)]; return <g key={i}><path d={`M450 560L${a.join(' ')}A400 400 0 0 1 ${b.join(' ')}Z`} fill={bg} stroke={C.night} stroke-width="8" /><g transform={`rotate(${i * 72} 450 560)`}><Word x={450} y={290} s={l('9', '8') === '9' ? 92 : 78} a="middle" fill={fg}>{t}</Word></g></g>; };
    return (
      <>
        {([[l('DARE', 'THÁCH'), C.red, C.bright], [l('TRUTH', 'THẬT'), C.rose, C.night], [l('WATER', 'NƯỚC'), C.sage, C.night], [l('TOAST', 'NÂNG LY'), C.amber, C.night], [l('FREE', 'THOÁT'), C.cream, C.night]] as const).map(([t, bg, fg], i) => cut(i, t, bg, fg))}
        <circle cx="450" cy="560" r="70" fill={C.night} /><path d="M410 96H490L450 190Z" fill={C.cream} /><Line x={48} y={1090} w={804} max={120} fill={C.cream}>{l('WHEEL OF VICE', 'VÒNG QUAY THÓI HƯ')}</Line>
      </>
    );
  },
  // The end of each word is the start of the next, so they are printed in the same ink, one above the other.
  'word-chain': (l) => {
    const rows: [string, string][] = l('en', 'vi') === 'vi' ? [['CON', 'CÁ'], ['CÁ', 'HEO'], ['HEO', 'ĐẤT'], ['ĐẤT', 'NƯỚC']] : [['', 'NIGHT'], ['', 'TIGER'], ['', 'RIVER'], ['', 'RADIO']];
    return (
      <>
        {rows.map(([a, b], i) => { const y = 250 + i * 236; if (a) return <g key={i}><Line x={48} y={y} w={390} max={196} fill={i ? C.amber : C.bright}>{a}</Line><Line x={470} y={y} w={382} max={196} fill={i < 3 ? C.amber : C.bright}>{b}</Line>{i < 3 && <path d={`M600 ${y + 26}L300 ${y + 46}`} stroke={C.amber} stroke-width="12" stroke-dasharray="2 22" stroke-linecap="round" />}</g>;
          return <g key={i} >{[...b].map((c, k) => <Word key={k} x={120 + k * 165} y={y} s={236} a="middle" fill={(k === 0 && i) || (k === 4 && i < 3) ? C.amber : C.bright}>{c}</Word>)}{i < 3 && <path d={`M770 ${y + 20}L150 ${y + 44}`} stroke={C.amber} stroke-width="12" stroke-dasharray="2 22" stroke-linecap="round" />}</g>; })}
      </>
    );
  },
  // Five against two. The small side pays.
  'would-you-rather': (l) => (
    <>
      <rect x="0" y="0" width="900" height="790" fill={C.plum} /><Word x={48} y={650} s={740} fill={C.rose}>A</Word>{range(5).map((i) => <circle key={i} cx={560 + (i % 2) * 150 + (i === 4 ? 75 : 0)} cy={250 + Math.floor(i / 2) * 150} r="56" fill={C.rose} />)}
      <Word x={48} y={1052} s={290} fill={C.red}>B</Word>{[0, 1].map((i) => <circle key={i} cx={300 + i * 150} cy={950} r="56" fill={C.red} />)}<Word x={852} y={1046} s={62} a="end" fill={C.red}>{l('PAYS', 'UỐNG')}</Word>
    </>
  ),
  'xi-dach': (l) => (
    <>
      <Head h={210} fill={C.bright}>{l('XI DACH', 'XÌ DÁCH')}</Head>
      <g transform="translate(300 660) rotate(-8)"><rect x="-200" y="-300" width="400" height="600" rx="22" fill={C.bright} /><Word x={0} y={160} s={460} a="middle" fill={C.night}>A</Word></g>
      <g transform="translate(610 700) rotate(9)"><rect x="-206" y="-306" width="412" height="612" rx="26" fill={C.red} /><rect x="-200" y="-300" width="400" height="600" rx="22" fill={C.night} /><Word x={0} y={160} s={460} a="middle" fill={C.bright}>10</Word></g>
      <circle cx="450" cy="1000" r="104" fill={C.amber} /><Word x={450} y={1050} s={142} a="middle" fill={C.night}>21</Word>
    </>
  ),
  // A or B? Only one person knows, and the rest are still guessing. The two in red are wrong.
  'read-me': (l) => (
    <>
      <Head h={196} fill={C.plum}>{l('READ ME', 'ĐỌC VỊ')}</Head>
      {(['A', 'B'] as const).map((c, i) => <svg key={c} x="0" y={i ? 612 : 250} width="900" height={i ? 288 : 330} viewBox={i ? '0 612 900 288' : '0 250 900 330'} style={{ width: '900px', height: `${i ? 288 : 330}px`, mask: 'none', overflow: 'hidden' }}><Word x={450} y={880} s={740} a="middle" fill={i ? C.red : C.plum}>{c}</Word></svg>)}
      <rect x="0" y="580" width="900" height="32" fill={C.plum} />
      {[...'AABAAB'].map((c, i) => <g key={i}><rect x={48 + i * 136} y="936" width="124" height="148" fill={c === 'B' ? C.red : C.plum} /><Word x={110 + i * 136} y={1058} s={132} a="middle" fill={C.rose}>{c}</Word></g>)}
    </>
  ),
  // The same line three times over. The third mouth didn't hold.
  'straight-face': (l) => (
    <>
      <Head h={178} fill={C.night}>{l('STRAIGHT FACE', 'MẶT LẠNH')}</Head>
      {range(3).map((i) => <g key={i}><Line x={48} y={416 + i * 290} w={804} max={210} fill={i === 2 ? C.red : C.night}>{l('I LOVE YOU', 'YÊU LẮM LUÔN')}</Line><path d={i === 2 ? 'M230 1040Q450 1130 670 1040' : `M230 ${470 + i * 290}H670`} fill="none" stroke={i === 2 ? C.red : C.night} stroke-width="34" /></g>)}
    </>
  ),
  // Everything nice anyone says tonight may have a hook in it.
  'secret-mission': (l) => (
    <>
      <path d="M560 0V560A190 190 0 0 1 180 560V500" fill="none" stroke={C.night} stroke-width="54" /><path d="M96 560L180 372L252 536Z" fill={C.night} />
      <path d="M560 0V60" stroke={C.night} stroke-width="54" /><circle cx="560" cy="66" r="52" fill="none" stroke={C.night} stroke-width="26" />
      <g transform="rotate(-8 590 440)"><rect x="330" y="300" width="520" height="250" fill={C.red} /><Block lines={l('YOU LOOK|GREAT', 'XINH|VẬY TA').split('|')} x={362} w={456} y={318} h={210} fill={C.bright} /></g>
      {l('', '1') ? <Line x={48} y={1050} w={804} max={260} fill={C.night}>NHIỆM VỤ MẬT</Line> : <Block lines={['SECRET', 'MISSION']} y={800} h={286} fill={C.night} />}
    </>
  ),
  // Ten steps. The one in red is yours to act out.
  'on-a-scale': (l) => (
    <>
      <Head h={210} fill={C.night}>{l('ON A SCALE', 'MỨC MẤY?')}</Head>
      {range(10).map((i) => <g key={i}><rect x={48 + i * 81} y={930 - i * 62} width="72" height={70 + i * 62} fill={i === 6 ? C.red : C.night} />{i === 6 && <Word x={84 + i * 81} y={986} s={92} a="middle" fill={C.bright}>?</Word>}</g>)}
      <Word x={48} y={1086} s={84} fill={C.night}>{l('1 MILD', '1 NHẠT')}</Word><Word x={852} y={1086} s={84} a="end" fill={C.night}>{l('WILD 10', 'CHÁY 10')}</Word>
    </>
  ),
  // Two are taken. The third line is still looking for a word.
  'two-letters': (l) => (
    <>
      <Block lines={[l('B', 'C')]} x={48} w={390} y={48} h={600} fill={C.bright} /><Block lines={[l('C', 'P')]} x={462} w={390} y={48} h={600} fill={C.night} />
      {(l('BIRTHDAY CAKE|BAD CALL', 'CÀ PHÊ|CON PHỐ').split('|')).map((t, i) => { const [a, ...b] = t.split(' '); return <g key={t}><Line x={48} y={810 + i * 146} w={390} max={130} fill={C.bright}>{a!}</Line><Line x={462} y={810 + i * 146} w={390} max={130} fill={C.night}>{b.join(' ')}</Line></g>; })}
      <Word x={48} y={1090} s={118} fill={C.bright}>{l('B', 'C')}</Word><rect x="126" y="1066" width="312" height="20" fill={C.bright} /><Word x={462} y={1090} s={118} fill={C.night}>{l('C', 'P')}</Word><rect x="540" y="1066" width="312" height="20" fill={C.night} />
    </>
  ),
  // Follow the fingers from one. Seven lands on somebody who only pointed.
  'finger-of-fate': (l) => {
    const at = range(8).map((i) => polar(450, 640, 336, i * 45));
    const way = [0, 3, 6, 2, 5, 1, 4];
    return (
      <>
        <Head h={186} fill={C.rose}>{l('FINGER OF FATE', 'CHỈ TRÚNG AI')}</Head>
        {way.slice(1).map((to, i) => { const [[x, y], [tx, ty]] = [at[way[i]!]!, at[to]!]; const a = (Math.atan2(ty - y, tx - x) * 180) / Math.PI; const d = Math.hypot(tx - x, ty - y) - 74; return <g key={to} transform={`translate(${x} ${y}) rotate(${Math.round(a * 10) / 10})`} fill={C.rose}><rect x="64" y="-11" width={Math.round(d - 104)} height="22" /><path d={`M${Math.round(d - 48)}-34L${Math.round(d)} 0L${Math.round(d - 48)} 34Z`} /></g>; })}
        {at.map(([x, y], i) => { const k = way.indexOf(i); return <g key={i}><circle cx={x} cy={y} r="70" fill={k === 6 ? C.amber : k < 0 ? 'none' : C.rose} stroke={k === 6 ? C.amber : C.rose} stroke-width="10" />{k >= 0 && <Word x={x} y={y + 38} s={108} a="middle" fill={C.plum}>{k + 1}</Word>}</g>; })}
      </>
    );
  },
  // One row is full. The last piece has just landed on it, and somebody else has four holes.
  loto: (l) => {
    const rows = [[7, 23, 38, 51, 84], [12, 29, 46, 63, 70], [4, 35, 42, 68, 89], [16, 21, 57, 74, 90]];
    const out = ['00000', '11111', '01011', '10000'];
    return (
      <>
        <Head h={226} fill={C.bright}>{l('LOTO', 'LÔ TÔ')}</Head>
        <rect x="48" y="300" width="804" height="780" fill={C.bright} />
        {rows.map((row, r) => row.map((n, c) => {
          const [x, y] = [66 + c * 154, 318 + r * 188]; const hit = (r ? out[r]! : '10101')[c] === '1'; const last = r === 1 && c === 3;
          return <g key={n}><rect x={x} y={y} width="146" height="180" fill={hit ? (r === 1 ? C.amber : C.night) : C.cream} />{!last && <Word x={x + 73} y={y + 130} s={112} a="middle" fill={hit ? (r === 1 ? C.night : C.bright) : C.night}>{n}</Word>}</g>;
        }))}
        <Peg x={601} y={596} s={204} n={63} />
      </>
    );
  },
  // One horse lands on another, and the other goes back to its yard.
  ludo: (l) => {
    const at = (x: number, y: number) => [84 + x * 73.200, 306 + y * 73.200] as const;
    const track: [number, number][] = []; let q: [number, number][] = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0]];
    for (let k = 0; k < 4; k++, q = q.map(([x, y]) => [10 - y, x])) track.push(...q);
    const four = [C.red, C.teal, C.amber, C.night]; const [hx, hy] = at(6, 6); const [tx, ty] = at(8.500, 1.500);
    return (
      <>
        <Head h={186} fill={C.night}>{l('LUDO', 'CÁ NGỰA')}</Head>
        {([[0, 0], [7, 0], [7, 7], [0, 7]] as const).map(([x, y], i) => <rect key={i} x={48 + x * 73.100} y={270 + y * 73.100} width="292" height="292" fill={four[i]} />)}
        {track.map(([x, y], i) => <rect key={i} x={48 + x * 73.100 + 5} y={270 + y * 73.100 + 5} width="63" height="63" fill={i % 10 ? C.bright : four[i / 10]} />)}
        {([[1, 5, 1, 0], [5, 1, 0, 1], [9, 5, -1, 0], [5, 9, 0, -1]] as const).map(([x, y, dx, dy], c) => range(4).map((i) => <rect key={`${c}${i}`} x={48 + (x + dx * i) * 73.100 + 5} y={270 + (y + dy * i) * 73.100 + 5} width="63" height="63" fill={four[c]} />))}
        {([[0, 0, 0], [7, 7, 2], [0, 7, 3]] as const).map(([x, y, c]) => range(c ? 2 : 1).map((i) => <Knight key={`${c}${i}`} x={48 + (x + (c ? 1.080 + i * 1.840 : 2)) * 73.100 + (c === 2 ? 14 : 0)} y={270 + (y + (c ? 2.960 - i * 1.920 : 2)) * 73.100} s={c ? 122 : 150} on={c === 2 ? C.night : C.bright} ink={four[c]!} />))}
        <path d={`M${hx} ${hy - 60}C${hx + 20} ${hy - 330} ${tx - 150} ${ty - 60} ${tx - 30} ${ty - 10}`} fill="none" stroke={C.night} stroke-width="12" stroke-dasharray="4 30" stroke-linecap="round" />
        <g transform={`translate(${tx} ${ty}) rotate(156)`}><circle r="106" fill={C.bright} /><Knight s={196} on={C.bright} ink={C.teal} /></g>
        <circle cx={hx} cy={hy} r="122" fill={C.cream} /><Knight x={hx} y={hy} s={230} on={C.red} ink={C.bright} />
      </>
    );
  },
  // Two of the same, and the roof is on its way. One of you is already out with the gold.
  'gold-mine': (l) => {
    const cards = ['7', 'bat', '12', 'snake', '9', 'bat'] as const;
    return (
      <>
        <path d="M0 0H900V330L842 300 792 372 716 318 640 398 566 330 486 410 408 338 330 404 250 326 176 390 104 316 48 360 0 326Z" fill={C.night} />
        <Head h={206} fill={C.amber}>{l('GOLD MINE', 'HẦM VÀNG')}</Head>
        {cards.map((c, i) => {
          const [x, y] = [182 + (i % 3) * 268, 560 + Math.floor(i / 3) * 336]; const k = c === 'bat' || c === 'snake' ? c : undefined;
          return <g key={i} transform={`translate(${x} ${y}) rotate(${[-4, 3, -2, 3, -3, 6][i]})`}><rect x="-120" y="-152" width="240" height="304" fill={c === 'bat' ? C.red : C.bright} />{k ? <Peril k={k} s={k === 'bat' ? 212 : 150} fill={k === 'bat' ? C.bright : C.night} cut={C.red} /> : <><Gem y={-64} s={142} /><Word x={0} y={126} s={122} a="middle" fill={C.night}>{c}</Word></>}</g>;
        })}
        <path d="M0 1110V1062L70 1040 150 1084 236 1052 318 1092 420 1056 508 1088 600 1046 690 1086 776 1050 846 1080 900 1048V1110Z" fill={C.night} />
      </>
    );
  },
  // A and B named each other. The other three named somebody who was looking elsewhere.
  'its-mutual': (l) => {
    const small = [['C', 170], ['D', 450], ['E', 730]] as const;
    return (
      <>
        <Head h={226} fill={C.bright}>{l('IT’S MUTUAL', 'TRÚNG Ý')}</Head>
        <path d="M250 466Q450 300 640 440" fill="none" stroke={C.bright} stroke-width="36" /><path d="M602 356L748 506L560 520Z" fill={C.bright} />
        <path d="M650 718Q450 884 260 744" fill="none" stroke={C.bright} stroke-width="36" /><path d="M298 828L152 678L340 664Z" fill={C.bright} />
        {([['A', 218], ['B', 682]] as const).map(([c, x]) => <g key={c}><circle cx={x} cy="592" r="140" fill={C.amber} /><Word x={x} y={680} s={250} a="middle" fill={C.night}>{c}</Word></g>)}
        {small.map(([c, x], i) => <g key={c}><circle cx={x} cy="1010" r="78" fill="none" stroke={C.bright} stroke-width="12" /><Word x={x} y={1056} s={128} a="middle" fill={C.bright}>{c}</Word>{i < 2 && <><rect x={x + 92} y="1002" width="56" height="16" fill={C.bright} /><path d={`M${x + 144} 984L${x + 184} 1010L${x + 144} 1036Z`} fill={C.bright} /></>}</g>)}
      </>
    );
  },
  // They got three rungs up. The table has to say how many are left in them.
  'how-far': (l) => (
    <>
      <Head h={206} fill={C.night}>{l('HOW FAR?', 'TỚI ĐÂU THÌ DỪNG')}</Head>
      <rect x="48" y="290" width="44" height="800" fill={C.night} /><rect x="808" y="290" width="44" height="800" fill={C.night} />
      {l('HOLD HANDS|BLOW ON NECK|KISS NECK|KISS LIPS|?', 'NẮM TAY|THỔI GÁY|HÔN CỔ|HÔN MÔI|?').split('|').map((t, i) => {
        const y = 946 - i * 154; const done = i < 3;
        return <g key={t}><rect x={done ? 48 : 92} y={y} width={done ? 804 : 716} height="126" fill={done ? C.red : 'none'} stroke={done ? 'none' : C.night} stroke-width="10" stroke-dasharray={done ? undefined : '26 18'} />{t === '?' ? <Word x={450} y={y + 106} s={124} a="middle" fill={C.night}>?</Word> : <Word x={450} y={y + 100} s={88} a="middle" fill={done ? C.bright : C.night}>{t}</Word>}</g>;
      })}
    </>
  ),
  // Two pillows, two cards, one phone lying face down.
  'just-us-two': (l) => (
    <>
      <rect x="48" y="48" width="804" height="1042" fill={C.plum} />
      {[84, 468].map((x) => <path key={x} d={`M${x + 24} 84Q${x + 174} 104 ${x + 324} 84Q${x + 350} 84 ${x + 346} 112Q${x + 330} 204 ${x + 346} 296Q${x + 350} 326 ${x + 324} 324Q${x + 174} 304 ${x + 24} 324Q${x - 2} 326 ${x + 2} 296Q${x + 18} 204 ${x + 2} 112Q${x - 2} 84 ${x + 24} 84Z`} fill={C.cream} />)}
      <path d="M48 560L852 430V1090H48Z" fill={C.red} /><path d="M48 560L852 430V506L48 636Z" fill={C.bright} />
      <g transform="translate(450 440) rotate(-9)"><rect x="-92" y="-160" width="184" height="330" rx="24" fill={C.night} /><rect x="-66" y="-134" width="58" height="84" rx="16" fill={C.rose} /><circle cx="-37" cy="-112" r="13" fill={C.night} /><circle cx="-37" cy="-74" r="13" fill={C.night} /></g>
      <Block lines={l('JUST|US TWO', 'HAI ĐỨA|MÌNH').split('|')} x={96} w={708} y={690} h={360} fill={C.bright} />
    </>
  ),
  // Two people hold half a lamp each. It only lights when both halves are in.
  'green-light': (l) => (
    <>
      <rect x="425" y="0" width="50" height="40" fill={C.night} /><rect x="290" y="40" width="320" height="720" fill={C.night} />
      {[150, 352].map((y) => <circle key={y} cx="450" cy={y} r="84" fill="none" stroke={C.amber} stroke-width="8" stroke-dasharray="20 16" />)}
      <path d="M441 462A128 128 0 0 0 441 718Z" fill={C.sage} /><path d="M459 462A128 128 0 0 1 459 718Z" fill={C.sage} />
      {['translate(0 -100)', 'translate(900 -100) scale(-1 1)'].map((at) => (
        <g key={at} transform={at} fill={C.rose}>
          <rect x="-20" y="640" width="210" height="120" fill={C.red} /><rect x="176" y="626" width="26" height="148" fill={C.bright} />
          <rect x="202" y="640" width="120" height="124" rx="34" /><rect x="240" y="650" width="150" height="38" rx="19" />
          {[[694, 86], [728, 80]].map(([y, w]) => <rect key={y} x="230" y={y} width={w} height="30" rx="15" stroke={C.night} stroke-width="5" />)}
        </g>
      ))}
      <Block lines={l('GREEN|LIGHT', 'BẬT ĐÈN|XANH').split('|')} y={800} h={290} fill={C.night} />
    </>
  ),
  // Six hands come at a face that can't see them. Only one of them is the answer.
  blindfold: (l) => {
    const hand = (x: number, y: number, a: number, fill: string) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${a})`} fill={fill}><rect x="-330" y="-34" width="250" height="68" /><rect x="-120" y="-62" width="116" height="124" rx="34" /><rect x="-40" y="-56" width="140" height="34" rx="17" /><rect x="-40" y="-16" width="104" height="30" rx="15" /><rect x="-40" y="16" width="92" height="28" rx="14" /><rect x="-84" y="-104" width="34" height="80" rx="17" transform="rotate(24 -67 -64)" /></g>;
    return (
      <>
        <Head h={196} fill={C.cream}>{l('WHO WAS THAT?', 'BỊT MẮT ĐOÁN NGƯỜI')}</Head>
        <path d="M450 330C590 330 652 430 640 600C630 760 552 880 450 880C348 880 270 760 260 600C248 430 310 330 450 330Z" fill={C.cream} />
        <path d="M250 500L650 470V610L250 640Z" fill={C.red} /><path d="M640 500L760 420L742 520L800 590L640 580Z" fill={C.red} />
        <path d="M388 768Q450 806 512 768" fill="none" stroke={C.night} stroke-width="22" stroke-linecap="round" />
        {hand(196, 420, 14, C.rose)}{hand(170, 700, -8, C.rose)}{hand(700, 800, 188, C.amber)}{hand(724, 330, 160, C.rose)}
        <Block lines={[l('ONE OF THEM TOUCHED YOU', 'TAY AI VỪA CHẠM BẠN?')]} y={968} h={120} fill={C.amber} />
      </>
    );
  },
  // What has come off so far hangs on the line, and the card that did it hangs last.
  'strip-or-spill': (l) => (
    <>
      <path d="M0 150Q450 230 900 120" fill="none" stroke={C.night} stroke-width="12" />
      <g transform="translate(60 176) rotate(3)"><path d="M70 0L126 0Q160 42 194 0L250 0L322 70L272 130L238 106V350H82V106L48 130L-2 70Z" fill={C.red} /></g>
      <g transform="translate(424 200)"><path d="M0 0H84V200Q84 220 104 234L166 276Q190 330 140 340Q96 346 60 318L16 284Q0 270 0 246Z" fill={C.night} /><rect y="26" width="84" height="20" fill={C.sage} /></g>
      <g transform="translate(646 176) rotate(-3)"><rect width="190" height="270" rx="16" fill={C.bright} /><Word x={95} y={168} s={170} a="middle" fill={C.red}>4</Word><Suit k="h" x={95} y={220} s={64} fill={C.red} /></g>
      {[[122, 150], [306, 168], [452, 174], [686, 150], [790, 140]].map(([x, y]) => <rect key={x} x={x} y={y} width="18" height="58" fill={C.night} />)}
      <Block lines={l('STRIP|OR SPILL', 'CỞI|HAY KHAI').split('|')} y={600} h={490} fill={[C.night, C.red]} />
    </>
  ),
  // Four went fine. Two people said five.
  nunchi: (l) => (
    <>
      <Head h={196} fill={C.plum}>{l('NUNCHI', 'ĐẾM TRANH')}</Head>
      {([[1, 150, 470, 210], [2, 420, 400, 170], [3, 730, 500, 250], [4, 190, 760, 280]] as const).map(([v, x, y, s]) => <Word key={v} x={x} y={y} s={s} a="middle" fill={C.plum}>{v}</Word>)}
      <Word x={540} y={1060} s={620} a="middle" fill={C.plum}>5</Word><g style={{ mixBlendMode: 'multiply' }}><Word x={660} y={1030} s={620} a="middle" fill={C.red}>5</Word></g>
    </>
  ),
};
