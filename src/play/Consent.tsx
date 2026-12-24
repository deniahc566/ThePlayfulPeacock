import { useState } from 'preact/hooks';
import type { Lang, LimitTag, Player } from '../engine/types';
import { limitLabel, type UI } from '../i18n/ui';
import { Btn, Card, Stage } from './parts';

const TAGS = Object.keys(limitLabel) as LimitTag[];

/**
 * Each person answers alone. One "not tonight" keeps the room shut, and the result is
 * only shown after everyone has answered, without saying who.
 */
export function Consent(props: {
  asking: Player[];
  players: Player[];
  level: number;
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
  const stage = (body: preact.ComponentChildren, actions: preact.ComponentChildren, turn?: string) => (
    <Stage room="back-room" level={props.level} players={props.players} turn={turn} top={props.top} actions={actions}>{body}</Stage>
  );

  if (!who) {
    return no
      ? stage(
          <Card class="dealt"><h1 class="title">{t.cShut}</h1><p class="line">{t.cShutBody}</p></Card>,
          <Btn kind="main" onClick={props.onShut}>{t.cBack}</Btn>,
        )
      : stage(
          <Card class="dealt"><h1 class="title">{t.cReady}</h1><p class="line">{t.cReadyBody}</p></Card>,
          <Btn kind="main" onClick={() => props.onOpen(limits)}>{t.cEnter}</Btn>,
        );
  }
  if (!mine) {
    return stage(
      <Card key={who.id} class="dealt">
        <p class="who"><span>{t.cTitle}</span></p>
        <h1 class="title">{t.cPass(who.name)}</h1>
        <p class="line">{t.cWild}</p>
        <p class="line">{t.cPrivate}</p>
      </Card>,
      <Btn kind="main" onClick={() => setMine(true)}>{t.cIam(who.name)}</Btn>,
      who.id,
    );
  }
  return stage(
    <Card>
      <h1 class="title">{t.cAsk}</h1>
      <p class="ask">{t.cLimits}</p>
      <div class="limits">
        {TAGS.map((tag) => (
          <label key={tag}>
            <input type="checkbox" checked={own.includes(tag)} onChange={() => setOwn((o) => (o.includes(tag) ? o.filter((x) => x !== tag) : [...o, tag]))} />
            <span>{limitLabel[tag][lang]}</span>
          </label>
        ))}
      </div>
    </Card>,
    <>
      <Btn onClick={() => answer(false)}>{t.cNo}</Btn>
      <Btn kind="main" onClick={() => answer(true)}>{t.cYes}</Btn>
    </>,
    who.id,
  );
}
