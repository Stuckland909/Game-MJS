import { describe, expect, it } from 'vitest';
import { content, dungeons, findMission, gameData, missions, roster, tutorialMission } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { passable } from '../../../src/game/core/board';
import { buildBattle, defaultParty, partyRoom, quickStartSheet, validParty } from '../../../src/game/core/character';
import { afterRoom, carryInto, roomId, runSchema, startRun } from '../../../src/game/core/dungeon';
import { CROWD_ENEMY_HP_PCT, MAX_PARTY, createGame, extraStarts, resolveTurn } from '../../../src/game/core/game';
import { key, offsetToAxial } from '../../../src/game/core/hex';
import { chronicler } from '../../../src/game/config';
import { readyHero } from '../../../src/game/core/duel';
import { RULES_VERSION } from '../../../src/game/core/game';
import { confirmScore, encodeScore, unpack, type PostDeps } from '../../../src/game/core/post';
import { levelOf } from '../../../src/game/core/character';
import { scoreBattle } from '../../../src/game/core/score';
import { battleSaveSchema } from '../../../src/game/core/schemas';
import { skirmishId } from '../../../src/game/core/skirmish';
import type { MissionData } from '../../../src/game/core/schemas';

const mission = missions[0]!;
const sheet = quickStartSheet('Mark');
const pool = roster.map((c) => c.templateId);
/** The mission's own companions, then others from the roster, up to the number asked for. */
const partyOf = (m: MissionData, n: number): string[] => [...new Set([...defaultParty(m), ...pool])].slice(0, n);
const field = (m: MissionData, n: number, seed = 1) => {
  const b = buildBattle(content, gameData, m, sheet, partyOf(m, n));
  return { state: createGame(m, b.content, 'normal', seed, b.opts), built: b };
};

describe('a party of up to ten', () => {
  it('takes the commander and nine companions at most', () => {
    expect(MAX_PARTY).toBe(10);
    expect(partyRoom(mission)).toEqual({ min: 3, max: 9 });
    for (let n = 3; n <= 9; n++) expect(validParty(content, mission, partyOf(mission, n))).toBe(true);
    expect(validParty(content, mission, partyOf(mission, 2))).toBe(false);
    expect(validParty(content, mission, partyOf(mission, 10))).toBe(false);
    expect(validParty(content, mission, [...partyOf(mission, 4), 'justine'])).toBe(false);
    expect(validParty(content, mission, [...partyOf(mission, 4), 'nobody'])).toBe(false);
  });

  it('fields all ten in the order chosen, each on open ground of its own', () => {
    const { state } = field(mission, 9);
    const mine = state.units.filter((u) => u.side === 'player');
    expect(mine.map((u) => u.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9']);
    expect(mine.map((u) => u.name)).toEqual(['Mark', ...partyOf(mission, 9).map((t) => content.templates[t]!.name)]);
    expect(mine[0]!.isHero).toBe(true);
    expect(new Set(state.units.map((u) => key(u.pos))).size).toBe(state.units.length);
    for (const u of mine) expect(passable(state, u.pos)).toBe(true);
  });

  it('leaves a party of four as it was', () => {
    const four = field(mission, 3).state;
    const plain = buildBattle(content, gameData, mission, sheet);
    const old = createGame(mission, plain.content, 'normal', 1, plain.opts);
    expect(four.units.filter((u) => u.side === 'player').map((u) => key(u.pos))).toEqual(mission.party.map((s) => key(offsetToAxial(s.at[0], s.at[1]))));
    expect(four.units.filter((u) => u.side === 'enemy').map((u) => u.maxHp)).toEqual(old.units.filter((u) => u.side === 'enemy').map((u) => u.maxHp));
    expect(four.enemyDamage).toBe(old.enemyDamage);
  });

  it('sizes the enemy to the party: more hit points for each companion past the third', () => {
    const hp = (n: number): number => field(mission, n).state.units.filter((u) => u.side === 'enemy').reduce((a, u) => a + u.maxHp, 0);
    const base = hp(3);
    for (const n of [4, 6, 9]) {
      const want = base * (1 + ((n - 3) * CROWD_ENEMY_HP_PCT) / 100);
      expect(Math.abs(hp(n) - want)).toBeLessThanOrEqual(mission.enemies.length);
      expect(field(mission, n).state.enemyDamage).toBe(field(mission, 3).state.enemyDamage);
    }
    expect(hp(9)).toBeGreaterThan(hp(6));
  });

  it('finds six more places on every field: campaign, drill yard, skirmish and dungeon', () => {
    const rooms = dungeons.flatMap((d) => [0, 1, 2, 3].map((room) => findMission(roomId(d.id, 77, d.from, room))!));
    const fields = [...missions, tutorialMission, findMission(skirmishId(31, 5))!, findMission(skirmishId(977, 14))!, ...rooms];
    for (const m of fields) {
      const more = extraStarts(m, MAX_PARTY - m.party.length);
      expect(more.length, m.id).toBe(MAX_PARTY - m.party.length);
      const taken = new Set([...m.party, ...m.enemies].map((x) => `${x.at[0]},${x.at[1]}`));
      expect(new Set(more.map((at) => `${at[0]},${at[1]}`)).size, m.id).toBe(more.length);
      for (const at of more) expect(taken.has(`${at[0]},${at[1]}`), m.id).toBe(false);
      const state = field(m, 9).state;
      expect(state.units.filter((u) => u.side === 'player').length, m.id).toBe(10);
    }
  });

  it('fights a battle of ten through to an end', () => {
    const { built } = field(mission, 9);
    let s = createGame(mission, built.content, 'normal', 7919, built.opts);
    while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 1), planOrders(built.content, s, 'enemy', 'normal')).state;
    expect(['victory', 'defeat']).toContain(s.outcome);
  });

  it('carries ten through the rooms of a dungeon, wounds and losses with them', () => {
    const def = dungeons[0]!;
    const room0 = findMission(roomId(def.id, 9, def.from, 0))!;
    const party = partyOf(room0, 9);
    const b = buildBattle(content, gameData, room0, sheet, party);
    const won = { ...createGame(room0, b.content, 'easy', 9, b.opts), outcome: 'victory' as const };
    // Two companions fall and one is hurt before the room is won.
    won.units.find((u) => u.id === 'p4')!.state = 'fallen';
    won.units.find((u) => u.id === 'p9')!.state = 'fallen';
    const hurt = won.units.find((u) => u.id === 'p6')!;
    hurt.hp = Math.round(hurt.maxHp / 2);
    const run = afterRoom(startRun(def.id, 9, def.from, 'easy'), won, b.opts.party!.length, 500, party)!;
    expect(run.hp.length).toBe(10);
    expect(run.hp[4]).toBe(0);
    expect(run.hp[9]).toBe(0);
    expect(run.hp[6]).toBeCloseTo(0.5, 1);
    expect(run.party).toEqual(party);
    expect(runSchema.safeParse(run).success).toBe(true);
    const room1 = findMission(roomId(def.id, 9, def.from, 1))!;
    const next = buildBattle(content, gameData, room1, sheet, party);
    const state = createGame(room1, next.content, 'easy', 9, carryInto(run, next.opts));
    const mine = state.units.filter((u) => u.side === 'player');
    expect(mine.length).toBe(8);
    expect(mine.map((u) => u.name)).not.toContain(content.templates[party[3]!]!.name);
    const back = mine.find((u) => u.name === hurt.name)!;
    expect(back.hp / back.maxHp).toBeCloseTo(0.5, 1);
  });

  it('confirms a score won by a party of ten on another device', () => {
    const deps: PostDeps = { base: content, data: gameData, missions, gambits: chronicler.gambits };
    const hero = readyHero(gameData, 'wizard', mission.level, 'Mark');
    const party = partyOf(mission, 9);
    const built = buildBattle(content, gameData, mission, hero, party);
    for (let seed = 1; seed < 40; seed++) {
      let s = createGame(mission, built.content, 'easy', seed * 7919, built.opts);
      while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 2), planOrders(built.content, s, 'enemy', 'easy')).state;
      if (s.outcome !== 'victory') continue;
      const total = scoreBattle(mission, s).total;
      const code = encodeScore({ missionId: mission.id, difficulty: 'easy', total, seed: seed * 7919, rulesVersion: RULES_VERSION, log: s.log, name: hero.name, race: hero.raceId, className: hero.classId, specialisation: hero.specId ?? null, level: levelOf(hero), sheet: hero, party, date: '2026-12-10T10:00:00.000Z' })!;
      const u = unpack(code);
      expect(u.ok).toBe(true);
      if (!u.ok) return;
      const check = confirmScore(deps, u.payload);
      expect(check.ok).toBe(true);
      if (check.ok) expect(check.entry.total).toBe(total);
      return;
    }
    throw new Error('no win found');
  });

  it('keeps a party of ten in a saved battle', () => {
    const save = { v: 1, missionId: mission.id, seed: 1, difficulty: 'normal', rulesVersion: 1, log: [], party: partyOf(mission, 9) };
    expect(battleSaveSchema.safeParse(save).success).toBe(true);
    expect(battleSaveSchema.safeParse({ ...save, party: [...partyOf(mission, 9), 'one-more'] }).success).toBe(false);
  });
});
