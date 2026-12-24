import type { Rng } from './rng';
import type { Ctx, Payment, PayKind, Player } from './types';

const HOUR = 60 * 60 * 1000;

/** Alcoholic sips one person can be handed in any rolling hour. After that the house pours water. */
export const SIPS_PER_HOUR = 6;
/** Water for the whole table after this long, or this many sips per drinker, whichever is first. */
export const WATER_EVERY_MS = 20 * 60 * 1000;
export const WATER_EVERY_SIPS = 3;

export const present = (players: Player[]): Player[] => players.filter((p) => !p.away);

/** False when either of the two asked, in private, not to be paired with the other. */
export const mayPair = (ctx: Ctx, a: string, b: string): boolean =>
  a !== b && !ctx.apart?.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
/** Whether the phone can still pick two people at this table, leaving `out` aside. */
export const anyPair = (ctx: Ctx, out?: string): boolean => {
  const here = present(ctx.players).filter((p) => p.id !== out);
  return here.some((a) => here.some((b) => mayPair(ctx, a.id, b.id)));
};

export function payKind(player: Player, ledger: Payment[], now: number): PayKind {
  if (player.role !== 'drinks') return 'soft';
  const recent = ledger.filter(
    (p) => p.playerId === player.id && p.kind === 'sip' && now - p.at < HOUR,
  ).length;
  return recent >= SIPS_PER_HOUR ? 'rest' : 'sip';
}

export function settle(ids: string[], players: Player[], ledger: Payment[], now: number): Payment[] {
  const next = [...ledger];
  for (const id of new Set(ids)) {
    const player = players.find((p) => p.id === id);
    if (player && !player.away) next.push({ playerId: id, at: now, kind: payKind(player, next, now) });
  }
  return next;
}

export function waterDue(players: Player[], ledger: Payment[], waterAt: number, now: number): boolean {
  if (now - waterAt >= WATER_EVERY_MS) return true;
  const drinkers = present(players).filter((p) => p.role === 'drinks').length;
  if (drinkers === 0) return false;
  const sips = ledger.filter((p) => p.kind === 'sip' && p.at >= waterAt).length;
  return sips >= drinkers * WATER_EVERY_SIPS;
}

/** Next person at the table after `id`, clockwise, skipping anyone who stepped away. */
export function after(players: Player[], id: string, skip: string[] = []): string {
  const i = Math.max(0, players.findIndex((p) => p.id === id));
  for (let k = 1; k <= players.length; k++) {
    const p = players[(i + k) % players.length]!;
    if (!p.away && !skip.includes(p.id)) return p.id;
  }
  return id;
}

/** The person just before `id`, the other way round the table. */
export const before = (players: Player[], id: string): string => after([...players].reverse(), id);

/** `id` if they are at the table, otherwise whoever is next. */
export function seated(players: Player[], id: string): string {
  const p = players.find((x) => x.id === id);
  return p && !p.away ? id : after(players, id);
}

/** Whose turn it is and who they get: `id`, or the next person round the table who may be paired with somebody. */
export function matched(ctx: Ctx, id: string, rng: Rng): [string, string] {
  const here = present(ctx.players);
  let who = seated(ctx.players, id);
  for (let i = 0; i < here.length; i++, who = after(ctx.players, who)) {
    const fit = here.filter((p) => mayPair(ctx, who, p.id));
    if (fit.length) return [who, fit[rng.int(fit.length)]!.id];
  }
  const rest = here.filter((p) => p.id !== who);
  return [who, rest[rng.int(rest.length)]!.id];
}
