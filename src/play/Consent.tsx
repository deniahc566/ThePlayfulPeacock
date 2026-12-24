import { useState } from 'preact/hooks';
import type { Lang, LimitTag, Player } from '../engine/types';
import { limitLabel, type UI } from '../i18n/ui';
import { Title } from '../posters/type';
import { Bill, Btn, Stage } from './parts';

const TAGS = Object.keys(limitLabel) as LimitTag[];

/**
 * Each person answers alone. One "not tonight" keeps the room shut, and the result is
 * only shown after everyone has answered, without saying who.
 */
export function Consent(props: {
  asking: Player[];
  slug: string;
  t: UI;
  lang: Lang;
  top: preact.ComponentChildren;
  onOpen: (limits: LimitTag[]) => void;
  onShut: () => void;
}) {
  const { asking, t, lang } = props;
  const [i, setI] = useState(0);
  const [mine, setMine] = useState(false);
  const [limits, setLimits] = useState<LimitTag[]>([]);
  const [own, setOwn] = useState<LimitTag[]>([]);
  const [no, setNo] = useState(false);
  const who = asking[i];

  const answer = (yes: boolean) => {
    if (yes) setLimits((l) => [...new Set([...l, ...own])]);
    else setNo(true);
    setOwn([]);
    setMine(false);
    setI(i + 1);
  };
  const stage = (body: preact.ComponentChildren, actions: preact.ComponentChildren) => (
    <Stage slug={props.slug} paper="plum" lang={lang} top={props.top} actions={actions}>{body}</Stage>
  );

  if (!who) {
    return no
      ? stage(
          <Bill key="shut"><Title class="title" size="hero">{t.cShut}</Title><p class="line">{t.cShutBody}</p></Bill>,
          <Btn kind="main" onClick={props.onShut}>{t.cBack}</Btn>,
        )
      : stage(
          <Bill key="ready"><Title class="title" size="hero">{t.cReady}</Title><p class="line">{t.cReadyBody}</p></Bill>,
          <Btn kind="main" onClick={() => props.onOpen(limits)}>{t.cEnter}</Btn>,
        );
  }
  if (!mine) {
    return stage(
      <Bill key={who.id}>
        <p class="big">{t.cTitle}</p>
        <Title class="title" size="hero">{t.cPass(who.name)}</Title>
        <p class="line">{t.cWild}</p>
        <p class="line">{t.cPrivate}</p>
      </Bill>,
      <Btn kind="main" onClick={() => setMine(true)}>{t.cIam(who.name)}</Btn>,
    );
  }
  return stage(
    <Bill key={`${who.id}-ask`}>
      <Title class="title">{t.cAsk}</Title>
      <p class="ask">{t.cLimits}</p>
      <div class="limits">
        {TAGS.map((tag) => (
          <label key={tag}>
            <input type="checkbox" checked={own.includes(tag)} onChange={() => setOwn((o) => (o.includes(tag) ? o.filter((x) => x !== tag) : [...o, tag]))} />
            <span>{limitLabel[tag][lang]}</span><i aria-hidden="true">{own.includes(tag) ? t.lOut : t.lIn}</i>
          </label>
        ))}
      </div>
    </Bill>,
    <>
      <Btn onClick={() => answer(false)}>{t.cNo}</Btn>
      <Btn kind="main" onClick={() => answer(true)}>{t.cYes}</Btn>
    </>,
  );
}
