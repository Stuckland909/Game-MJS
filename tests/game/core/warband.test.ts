import { describe, expect, it } from 'vitest';
import { chronicler, content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { readyHero } from '../../../src/game/core/duel';
import { RULES_VERSION } from '../../../src/game/core/game';
import { kindOf, pack, packOrders, unpack, type PostDeps } from '../../../src/game/core/post';
import {
  advanceWarband,
  claimWarband,
  extraStarts,
  mergeWarband,
  openSeats,
  packWarband,
  readWarband,
  replayWarband,
  sameWarband,
  sealWarband,
  seatStanding,
  startWarband,
  warbandBattle,
  warbandSeat,
  warbandWaiting,
  type WarbandGame,
  type WarbandSeat,
} from '../../../src/game/core/warband';

const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
const m1 = missions[0]!;
const NAMES = ['Mark', 'Kenny', 'Jus', 'Matt', 'Ety', 'Izzee', 'Becks', 'Basher', 'Maren', 'Osric'];
const CLASSES = ['wizard', 'warrior', 'ranger', 'priest', 'paladin', 'rogue', 'cleric', 'druid', 'monk', 'titan'];

const seatFor = (i: number, n: number): WarbandSeat => ({ n: NAMES[i]!, sh: readyHero(gameData, CLASSES[i]!, m1.level, NAMES[i]!), p: n === 2 ? [['ethan', 'becks'][i]!] : n === 3 && i === 0 ? ['ethan'] : [] });
const fresh = (n: number, seed = 31): WarbandGame => startWarband({ id: 'abcd2345', seed, mission: m1.id, difficulty: 'easy', names: NAMES.slice(0, n), host: seatFor(0, n) });
const full = (n: number, seed = 31): WarbandGame => {
  let g = fresh(n, seed);
  for (let i = 1; i < n; i++) g = claimWarband(g, i, seatFor(i, n));
  return g;
};
const merged = (a: WarbandGame, b: WarbandGame): WarbandGame => {
  const m = mergeWarband(a, b);
  if (!m.ok) throw new Error(m.error);
  return m.game;
};
const read = (g: WarbandGame): WarbandGame => {
  const u = unpack(packWarband(g));
  if (!u.ok) throw new Error(u.error);
  const r = readWarband(deps, u.payload);
  if (!r.ok) throw new Error(r.error);
  return r.game;
};

describe('reading a warband code', () => {
  it('takes a game at every seat count, claimed or not', () => {
    for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      expect(readWarband(deps, fresh(n)).ok).toBe(true);
      expect(readWarband(deps, full(n)).ok).toBe(true);
    }
    expect(kindOf(fresh(3))).toBe('warband');
    expect(openSeats(fresh(4))).toEqual([1, 2, 3]);
    expect(openSeats(fresh(6))).toEqual([1, 2, 3, 4, 5]);
    expect(openSeats(fresh(10))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    // Eleven seats are one too many.
    expect(readWarband(deps, { ...full(10), n: 11, nm: [...NAMES, 'Sable'], pl: [...full(10).pl, null] }).ok).toBe(false);
  });

  it('refuses a tampered payload', () => {
    const g = full(4);
    const bad = (x: unknown): void => expect(readWarband(deps, x).ok).toBe(false);
    bad({ ...g, r: RULES_VERSION + 1 });
    bad({ ...g, m: 'nowhere' });
    bad({ ...g, n: 5 });
    bad({ ...g, n: 3 });
    bad({ ...g, id: 'BAD ID' });
    bad({ ...g, nm: ['Mark', 'mark', 'Jus', 'Matt'] });
    bad({ ...g, nm: ['Mark', '<b>x</b>', 'Jus', 'Matt'] });
    bad({ ...g, pl: [g.pl[0], { ...g.pl[1]!, n: 'Mallory' }, g.pl[2], g.pl[3]] });
    bad({ ...g, pl: [{ ...g.pl[0]!, sh: { ...g.pl[0]!.sh, stats: { ...g.pl[0]!.sh.stats, int: 30 } } }, g.pl[1], g.pl[2], g.pl[3]] });
    bad({ ...g, pl: [{ ...g.pl[0]!, p: ['kenny'] }, g.pl[1], g.pl[2], g.pl[3]] });
    bad({ ...g, q: { '7': [] } });
    bad({ ...g, l: [[[], []]] });
    bad({ ...fresh(4), q: { '0': [] } });
    bad({ ...g, f: 4 });
    bad({ ...g, l: Array.from({ length: 61 }, () => [[], [], [], []]) });
    bad({ ...g, q: { '0': Array.from({ length: 17 }, () => ({ u: 'p0', p: [] })) } });
    const three = full(3);
    bad({ ...three, pl: [three.pl[0], { ...three.pl[1]!, p: ['becks'] }, three.pl[2]] });
    bad({ ...three, pl: [{ ...three.pl[0]!, p: [] }, three.pl[1], three.pl[2]] });
    const two = full(2);
    bad({ ...two, pl: [two.pl[0], { ...two.pl[1]!, p: two.pl[0]!.p }] });
    bad({ ...two, pl: [two.pl[0], { ...two.pl[1]!, p: ['hero'] }] });
  });
});


describe('seats that take the name of the player in them', () => {
  const open = (): WarbandGame => startWarband({ id: 'seat2345', seed: 7, mission: m1.id, difficulty: 'easy', names: ['Mark', 'Seat 2', 'Seat 3', 'Seat 4'], host: seatFor(0, 4) });
  const as = (name: string, cls = 'warrior'): WarbandSeat => ({ n: name, sh: readyHero(gameData, cls, m1.level, name), p: [] });

  it('names the seat for whoever sits in it, and the code still reads', () => {
    const g = claimWarband(open(), 2, as('Becks'));
    expect(g.nm).toEqual(['Mark', 'Seat 2', 'Becks', 'Seat 4']);
    expect(readWarband(deps, g).ok).toBe(true);
  });

  it('joins two copies where different seats were taken', () => {
    const a = claimWarband(open(), 1, as('Kenny'));
    const b = claimWarband(open(), 2, as('Jus', 'ranger'));
    const ab = merged(a, b);
    expect(ab.nm).toEqual(['Mark', 'Kenny', 'Jus', 'Seat 4']);
    expect(sameWarband(ab, merged(b, a))).toBe(true);
  });

  it('gives a name taken twice to the lower seat and opens the other seat again, whatever the order', () => {
    const a = claimWarband(open(), 1, as('Becks'));
    const b = claimWarband(open(), 2, as('Becks', 'priest'));
    const ab = merged(a, b);
    expect(ab.nm).toEqual(['Mark', 'Becks', 'Seat 3', 'Seat 4']);
    expect(ab.pl[2]).toBeNull();
    expect(sameWarband(ab, merged(b, a))).toBe(true);
    expect(readWarband(deps, ab).ok).toBe(true);
  });

  it('refuses two copies whose open seats carry different names', () => {
    const other = startWarband({ id: 'seat2345', seed: 7, mission: m1.id, difficulty: 'easy', names: ['Mark', 'Kenny', 'Jus', 'Matt'], host: seatFor(0, 4) });
    expect(mergeWarband(open(), other).ok).toBe(false);
  });
});

describe('merging', () => {
  const host = fresh(4);
  const a = claimWarband(host, 1, seatFor(1, 4));
  const b = claimWarband(host, 2, seatFor(2, 4));
  const c = claimWarband(host, 3, seatFor(3, 4));

  it('joins seats, in either order, and again without change', () => {
    const ab = merged(a, b);
    expect(sameWarband(ab, merged(b, a))).toBe(true);
    expect(sameWarband(ab, merged(ab, ab))).toBe(true);
    expect(sameWarband(ab, merged(ab, a))).toBe(true);
    expect(sameWarband(merged(ab, c), merged(a, merged(b, c)))).toBe(true);
    expect(openSeats(merged(ab, c))).toEqual([]);
    // A copy that went through a code and back is the same copy.
    expect(sameWarband(read(ab), ab)).toBe(true);
  });

  it('settles a seat two people took on the same claim, whatever order the codes arrive in', () => {
    const other = claimWarband(host, 1, { ...seatFor(1, 4), sh: readyHero(gameData, 'priest', m1.level, 'Kenny') });
    const ab = mergeWarband(a, other);
    const ba = mergeWarband(other, a);
    expect(ab.ok && ba.ok).toBe(true);
    if (!ab.ok || !ba.ok) return;
    expect(sameWarband(ab.game, ba.game)).toBe(true);
    // One of the two claims holds the seat, whole, on every device.
    const kept = JSON.stringify(ab.game.pl[1]);
    expect([JSON.stringify(a.pl[1]), JSON.stringify(other.pl[1])]).toContain(kept);
    // A third device that hears them in either order, or twice, ends on the same game.
    const again = mergeWarband(ab.game, other);
    expect(again.ok && sameWarband(again.game, ab.game)).toBe(true);
  });

  it('drops orders sealed for a seat by the claim that lost it', () => {
    const base = full(2);
    const rival = { ...base, pl: [base.pl[0]!, { ...base.pl[1]!, sh: readyHero(gameData, 'priest', m1.level, 'Kenny') }] };
    const loser = JSON.stringify(base.pl[1]) <= JSON.stringify(rival.pl[1]) ? rival : base;
    const winner = loser === rival ? base : rival;
    const sealed = sealWarband(loser, 1, []);
    const r = mergeWarband(winner, sealed);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(JSON.stringify(r.game.pl[1])).toBe(JSON.stringify(winner.pl[1]));
      expect(r.game.q['1']).toBeUndefined();
    }
  });

  it('refuses a code from another game', () => {
    expect(mergeWarband(host, { ...host, id: 'zzzzzzzz' }).ok).toBe(false);
    expect(mergeWarband(host, { ...host, s: host.s + 1 }).ok).toBe(false);
    expect(mergeWarband(host, { ...host, m: missions[1]!.id }).ok).toBe(false);
    expect(mergeWarband(host, { ...host, nm: ['Mark', 'Kenny', 'Jus', 'Mat'], pl: host.pl }).ok).toBe(false);
  });

  it('keeps the longer log and drops sealed orders left over from a turn behind', () => {
    const g = full(3);
    const b3 = warbandBattle(deps, g)!;
    const start = replayWarband(b3, g).state;
    const plan = planOrders(b3.content, start, 'player', 'normal', 1);
    let ahead = g;
    for (let i = 0; i < 3; i++) ahead = sealWarband(ahead, i, plan);
    ahead = advanceWarband(b3, ahead).game;
    expect(ahead.l.length).toBe(1);
    expect(ahead.q).toEqual({});
    const behind = sealWarband(g, 1, plan);
    const both = merged(behind, ahead);
    expect(both.l.length).toBe(1);
    expect(both.q).toEqual({});
    expect(sameWarband(both, merged(ahead, behind))).toBe(true);
    // Sealed orders for the turn in hand are kept from both sides.
    const next = sealWarband(ahead, 0, []);
    const other = sealWarband(ahead, 2, []);
    expect(Object.keys(merged(next, other).q)).toEqual(['0', '2']);
  });

  it('refuses logs that disagree, and two sets of orders from one seat', () => {
    const g = full(2);
    const b2 = warbandBattle(deps, g)!;
    const start = replayWarband(b2, g).state;
    const plan = planOrders(b2.content, start, 'player', 'normal', 1);
    const one = advanceWarband(b2, sealWarband(sealWarband(g, 0, plan), 1, plan)).game;
    const two = advanceWarband(b2, sealWarband(sealWarband(g, 0, []), 1, [])).game;
    expect(one.l.length).toBe(1);
    expect(two.l.length).toBe(1);
    const r = mergeWarband(one, two);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('turn 1');
    const x = sealWarband(g, 0, plan);
    const y = sealWarband(g, 0, []);
    const s = mergeWarband(x, y);
    expect(s.ok).toBe(false);
    if (!s.ok) expect(s.error).toContain('Mark sealed two');
  });
});

describe('the field', () => {
  it('waits for every seat to be claimed', () => {
    expect(warbandBattle(deps, fresh(3))).toBeUndefined();
  });

  it('fills the four places: two commanders and a companion each, three commanders and the host\'s companion, or four commanders', () => {
    const expected: Record<number, string[]> = { 2: ['Mark', 'Ety', 'Kenny', 'Becks'], 3: ['Mark', 'Ety', 'Kenny', 'Jus'], 4: ['Mark', 'Kenny', 'Jus', 'Matt'] };
    for (const n of [2, 3, 4]) {
      const g = full(n);
      const b = warbandBattle(deps, g)!;
      const s = replayWarband(b, g).state;
      const party = s.units.filter((u) => u.side === 'player' && !u.summonerId);
      expect(party.map((u) => u.name)).toEqual(expected[n]);
      expect(party.filter((u) => u.isHero).length).toBe(n);
      expect(party.length).toBe(4);
      expect(party.map((u) => warbandSeat(b, s, u))).toEqual(n === 2 ? [0, 0, 1, 1] : n === 3 ? [0, 0, 1, 2] : [0, 1, 2, 3]);
      expect(s.units.some((u) => u.side === 'enemy')).toBe(true);
    }
  });

  it('five to ten seats are all commanders, each on a place of its own', () => {
    for (const n of [5, 6, 7, 8, 9, 10]) {
      const g = full(n);
      const b = warbandBattle(deps, g)!;
      const s = replayWarband(b, g).state;
      const party = s.units.filter((u) => u.side === 'player' && !u.summonerId);
      expect(party.map((u) => u.name).sort()).toEqual(NAMES.slice(0, n).sort());
      expect(party.every((u) => u.isHero)).toBe(true);
      expect(party.map((u) => warbandSeat(b, s, u)).sort()).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(new Set(s.units.map((u) => `${u.pos.q},${u.pos.r}`)).size).toBe(s.units.length);
    }
  });

  it('every mission has six more places for a warband of ten, on open ground that nothing else starts on', () => {
    for (const m of missions) {
      const more = extraStarts(m, 6);
      expect(more.length, m.id).toBe(6);
      // The first two are the places a warband of six stood on before.
      expect(extraStarts(m, 2)).toEqual(more.slice(0, 2));
      const used = [...m.party, ...m.enemies, ...(m.wild ?? [])].map((x) => x.at.join(','));
      for (const at of more) {
        expect(used, m.id).not.toContain(at.join(','));
        expect('.fhb', m.id).toContain(m.map[at[1]]![at[0]]!);
      }
      expect(new Set(more.map((at) => at.join(','))).size).toBe(6);
      expect(extraStarts(m, 0)).toEqual([]);
    }
  });

  it('the enemy musters by the table of seat counts', () => {
    const hp = (n: number): number => {
      const g = full(n);
      return replayWarband(warbandBattle(deps, g)!, g).state.units.filter((u) => u.side === 'enemy').reduce((t, u) => t + u.maxHp, 0);
    };
    // Two seats at 15 per cent, three at 10, four at 35: the totals follow the table, not the seat count alone.
    expect(hp(4)).toBeGreaterThan(hp(2));
    expect(hp(2)).toBeGreaterThan(hp(3));
    // Five at 70 and six at 180: more commanders than the mission was laid out for face far more.
    expect(hp(5)).toBeGreaterThan(hp(4));
    expect(hp(6)).toBeGreaterThan(hp(5));
    // Seven to ten face more with every seat.
    for (const n of [7, 8, 9, 10]) expect(hp(n)).toBeGreaterThan(hp(n - 1));
  });

  it('each seat commands only its own units', () => {
    const g = full(4);
    const b = warbandBattle(deps, g)!;
    const start = replayWarband(b, g).state;
    const all = planOrders(b.content, start, 'player', 'normal', 1);
    const movers = all.filter((o) => o.path.length > 0);
    expect(movers.length).toBeGreaterThan(1);
    for (let seat = 0; seat < 4; seat++) {
      const lists = [[], [], [], []] as typeof all[];
      lists[seat] = all;
      expect(advanceWarband(b, g).resolved).toBe(0);
      const state = replayWarband(b, { ...g, l: [lists.map((l) => packOrders(l))] }).state;
      for (const o of movers) {
        const before = start.units.find((u) => u.id === o.unitId)!;
        const now = state.units.find((u) => u.id === o.unitId)!;
        const moved = before.pos.q !== now.pos.q || before.pos.r !== now.pos.r;
        expect(moved && warbandSeat(b, start, before) !== seat, `${before.name} moved under seat ${seat}`).toBe(false);
      }
    }
  });

  it('never waits on a seat with nobody standing', () => {
    const g = full(4);
    const b = warbandBattle(deps, g)!;
    const state = structuredClone(replayWarband(b, g).state);
    expect(warbandWaiting(b, g, state)).toEqual([0, 1, 2, 3]);
    for (const u of state.units) if (warbandSeat(b, state, u) === 2) u.state = 'fallen';
    expect(seatStanding(b, state, 2)).toBe(false);
    expect(warbandWaiting(b, g, state)).toEqual([0, 1, 3]);
    expect(warbandWaiting(b, sealWarband(g, 1, []), state)).toEqual([0, 3]);
  });
});

/** One device in a game: its own copy, and the seat it sits in. */
class Device {
  game: WarbandGame;
  over = false;
  constructor(
    readonly seat: number,
    start: WarbandGame,
  ) {
    this.game = start;
  }
  /** Take a code from the post: read it, merge it, resolve what can be resolved. */
  receive(code: string): void {
    const u = unpack(code);
    if (!u.ok) throw new Error(u.error);
    const r = readWarband(deps, u.payload);
    if (!r.ok) throw new Error(r.error);
    this.game = merged(this.game, r.game);
    this.settle();
  }
  private settle(): void {
    const b = warbandBattle(deps, this.game);
    if (!b) return;
    this.game = advanceWarband(b, this.game).game;
    this.over = replayWarband(b, this.game).state.outcome !== 'ongoing';
  }
  /** Seal this seat's orders from the bot, for the units it commands. Returns the code to post. */
  seal(): string | undefined {
    const b = warbandBattle(deps, this.game);
    if (!b) return undefined;
    const state = replayWarband(b, this.game).state;
    if (state.outcome !== 'ongoing' || this.game.q[String(this.seat)] || !seatStanding(b, state, this.seat)) return undefined;
    const mine = planOrders(b.content, state, 'player', 'normal', 1).filter((o) => warbandSeat(b, state, state.units.find((x) => x.id === o.unitId)!) === this.seat);
    this.game = sealWarband(this.game, this.seat, mine);
    this.settle();
    return packWarband({ ...this.game, f: this.seat });
  }
}

describe('a full game across devices', () => {
  function play(n: number, seed: number, difficulty: 'easy' | 'hard' = 'easy'): Device[] {
    // Each device starts from the host's code and claims its own seat. Codes then travel in a shuffled order.
    const host = startWarband({ id: 'game2345', seed, mission: m1.id, difficulty, names: NAMES.slice(0, n), host: seatFor(0, n) });
    const hostCode = packWarband(host);
    const devices = Array.from({ length: n }, (_, i) => new Device(i, i === 0 ? host : read(claimWarband(read(host), i, seatFor(i, n)))));
    const inbox: string[][] = devices.map(() => []);
    const post = (from: number, code: string): void => devices.forEach((_, i) => i !== from && inbox[i]!.push(code));
    for (let i = 1; i < n; i++) post(i, packWarband(claimWarband(read(host), i, seatFor(i, n))));
    post(0, hostCode);
    let pick = seed;
    for (let step = 0; step < 4000; step++) {
      const d = devices[(pick = (pick * 31 + 7) % 9973) % n]!;
      const mail = inbox[d.seat]!;
      // Codes are opened in an order that is not the order they were sent.
      const code = mail.splice(mail.length > 2 ? pick % mail.length : 0, 1)[0];
      if (code) d.receive(code);
      const out = d.seal();
      if (out) post(d.seat, out);
      if (devices.every((x) => x.over) && inbox.every((m) => m.length === 0)) break;
    }
    // Everyone opens whatever is left in the post.
    for (let again = 0; again < 3; again++) devices.forEach((d, i) => inbox[i]!.splice(0).forEach((c) => d.receive(c)));
    return devices;
  }

  it('four devices reach the same field by passing codes', () => {
    const devices = play(4, 77);
    const states = devices.map((d) => replayWarband(warbandBattle(deps, d.game)!, d.game).state);
    expect(states[0]!.outcome).not.toBe('ongoing');
    expect(devices[0]!.game.l.length).toBeGreaterThan(2);
    for (const d of devices) expect(sameWarband(d.game, devices[0]!.game)).toBe(true);
    for (const s of states) expect(JSON.stringify(s)).toBe(JSON.stringify(states[0]));
    expect(states[0]!.turn - 1).toBe(devices[0]!.game.l.length);
  });

  it('three and two seat games play through too', () => {
    for (const n of [2, 3]) {
      const devices = play(n, 5 + n);
      const states = devices.map((d) => replayWarband(warbandBattle(deps, d.game)!, d.game).state);
      expect(states[0]!.outcome).not.toBe('ongoing');
      for (const s of states) expect(JSON.stringify(s)).toBe(JSON.stringify(states[0]));
    }
  });

  it('six devices reach the same field too, and the code still fits a message', () => {
    const devices = play(6, 41);
    const states = devices.map((d) => replayWarband(warbandBattle(deps, d.game)!, d.game).state);
    expect(states[0]!.outcome).not.toBe('ongoing');
    for (const d of devices) expect(sameWarband(d.game, devices[0]!.game)).toBe(true);
    for (const s of states) expect(JSON.stringify(s)).toBe(JSON.stringify(states[0]));
    expect(packWarband(devices[0]!.game).length).toBeLessThan(30_000);
  }, 60000);

  it('ten devices reach the same field, and the code still fits a message', () => {
    const devices = play(10, 53);
    const states = devices.map((d) => replayWarband(warbandBattle(deps, d.game)!, d.game).state);
    expect(states[0]!.outcome).not.toBe('ongoing');
    for (const d of devices) expect(sameWarband(d.game, devices[0]!.game)).toBe(true);
    for (const s of states) expect(JSON.stringify(s)).toBe(JSON.stringify(states[0]));
    // A live room and a link each carry 60,000 characters at most.
    expect(packWarband(devices[0]!.game).length).toBeLessThan(45_000);
  }, 120000);

  it('a late device catches up from the newest code alone', () => {
    const devices = play(4, 123);
    const late = new Device(3, read(startWarband({ id: 'game2345', seed: 123, mission: m1.id, difficulty: 'easy', names: NAMES.slice(0, 4), host: seatFor(0, 4) })));
    late.receive(pack(devices[0]!.game));
    for (let i = 1; i < 4; i++) late.receive(pack(claimWarband(read(late.game), i, seatFor(i, 4))));
    expect(sameWarband(late.game, devices[0]!.game)).toBe(true);
  });

  it('a long game stays a size a message can carry', () => {
    const devices = play(4, 77);
    expect(packWarband(devices[0]!.game).length).toBeLessThan(30_000);
  });

  it('the game goes on when a seat has no one left', () => {
    const g = full(4);
    const whole = warbandBattle(deps, g)!;
    // Seat 2 has no unit on the field at all, as if it had fallen before the turn.
    const b = { ...whole, opts: { ...whole.opts, party: whole.opts.party!.map((p, i) => (i === 2 ? { ...p, out: true } : p)) }, owners: whole.owners.filter((_, i) => i !== 2) };
    const state = replayWarband(b, g).state;
    expect(seatStanding(b, state, 2)).toBe(false);
    const plan = planOrders(b.content, state, 'player', 'normal', 1);
    let game = g;
    for (const seat of [0, 1]) game = sealWarband(game, seat, plan);
    expect(advanceWarband(b, game).resolved).toBe(0);
    game = sealWarband(game, 3, plan);
    const done = advanceWarband(b, game);
    expect(done.resolved).toBe(1);
    expect(done.game.l[0]![2]).toEqual([]);
    expect(done.game.q).toEqual({});
  });
});
