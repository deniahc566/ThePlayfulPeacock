import { useEffect, useState } from 'preact/hooks';
import type { Lang, LimitTag, Player } from '../engine/types';
import { limitLabel, type UI } from '../i18n/ui';
import { Slot } from '../posters/Slot';
import { Title } from '../posters/type';
import { Bill, Btn, Names, Stage } from './parts';
import { openSlot, slotOpened } from './store';

const TAGS = Object.keys(limitLabel) as LimitTag[];

/** What one person, or the whole table, wants left out. */
export interface Wishes {
  limits: LimitTag[];
  apart: [string, string][];
}

interface Common {
  slug: string;
  t: UI;
  lang: Lang;
  top: preact.ComponentChildren;
}

/** Somebody looks out. The shutter slides and the eyes blink for the first person only; after that they are already there. */
function Gate({ look, small }: { look?: 'wink'; small?: boolean }) {
  const [still] = useState(slotOpened);
  useEffect(openSlot, []);
  return <Slot look={look} still={still} class={small ? 'gate small' : 'gate'} />;
}

/** The door stays shut. It never says why, or because of whom. */
export function Shut({ slug, t, lang, top, onShut }: Common & { onShut: () => void }) {
  return (
    <Stage slug={slug} paper="plum" lang={lang} top={top} hold="shut" actions={<Btn kind="main" onClick={onShut}>{t.cBack}</Btn>}>
      <Bill key="shut"><Slot look="shut" class="gate" /><Title class="title" size="hero">{t.cShut}</Title><p class="line">{t.cShutBody}</p></Bill>
    </Stage>
  );
}

/** One person's private sheet: in or not, what to leave out, and whom not to be paired with. */
function Sheet(props: Common & { me: Player; people: Player[]; title: string; note?: string; yes: string; no: string; onAnswer: (w: Wishes | undefined) => void }) {
  const { t, lang, me } = props;
  const [own, setOwn] = useState<LimitTag[]>([]);
  const [not, setNot] = useState<string[]>([]);
  return (
    <Stage
      slug={props.slug} paper="plum" lang={lang} top={props.top} hold={`${me.id}-ask`}
      actions={
        <>
          <Btn onClick={() => props.onAnswer(undefined)}>{props.no}</Btn>
          <Btn kind="main" onClick={() => props.onAnswer({ limits: own, apart: not.map((id) => [me.id, id].sort() as [string, string]) })}>{props.yes}</Btn>
        </>
      }
    >
      <Bill key={`${me.id}-ask`}>
        <Gate small />
        <Title class="title">{props.title}</Title>
        {props.note && <p class="line">{props.note}</p>}
        <p class="ask">{t.cLimits}</p>
        <div class="limits">
          {TAGS.map((tag) => (
            <label key={tag}>
              <input type="checkbox" checked={own.includes(tag)} onChange={() => setOwn((o) => (o.includes(tag) ? o.filter((x) => x !== tag) : [...o, tag]))} />
              <span>{limitLabel[tag][lang]}</span>
              <i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 12.5 9.5 19 21 5" /></svg></i>
            </label>
          ))}
        </div>
        <details class="apart">
          <summary>{t.cApart}</summary>
          <p class="fine">{t.cApartNote}</p>
          <Names ask={t.cApart} people={props.people.filter((p) => p.id !== me.id)} on={not} onTap={(id) => setNot((n) => (n.includes(id) ? n.filter((x) => x !== id) : [...n, id]))} />
        </details>
      </Bill>
    </Stage>
  );
}

/**
 * Each person answers alone. One "not tonight" keeps the room shut, and the result is
 * only shown after everyone has answered, without saying who.
 */
export function Consent(props: Common & {
  asking: Player[];
  people: Player[];
  /** Already agreed to a milder game tonight, so this is only about going further. */
  known: (id: string) => boolean;
  /** Whether the game can still pick a pair once these are kept apart. */
  works: (apart: [string, string][]) => boolean;
  onOpen: (w: Wishes) => void;
  onShut: () => void;
}) {
  const { asking, t, people, onOpen, onShut, works, known, ...common } = props;
  const all = { ...common, t };
  const [i, setI] = useState(0);
  const [mine, setMine] = useState(false);
  const [wishes, setWishes] = useState<Wishes>({ limits: [], apart: [] });
  const [no, setNo] = useState(false);
  const who = asking[i];

  if (!who) {
    if (no || !works(wishes.apart)) return <Shut {...all} onShut={onShut} />;
    return (
      <Stage slug={props.slug} paper="plum" lang={props.lang} top={props.top} hold="ready" actions={<Btn kind="main" onClick={() => onOpen(wishes)}>{t.cEnter}</Btn>}>
        <Bill key="ready"><Gate look="wink" /><Title class="title" size="hero">{t.cReady}</Title><p class="line">{t.cReadyBody}</p></Bill>
      </Stage>
    );
  }
  if (!mine) {
    return (
      <Stage slug={props.slug} paper="plum" lang={props.lang} top={props.top} hold={who.id} actions={<Btn kind="main" onClick={() => setMine(true)}>{t.cIam(who.name)}</Btn>}>
        <Bill key={who.id}>
          <Gate />
          <p class="big">{t.cTitle}</p>
          <Title class="title" size="hero">{t.cPass(who.name)}</Title>
          <p class="line">{t.cWild}</p>
          <p class="line">{t.cPrivate}</p>
        </Bill>
      </Stage>
    );
  }
  return (
    <Sheet
      {...all} key={who.id} me={who} people={people} title={known(who.id) ? t.cAgain : t.cAsk} note={known(who.id) ? t.cKept : undefined} yes={t.cYes} no={t.cNo}
      onAnswer={(w) => {
        if (w) setWishes((x) => ({ limits: [...new Set([...x.limits, ...w.limits])], apart: [...x.apart, ...w.apart] }));
        else setNo(true);
        setMine(false);
        setI(i + 1);
      }}
    />
  );
}

/** Changing your mind halfway: anyone can open this from the Table menu, and the table is told nothing. */
export function SecondThoughts(props: Common & { people: Player[]; onClose: () => void; onStop: (id: string) => void; onChange: (w: Wishes) => void }) {
  const { people, onClose, onStop, onChange, ...common } = props;
  const { t } = props;
  const [me, setMe] = useState<Player>();
  if (!me)
    return (
      <Stage slug={props.slug} paper="plum" lang={props.lang} top={props.top} hold="who" actions={<Btn onClick={onClose}>{t.cNever}</Btn>}>
        <Bill key="who">
          <Title class="title">{t.cWho}</Title>
          <p class="line">{t.cPrivate}</p>
          <p class="ask">{t.cWhoAsk}</p>
          <Names ask={t.cWhoAsk} people={people} onTap={(id) => setMe(people.find((p) => p.id === id))} />
        </Bill>
      </Stage>
    );
  return <Sheet {...common} me={me} people={people} title={t.cMore} note={t.cKept} yes={t.done} no={t.cStop} onAnswer={(w) => (w ? onChange(w) : onStop(me.id))} />;
}
