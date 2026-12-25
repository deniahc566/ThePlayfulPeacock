import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Move } from '../engine/session';
import type { Ctx, Lang, Player } from '../engine/types';
import type { UI } from '../i18n/ui';
import { Scene } from '../posters/Scene';
import { Title } from '../posters/type';
import type { Thing } from './motion';
import { Bill, Btn, Stage, nameOf } from './parts';

/** What every "only you may look" screen is handed. */
export interface Eyes {
  players: Player[];
  ctx: Ctx;
  t: UI;
  lang: Lang;
  top: ComponentChildren;
  slug: string;
  send: (m: Move) => void;
  /** What the last move threw, if it comes down on this sheet. */
  drop?: { thing: Thing; down: boolean };
}

/** The phone goes round. Each sheet stays blank until its owner says it's them, and turns blank again if the screen goes off. */
export function Private(props: Eyes & { turn: string; /** Said in place of "pass the phone", for somebody who already holds it. */ title?: string; /** What the button that opens it says. */ show?: string; /** In place of "only you should see the next screen". */ body?: string; /** Something everyone may know, kept in sight while the sheet is shut. */ note?: string | 0; /** In place of the piece of the poster. */ scene?: ComponentChildren; actions: ComponentChildren; children: ComponentChildren }) {
  const { t, players, turn } = props;
  const [open, setOpen] = useState(false);
  /** Once somebody has looked, whatever fell on this sheet lies still. */
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const away = () => document.visibilityState === 'hidden' && setOpen(false);
    document.addEventListener('visibilitychange', away);
    return () => document.removeEventListener('visibilitychange', away);
  }, []);
  return (
    <Stage
      slug={props.slug} lang={props.lang} top={props.top} hold={open ? 'open' : 'shut'} air={seen ? undefined : props.drop?.thing} down={props.drop?.down}
      actions={open ? props.actions : <Btn kind="main" onClick={() => { setSeen(true); setOpen(true); }}>{props.show ?? t.showMe}</Btn>}
    >
      {open ? (
        <Bill key="open">{props.children}</Bill>
      ) : (
        <Bill key="shut">{props.scene ?? <Scene slug={props.slug} lang={props.lang} />}<Title class="title" size="hero">{props.title ?? t.cPass(nameOf(players, turn))}</Title>{props.note && <p class="said">{props.note}</p>}<p class="line">{props.body ?? t.cPrivate}</p></Bill>
      )}
    </Stage>
  );
}
