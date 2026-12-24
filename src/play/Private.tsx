import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Move } from '../engine/session';
import type { Ctx, Lang, Player } from '../engine/types';
import type { UI } from '../i18n/ui';
import { Btn, Card, Stage, nameOf } from './parts';

/** What every "only you may look" screen is handed. */
export interface Eyes {
  players: Player[];
  ctx: Ctx;
  t: UI;
  lang: Lang;
  top: ComponentChildren;
  room: string;
  level: number;
  send: (m: Move) => void;
}

/** The phone goes round. Each card stays face down until its owner says it's them. */
export function Private(props: Eyes & { turn: string; actions: ComponentChildren; children: ComponentChildren }) {
  const { t, players, turn } = props;
  const [open, setOpen] = useState(false);
  return (
    <Stage
      room={props.room} level={props.level} players={players} turn={turn} top={props.top}
      actions={open ? props.actions : <Btn kind="main" onClick={() => setOpen(true)}>{t.showMe}</Btn>}
    >
      {open ? (
        <Card key="open" class="dealt">{props.children}</Card>
      ) : (
        <Card key="shut" class="dealt"><h1 class="title">{t.cPass(nameOf(players, turn))}</h1><p class="line">{t.cPrivate}</p></Card>
      )}
    </Stage>
  );
}
