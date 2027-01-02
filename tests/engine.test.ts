import { describe, expect, it } from 'vitest';
import { decks } from '../src/data/decks';
import * as bus from '../src/engine/bus';
import * as closing from '../src/engine/closing';
import * as dealer from '../src/engine/dealer';
import { SUITS, allowed, draw, heatOf } from '../src/engine/decks';
import { SIPS_PER_HOUR, after, payKind, settle, waterDue, WATER_EVERY_MS } from '../src/engine/house';
import * as call from '../src/engine/call';
import * as blindfold from '../src/engine/blindfold';
import * as spill from '../src/engine/spill';
import * as green from '../src/engine/green';
import * as duo from '../src/engine/duo';
import * as ladder from '../src/engine/ladder';
import * as mutual from '../src/engine/mutual';
import * as face from '../src/engine/face';
import * as mine from '../src/engine/mine';
import * as mission from '../src/engine/mission';
import * as readme from '../src/engine/readme';
import * as scale from '../src/engine/scale';
import * as baucua from '../src/engine/baucua';
import * as bomb from '../src/engine/bomb';
import * as ballot from '../src/engine/ballot';
import * as boss from '../src/engine/boss';
import * as bottle from '../src/engine/bottle';
import * as horse from '../src/engine/horse';
import * as informant from '../src/engine/informant';
import * as kings from '../src/engine/kings';
import * as liar from '../src/engine/liar';
import * as loaded from '../src/engine/loaded';
import * as loto from '../src/engine/loto';
import * as ludo from '../src/engine/ludo';
import * as mia from '../src/engine/mia';
import { Rng } from '../src/engine/rng';
import { fill } from '../src/play/games/TheBoss';
import { brief, briefAt, tidy } from '../src/play/names';
import * as pyramid from '../src/engine/pyramid';
import * as redblack from '../src/engine/redblack';
import { hidden, play, reseat, sealed, seenIn, start, waterServed, type Move } from '../src/engine/session';
import * as ship from '../src/engine/ship';
import * as split from '../src/engine/split';
import * as truth from '../src/engine/truth';
import * as threeman from '../src/engine/threeman';
import type { Card, Ctx, GameId, LimitTag, OptIn } from '../src/engine/types';
import * as werewolf from '../src/engine/werewolf';
import * as wheel from '../src/engine/wheel';
import * as xidach from '../src/engine/xidach';
import { MOVES, dress, four, legal, p, table } from './night';

describe('house rules', () => {
  it('never hands alcohol to a driver or a non-drinker', () => {
    const ledger = settle(['a', 'b', 'c', 'd'], four.players, [], 0);
    expect(ledger.map((x) => x.kind)).toEqual(['sip', 'soft', 'soft', 'sip']);
  });
  it('pours water after the hourly cap, then allows a sip again an hour later', () => {
    let ledger = settle([], four.players, [], 0);
    for (let i = 0; i < SIPS_PER_HOUR; i++) ledger = settle(['a'], four.players, ledger, i);
    expect(payKind(four.players[0]!, ledger, 10)).toBe('rest');
    expect(payKind(four.players[0]!, ledger, 3_600_000 + 10)).toBe('sip');
  });
  it('serves water on time or after enough sips', () => {
    expect(waterDue(four.players, [], 0, WATER_EVERY_MS)).toBe(true);
    let ledger = settle([], four.players, [], 0);
    for (let i = 0; i < 6; i++) ledger = settle([i % 2 ? 'a' : 'd'], four.players, ledger, 1);
    expect(waterDue(four.players, ledger, 0, 2)).toBe(true);
    expect(waterDue(four.players, ledger, 2, 3)).toBe(false);
  });
  it('skips people who stepped away', () => {
    expect(after([p('a'), p('b', 'drinks', true), p('c')], 'a')).toBe('c');
  });
});

describe('red or black', () => {
  const calls = (ctx: Ctx, color: 'red' | 'black') => {
    let s = redblack.init(ctx, 7);
    for (const x of ctx.players.slice(1)) s = redblack.move(s, { type: 'call', player: x.id, color }, ctx).state;
    return redblack.move(s, { type: 'flip' }, ctx).state;
  };
  it('dealer pays when the whole table misses, otherwise only the wrong callers', () => {
    const [r, b] = [calls(four, 'red'), calls(four, 'black')];
    const [miss, hit] = r.sweep ? [r, b] : [b, r];
    expect(miss.payers).toEqual(['a']);
    expect(hit.payers).toEqual([]);
  });
  it('a lone caller who misses pays for themselves', () => {
    const duo = table(p('a'), p('b'));
    const both = [calls(duo, 'red'), calls(duo, 'black')].map((s) => s.payers);
    expect(both).toContainEqual(['b']);
    expect(both).toContainEqual([]);
  });
  it('not calling is free', () => {
    const s = redblack.move(redblack.init(four, 1), { type: 'flip' }, four).state;
    expect(s.payers).toEqual([]);
  });
});

describe('ship, captain, crew', () => {
  it('boards strictly in order', () => {
    expect(ship.board(0, [6, 4, 3, 3, 1])).toEqual({ aboard: 1, loose: [4, 3, 3, 1] });
    expect(ship.board(1, [6, 5, 4, 1])).toEqual({ aboard: 3, loose: [6, 1] });
    expect(ship.board(0, [5, 4, 3, 2, 1])).toEqual({ aboard: 0, loose: [5, 4, 3, 2, 1] });
    expect(ship.board(0, [4, 5, 6, 6, 6])).toEqual({ aboard: 3, loose: [6, 6] });
  });
  const over = (scores: ship.Ship['scores']) => {
    const s: ship.Ship = { ...ship.init(four, 1), turn: 'd', phase: 'done', scores };
    return ship.move(s, { type: 'next' }, four).state;
  };
  it('lowest pays, ties share, a level table pays nothing', () => {
    expect(over({ a: 8, b: 0, c: 5, d: 9 }).payers).toEqual(['b']);
    expect(over({ a: 8, b: 3, c: 3, d: 9 }).payers).toEqual(['b', 'c']);
    expect(over({ a: 0, b: 0, c: 0, d: 0 }).payers).toEqual([]);
  });
  it('someone who sat out is never the loser', () => {
    expect(over({ a: 8, b: null, c: 5, d: 9 }).payers).toEqual(['c']);
    expect(over({ a: null, b: null, c: null, d: 2 }).payers).toEqual([]);
  });
});

describe('closing time', () => {
  it('stepping out is free and the phone never returns to that person', () => {
    let s = closing.move(closing.init(four, 3, decks.topics), { type: 'open' }, four, decks.topics).state;
    s = closing.move(s, { type: 'skip' }, four, decks.topics).state;
    for (let i = 0; i < 9; i++) {
      s = closing.move(s, { type: 'pass' }, four, decks.topics).state;
      expect(s.turn).not.toBe('a');
    }
  });
  it('shuts early with no payer when one person is left', () => {
    let s = closing.move(closing.init(four, 3, decks.topics), { type: 'open' }, four, decks.topics).state;
    for (let i = 0; i < 3; i++) s = closing.move(s, { type: 'skip' }, four, decks.topics).state;
    expect(s).toMatchObject({ phase: 'closed', payers: [] });
  });
  it('keeps the clock inside its window', () => {
    for (const f of [0, 0.5, 0.999]) {
      expect(closing.fuseMs(f, false)).toBeGreaterThanOrEqual(18_000);
      expect(closing.fuseMs(f, true)).toBeLessThanOrEqual(90_000);
    }
  });
});

describe('house dealer', () => {
  it('ends on the fourth King, with a toast at most', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let s = dealer.init(four, seed, decks.dealer);
      let turns = 0;
      while (s.phase !== 'end') {
        s = dealer.move(s, { type: 'draw' }, four, decks.dealer).state;
        s = dealer.move(s, { type: 'settle' }, four, decks.dealer).state;
        expect(++turns).toBeLessThanOrEqual(52);
      }
      expect(s.kings).toBe(4);
    }
  });
  it('takes a sip for a broken rule between cards, and the turn stays put', () => {
    const s = { ...dealer.init(four, 1, decks.dealer), rule: { id: 'rl01', by: 'a' } };
    let f = dealer.move(s, { type: 'foul' }, four, decks.dealer).state;
    f = dealer.move(f, { type: 'payer', player: 'd' }, four, decks.dealer).state;
    const o = dealer.move(f, { type: 'settle' }, four, decks.dealer);
    expect(o.paid).toEqual(['d']);
    expect(o.state).toMatchObject({ phase: 'back', turn: s.turn, payers: [], deck: s.deck });
    expect(dealer.move(dealer.init(four, 1, decks.dealer), { type: 'foul' }, four, decks.dealer).state.phase).toBe('back');
  });
  it('partners pay together', () => {
    const s = { ...dealer.init(four, 1, decks.dealer), pair: ['a', 'b'] as [string, string], payers: ['b'] };
    expect(dealer.payersOf(s, four).sort()).toEqual(['a', 'b']);
  });
});

describe('wheel of vice', () => {
  it('stops with the chosen segment under the lamp', () => {
    let s = wheel.init(four, 99);
    for (let i = 0; i < 200; i++) {
      s = wheel.move(s, { type: 'spin' }, four, decks.wheel).state;
      const under = Math.round((360 - (s.angle % 360)) / 45) % 8;
      expect(under).toBe(s.segment);
      s = wheel.move(s, { type: 'done' }, four, decks.wheel).state;
    }
  });
});

describe('private limits', () => {
  const tags: LimitTag[] = ['touch', 'flirt', 'ex', 'sex', 'perform', 'phone'];
  it('leave enough to play with even when every limit is on', () => {
    expect(allowed(decks.questions, tags).length).toBeGreaterThanOrEqual(15);
    expect(allowed(decks.wheel.dares, tags).length).toBeGreaterThanOrEqual(8);
    expect(allowed(decks.wheel.truths, tags).length).toBeGreaterThanOrEqual(8);
    expect(allowed(decks.paranoia, tags).length).toBeGreaterThanOrEqual(12);
    expect(allowed(decks.neverDark, tags).length).toBeGreaterThanOrEqual(12);
    expect(allowed(decks.ballot, tags).length).toBeGreaterThanOrEqual(10);
    expect(allowed(decks.bottle.truths, tags).length).toBeGreaterThanOrEqual(8);
    expect(allowed(decks.bottle.dares, tags).length).toBeGreaterThanOrEqual(5);
    expect(allowed(decks.boss, tags).length).toBeGreaterThanOrEqual(6);
    expect(allowed(decks.dice.deeds, tags).length).toBeGreaterThanOrEqual(3);
    expect(allowed(decks.readMe, tags).length).toBeGreaterThanOrEqual(12);
    expect(allowed(decks.face.lines, tags).length).toBeGreaterThanOrEqual(8);
    expect(allowed(decks.face.ways, tags).length).toBeGreaterThanOrEqual(8);
    expect(allowed(decks.missions, tags).length).toBeGreaterThanOrEqual(12);
    expect(allowed(decks.scale, tags).length).toBeGreaterThanOrEqual(10);
    for (const deck of [decks.mutual, decks.ladder, decks.duo, decks.blind, decks.spill, decks.light.asks, decks.light.dares]) expect(allowed(deck, tags).length).toBeGreaterThanOrEqual(10);
  });
  it('cover every card that is plainly about love, kisses or touching', () => {
    const all = [decks.questions, decks.wheel.truths, decks.wheel.dares, decks.paranoia, decks.neverDark, decks.ballot, decks.bottle.truths, decks.bottle.dares, decks.boss, decks.dice.deeds, decks.readMe, decks.face.lines, decks.face.ways, decks.missions, decks.scale, decks.mutual, decks.ladder, decks.duo, decks.blind, decks.spill, decks.light.asks, decks.light.dares, decks.light.last].flat();
    const love = /\b(exe?s?|crush|dat(e|ing|es)|kiss(ed|es)?|break-up|lover|relationship|single|flirt\w*|seduc\w*)\b/i;
    expect(all.filter((q) => love.test(q.en) && !q.tags?.some((t) => ['ex', 'flirt', 'sex'].includes(t))).map((q) => q.id)).toEqual([]);
  });
  it('a card that asks for hands, a kiss or clothes says so, and only sits in a deck that checks', () => {
    const asks = [decks.wheel.dares, decks.bottle.dares, decks.boss, decks.dice.deeds, decks.dice.spots].flat();
    const rest = [decks.questions, decks.wheel.truths, decks.wheel.toasts, decks.paranoia, decks.neverDark, decks.ballot, decks.bottle.truths, decks.readMe, decks.face.lines, decks.face.ways, decks.missions, decks.scale].flat();
    expect(rest.filter((q) => q.needs).map((q) => q.id)).toEqual([]);
    const bare = /\b(lips|lap|thighs?|waist|stomach|nibble|lick|undoes|striptease|kisses (?!.*hand)|^kiss|take (one thing|something) off|takes? one thing off)\b/i;
    // Words about it, or a look, are not the thing itself.
    const talk = ['wd34'];
    expect(asks.filter((q) => bare.test(q.en) && !q.needs && !talk.includes(q.id)).map((q) => q.id)).toEqual([]);
    for (const q of asks) if (q.needs?.includes('strip') && !/top|layer|button|spins/.test(q.en)) expect(q.en).toMatch(/underwear/i);
  });
  it('nobody is dealt a hand, a kiss or a bare shoulder they did not say yes to', () => {
    // a and b kiss, b and c take things off, d said nothing at all.
    const ctx: Ctx = { ...four, ok: { kiss: ['a', 'b'], strip: ['b', 'c'], grope: ['a', 'b', 'c'] } };
    const yes = (ids: (string | undefined)[], q?: { needs?: OptIn[] }) => (q?.needs ?? []).every((n) => ids.every((id) => ctx.ok![n]!.includes(id!)));
    const all = [decks.wheel.dares, decks.bottle.dares, decks.boss, decks.dice.deeds, decks.dice.spots].flat();
    const card = (id?: string) => all.find((q) => q.id === id);
    const met = new Set<OptIn>();
    const see = (ids: (string | undefined)[], id?: string) => { expect(yes(ids, card(id))).toBe(true); card(id)?.needs?.forEach((n) => met.add(n)); };
    for (let seed = 1; seed <= 40; seed++) {
      let w = wheel.init(ctx, seed), b = bottle.init(ctx, seed), o = boss.init(ctx, seed, decks.boss), l = loaded.init(ctx, seed);
      for (let i = 0; i < 40; i++) {
        w = wheel.move(w, { type: 'spin' }, ctx, decks.wheel).state;
        see(w.whom ? [w.turn, w.whom] : [w.turn], w.promptId);
        if (card(w.promptId)?.en.includes('{p}')) expect(w.whom && w.whom !== w.turn).toBe(true);
        w = wheel.move(w, { type: 'done' }, ctx, decks.wheel).state;
        b = bottle.move(bottle.move(b, { type: 'spin' }, ctx, decks.bottle).state, { type: 'choose', kind: 'dares' }, ctx, decks.bottle).state;
        see(card(b.promptId)!.en.includes('{p}') ? [b.turn, b.target] : [b.turn], b.promptId);
        b = bottle.move(b, { type: 'done' }, ctx, decks.bottle).state;
        for (const id of o.offers) see(o.targets, id);
        o = boss.move(o, { type: 'done' }, ctx, decks.boss).state;
        l = loaded.move(l, { type: 'roll' }, ctx, decks.dice).state;
        see([l.turn, l.whom], l.deed); see([l.turn, l.whom], l.spot);
        l = loaded.move(loaded.move(l, { type: 'lock' }, ctx, decks.dice).state, { type: 'done' }, ctx, decks.dice).state;
      }
    }
    expect([...met].sort()).toEqual(['grope', 'kiss', 'strip']);
  });
  it('the tame cards stay in the box until a table has left a lot out', () => {
    for (const deck of [decks.boss, decks.wheel.dares, decks.dice.deeds]) {
      expect(allowed(deck, []).some((q) => q.spare)).toBe(false);
      expect(allowed(deck, tags).some((q) => q.spare)).toBe(true);
    }
  });
  it('a barred prompt is never drawn', () => {
    const ctx: Ctx = { ...four, limits: ['touch', 'flirt', 'ex'] };
    for (const id of ['truth-or-drink', 'wheel-of-vice'] as GameId[]) {
      let r = start(id, ctx, 5, 0);
      const pool = [...decks.questions, ...decks.wheel.dares, ...decks.wheel.truths];
      for (let i = 0; i < 300; i++) {
        const g = r.game;
        const shown = g.id === 'truth-or-drink' ? g.questionId : g.id === 'wheel-of-vice' ? g.promptId : undefined;
        const tagged = pool.find((q) => q.id === shown)?.tags ?? [];
        expect(tagged.some((t) => ctx.limits.includes(t))).toBe(false);
        r = play(r, (id === 'wheel-of-vice' && i % 2 === 0 ? { type: 'spin' } : { type: 'skip' }) as Move, ctx, i);
      }
    }
  });
});

describe('would you rather', () => {
  const votes = (v: string) => {
    const ctx = table(...[...v].map((_, i) => p(`p${i}`)));
    let s = split.init('would-you-rather', ctx, 1, decks.rather);
    [...v].forEach((side, i) => { if (side !== '-') s = split.move(s, { type: 'call', player: `p${i}`, side: side as 'a' | 'b' }, ctx, decks.rather).state; });
    return split.move(s, { type: 'reveal' }, ctx, decks.rather).state.payers;
  };
  it('the smaller side pays; ties and full agreement are free', () => {
    expect(votes('aab')).toEqual(['p2']);
    expect(votes('abbb-')).toEqual(['p0']);
    expect(votes('aabb')).toEqual([]);
    expect(votes('aaaa')).toEqual([]);
    expect(votes('----')).toEqual([]);
  });
});

describe('big or small', () => {
  it('reads three dice the way tai xiu does', () => {
    expect(split.readDice([1, 1, 2])).toBe('a');
    expect(split.readDice([4, 5, 1])).toBe('a');
    expect(split.readDice([4, 6, 1])).toBe('b');
    expect(split.readDice([6, 6, 5])).toBe('b');
    expect(split.readDice([3, 3, 3])).toBe('triple');
  });
  it('the person with the dice cannot call', () => {
    const s = split.move(split.init('big-or-small', four, 1, []), { type: 'call', player: 'a', side: 'a' }, four, []).state;
    expect(s.calls).toEqual({});
  });
});

describe('bau cua', () => {
  it('goes round everyone except the bowl, then pays only the misses', () => {
    for (let seed = 1; seed < 60; seed++) {
      let s = baucua.init(four, seed);
      for (const symbol of ['deer', 'crab', 'fish'] as const) s = baucua.move(s, { type: 'pick', symbol }, four).state;
      expect(baucua.picking(s, four)).toBeUndefined();
      expect(s.picks).toEqual({ b: 'deer', c: 'crab', d: 'fish' });
      s = baucua.move(s, { type: 'lift' }, four).state;
      const misses = ['b', 'c', 'd'].filter((id) => !s.dice!.includes(s.picks[id]!));
      expect(s.payers).toEqual(misses.length ? misses : ['a']);
    }
  });
  it('a lone pick that hits costs the bowl nothing', () => {
    for (let seed = 1; seed < 60; seed++) {
      let s = baucua.move(baucua.init(four, seed), { type: 'pick', symbol: 'deer' }, four).state;
      for (let i = 0; i < 2; i++) s = baucua.move(s, { type: 'pass-pick' }, four).state;
      expect(baucua.move(s, { type: 'lift' }, four).state.payers).not.toContain('a');
    }
  });
});

describe('number bomb', () => {
  it('closes in on the hidden number and never leaves it outside', () => {
    for (let seed = 1; seed < 200; seed++) {
      let s = bomb.init(four, seed);
      let guard = 0;
      while (s.phase === 'guess' && guard++ < 100) {
        expect(s.secret).toBeGreaterThanOrEqual(s.low);
        expect(s.secret).toBeLessThanOrEqual(s.high);
        const by = s.turn;
        s = bomb.move(s, { type: 'guess', n: Math.floor((s.low + s.high) / 2) }, four).state;
        if (s.phase === 'boom') expect(s.payers).toEqual([by]);
      }
      expect(s.phase).toBe('boom');
    }
  });
  it('with one number left, skipping ends the round for free and the next person opens', () => {
    const last = { ...bomb.init(four, 1), low: 40, high: 40, secret: 40, aim: 40 };
    const s = bomb.move(last, { type: 'skip' }, four).state;
    expect(s).toMatchObject({ phase: 'boom', payers: [], turn: 'b' });
    expect(bomb.move(s, { type: 'settle' }, four)).toMatchObject({ paid: [], state: { phase: 'guess', turn: 'b' } });
  });
  it('does not always suggest the middle', () => {
    expect(new Set(Array.from({ length: 30 }, (_, i) => bomb.init(four, i).aim)).size).toBeGreaterThan(10);
  });
  it('ignores a number outside the range', () => {
    const s = { ...bomb.init(four, 1), low: 40, high: 60 };
    expect(bomb.move(s, { type: 'guess', n: 61 }, four).state).toBe(s);
  });
});

describe('the informant', () => {
  const dealt = (seed: number) => {
    let s = informant.init(four, seed, decks.words);
    for (let i = 0; i < 4; i++) s = informant.move(s, { type: 'seen' }, four, decks.words).state;
    return s;
  };
  it('shows the phone to everyone once, then talks', () => {
    const s = dealt(3);
    expect([...s.seen].sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(s.phase).toBe('talk');
  });
  it('a wrong accusation costs everyone but the informant', () => {
    const s = dealt(5);
    const wrong = ['a', 'b', 'c', 'd'].find((id) => id !== s.informant)!;
    const r = informant.move(s, { type: 'accuse', player: wrong }, four, decks.words).state;
    expect(r.payers).toHaveLength(3);
    expect(r.payers).not.toContain(s.informant);
  });
  it('caught, the informant can still get out by naming the word', () => {
    const c = informant.move(dealt(5), { type: 'accuse', player: dealt(5).informant }, four, decks.words).state;
    expect(informant.move(c, { type: 'guessed', right: true }, four, decks.words).state.payers).toEqual([]);
    expect(informant.move(c, { type: 'guessed', right: false }, four, decks.words).state.payers).toEqual([c.informant]);
  });
  it('deals again if somebody leaves mid-round', () => {
    const s = dealt(5);
    const gone: Ctx = { ...four, players: four.players.map((q) => (q.id === s.informant ? { ...q, away: true } : q)) };
    const r = informant.reseat(s, gone, decks.words);
    expect(r.phase).toBe('deal');
    expect(r.informant).not.toBe(s.informant);
  });
});

describe('secret ballot', () => {
  it('never lets anybody work out for certain how the others voted, whatever they said themselves', () => {
    for (let votes = 2; votes <= 12; votes++) {
      // Every total each true count can lead to.
      const from = new Map<number, Set<number>>();
      for (let yes = 0; yes <= votes; yes++)
        for (let seed = 0; seed < 60; seed++) {
          const total = yes + ballot.houseYes(yes, votes, new Rng(seed));
          from.set(total, (from.get(total) ?? new Set()).add(yes));
        }
      for (const [, counts] of from)
        for (const mine of [0, 1]) {
          const others = [...counts].map((yes) => yes - mine).filter((n) => n >= 0 && n <= votes - 1);
          expect(others.length).toBeGreaterThanOrEqual(2);
        }
    }
  });
  const vote = (rows: [boolean | null, number | null][]) => {
    let s = ballot.init(four, 2, decks.ballot);
    for (const [yes, bet] of rows) s = ballot.move(s, { type: 'ballot', yes, bet }, four, decks.ballot).state;
    return s;
  };
  it('keeps the count and nothing about who said what', () => {
    const s = vote([[true, 1], [false, 2], [true, 2], [null, null]]);
    expect(s.phase).toBe('result');
    expect(s.yes).toBe(2);
    expect(s.votes).toBe(3);
    expect(JSON.stringify(s)).not.toMatch(/true|false|null/);
  });
  it('the furthest guess pays, a blank guess never does, and level guesses are free', () => {
    const s = vote([[true, 0], [true, 0], [true, 0], [true, 4]]);
    expect(s.total).toBe(4);
    expect(s.payers).toEqual(['a', 'b', 'c']);
    expect(vote([[true, 4], [true, 4], [true, 4], [true, 4]]).payers).toEqual([]);
    expect(vote([[true, 3], [true, 3], [true, 3], [true, null]]).payers).toEqual([]);
  });
});

describe('the boss', () => {
  it('never orders the boss about, and always picks two different people', () => {
    let s = boss.init(four, 3, decks.boss);
    for (let i = 0; i < 300; i++) {
      expect(s.targets).not.toContain(s.turn);
      expect(new Set(s.targets).size).toBe(2);
      expect(new Set(s.offers).size).toBe(3);
      const last = s.turn;
      s = boss.move(s, { type: 'done' }, four, decks.boss).state;
      expect(s.turn).not.toBe(last);
    }
  });
  it('writes the order out properly', () => {
    expect(fill('{a} proposes to {b}. {b} must answer.', 'number 3', 'number 1')).toBe('Number 3 proposes to number 1. Number 1 must answer.');
  });
});

describe('spin the bottle', () => {
  it('points at the person it picks, never at whoever spun', () => {
    let s = bottle.init(four, 8);
    for (let i = 0; i < 200; i++) {
      const by = s.turn;
      s = bottle.move(s, { type: 'spin' }, four, decks.bottle).state;
      expect(s.target).not.toBe(by);
      expect(['a', 'b', 'c', 'd'][Math.round((s.angle % 360) / 90) % 4]).toBe(s.target);
      s = bottle.move(s, { type: 'done' }, four, decks.bottle).state;
      expect(s.turn).not.toBe(by);
    }
  });
});

describe('loaded dice', () => {
  it('drops the faces somebody ruled out', () => {
    const ctx: Ctx = { ...four, limits: ['touch', 'flirt'] };
    let s = loaded.init(ctx, 4);
    for (let i = 0; i < 200; i++) {
      s = loaded.move(s, { type: 'skip' }, ctx, decks.dice).state;
      s = loaded.move(s, { type: 'roll' }, ctx, decks.dice).state;
      if (i % 2) s = loaded.move(s, { type: 'reroll' }, ctx, decks.dice).state;
      expect(decks.dice.deeds.find((d) => d.id === s.deed)?.tags?.some((t) => ctx.limits.includes(t)) ?? false).toBe(false);
      expect(s.whom).not.toBe(s.turn);
    }
  });
  const go = (s: loaded.Loaded, ctx: Ctx, ...ms: loaded.LoadedMove[]) => ms.reduce((x, m) => loaded.move(x, m, ctx, decks.dice).state, s);
  it('keeps what was kept, throws the rest once, and never lands on something one of them said no to', () => {
    const ctx: Ctx = { ...four, ok: { kiss: ['a', 'b'], grope: ['a', 'b', 'c'] } };
    const of = (id?: string) => [...decks.dice.deeds, ...decks.dice.spots].find((x) => x.id === id)!;
    for (let seed = 1; seed < 300; seed++) for (const die of ['deed', 'spot', 'whom'] as const) {
      const one = go({ ...loaded.init(ctx, seed), played: 9 }, ctx, { type: 'roll' }, { type: 'keep', die });
      const two = go(one, ctx, { type: 'reroll' });
      expect(two[die]).toBe(one[die]);
      for (const x of [of(two.deed), of(two.spot)]) for (const n of x.needs ?? []) for (const id of [two.turn, two.whom!]) expect(ctx.ok![n]).toContain(id);
      expect(go(two, ctx, { type: 'reroll' })).toBe(two);
    }
    const all = go(loaded.init(four, 3), four, { type: 'roll' }, { type: 'keep', die: 'deed' }, { type: 'keep', die: 'spot' }, { type: 'keep', die: 'whom' });
    expect(go(all, four, { type: 'reroll' })).toBe(all);
  });
  it('only people who called it wrong pay, never the two of them, and a no stays a no', () => {
    const s = go(loaded.init(four, 3), four, { type: 'roll' }, { type: 'lock' });
    const [x, y] = ['a', 'b', 'c', 'd'].filter((id) => id !== s.turn && id !== s.whom) as [string, string];
    const bets = go(s, four, { type: 'side', player: x, yes: true }, { type: 'side', player: y, yes: false }, { type: 'side', player: s.turn, yes: true }, { type: 'side', player: s.whom!, yes: true });
    expect(go(bets, four, { type: 'done' })).toMatchObject({ phase: 'result', did: true, payers: [y], played: 1 });
    expect(go(bets, four, { type: 'refuse' })).toMatchObject({ phase: 'result', did: false, payers: [x], played: 0 });
    expect(go(s, four, { type: 'refuse' })).toMatchObject({ phase: 'idle', payers: [] });
    for (const type of ['refuse', 'reroll'] as const) expect(sealed({ game: bets, ledger: [], waterAt: 0, water: false }, { type })).toBe(true);
  });
});

describe('people who asked not to be paired', () => {
  const ctx: Ctx = { ...four, apart: [['a', 'b'], ['a', 'c']] };
  const apart = (x?: string, y?: string) => ctx.apart!.some((q) => q.includes(x!) && q.includes(y!));
  it('are never put in one order by the boss, or on one throw of the dice', () => {
    for (let seed = 0; seed < 40; seed++) {
      let b = boss.init(ctx, seed, decks.boss);
      let l = loaded.init(ctx, seed);
      for (let i = 0; i < 40; i++) {
        expect(apart(...b.targets)).toBe(false);
        b = boss.move(b, { type: 'done' }, ctx, decks.boss).state;
        l = loaded.move(l, { type: 'roll' }, ctx, decks.dice).state;
        expect(apart(l.turn, l.whom)).toBe(false);
        l = loaded.move(loaded.move(l, { type: 'lock' }, ctx, decks.dice).state, { type: 'done' }, ctx, decks.dice).state;
      }
    }
  });
  it('are never given to each other in the games that pick two people', () => {
    for (let seed = 0; seed < 40; seed++) {
      let f = face.init(ctx, seed, decks.face);
      let n = scale.init(ctx, seed, decks.scale);
      let m = mission.init(ctx, seed, decks.missions);
      for (let i = 0; i < 40; i++) {
        expect(apart(f.turn, f.target)).toBe(false);
        expect(apart(n.turn, n.guesser)).toBe(false);
        for (const [id, j] of Object.entries(m.jobs)) expect(apart(id, j.target)).toBe(false);
        f = face.move(f, { type: 'settle' }, ctx, decks.face).state;
        n = scale.move(n, { type: 'skip' }, ctx, decks.scale).state;
        m = mission.move(m, { type: 'skip' }, ctx, decks.missions).state;
      }
    }
  });
  it('never get a bottle dare about each other', () => {
    let s = bottle.init(ctx, 5);
    let met = 0;
    for (let i = 0; i < 400; i++) {
      s = bottle.move(s, { type: 'spin' }, ctx, decks.bottle).state;
      const pair = apart(s.turn, s.target);
      s = bottle.move(s, { type: 'choose', kind: 'dares' }, ctx, decks.bottle).state;
      const text = decks.bottle.dares.find((d) => d.id === s.promptId)!;
      if (pair) met++;
      if (pair) expect(text.en + text.vi).not.toContain('{p}');
      s = bottle.move(s, { type: 'done' }, ctx, decks.bottle).state;
    }
    expect(met).toBeGreaterThan(20);
  });
});

describe('horse race', () => {
  const s4 = table(p('a'), p('b'), p('c'), p('d'));
  const race = (seed: number) => {
    let s = horse.init(s4, seed);
    for (const suit of ['heart', 'heart', 'spade'] as const) s = horse.move(s, { type: 'back', suit }, s4).state;
    s = horse.move(s, { type: 'pass-pick' }, s4).state;
    s = horse.move(s, { type: 'run', on: true }, s4).state;
    for (let i = 0; s.phase === 'race'; i++) {
      expect(i).toBeLessThan(41);
      s = horse.move(s, { type: 'step' }, s4).state;
    }
    return s;
  };
  it('always has a winner, and never a horse that could not have won', () => {
    for (let seed = 1; seed < 400; seed++) {
      const s = race(seed);
      expect(horse.fair(s.track)).toBe(true);
      expect(s.at[s.winner!]).toBe(horse.FINISH);
      expect([...s.track, ...s.deck].every((c) => c.rank !== 1)).toBe(true);
    }
  });
  it('lets each backer of the winner give one sip, never to themselves', () => {
    let seed = 1;
    while (race(seed).winner !== 'heart') seed++;
    let s = horse.move(race(seed), { type: 'settle' }, s4).state;
    expect(s.givers).toEqual(['a', 'b']);
    expect(horse.move(s, { type: 'payer', player: 'a' }, s4).state.payers).toEqual([]);
    s = horse.move(horse.move(s, { type: 'payer', player: 'c' }, s4).state, { type: 'payer', player: 'd' }, s4).state;
    const first = horse.move(s, { type: 'settle' }, s4);
    expect(first.paid).toEqual(['d']);
    expect(first.state.givers).toEqual(['b']);
    const last = horse.move(first.state, { type: 'skip' }, s4);
    expect(last.paid).toEqual([]);
    expect(last.state).toMatchObject({ phase: 'pick', turn: 'b', bets: {} });
  });
});

describe('three man', () => {
  const s4 = table(p('a'), p('b'), p('c'), p('d'));
  const on = (x: Partial<threeman.ThreeMan>): threeman.ThreeMan => ({ ...threeman.init(s4, 1), phase: 'result', man: 'c', ...x });
  it('reads the dice: 3 is the hat, 7 is left, 11 is right, and one roll costs one sip', () => {
    const who = (...d: number[]) => threeman.read(d, 'a', 'b', s4).map((w) => `${w.id} ${w.for}`);
    expect(who(3, 5)).toEqual(['b three']);
    expect(who(1, 2)).toEqual(['b three']);
    expect(who(5, 2)).toEqual(['b seven']);
    expect(who(3, 4)).toEqual(['b three', 'b seven']);
    expect(who(6, 5)).toEqual(['d eleven']);
    expect(who(4, 4)).toEqual([]);
    let s = on({ phase: 'roll', turn: 'a', man: 'b' });
    for (let seed = 1; seed < 500; seed++) {
      const r = threeman.move({ ...s, seed }, { type: 'roll' }, s4).state;
      expect(new Set(r.payers).size).toBe(r.payers.length);
    }
  });
  it('counts a skip after a miss as the next person’s', () => {
    expect(threeman.move({ ...threeman.init(s4, 1), dice: [5] }, { type: 'skip' }, s4).state).toMatchObject({ turn: 'c', dice: [], phase: 'hat' });
    expect(threeman.move(threeman.init(s4, 1), { type: 'skip' }, s4).state.turn).toBe('b');
  });
  it('hats the first person to roll a three', () => {
    let s = threeman.init(s4, 9);
    while (s.phase === 'hat') s = threeman.move(s, { type: 'roll' }, s4).state;
    expect(s.dice).toEqual([3]);
    expect(s.man).toBe(s.turn);
  });
  it('keeps the dice while a roll does something, and passes them when it does not', () => {
    expect(threeman.move(on({ dice: [6, 5], why: [{ id: 'd', for: 'eleven' }], payers: ['d'] }), { type: 'settle' }, s4)).toMatchObject({ paid: ['d'], state: { phase: 'roll', turn: 'a' } });
    expect(threeman.move(on({ dice: [6, 2] }), { type: 'settle' }, s4).state).toMatchObject({ phase: 'roll', turn: 'b' });
  });
  it('sends a double on: another double comes back to the sender', () => {
    const pass = threeman.move(on({ dice: [4, 4] }), { type: 'settle' }, s4).state;
    expect(pass.phase).toBe('pass');
    const double = threeman.move(pass, { type: 'hand', player: 'd' }, s4).state;
    const seen = new Set<string>();
    for (let seed = 1; seed < 200; seed++) {
      const s = threeman.move({ ...double, seed }, { type: 'roll' }, s4).state;
      const again = s.dice[2] === s.dice[3];
      expect(s.payers).toEqual([again ? 'a' : 'd']);
      seen.add(s.payers[0]!);
    }
    expect(seen.size).toBe(2);
  });
  it('moves the hat after three hits or a three of their own, and ends after three heads', () => {
    expect(threeman.move(on({ dice: [3, 5], hits: 2, payers: ['c'], why: [{ id: 'c', for: 'three' }] }), { type: 'settle' }, s4).state.phase).toBe('roll');
    expect(threeman.move(on({ dice: [3, 5], hits: 3, payers: ['c'], why: [{ id: 'c', for: 'three' }] }), { type: 'settle' }, s4).state.phase).toBe('hand');
    let s = threeman.move(on({ turn: 'c', dice: [3, 5], hits: 1, payers: ['c'], why: [{ id: 'c', for: 'three' }] }), { type: 'settle' }, s4).state;
    expect(s.phase).toBe('hand');
    expect(threeman.move(s, { type: 'hand', player: 'c' }, s4).state.phase).toBe('hand');
    expect(threeman.move(s, { type: 'hand', player: 'a' }, s4).state).toMatchObject({ phase: 'roll', man: 'a', hits: 0, moves: 1 });
    // Nobody is asked to give the hat away when there is no turn left to wear it in.
    expect(threeman.move(on({ turn: 'c', dice: [3, 5], hits: 1, moves: 2, payers: ['c'], why: [{ id: 'c', for: 'three' }] }), { type: 'settle' }, s4).state.phase).toBe('end');
  });
});

describe('kings cup', () => {
  const s4 = table(p('a'), p('b'), p('c'), p('d'));
  const draw = (rank: number, x: Partial<kings.Kings> = {}) => kings.move({ ...kings.init(s4, 1), deck: [{ suit: 'spade', rank }], ...x }, { type: 'draw' }, s4).state;
  it('has the whole table on an ace and the fourth King, and only the drawer on a three', () => {
    expect(draw(1).payers).toHaveLength(4);
    expect(draw(3).payers).toEqual(['a']);
    expect(draw(13).payers).toEqual([]);
    const last = draw(13, { kings: 3 });
    expect(last.payers).toHaveLength(4);
    expect(kings.move(last, { type: 'settle' }, s4).state.phase).toBe('end');
  });
  it('makes mates pay together until the next eight', () => {
    const s = kings.move(draw(8), { type: 'partner', player: 'c' }, s4).state;
    expect(kings.payersOf({ ...s, payers: ['c'] }, s4).sort()).toEqual(['a', 'c']);
    expect(draw(8, { pair: ['a', 'c'] }).pair).toBeUndefined();
  });
  it('keeps thumb, rule and questions with whoever drew them last, and lets them cost a sip between cards', () => {
    expect(draw(5, { thumb: 'c' }).thumb).toBe('a');
    let s = kings.move(draw(12), { type: 'settle' }, s4).state;
    expect(s).toMatchObject({ asker: 'a', turn: 'b', phase: 'back' });
    s = kings.move(kings.move(s, { type: 'foul' }, s4).state, { type: 'payer', player: 'd' }, s4).state;
    expect(kings.move(s, { type: 'settle' }, s4)).toMatchObject({ paid: ['d'], state: { phase: 'back', turn: 'b' } });
    expect(kings.move(kings.init(s4, 1), { type: 'foul' }, s4).state.phase).toBe('back');
  });
});

describe('mia', () => {
  const s3 = table(p('a'), p('b'), p('c'));
  const on = (x: Partial<mia.Mia>): mia.Mia => ({ ...mia.init(s3, 1), ...x });
  it('ranks the scores: singles, then doubles, then Mia', () => {
    expect(mia.SCORES).toHaveLength(21);
    expect(mia.higher(65)).toEqual([11, 22, 33, 44, 55, 66, 21]);
    expect(mia.higher(66)).toEqual([21]);
    expect(mia.higher(21)).toEqual([]);
    for (let seed = 1; seed < 200; seed++) expect(mia.SCORES).toContain(mia.init(s3, seed).score);
  });
  it('only takes a claim that beats the last one', () => {
    const s = on({ said: 53, by: 'c' });
    expect(mia.move(s, { type: 'say', value: 53 }, s3).state).toBe(s);
    expect(mia.move(s, { type: 'say', value: 61 }, s3).state).toMatchObject({ phase: 'face', said: 61, by: 'a', turn: 'b' });
  });
  it('charges whoever was wrong, and lets them shake first', () => {
    const face = (score: number, said: number) => mia.move(on({ phase: 'face', score, said, by: 'a', turn: 'b' }), { type: 'doubt' }, s3).state;
    expect(face(41, 63).payers).toEqual(['a']);
    expect(face(63, 63).payers).toEqual(['b']);
    expect(face(21, 66).payers).toEqual(['b']);
    expect(mia.move(face(41, 63), { type: 'settle' }, s3)).toMatchObject({ paid: ['a'], state: { phase: 'claim', turn: 'a', payers: [] } });
    expect(mia.move(face(41, 63), { type: 'settle' }, s3).state.said).toBeUndefined();
  });
  it('gives nothing to beat after Mia: fold or look', () => {
    const s = on({ phase: 'face', said: 21, score: 43, by: 'a', turn: 'b' });
    expect(mia.move(s, { type: 'trust' }, s3).state).toBe(s);
    expect(mia.move(s, { type: 'fold' }, s3).state).toMatchObject({ phase: 'open', folded: true, payers: ['b'] });
    expect(mia.move(s, { type: 'doubt' }, s3).state.payers).toEqual(['a']);
  });
  it('starts over once everyone has passed on a claim', () => {
    let s = on({ phase: 'face', said: 63, by: 'a', turn: 'b' });
    s = mia.move(s, { type: 'skip' }, s3).state;
    expect(s).toMatchObject({ phase: 'face', turn: 'c', said: 63 });
    const fresh = mia.move(s, { type: 'skip' }, s3);
    expect(fresh).toMatchObject({ state: { phase: 'claim', turn: 'a', again: true }, between: true });
    expect(mia.move(fresh.state, { type: 'say', value: 31 }, s3).state.again).toBeUndefined();
    expect(mia.move(mia.init(s3, 1), { type: 'skip' }, s3).state.again).toBeUndefined();
  });
});

describe('liar’s dice', () => {
  const s3 = table(p('a'), p('b'), p('c'));
  const on = (x: Partial<liar.Liar>): liar.Liar => ({ ...liar.init(s3, 1), turn: 'b', by: 'a', hands: { a: [1, 2, 4, 4, 6], b: [2, 3, 3, 5, 5], c: [1, 1, 4, 5, 6] }, ...x });
  it('counts ones as anything', () => {
    expect(liar.tally(on({}), 4)).toBe(6);
    expect(liar.tally(on({}), 1)).toBe(3);
  });
  it('only takes a higher bid, and never more dice than there are', () => {
    const s = on({ bid: { n: 5, face: 4 } });
    const ok = (n: number, face: number) => liar.raises(s, { n, face });
    expect([ok(5, 4), ok(5, 3), ok(4, 6), ok(5, 5), ok(6, 1), ok(15, 2), ok(16, 2), ok(6, 7)]).toEqual([false, false, false, true, true, true, false, false]);
  });
  it('charges the caller when there are enough, the bidder when there are not', () => {
    const call = (n: number) => liar.move(on({ bid: { n, face: 4 } }), { type: 'call-bluff' }, s3).state;
    expect(call(6).payers).toEqual(['b']);
    expect(call(7).payers).toEqual(['a']);
    expect(liar.move(call(7), { type: 'settle' }, s3)).toMatchObject({ paid: ['a'], state: { phase: 'bid', turn: 'a' } });
  });
  it('says so when a bid goes all the way round and the dice are shaken again', () => {
    const s = liar.move(on({ bid: { n: 5, face: 4 } }), { type: 'skip' }, s3).state;
    expect(s).toMatchObject({ turn: 'c', bid: { n: 5 } });
    const fresh = liar.move(s, { type: 'skip' }, s3).state;
    expect(fresh).toMatchObject({ phase: 'bid', turn: 'a', again: true });
    expect(fresh.bid).toBeUndefined();
    expect(liar.move(fresh, { type: 'bid', n: 1, face: 2 }, s3).state.again).toBeUndefined();
  });
  it('keeps going round the people who hold dice, and starts over when the bidder leaves', () => {
    const more = table(p('a'), p('b'), p('new'), p('c'));
    expect(liar.move(on({ bid: { n: 2, face: 4 } }), { type: 'bid', n: 3, face: 4 }, more).state.turn).toBe('c');
    const gone = liar.reseat(on({ bid: { n: 2, face: 4 } }), table(p('a', 'drinks', true), p('b'), p('c')));
    expect(gone.bid).toBeUndefined();
    expect(Object.keys(gone.hands)).toEqual(['b', 'c']);
  });
});

describe('xi dach', () => {
  const s3 = table(p('a'), p('b'), p('c'));
  const cards = (...ranks: number[]): Card[] => ranks.map((rank, i) => ({ rank, suit: SUITS[i % 4]! }));
  const w = (...ranks: number[]) => xidach.worth(cards(...ranks));
  it('counts an ace as 1, 10 or 11 and knows the special hands', () => {
    expect(w(1, 1)).toMatchObject({ kind: 'aces' });
    expect(w(1, 12)).toMatchObject({ kind: 'natural', points: 21 });
    expect(w(1, 9)).toEqual({ kind: 'points', points: 20 });
    expect(w(1, 1, 9)).toEqual({ kind: 'points', points: 21 });
    expect(w(1, 13, 5)).toEqual({ kind: 'points', points: 16 });
    expect(w(1, 4, 7)).toEqual({ kind: 'points', points: 21 });
    expect(w(10, 9, 5)).toEqual({ kind: 'bust', points: 24 });
    expect(w(2, 3, 4, 2, 5).kind).toBe('five');
    expect(w(2, 3, 4, 2, 10)).toEqual({ kind: 'points', points: 21 });
    expect(w(1, 10, 10)).toEqual({ kind: 'points', points: 21 });
  });
  it('ranks two aces, xi dach, ngu linh, then points, and calls two busts level', () => {
    const line = [w(1, 1), w(1, 13), w(2, 2, 3, 3, 4), w(10, 13, 1), w(10, 8), w(10, 8, 9)];
    for (let i = 1; i < line.length; i++) expect(xidach.versus(line[i - 1]!, line[i]!)).toBeGreaterThan(0);
    expect(xidach.versus(w(10, 9, 9), w(10, 10, 2))).toBe(0);
    expect(xidach.versus(w(10, 8), w(9, 9))).toBe(0);
  });
  it('makes 16 the least anyone can stand on, and stops at five cards or 21', () => {
    expect([xidach.mayStand(cards(10, 5)), xidach.mayStand(cards(10, 6)), xidach.mayStand(cards(10, 5, 9))]).toEqual([false, true, true]);
    expect([xidach.mayHit(cards(10, 6)), xidach.mayHit(cards(10, 5, 6)), xidach.mayHit(cards(2, 2, 2, 2, 2)), xidach.mayHit(cards(1, 10))]).toEqual([true, false, false, false]);
  });
  const on = (a: number[], b: number[], c: number[]): xidach.XiDach => ({ ...xidach.init(s3, 1), phase: 'play', dealer: 'a', turn: 'a', out: [], payers: [], hands: { a: cards(...a), b: cards(...b), c: cards(...c) } });
  it('compares everyone with the dealer, who pays one sip at most', () => {
    const over = (s: xidach.XiDach) => xidach.move(s, { type: 'stand' }, s3).state.payers;
    expect(over(on([10, 8], [10, 7], [10, 9]))).toEqual(['b', 'a']);
    expect(over(on([10, 8], [10, 9], [10, 10]))).toEqual(['a']);
    expect(over(on([10, 8, 9], [10, 9, 9], [10, 6]))).toEqual(['a']);
    expect(over(on([10, 8], [9, 9], [8, 10]))).toEqual([]);
    expect(over({ ...on([10, 8], [10, 7], [10, 9]), out: ['b'] })).toEqual(['a']);
  });
  it('plays round to the dealer, then deals from the next person', () => {
    let seed = 1;
    while (xidach.init(s3, seed).phase !== 'play') seed++;
    let s = xidach.init(s3, seed);
    const { dealer } = s;
    const seen: string[] = [];
    while (s.phase === 'play') {
      if (seen[seen.length - 1] !== s.turn) seen.push(s.turn);
      s = xidach.move(s, { type: xidach.mayStand(s.hands[s.turn]!) ? 'stand' : 'hit' }, s3).state;
    }
    expect(seen).toHaveLength(3);
    expect(seen[2]).toBe(dealer);
    expect(xidach.move(s, { type: 'settle' }, s3).state.dealer).not.toBe(dealer);
  });
});

describe('pyramid', () => {
  const s3 = table(p('a'), p('b'), p('c'));
  const looked = () => {
    let s = pyramid.init(s3, 3);
    for (let i = 0; i < 3; i++) s = pyramid.move(s, { type: 'seen' }, s3).state;
    return s;
  };
  const claim = (has: boolean) => {
    const s = looked();
    const rank = s.tower[0]!.rank;
    const hand: Card[] = [{ rank: has ? rank : (rank % 13) + 1, suit: 'spade' }];
    const c = pyramid.move({ ...s, hands: { ...s.hands, b: hand } }, { type: 'claim', player: 'b' }, s3).state;
    return pyramid.move(c, { type: 'hand', player: 'c' }, s3).state;
  };
  it('deals four each and fifteen on the table, with nothing dealt twice', () => {
    const s = pyramid.init(s3, 3);
    const all = [...s.tower, ...Object.values(s.hands).flat()].map((c) => c.suit + c.rank);
    expect(all).toHaveLength(27);
    expect(new Set(all).size).toBe(27);
    expect(looked()).toMatchObject({ phase: 'up', at: 0, turn: 'a' });
  });
  it('charges whoever was wrong, and puts a proven card aside', () => {
    const honest = pyramid.move(claim(true), { type: 'call-bluff' }, s3).state;
    expect(honest).toMatchObject({ payers: ['c'], hands: { b: [] } });
    expect(honest.proof).toBeDefined();
    expect(honest.shown).toEqual({ b: [honest.tower[0]!.rank] });
    const bluff = pyramid.move(claim(false), { type: 'call-bluff' }, s3).state;
    expect(bluff.payers).toEqual(['b']);
    expect(bluff.proof).toBeUndefined();
    expect(pyramid.move(claim(false), { type: 'take' }, s3).paid).toEqual(['c']);
  });
  it('lets each person claim a card once, and ends after the fifteenth', () => {
    let s = pyramid.move(claim(true), { type: 'take' }, s3).state;
    expect(pyramid.claimants(s, s3)).toEqual(['a', 'c']);
    for (let i = 0; i < 14; i++) s = pyramid.move(s, { type: 'next-card' }, s3).state;
    expect(s).toMatchObject({ phase: 'up', at: 14 });
    expect(pyramid.claimants(s, s3)).toHaveLength(3);
    expect(pyramid.move(s, { type: 'next-card' }, s3).state.phase).toBe('end');
  });
});

describe('ride the bus', () => {
  const s3 = table(p('a'), p('b'), p('c'));
  const c = (rank: number, suit: Card['suit'] = 'spade'): Card => ({ rank, suit });
  it('has aces high, the same number wrong, and the edges outside', () => {
    expect([bus.isRight('red', c(5, 'heart'), []), bus.isRight('red', c(5), [])]).toEqual([true, false]);
    expect([bus.isRight('high', c(1), [c(13)]), bus.isRight('high', c(9), [c(9)]), bus.isRight('low', c(9), [c(9)])]).toEqual([true, false, false]);
    expect([bus.isRight('in', c(7), [c(9), c(4)]), bus.isRight('in', c(4), [c(9), c(4)]), bus.isRight('out', c(4), [c(9), c(4)]), bus.isRight('out', c(7), [c(9), c(4)])]).toEqual([true, false, true, false]);
    expect(bus.isRight('club', c(4, 'club'), [])).toBe(true);
  });
  /** Everyone answers, nobody pays, and the pyramid is turned to the top. */
  const toTheStop = (seed: number) => {
    let s = bus.init(s3, seed);
    while (s.phase === 'guess' || s.phase === 'shown') s = bus.move(s, s.phase === 'guess' ? { type: 'answer-card', pick: bus.ANSWERS[s.q]![0]! } : { type: 'settle' }, s3).state;
    expect(Object.values(s.hands).map((h) => h.length)).toEqual([4, 4, 4]);
    const held = Object.values(s.hands).flat().length;
    let laid = 0;
    while (s.phase === 'tower' || s.phase === 'lay') {
      if (s.phase === 'lay') laid++;
      s = bus.move(s, s.phase === 'tower' ? { type: 'next-card' } : { type: 'settle' }, s3).state;
    }
    expect(Object.values(s.hands).flat().length).toBe(held - laid);
    return s;
  };
  it('puts whoever holds the most on the bus, the lowest draw if they are level', () => {
    for (let seed = 1; seed < 120; seed++) {
      const s = toTheStop(seed);
      expect(s.phase).toBe('stop');
      const most = Math.max(...Object.values(s.hands).map((h) => h.length));
      expect(s.hands[s.turn]).toHaveLength(most);
      if (s.tie) expect(Object.values(s.tie).every((x) => (x.rank === 1 ? 14 : x.rank) >= (s.tie![s.turn]!.rank === 1 ? 14 : s.tie![s.turn]!.rank))).toBe(true);
    }
  });
  it('stops after three misses, sends a miss back to the first question, and ends on four in a row', () => {
    let made = 0;
    for (let seed = 1; seed < 200; seed++) {
      let s = bus.move(toTheStop(seed), { type: 'board' }, s3).state;
      let paid = 0;
      for (let i = 0; s.phase !== 'end'; i++) {
        expect(i).toBeLessThan(30);
        if (s.phase === 'ride') {
          expect(s.run).toHaveLength(s.q);
          s = bus.move(s, { type: 'answer-card', pick: bus.ANSWERS[s.q]![i % 2]! }, s3).state;
        } else {
          const o = bus.move(s, { type: 'settle' }, s3);
          paid += o.paid!.length;
          s = o.state;
        }
      }
      expect(paid).toBe(s.misses);
      if (s.misses < bus.MISSES) made++;
      else expect(s.misses).toBe(bus.MISSES);
    }
    expect(made).toBeGreaterThan(5);
  });
  it('lets a right answer give a sip away, but not to yourself', () => {
    const s: bus.Bus = { ...bus.init(s3, 1), phase: 'shown', right: true };
    expect(bus.move(s, { type: 'payer', player: 'a' }, s3).state.payers).toEqual([]);
    expect(bus.move(bus.move(s, { type: 'payer', player: 'c' }, s3).state, { type: 'settle' }, s3).paid).toEqual(['c']);
  });
});

describe('werewolf', () => {
  const town = (n: number) => table(...Array.from({ length: n }, (_, i) => p(`p${i}`)));
  const dealt = (n: number, seed = 1) => {
    const ctx = town(n);
    let s = werewolf.move(werewolf.init(ctx, seed), { type: 'narrator', player: 'p0' }, ctx).state;
    s = werewolf.move(s, { type: 'deal-roles' }, ctx).state;
    const seen: string[] = [];
    while (s.phase === 'deal') {
      seen.push(s.turn);
      s = werewolf.move(s, { type: 'seen' }, ctx).state;
    }
    return { ctx, s, seen };
  };
  const count = (s: werewolf.Werewolf, r: werewolf.WolfRole) => Object.values(s.roles).filter((x) => x === r).length;
  it('deals the pack the rules promise, and none to the narrator', () => {
    for (const [n, wolves, seer, guard] of [[7, 1, 0, 0], [8, 1, 0, 0], [9, 1, 1, 0], [10, 2, 1, 0], [11, 2, 1, 1], [15, 2, 1, 1], [16, 3, 1, 1], [18, 3, 1, 1]] as const) {
      const { s, seen } = dealt(n);
      expect([count(s, 'wolf'), count(s, 'seer'), count(s, 'guard')]).toEqual([wolves, seer, guard]);
      expect(Object.keys(s.roles)).toHaveLength(n - 1);
      expect(seen).toHaveLength(n - 1);
      expect(new Set(seen).size).toBe(n - 1);
      expect(seen).not.toContain('p0');
      expect(s).toMatchObject({ phase: 'night', turn: 'p0', night: 1 });
    }
  });
  const night = (s: werewolf.Werewolf, ctx: Ctx, picks: Partial<Record<werewolf.WolfRole, string>>) => {
    for (const role of werewolf.awake(s)) {
      if (picks[role]) s = werewolf.move(s, { type: 'point', player: picks[role]! }, ctx).state;
      s = werewolf.move(s, { type: 'wake-next' }, ctx).state;
    }
    return s;
  };
  it('takes whoever the wolves point at, unless the guard was there first', () => {
    const { ctx, s } = dealt(11);
    const v = werewolf.having(s, 'villager')[0]!;
    expect(night(s, ctx, { wolf: v })).toMatchObject({ phase: 'dawn', lost: v, payers: [v], gone: [v] });
    const safe = night(s, ctx, { wolf: v, guard: v });
    expect(safe).toMatchObject({ phase: 'dawn', payers: [], gone: [] });
    expect(safe.lost).toBeUndefined();
  });
  it('gives the seer one look, and never lets wolves point at a wolf', () => {
    const { ctx, s } = dealt(11);
    const [w1, w2] = werewolf.having(s, 'wolf');
    let n = werewolf.move(s, { type: 'wake-next' }, ctx).state;
    expect(werewolf.move(n, { type: 'point', player: w2! }, ctx).state).toBe(n);
    n = werewolf.move(n, { type: 'wake-next' }, ctx).state;
    n = werewolf.move(n, { type: 'point', player: w1! }, ctx).state;
    expect(werewolf.move(n, { type: 'point', player: w2! }, ctx).state.picks.seer).toBe(w1);
  });
  it('ends when the last wolf is out, or when wolves equal the rest', () => {
    const { ctx, s } = dealt(7);
    const wolf = werewolf.having(s, 'wolf')[0]!;
    let day = werewolf.move(night(s, ctx, {}), { type: 'settle' }, ctx).state;
    expect(day.phase).toBe('day');
    const caught = werewolf.move(werewolf.move(day, { type: 'point', player: wolf }, ctx).state, { type: 'vote-out' }, ctx).state;
    expect(caught.payers).toEqual([wolf]);
    expect(werewolf.move(caught, { type: 'settle' }, ctx)).toMatchObject({ paid: [wolf], state: { phase: 'end', winner: 'village' } });
    let x = s;
    for (let i = 0; i < 12 && x.phase !== 'end'; i++) {
      const v = werewolf.having(x, 'villager')[0]!;
      if (x.phase === 'night') x = night(x, ctx, { wolf: v });
      else x = werewolf.move(x, { type: x.phase === 'day' ? 'skip' : 'settle' }, ctx).state;
    }
    expect(x).toMatchObject({ phase: 'end', winner: 'wolves' });
    expect(werewolf.alive(x)).toHaveLength(2);
  });
  it('carries on when a player goes home, and starts over when the narrator does', () => {
    const { ctx, s } = dealt(11);
    const v = werewolf.having(s, 'villager')[0]!;
    const without = (id: string) => ({ ...ctx, players: ctx.players.map((q) => (q.id === id ? { ...q, away: true } : q)) });
    expect(werewolf.reseat(s, without(v))).toMatchObject({ phase: 'night', gone: [v], payers: [] });
    expect(werewolf.reseat(s, without('p0'))).toMatchObject({ phase: 'host', roles: {} });
  });
});

describe('decks that warm up', () => {
  const bold = {
    questions: decks.questions, 'wheel truths': decks.wheel.truths, 'wheel dares': decks.wheel.dares, 'bottle truths': decks.bottle.truths, 'bottle dares': decks.bottle.dares,
    ballot: decks.ballot, paranoia: decks.paranoia, 'after dark': decks.neverDark, boss: decks.boss, 'read me': decks.readMe, 'straight face': decks.face.lines, missions: decks.missions, scale: decks.scale, 'its mutual': decks.mutual, 'how far': decks.ladder, 'just us two': decks.duo, blindfold: decks.blind, 'strip or spill': decks.spill, 'light asks': decks.light.asks, 'light dares': decks.light.dares,
  };
  it.each(Object.entries(bold))('%s: every card says how bold it is, and no step is thin', (_, deck) => {
    expect(deck.filter((c) => !c.heat)).toEqual([]);
    for (const h of [1, 2, 3]) expect(deck.filter((c) => c.heat === h && !c.spare).length).toBeGreaterThanOrEqual(6);
  });
  const heat = (id?: string) => decks.questions.find((q) => q.id === id)!.heat!;
  it('open warm, and go all the way once everybody has had a turn', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let r = start('truth-or-drink', four, seed, 0);
      const seen: number[] = [];
      for (let i = 0; i < 40; i++) {
        if (r.game.id === 'truth-or-drink') seen.push(heat(r.game.questionId));
        r = { ...play(r, { type: 'answer' }, four, i), water: false };
      }
      expect(Math.max(...seen.slice(0, 4))).toBeLessThanOrEqual(2);
      expect(seen).toContain(3);
    }
  });
  it('stay where they are for a table that keeps skipping', () => {
    let r = start('truth-or-drink', four, 3, 0);
    for (let i = 0; i < 20; i++) {
      if (r.game.id === 'truth-or-drink') expect(heat(r.game.questionId)).toBeLessThanOrEqual(2);
      r = play(r, { type: 'skip' }, four, i);
    }
  });
  it('never repeat a card before the deck is through', () => {
    const rng = new Rng(4);
    let used: string[] = [];
    const size = allowed(decks.questions, []).length;
    for (let i = 0; i < size; i++) {
      const d = draw(decks.questions, used, [], rng, heatOf(i, four.players));
      expect(used).not.toContain(d.id);
      used = d.used;
    }
    expect(used).toHaveLength(size);
  });
  it('bring back what was shown longest ago, and never two thirds of the deck that is still fresh in mind', () => {
    const rng = new Rng(9);
    const size = allowed(decks.questions, []).length;
    let used: string[] = [];
    for (let i = 0; i < size * 4; i++) {
      const recent = used.slice(-Math.floor((size * 2) / 3) + 1);
      const d = draw(decks.questions, used, [], rng, 3);
      expect(recent).not.toContain(d.id);
      used = d.used;
    }
    expect(used).toHaveLength(size);
  });
  it('do not come back when the same game is started again', () => {
    const MOVE: [GameId, string, (g: any) => string[]][] = [
      ['truth-or-drink', 'answer', (g) => [g.questionId]], ['never-have-i-ever', 'settle', (g) => [g.promptId]], ['most-likely-to', 'settle', (g) => [g.promptId]],
      ['the-informant', 'skip', (g) => [g.wordId]], ['closing-time', 'topic', (g) => [g.topicId]], ['paranoia', 'skip', (g) => [g.questionId]], ['the-boss', 'skip', (g) => g.offers], ['how-far', 'skip', (g) => g.rungs],
    ];
    for (const [id, type, cards] of MOVE) for (let seed = 1; seed < 20; seed++) {
      let r = start(id, four, seed, 0);
      const first = new Set<string>();
      const n = ['the-boss', 'how-far'].includes(id) ? 1 : 5;
      for (let i = 0; i < n; i++) { cards(r.game).forEach((c) => first.add(c)); if (i < n - 1) r = play(r, { type } as Move, four, 0); }
      let again = start(id, four, seed + 500, 0, [], 0, seenIn(r.game));
      for (let i = 0; i < n; i++) { cards(again.game).forEach((c) => expect(first, id).not.toContain(c)); if (i < n - 1) again = play(again, { type } as Move, four, 0); }
    }
  });
  it('still open warm when every mild card has been seen', () => {
    const heat = new Map(decks.questions.map((c) => [c.id, c.heat]));
    const mild = decks.questions.filter((c) => c.heat !== 3).map((c) => c.id);
    for (let seed = 1; seed < 40; seed++) expect(heat.get((start('truth-or-drink', four, seed, 0, [], 0, { all: mild }).game as truth.Truth).questionId)).toBeLessThan(3);
  });
});

describe('read me', () => {
  const told = (calls: Record<string, 'a' | 'b'>) => {
    let s = readme.move(readme.init(four, 5, decks.readMe), { type: 'lock', side: 'a' }, four, decks.readMe).state;
    for (const [player, side] of Object.entries(calls)) s = readme.move(s, { type: 'call', player, side }, four, decks.readMe).state;
    return readme.move(s, { type: 'reveal' }, four, decks.readMe).state;
  };
  it('whoever misread them pays, an open book pays for being read, and no guess costs nothing', () => {
    expect(told({ b: 'a', c: 'b', d: 'b' }).payers).toEqual(['c', 'd']);
    expect(told({ b: 'a', c: 'a' }).payers).toEqual(['a']);
    expect(told({}).payers).toEqual([]);
  });
  it('the person being read has no guess of their own', () => expect(told({ a: 'b', b: 'a' }).calls).toEqual({ b: 'a' }));
  it('swapping keeps the turn and brings a question they have not seen', () => {
    const s = readme.init(four, 5, decks.readMe);
    const n = readme.move(s, { type: 'swap' }, four, decks.readMe).state;
    expect(n.turn).toBe(s.turn);
    expect(n.questionId).not.toBe(s.questionId);
  });
  it('every question has two answers to pick from', () => expect(decks.readMe.filter((q) => q.picks?.length !== 2)).toEqual([]));
});

describe('straight face', () => {
  it('only the two of them can pay, and both can', () => {
    let s = face.init(four, 2, decks.face);
    const other = ['a', 'b', 'c', 'd'].find((id) => id !== s.turn && id !== s.target)!;
    for (const player of [other, s.turn, s.target]) s = face.move(s, { type: 'payer', player }, four, decks.face).state;
    expect(face.move(s, { type: 'settle' }, four, decks.face).paid).toEqual([s.turn, s.target]);
  });
});

describe('on a scale', () => {
  const said = (n: number) => {
    const s = scale.move({ ...scale.init(four, 2, decks.scale), number: 7 }, { type: 'seen' }, four, decks.scale).state;
    return scale.move(s, { type: 'guess', n }, four, decks.scale).state;
  };
  it('one out is close enough; further out and they both pay', () => {
    for (const n of [6, 7, 8]) expect(said(n).payers).toEqual([]);
    for (const n of [1, 5, 9]) expect(said(n).payers).toEqual([said(n).turn, said(n).guesser]);
  });
  it('gives every number its chance', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => scale.init(four, i * 7919 + 1, decks.scale).number));
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it('every topic says what a 1 and a 10 are', () => expect(decks.scale.filter((q) => q.picks?.length !== 2)).toEqual([]));
});

describe('secret mission', () => {
  const go = (s: mission.Mission, m: mission.MissionMove, ctx = four) => mission.move(s, m, ctx, decks.missions).state;
  const live = (ctx = four, seed = 3) => {
    let s = mission.init(ctx, seed, decks.missions);
    while (s.phase === 'deal') s = go(s, { type: 'seen' }, ctx);
    return s;
  };
  it('gives everybody a mission of their own, never about themselves', () => {
    for (let seed = 0; seed < 60; seed++) {
      const s = live(four, seed);
      expect(Object.keys(s.jobs).sort()).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(Object.values(s.jobs).map((j) => j.id)).size).toBe(4);
      for (const [id, j] of Object.entries(s.jobs)) expect(j.target).not.toBe(id);
    }
  });
  it('done, the one it was about pays; caught, the owner does; and only the owner gets a new one', () => {
    const s = go(live(), { type: 'mine', player: 'c' });
    const job = { id: 'sm01', target: 'd' };
    const own: mission.Mission = { ...s, jobs: { ...s.jobs, c: job } };
    expect(go(own, { type: 'report', found: false }).payers).toEqual(['d']);
    const caught = go(own, { type: 'report', found: true });
    expect(caught.payers).toEqual(['c']);
    const next = go(caught, { type: 'settle' });
    expect(next).toMatchObject({ phase: 'deal', turn: 'c', todo: ['c'] });
    expect(next.jobs.c!.id).not.toBe('sm01');
    for (const id of ['a', 'b', 'd']) expect(next.jobs[id]).toEqual(own.jobs[id]);
  });
  it('one about the whole table is paid by everybody else', () => {
    const s = go(live(), { type: 'mine', player: 'a' });
    expect(go({ ...s, jobs: { ...s.jobs, a: { id: 'sm41' } } }, { type: 'report', found: false }).payers).toEqual(['b', 'c', 'd']);
  });
  it('when somebody leaves, only whoever was after them gets a new mission', () => {
    const s = live(four, 8);
    const gone: Ctx = { ...four, players: four.players.map((q) => (q.id === 'd' ? { ...q, away: true } : q)) };
    const n = mission.reseat(s, gone, decks.missions);
    for (const id of ['a', 'b', 'c']) {
      expect(n.jobs[id]!.target).not.toBe('d');
      if (s.jobs[id]!.target !== 'd') expect(n.jobs[id]).toEqual(s.jobs[id]);
    }
    expect(n.jobs.d).toBeUndefined();
  });
  it('a private wish means new missions for everybody, so nobody can tell whose it was', () => {
    const s = live(four, 8);
    const wish: Ctx = { ...four, apart: [['a', s.jobs.a!.target ?? 'b']] };
    for (const n of [go(s, { type: 'skip' }, wish), mission.reseat({ ...s, jobs: { ...s.jobs, a: { id: 'sm01', target: wish.apart![0]![1]! } } }, wish, decks.missions)]) {
      expect(n).toMatchObject({ phase: 'deal', todo: ['a', 'b', 'c', 'd'] });
      expect(n.jobs.a!.target).not.toBe(wish.apart![0]![1]);
    }
  });
});

describe('one thing turned over for everybody', () => {
  it('counts from 5 to 15, and one person pays', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) seen.add(call.move(call.init('finger-of-fate', four, i * 7919 + 1), { type: 'turn-over' }, four, decks.letters).state.number!);
    expect([Math.min(...seen), Math.max(...seen), seen.size]).toEqual([5, 15, 11]);
    let s = call.move(call.init('two-letters', four, 1), { type: 'turn-over' }, four, decks.letters).state;
    for (const player of ['a', 'c']) s = call.move(s, { type: 'payer', player }, four, decks.letters).state;
    expect(call.move(s, { type: 'settle' }, four, decks.letters).paid).toEqual(['c']);
  });
  it('has two letters in both languages, and no pair twice', () => {
    for (const lang of ['en', 'vi'] as const) {
      for (const c of decks.letters) expect(c[lang]).toMatch(/^\p{Lu}+ \p{Lu}+$/u);
      expect(new Set(decks.letters.map((c) => c[lang])).size).toBe(decks.letters.length);
    }
  });
});

describe('loto', () => {
  const s4 = table(p('a'), p('b'), p('c'), p('d'));
  const round = (seed: number, ctx = s4) => {
    let s = loto.init(ctx, seed);
    for (let i = 0; s.phase !== 'won'; i++) {
      expect(i).toBeLessThan(80);
      s = loto.move(s, { type: s.phase === 'call' ? 'ball' : 'settle' }, ctx).state;
    }
    return s;
  };
  it('gives everybody five numbers of their own, from five different tens', () => {
    for (let seed = 1; seed < 200; seed++) {
      const { rows } = loto.init(table(...'abcdefgh'.split('').map((id) => p(id))), seed);
      const all = Object.values(rows).flat();
      expect(all).toHaveLength(40);
      expect(new Set(all).size).toBe(40);
      expect(all.every((n) => n >= 1 && n <= 90)).toBe(true);
      for (const row of Object.values(rows)) {
        expect([...row].sort((x, y) => x - y)).toEqual(row);
        expect(new Set(row.map((n) => Math.min(8, Math.floor(n / 10)))).size).toBe(5);
      }
    }
  });
  it('ends on the first full row, and everybody level on the most gaps drinks', () => {
    for (let seed = 1; seed < 300; seed++) {
      const s = round(seed);
      expect(loto.blanks(s, s.winner!)).toBe(0);
      const gaps = 'abcd'.split('').map((id) => loto.blanks(s, id));
      expect(gaps.filter((n) => n === 0)).toHaveLength(1);
      expect(s.payers).toEqual('abcd'.split('').filter((_, i) => gaps[i] === Math.max(...gaps)));
    }
  });
  it('swapping a clue costs nothing and puts that number at the bottom of the bag', () => {
    const s = loto.init(s4, 3);
    const o = loto.move(s, { type: 'skip' }, s4);
    expect(o.paid ?? []).toEqual([]);
    expect(o.state.turn).toBe(s.turn);
    expect(o.state.bag).toEqual([...s.bag.slice(1), s.bag[0]]);
    expect(o.state.called).toEqual([]);
  });
  it('gives whoever shouted first one more square, once a clue, and the called number stays on the screen', () => {
    const s = loto.move(loto.init(s4, 3), { type: 'ball' }, s4).state;
    const n = s.called.at(-1);
    const o = loto.move(s, { type: 'bonus', player: 'b' }, s4).state;
    expect(o.called.at(-1)).toBe(n);
    expect(loto.blanks(o, 'b')).toBe(loto.blanks(s, 'b') - 1);
    expect(o.bonus).toEqual({ to: 'b', n: o.called.at(-2) });
    expect(o.bag).not.toContain(o.bonus!.n);
    expect(loto.move(o, { type: 'bonus', player: 'c' }, s4).state).toBe(o);
    expect(loto.move(o, { type: 'settle' }, s4).state).toMatchObject({ phase: 'call', bonus: undefined });
    // Nothing to give before the number is out.
    const start = loto.init(s4, 3);
    expect(loto.move(start, { type: 'bonus', player: 'b' }, s4).state).toBe(start);
  });
  it('can be won on that extra square', () => {
    let s = loto.init(s4, 3);
    for (let i = 0; s.phase !== 'won'; i++) {
      expect(i).toBeLessThan(20);
      s = loto.move(s, { type: 'ball' }, s4).state;
      s = loto.move(s, { type: 'bonus', player: 'b' }, s4).state;
      if (s.phase !== 'won') s = loto.move(s, { type: 'settle' }, s4).state;
    }
    expect(s.payers).not.toContain(s.winner);
    expect(loto.blanks(s, s.winner!)).toBe(0);
  });
  it('hardly repeats a clue in the first rounds of a night', () => {
    let s = loto.init(s4, 11);
    const read: number[] = [];
    for (let r = 0; r < 3; r++) {
      while (s.phase !== 'won') {
        s = loto.move(s, { type: s.phase === 'call' ? 'ball' : 'settle' }, s4).state;
        if (s.phase !== 'call') read.push(s.called.at(-1)!);
      }
      s = loto.move(s, { type: 'settle' }, s4).state;
    }
    expect(new Set(read).size).toBe(read.length);
  });
  it('deals new rows after a win, whether the round was drunk or skipped, and the next one reads', () => {
    const s = round(5);
    const drunk = loto.move(s, { type: 'settle' }, s4);
    const passed = loto.move(s, { type: 'skip' }, s4);
    expect(drunk.paid).toEqual(s.payers);
    expect(passed.paid).toEqual([]);
    expect(drunk.state).toEqual(passed.state);
    expect(drunk.state).toMatchObject({ phase: 'call', called: [] });
    expect(drunk.state.turn).not.toBe(s.turn);
  });
  it('takes the numbers along when somebody leaves', () => {
    let s = loto.init(s4, 9);
    for (let i = 0; i < 4; i++) s = loto.move(loto.move(s, { type: 'ball' }, s4).state, { type: 'settle' }, s4).state;
    const gone = s.rows.b!;
    const left = loto.reseat(s, table(p('a'), p('b', 'drinks', true), p('c'), p('d')));
    expect(Object.keys(left.rows).sort()).toEqual(['a', 'c', 'd']);
    expect([...left.bag, ...left.called].some((n) => gone.includes(n))).toBe(false);
    // Every number left in the bag still belongs to somebody.
    expect(left.bag.every((n) => loto.holder(left, n))).toBe(true);
  });
});

describe('ludo', () => {
  const s4 = table(p('a'), p('b'), p('c'), p('d'));
  /** A board with the horses put where a test wants them, and the next roll already known. */
  const board = (at: ludo.Ludo['at'], die: number): ludo.Ludo => ({ ...ludo.init(s4, 1), at, die, phase: 'pick' });
  const away: [number, number] = [ludo.YARD, ludo.YARD];
  it('starts with both horses out, on four squares nobody shares', () => {
    const s = ludo.init(s4, 1);
    expect(s.at).toEqual([[0, 7], [0, 7], [0, 7], [0, 7]]);
    expect(new Set(s.at.flatMap((pair, c) => pair.map((v) => ludo.square(c, v)))).size).toBe(8);
  });
  it('never puts two horses on one square, always ends, and only somebody who kicks drinks', () => {
    for (let seed = 1; seed < 150; seed++) {
      let s = ludo.init(s4, seed);
      for (let i = 0; s.phase !== 'end'; i++) {
        expect(i).toBeLessThan(900);
        const can = ludo.options(s);
        const o = ludo.move(s, s.phase === 'roll' ? { type: 'roll' } : s.phase === 'pick' ? { type: 'ride', horse: can[(seed + i) % can.length]!.horse } : { type: 'settle' });
        expect(o.state).not.toBe(s);
        if (o.paid?.length) expect(o.paid).toEqual([s.last!.who]);
        expect(s.phase === 'kick').toBe(!!o.paid);
        s = o.state;
        const on = s.at.flatMap((pair, c) => pair.map((v) => ludo.square(c, v))).filter((x) => x !== undefined);
        expect(new Set(on).size).toBe(on.length);
      }
      expect(s.payers).toEqual([]);
      expect(s.at.flat().filter((v) => v === ludo.HOME)).toHaveLength(1);
    }
  });
  it('sends a horse back to its yard when another lands on it, and the rider who kicked drinks', () => {
    // Red stands three short of the second teal horse, which is on teal's fourth square.
    const s = board([[11, 0], [0, 4], away, away], 3);
    const kick = ludo.move(s, { type: 'ride', horse: 0 }).state;
    expect(kick).toMatchObject({ phase: 'kick', payers: ['a'], last: { did: 'kick', ride: { hit: { colour: 1, horse: 1 } } } });
    expect(kick.at[1]).toEqual([0, ludo.YARD]);
    expect(ludo.move(kick, { type: 'settle' })).toMatchObject({ paid: ['a'], state: { phase: 'roll', turn: 'b' } });
    expect(ludo.move(kick, { type: 'skip' })).toMatchObject({ paid: [], state: { phase: 'roll', turn: 'b' } });
  });
  it('lets nobody land on their own horse, and only a 1 or a 6 leave the yard', () => {
    expect(ludo.options(board([[0, 4], away, away, away], 4)).map((o) => o.horse)).toEqual([1]);
    for (let v = 1; v <= 6; v++) expect(ludo.options(board([away, [0, 4], away, away], v)).length).toBe(ludo.lucky(v) ? 1 : 0);
  });
  it('asks even when the only way is home, and a number too big still gets there', () => {
    const s = board([[40, 36], away, away, away], 4);
    expect(ludo.options(s)).toEqual([{ horse: 0, from: 40, to: ludo.HOME, hit: undefined }]);
    expect(ludo.move(s, { type: 'ride', horse: 0 }).state).toMatchObject({ phase: 'end', last: { did: 'home', who: 'a' }, payers: [] });
    // Rolled for real: it waits for a tap.
    for (let seed = 1; seed < 80; seed++) {
      const rolled = ludo.move({ ...ludo.init(s4, seed), at: [[43, 42], [0, 4], [0, 4], [0, 4]] }, { type: 'roll' }).state;
      expect(rolled.phase).toBe('pick');
    }
  });
  it('has a lane of its own before the house: counted, and out of reach', () => {
    // Red is on its last square of the track, five short of the house, with teal right behind.
    const s = board([[39, ludo.YARD], [28, ludo.YARD], away, away], 3);
    const inside = ludo.move(s, { type: 'ride', horse: 0 }).state;
    expect(inside.at[0]).toEqual([42, ludo.YARD]);
    expect(ludo.square(0, 42)).toBeUndefined();
    for (let v = 1; v <= 6; v++) expect(ludo.options({ ...inside, turn: 'b', phase: 'pick' }, v).some((o) => o.hit)).toBe(false);
  });
  it('gives somebody who sits down before the first roll a colour of their own', () => {
    const three = table(p('a'), p('b'), p('c'));
    const s = ludo.reseat(ludo.init(three, 1), s4);
    expect(s.crews).toEqual([['a'], ['b'], ['c'], ['d']]);
    expect(s.at[3]).toEqual([0, 7]);
    // Once the horses are moving, they share.
    const later = ludo.reseat(ludo.move(ludo.init(three, 1), { type: 'roll' }).state, s4);
    expect(later.crews).toEqual([['a', 'd'], ['b'], ['c'], []]);
  });
  it('puts eight people on four colours, and a colour carries on when one of its two leaves', () => {
    const eight = table(...'abcdefgh'.split('').map((id) => p(id)));
    const s = ludo.init(eight, 1);
    expect(s.crews).toEqual([['a', 'e'], ['b', 'f'], ['c', 'g'], ['d', 'h']]);
    const gone = ludo.reseat(s, { ...eight, players: eight.players.map((x) => (x.id === 'a' ? { ...x, away: true } : x)) });
    expect(gone).toMatchObject({ turn: 'e', crews: [['e'], ['b', 'f'], ['c', 'g'], ['d', 'h']] });
    expect(gone.at).toEqual(s.at);
    const both = ludo.reseat(gone, { ...eight, players: eight.players.map((x) => (['a', 'e'].includes(x.id) ? { ...x, away: true } : x)) });
    expect(both.at[0]).toEqual(away);
    expect(both.turn).toBe('b');
  });
});

describe('gold mine', () => {
  const s4 = table(p('a'), p('b'), p('c'), p('d'));
  const walk = (seed: number, out: (s: mine.Mine) => string[] = () => []) => {
    let s = mine.init(s4, seed);
    const seen = [s];
    for (let i = 0; s.phase !== 'end'; i++) {
      expect(i).toBeLessThan(200);
      if (s.phase === 'walk') for (const player of out(s)) s = mine.move(s, { type: 'leave', player }, s4).state;
      s = mine.move(s, { type: s.phase === 'walk' ? 'flip' : 'settle' }, s4).state;
      seen.push(s);
    }
    return seen;
  };
  it('opens every cave with two heaps of gold', () => {
    for (let seed = 1; seed < 100; seed++) for (const s of walk(seed)) if (s.path.length === 2) expect(s.path.every((c) => c.gold)).toBe(true);
  });
  it('the second danger of a kind ends the cave, and only the people inside drink', () => {
    for (let seed = 1; seed < 200; seed++) for (const s of walk(seed, (x) => (x.path.length === 4 ? ['a', 'b'] : []))) {
      if (s.phase !== 'caught') continue;
      const kinds = s.path.flatMap((c) => c.danger ?? []);
      expect(new Set(kinds).size).toBe(kinds.length - 1);
      expect(kinds.indexOf(kinds.at(-1)!)).toBeLessThan(kinds.length - 1);
      expect(s.payers).toEqual(s.path.length > 5 || !s.inside.includes('a') ? ['c', 'd'] : ['a', 'b', 'c', 'd']);
    }
  });
  it('whoever is out keeps what they carried, and the rest share more', () => {
    let s = mine.init(s4, 4);
    const held = s.hand;
    s = { ...s, deck: [{ gold: 8 }, { danger: 'bat' }, { danger: 'bat' }] };
    for (const player of ['a', 'b']) s = mine.move(s, { type: 'leave', player }, s4).state;
    s = mine.move(s, { type: 'flip' }, s4).state;
    expect(s).toMatchObject({ inside: ['c', 'd'], hand: held + 4, gain: 4, bank: { a: held, b: held } });
    s = mine.move(mine.move(s, { type: 'flip' }, s4).state, { type: 'flip' }, s4).state;
    expect(s).toMatchObject({ phase: 'caught', payers: ['c', 'd'] });
    const next = mine.move(s, { type: 'settle' }, s4);
    expect(next.paid).toEqual(['c', 'd']);
    // What was in their hands is gone, what was carried out is not.
    expect(next.state).toMatchObject({ phase: 'walk', cave: 2, turn: 'b', bank: { a: held, b: held }, inside: ['a', 'b', 'c', 'd'] });
    expect(mine.move(s, { type: 'skip' }, s4).paid).toEqual([]);
  });
  it('counts the gold at once when everybody walks out of the last cave', () => {
    const last = { ...mine.init(s4, 4), cave: mine.CAVES };
    expect(mine.move(last, { type: 'skip' }, s4).state).toMatchObject({ phase: 'end', bank: { a: last.hand } });
  });
  it('lets the whole table walk out for free', () => {
    const s = mine.init(s4, 4);
    const all = mine.move(s, { type: 'skip' }, s4);
    expect(all.paid ?? []).toEqual([]);
    expect(all.state).toMatchObject({ phase: 'out', inside: [], bank: { a: s.hand, b: s.hand, c: s.hand, d: s.hand } });
  });
  it('a tap on a name can be taken back, and a leaver’s hand is not counted', () => {
    const s = mine.init(s4, 4);
    const once = mine.move(s, { type: 'leave', player: 'c' }, s4).state;
    expect(once.leaving).toEqual(['c']);
    expect(mine.move(once, { type: 'leave', player: 'c' }, s4).state.leaving).toEqual([]);
    const gone = mine.reseat(once, table(p('a'), p('b'), p('c', 'drinks', true), p('d')));
    expect(gone).toMatchObject({ inside: ['a', 'b', 'd'], leaving: [] });
  });
  it('stops after three caves, and nobody drinks for having the least', () => {
    for (let seed = 1; seed < 100; seed++) {
      const end = walk(seed).at(-1)!;
      expect(end).toMatchObject({ cave: mine.CAVES, payers: [] });
    }
  });
});

describe("it's mutual", () => {
  const all: Ctx = { ...four, ok: { grope: ['a', 'b', 'c', 'd'], kiss: ['a', 'b', 'c', 'd'], strip: ['a', 'b', 'c', 'd'] } };
  const go = (picks: (string | null)[], ctx: Ctx = all) => picks.reduce((s, who) => mutual.move(s, { type: 'want', who }, ctx, decks.mutual).state, mutual.init(ctx, 5, decks.mutual));
  it('names only the two who picked each other, and the others drink to them', () => {
    expect(go(['b', 'a', 'b', null])).toMatchObject({ phase: 'result', pairs: [['a', 'b']], payers: ['c', 'd'] });
    expect(go(['b', 'a', 'd', 'c'])).toMatchObject({ pairs: [['a', 'b'], ['c', 'd']], payers: [] });
  });
  it('without a match nobody pays, and either way the picks are gone', () => {
    expect(go(['b', 'c', 'd', 'a'])).toMatchObject({ phase: 'result', pairs: [], payers: [], wants: {} });
    expect(JSON.stringify(go(['b', 'a', 'b', null]).wants)).toBe('{}');
  });
  it('two people who may not be paired never match, and nothing gives that away', () => {
    expect(go(['b', 'a', null, null], { ...all, apart: [['a', 'b']] })).toMatchObject({ pairs: [], payers: [] });
    const kiss = decks.mutual.find((c) => c.needs?.includes('kiss'))!.id;
    const ctx: Ctx = { ...four, ok: { kiss: ['a', 'c'] } };
    const at = (picks: string[]) => picks.reduce((s, who) => mutual.move(s, { type: 'want', who }, ctx, decks.mutual).state, { ...mutual.init(ctx, 5, decks.mutual), cardId: kiss });
    expect(at(['b', 'a', 'd', 'c'])).toMatchObject({ phase: 'result', pairs: [], payers: [] });
    expect(at(['c', 'a', 'a', 'a'])).toMatchObject({ pairs: [['a', 'c']] });
  });
  it('asks for a kiss, hands or clothes only where two people ticked it, and starts again when somebody leaves', () => {
    for (let seed = 1; seed < 60; seed++) {
      let s = mutual.init(four, seed, decks.mutual), k = mutual.init({ ...four, ok: { kiss: ['a'], strip: ['a', 'b'] } }, seed, decks.mutual);
      for (let i = 0; i < 12; i++) {
        expect(decks.mutual.find((c) => c.id === s.cardId)!.needs).toBeUndefined();
        expect(decks.mutual.find((c) => c.id === k.cardId)!.needs ?? ['strip']).toEqual(['strip']);
        s = mutual.move({ ...s, phase: 'result' }, { type: 'settle' }, four, decks.mutual).state;
        k = mutual.move({ ...k, phase: 'result' }, { type: 'settle' }, { ...four, ok: { kiss: ['a'], strip: ['a', 'b'] } }, decks.mutual).state;
      }
    }
    const half = ['b', 'a'].reduce((s, who) => mutual.move(s, { type: 'want', who }, four, decks.mutual).state, mutual.init(four, 5, decks.mutual));
    expect(mutual.reseat(half, table(p('a'), p('b', 'driver', true), p('c'), p('d')), decks.mutual)).toMatchObject({ phase: 'pick', picked: [], wants: {} });
    expect(mutual.reseat(half, four, decks.mutual)).toEqual(half);
  });
  it('every question says what the two of them do', () => expect(decks.mutual.filter((c) => !c.deed)).toEqual([]));
});

describe('how far', () => {
  const all: Ctx = { ...four, ok: { grope: ['a', 'b'], kiss: ['a', 'b'], strip: ['a', 'b'] } };
  const of = (id: string) => decks.ladder.find((c) => c.id === id)!;
  const go = (s: ladder.Ladder, ...ms: ladder.LadderMove[]) => ms.reduce((x, m) => ladder.move(x, m, all, decks.ladder).state, s);
  it('five different steps, each at least as bold as the last, and only what both of them said yes to', () => {
    for (let seed = 1; seed < 80; seed++) {
      let s = ladder.init(all, seed, decks.ladder);
      expect([s.turn, s.partner]).toEqual(['a', 'b']);
      expect(of(s.rungs[4]!).needs).toBeTruthy();
      for (let i = 0; i < 8; i++) {
        expect(new Set(s.rungs).size).toBe(5);
        expect(s.rungs.map((id) => of(id).heat)).toEqual(ladder.STEPS);
        if (![s.turn, s.partner].every((x) => 'ab'.includes(x))) expect(s.rungs.filter((id) => of(id).needs)).toEqual([]);
        s = go(s, { type: 'skip' });
      }
    }
  });
  it('whoever guessed wrong pays, and the two on the ladder never do', () => {
    const s = go(ladder.init(all, 3, decks.ladder), { type: 'bet', n: 2 }, { type: 'bet', n: 0 });
    expect(s).toMatchObject({ phase: 'climb', bets: { c: 2, d: 0 } });
    expect(go(s, { type: 'enough' })).toMatchObject({ phase: 'result', at: 0, payers: ['c'] });
    expect(go(s, { type: 'up' }, { type: 'up' }, { type: 'enough' })).toMatchObject({ at: 2, payers: ['d'] });
    expect(go(s, ...Array(5).fill({ type: 'up' }))).toMatchObject({ phase: 'result', at: 5, payers: ['c', 'd'] });
  });
  it('the same two never go twice running, and the steps never get milder', () => {
    const open: Ctx = { ...four, ok: { grope: ['a', 'b', 'c', 'd'], kiss: ['a', 'b', 'c', 'd'] } };
    for (let seed = 1; seed < 40; seed++) for (let i = 0, s = ladder.init(open, seed, decks.ladder), was = ''; i < 12; i++, s = ladder.move(s, { type: 'skip' }, open, decks.ladder).state) {
      const now = [s.turn, s.partner].sort().join();
      expect(now).not.toBe(was);
      was = now;
      const at = s.rungs.map((id) => decks.ladder.findIndex((c) => c.id === id));
      expect(at).toEqual([...at].sort((x, y) => x - y));
    }
  });
  it('a guess can be left out, and saying "enough" can\'t be taken back', () => {
    const s = go(ladder.init(all, 3, decks.ladder), { type: 'bet', n: null }, { type: 'bet', n: 1 });
    expect(go(s, { type: 'enough' }).payers).toEqual(['d']);
    expect(sealed({ game: s, ledger: [], waterAt: 0, water: false }, { type: 'enough' })).toBe(true);
  });
  it('one of the two changes their mind or leaves: another ladder. Somebody else leaves: carry on', () => {
    const s = ladder.init(all, 3, decks.ladder);
    const shy = ladder.reseat(s, four, decks.ladder);
    expect(shy.rungs.filter((id) => of(id).needs)).toEqual([]);
    expect(ladder.reseat(s, { ...all, players: four.players.map((x) => ({ ...x, away: x.id === 'b' })) }, decks.ladder).partner).not.toBe('b');
    expect(ladder.reseat(s, { ...all, players: four.players.map((x) => ({ ...x, away: x.id === 'c' })) }, decks.ladder)).toMatchObject({ rungs: s.rungs, asking: 'd', phase: 'bet' });
  });
  it('even with every limit on there is a whole ladder', () => {
    const none: Ctx = { ...four, limits: ['touch', 'flirt', 'ex', 'sex', 'perform', 'phone'] };
    for (let seed = 1; seed < 30; seed++) expect(new Set(ladder.init(none, seed, decks.ladder).rungs).size).toBe(5);
  });
});

describe('just us two', () => {
  const two: Ctx = { players: [p('a'), p('b', 'driver')], limits: [], ok: { kiss: ['a', 'b'], grope: ['a'] } };
  const of = (id: string) => decks.duo.find((c) => c.id === id)!;
  it('two cards a turn, turn about, twelve in all, and nobody ever drinks', () => {
    for (let seed = 1; seed < 40; seed++) {
      let s = duo.init(two, seed, decks.duo);
      const seen: string[] = [];
      for (let i = 0; i < duo.LAST; i++) {
        expect(s.turn).toBe('ab'[i % 2]);
        expect(new Set(s.offers).size).toBe(2);
        for (const id of s.offers) expect(of(id).needs ?? ['kiss']).toEqual(['kiss']);
        seen.push(s.offers[0]!);
        const o = duo.move(duo.move(s, { type: 'card', id: s.offers[0]! }, two, decks.duo).state, { type: 'done' }, two, decks.duo);
        expect(o.paid).toBeUndefined();
        s = o.state;
      }
      expect(s.phase).toBe('end');
      expect(new Set(seen).size).toBe(duo.LAST);
    }
  });
  it('skipping passes the phone and brings the end no closer', () => {
    const s = duo.move(duo.init(two, 2, decks.duo), { type: 'skip' }, two, decks.duo).state;
    expect(s).toMatchObject({ turn: 'b', played: 0, phase: 'pick' });
  });
});

describe('green light', () => {
  const all = ['a', 'b'];
  const two: Ctx = { players: [p('a'), p('b', 'driver')], limits: [], ok: { kiss: all, grope: all, strip: all } };
  const shy: Ctx = { ...two, ok: { kiss: all, grope: ['a'] } };
  const go = (s: green.Green, ctx: Ctx, ...ms: green.GreenMove[]) => ms.reduce((x, m) => green.move(x, m, ctx, decks.light).state, s);
  const cardOf = (s: green.Green) => decks.light[green.ROUNDS[s.round]!].find((c) => c.id === s.cardId)!;
  const begin = (ctx: Ctx, seed: number, home = true) => go(green.init(ctx, seed, decks.light), ctx, { type: 'place', home });
  const pick = (n: number | null): green.GreenMove => ({ type: 'light', n });

  it('ten cards, question and dare in turn, warmer as they go, and nobody drinks', () => {
    for (let seed = 1; seed < 40; seed++) {
      let s = begin(two, seed);
      const seen: string[] = [];
      for (let i = 0; i < 10; i++) {
        expect([s.first, s.turn]).toEqual(['ab'[i % 2], 'ab'[i % 2]]);
        expect(cardOf(s).heat).toBe(green.HEATS[i]);
        seen.push(s.cardId);
        s = go(s, two, pick(0), pick(1));
        const o = green.move(s, { type: 'done' }, two, decks.light);
        expect(o.paid).toBeUndefined();
        s = o.state;
      }
      expect(s.phase).toBe('end');
      expect(new Set(seen).size).toBe(10);
    }
  });
  it('only shows the lower of two levels, and keeps nothing of the higher one or of who passed', () => {
    const s = { ...begin(two, 3), round: 1, cardId: 'ld01' };
    const after = go(s, two, pick(0), pick(2));
    expect(after).toMatchObject({ phase: 'open', level: 0 });
    expect(after).toEqual(go(s, two, pick(0), pick(0)));
    const red = go(s, two, pick(null), pick(2));
    expect(red).toEqual(go(s, two, pick(2), pick(null)));
    expect(red).not.toHaveProperty('level');
    expect(red).not.toHaveProperty('held');
  });
  it('shows both answers to a question, the first one first', () => expect(go(begin(two, 5), two, pick(2), pick(1)).answers).toEqual([2, 1]));
  it('a red light or a skip moves on without getting bolder', () => {
    for (let seed = 1; seed < 20; seed++) {
      let s = begin(two, seed);
      for (let i = 0; i < 9; i++) {
        expect(cardOf(s).heat).toBe(1);
        s = i % 2 ? go(s, two, pick(null), pick(1), { type: 'done' }) : go(s, two, pick(1), pick(1), { type: 'skip' });
      }
      expect(s.round).toBe(9);
    }
  });
  it('never asks for what one of them left unticked, or for privacy they haven’t got', () => {
    const needs = new Set<string>();
    for (let seed = 1; seed < 80; seed++) for (const [ctx, home] of [[shy, true], [two, false]] as const) {
      let s = begin(ctx, seed, home);
      while (s.phase !== 'end') {
        const c = cardOf(s);
        for (const n of c.needs ?? []) { expect(ctx.ok![n]).toEqual(all); needs.add(n); }
        if (!home) expect(c.home).toBeUndefined();
        s = go(s, ctx, pick(0), pick(0), { type: 'done' });
      }
    }
    expect([...needs].sort()).toEqual(['grope', 'kiss', 'strip']);
  });
  it('has enough left for two people who keep everything private', () => {
    const none: Ctx = { players: two.players, limits: ['touch', 'flirt', 'ex', 'sex', 'perform', 'phone'] };
    for (let seed = 1; seed < 20; seed++) {
      let s = begin(none, seed, false);
      const seen = new Set<string>();
      while (s.phase !== 'end') { expect(cardOf(s).tags ?? []).toEqual([]); seen.add(s.cardId); s = go(s, none, pick(0), pick(0), { type: 'done' }); }
      expect(seen.size).toBe(10);
    }
  });
  it('a yes taken back halfway changes the card and nothing else', () => {
    const s: green.Green = { ...begin(two, 2), round: 7, played: 7, cardId: 'ld38', first: 'b', turn: 'a', held: 2 };
    const now = green.reseat(s, { ...two, ok: {} }, decks.light);
    expect(now).toMatchObject({ round: 7, first: 'b', turn: 'b', phase: 'pick' });
    expect(now.held).toBeUndefined();
    expect(cardOf(now).needs).toBeUndefined();
    expect(green.reseat(s, two, decks.light)).toEqual(s);
  });
  it('every card fills its part of the screen', () => {
    for (const c of decks.light.asks) expect([c.answers!.length >= 3, !!c.then]).toEqual([true, true]);
    for (const c of decks.light.dares) expect(c.levels).toHaveLength(3);
    for (const c of decks.light.last) expect([c.levels!.length, !!c.none]).toEqual([3, true]);
    for (const c of decks.light.dares) if (c.needs?.includes('strip') && c.home) expect(c.en).toMatch(/underwear/i);
  });
});

describe('blindfold', () => {
  const all: Ctx = { ...four, ok: { kiss: ['a', 'b', 'c'], grope: ['a', 'b'] } };
  const go = (s: blindfold.Blindfold, ctx: Ctx, ...ms: blindfold.BlindfoldMove[]) => ms.reduce((x, m) => blindfold.move(x, m, ctx, decks.blind).state, s);
  const card = (s: blindfold.Blindfold) => decks.blind.find((c) => c.id === s.cardId)!;
  it('only sends people who were let near, with things both of them said yes to, and swaps for somebody else', () => {
    for (let seed = 1; seed < 200; seed++) {
      let s = go({ ...blindfold.init(all, seed), played: 9 }, all, { type: 'let', ids: ['b', 'd'] }, { type: 'blind' });
      for (let i = 0; i < 6; i++) {
        expect(['b', 'd']).toContain(s.who);
        for (const n of card(s).needs ?? []) expect(all.ok![n]).toContain(s.who);
        const was = s.who;
        s = go(s, all, { type: 'swap' });
        expect(s.who).not.toBe(was);
      }
    }
  });
  it('never says that somebody on the list asked not to be paired', () => {
    const s = blindfold.init(all, 4);
    const skipped = go(s, all, { type: 'skip' });
    expect(go(s, all, { type: 'let', ids: ['b'] })).toEqual(skipped);
    const apart: Ctx = { ...all, apart: [['a', 'c']] };
    const one = go(s, apart, { type: 'let', ids: ['b', 'c'] }, { type: 'blind' });
    expect(one).toMatchObject({ phase: 'touch', who: 'b' });
    expect(go(one, apart, { type: 'swap' })).toMatchObject({ phase: 'pick', turn: 'b', payers: [] });
    expect(go(s, { ...all, apart: [['a', 'c'], ['b', 'a']] }, { type: 'let', ids: ['b', 'c'] })).toEqual(skipped);
    expect(go(s, { ...all, apart: [['a', 'c']] }, { type: 'let', ids: ['b', 'c', 'd'] }).pool).toEqual(['b', 'd']);
  });
  it('caught, they pay. Missed, the blindfold pays. Then the list is gone', () => {
    const s = go(blindfold.init(all, 4), all, { type: 'let', ids: ['b', 'c'] }, { type: 'blind' }, { type: 'touched' });
    expect(go(s, all, { type: 'finger', who: s.who! })).toMatchObject({ phase: 'result', payers: [s.who], pool: [] });
    expect(go(s, all, { type: 'finger', who: 'd' })).toMatchObject({ payers: ['a'], pool: [] });
    expect(go(s, all, { type: 'skip' })).toMatchObject({ phase: 'pick', turn: 'b', pool: [] });
  });
  it('starts over when somebody on the list leaves, or takes back their yes', () => {
    const s = go(blindfold.init(all, 4), all, { type: 'let', ids: ['b', 'c'] }, { type: 'blind' });
    expect(blindfold.reseat(s, all, decks.blind)).toEqual(s);
    expect(blindfold.reseat(s, { ...all, players: four.players.map((x) => ({ ...x, away: x.id === 'c' })) }, decks.blind)).toMatchObject({ phase: 'pick', pool: [] });
    const kiss = { ...s, cardId: decks.blind.find((c) => c.needs?.includes('kiss'))!.id };
    expect(blindfold.reseat(kiss, { ...all, ok: {} }, decks.blind).phase).toBe('pick');
  });
  it('never undresses anybody', () => expect(decks.blind.filter((c) => c.needs?.includes('strip'))).toEqual([]));
});

describe('strip or spill', () => {
  const all: Ctx = { ...four, ok: { strip: ['a'] } };
  const go = (s: spill.Spill, ctx: Ctx, ...ms: spill.SpillMove[]) => ms.reduce((x, m) => spill.move(x, m, ctx, decks.spill).state, s);
  const at = (card: number, ...deck: number[]): spill.Spill => ({ ...spill.init(all, 1), card: { rank: card, suit: 'heart' }, deck: deck.map((rank) => ({ rank, suit: 'spade' as const })) });
  it('three right in a row and the others drink. The same number is right', () => {
    const s = go(at(5, 9, 9, 2), all, { type: 'over', high: true }, { type: 'more' }, { type: 'over', high: true }, { type: 'more' }, { type: 'over', high: false });
    expect(s).toMatchObject({ phase: 'streak', payers: ['b', 'c', 'd'] });
    expect(go(at(5, 9), all, { type: 'over', high: true }, { type: 'hand-on' })).toMatchObject({ phase: 'guess', turn: 'b', card: { rank: 9 }, streak: 0 });
  });
  it('taking something off is only for people who ticked it and still have something to take off', () => {
    const miss = go(at(5, 2), all, { type: 'over', high: true });
    expect(miss.phase).toBe('choose');
    expect(go(miss, all, { type: 'strip' })).toMatchObject({ phase: 'told', did: 'strip' });
    expect(go(miss, four, { type: 'strip' })).toBe(miss);
    const bare = go(miss, all, { type: 'bare' });
    expect(go(bare, all, { type: 'strip' })).toBe(bare);
    expect(go(bare, all, { type: 'bare' }, { type: 'strip' }).did).toBe('strip');
    expect(hidden(miss)).toBe(true);
  });
  it('nobody drinks for a miss, whatever they choose', () => {
    const miss = go(at(5, 2), all, { type: 'over', high: true });
    for (const ms of [[{ type: 'skip' }], [{ type: 'spill' }, { type: 'done' }], [{ type: 'strip' }, { type: 'skip' }]] as spill.SpillMove[][]) expect(go(miss, all, ...ms)).toMatchObject({ phase: 'guess', turn: 'b', payers: [] });
    expect(spill.move(miss, { type: 'skip' }, all, decks.spill).paid ?? []).toEqual([]);
  });
  it('asks something else once somebody rules the question out', () => {
    const miss = { ...go(at(5, 2), all, { type: 'over', high: true }), questionId: decks.spill.find((c) => c.tags?.includes('sex'))!.id };
    expect(spill.reseat(miss, all, decks.spill)).toEqual(miss);
    expect(spill.reseat(miss, { ...all, limits: ['sex'] }, decks.spill)).toMatchObject({ phase: 'guess', questionId: undefined });
  });
});

describe('undo and secrets', () => {
  it('cannot cross a secret somebody has seen, but can cross an ordinary skip', () => {
    const at = (id: GameId) => start(id, four, 1, 0);
    expect(sealed(at('paranoia'), { type: 'skip' })).toBe(true);
    expect(sealed(at('the-informant'), { type: 'skip' })).toBe(true);
    expect(sealed(at('secret-ballot'), { type: 'skip' })).toBe(true);
    expect(sealed(at('the-boss'), { type: 'order', id: 'bo01' })).toBe(true);
    expect(sealed(at('mia'), { type: 'skip' })).toBe(true);
    expect(sealed(at('liars-dice'), { type: 'bid', n: 1, face: 2 })).toBe(true);
    expect(sealed(at('xi-dach'), { type: 'skip' })).toBe(true);
    expect(sealed(at('pyramid'), { type: 'seen' })).toBe(true);
    expect(sealed(at('werewolf'), { type: 'wake-next' })).toBe(true);
    expect(sealed(at('horse-race'), { type: 'step' })).toBe(true);
    for (const id of ['read-me', 'on-a-scale', 'secret-mission'] as GameId[]) expect(sealed(at(id), { type: 'skip' })).toBe(true);
    expect(sealed(at('read-me'), { type: 'reveal' })).toBe(true);
    expect(sealed(at('on-a-scale'), { type: 'guess', n: 3 })).toBe(true);
    expect(sealed(at('secret-mission'), { type: 'report', found: true })).toBe(true);
    expect(sealed(at('its-mutual'), { type: 'want', who: 'b' })).toBe(true);
    expect(sealed(at('its-mutual'), { type: 'skip' })).toBe(true);
    expect(sealed(at('blindfold'), { type: 'let', ids: [] })).toBe(true);
    expect(sealed(at('strip-or-spill'), { type: 'over', high: true })).toBe(true);
    expect(sealed(at('truth-or-drink'), { type: 'skip' })).toBe(false);
    expect(sealed(at('red-or-black'), { type: 'settle' })).toBe(false);
  });
});

describe('one ledger for the night', () => {
  it('keeps the hourly cap and the water clock when the game changes', () => {
    let r = start('most-likely-to', four, 1, 0);
    for (let i = 0; i < SIPS_PER_HOUR; i++) r = play(play(waterServed(r, i), { type: 'payer', player: 'a' }, four, i), { type: 'settle' }, four, i);
    const next = start('never-have-i-ever', four, 2, 100, r.ledger, r.waterAt);
    expect(payKind(four.players[0]!, next.ledger, 100)).toBe('rest');
    expect(next.waterAt).toBe(r.waterAt);
  });
});

describe('names', () => {
  it('fills blanks and tells two people with one name apart', () => {
    expect(tidy([p('Minh'), p(' minh '), p(''), p('Minh 2')], 'Khách').map((x) => x.name)).toEqual(['Minh', 'minh 2', 'Khách 3', 'Minh 2 2']);
  });
  it('shortens from the front, so the name people are called by stays', () => {
    expect(brief('Nguyễn Hoàng Bảo Quyên', 14)).toBe('Bảo Quyên');
    expect(brief('Nguyễn Hoàng Bảo Quyên', 10)).toBe('Bảo Quyên');
    expect(brief('Lê Thị Phương Uyên', 10)).toBe('P. Uyên');
    expect(brief('Christopher Johnson', 14)).toBe('C. Johnson');
    expect(brief('Trần Thị Mỹ Duyên 2', 10)).toBe('Mỹ Duyên 2');
    expect(brief('An', 10)).toBe('An');
    const alike = ['Nguyễn Bảo Quyên', 'Ngô Bảo Quyên', 'Nguyễn Thị Bích Ngọc', 'Nguyễn Thu Bảo Ngọc', 'An'];
    const shown = alike.map((n) => briefAt(n, alike, 10));
    expect(new Set(shown).size).toBe(alike.length);
    expect(shown[0]).toBe('Bảo Quyên (1)');
    expect(shown[1]).toBe('Ngô Quyên');
    expect(shown[4]).toBe('An');
  });
});

describe('a long random night', () => {
  it.each(Object.keys(MOVES) as GameId[])('%s: turns stay with people present, caps hold, no driver gets a sip', (id) => {
    for (let run = 0; run < 25; run++) {
      let x = run * 7919 + 1;
      const rnd = (n: number) => (x = (x * 48271) % 2147483647) % n;
      let ctx: Ctx = { ...four, players: four.players.map((q) => ({ ...q })) };
      let r = start(id, ctx, run, 0);
      for (let i = 0; i < 250; i++) {
        const now = i * 9000;
        if (r.water) r = waterServed(r, now);
        if (rnd(20) === 0) {
          const k = rnd(4);
          const players = ctx.players.map((q, j) => (j === k ? { ...q, away: !q.away } : q));
          if (players.filter((q) => !q.away).length >= 2) {
            ctx = { ...ctx, players };
            r = reseat(r, ctx);
          }
        }
        const t = MOVES[id][rnd(MOVES[id].length)]!;
        if (legal(r, t)) r = play(r, dress(r, t, ctx, rnd), ctx, now);
        const turn = ctx.players.find((q) => q.id === r.game.turn);
        expect(turn && !turn.away).toBe(true);
        if ('phase' in r.game && r.game.phase === 'end') r = start(id, ctx, i, now, r.ledger);
      }
      const end = 250 * 9000;
      expect(r.ledger.filter((y) => ['b', 'c'].includes(y.playerId) && y.kind === 'sip')).toEqual([]);
      for (const who of ['a', 'd'])
        expect(r.ledger.filter((y) => y.playerId === who && y.kind === 'sip' && end - y.at < 3_600_000).length).toBeLessThanOrEqual(SIPS_PER_HOUR);
    }
  });
});
