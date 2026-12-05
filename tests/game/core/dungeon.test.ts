import { describe, expect, it } from 'vitest';
import { chronicler, content, dungeons, dungeonText, findMission, gameData, makeRoom } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, suggestedParty } from '../../../src/game/core/character';
import { sentenceCount } from '../../../src/game/core/chronicler';
import { readyHero } from '../../../src/game/core/duel';
import { afterRoom, BOSS_ROOM, carryInto, clearKey, isDungeon, parseRoomId, ROOM_COUNT, roomId, runRoomId, runSchema, runTotal, startRun, type Run } from '../../../src/game/core/dungeon';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { newProfile, profileSchema } from '../../../src/game/core/save';
import type { GameState } from '../../../src/game/core/types';

const def = dungeons[0]!;
const hero = readyHero(gameData, 'wizard', def.from, 'Mark');

function fight(run: Run, seed: number): { state: GameState; size: number; party: string[] } {
  const mission = findMission(runRoomId(run))!;
  const party = run.party ?? suggestedParty(content, gameData, mission, hero);
  const built = buildBattle(content, gameData, mission, hero, party, run.level);
  let s = createGame(mission, built.content, run.difficulty, seed, carryInto(run, built.opts));
  while (s.outcome === 'ongoing') s = resolveTurn(built.content, s, planOrders(built.content, s, 'player', 'normal', 1), planOrders(built.content, s, 'enemy', run.difficulty)).state;
  return { state: s, size: built.opts.party?.length ?? 0, party };
}

describe('dungeons', () => {
  it('each dungeon has three rooms and a boss that fixates and wipes threat', () => {
    expect(dungeons.length).toBeGreaterThanOrEqual(3);
    expect(ROOM_COUNT).toBe(4);
    for (const d of dungeons) {
      expect(d.rooms).toHaveLength(3);
      const boss = content.templates[d.boss.templateId]!;
      expect(boss.boss, d.id).toBe(true);
      expect(boss.fixates, d.id).toBe(true);
      expect(boss.abilities.some((a) => a.effects.some((e) => e.kind === 'calm')), d.id).toBe(true);
      for (let room = 0; room < ROOM_COUNT; room++) {
        const m = makeRoom(d.id, 99, d.from, room)!;
        expect(m.party, m.id).toHaveLength(4);
        expect(m.enemies.some((e) => e.templateId === d.boss.templateId), m.id).toBe(room === BOSS_ROOM);
        expect(!!m.rewards, m.id).toBe(room === BOSS_ROOM);
        expect(m.keepParty).toBe(true);
      }
    }
  });

  it('a room id rebuilds the same room, and bad ids are refused', () => {
    const id = roomId(def.id, 4242, 7, 2);
    expect(isDungeon(id)).toBe(true);
    expect(parseRoomId(id)).toEqual({ dungeonId: def.id, seed: 4242, level: 7, room: 2 });
    expect(findMission(id)).toEqual(makeRoom(def.id, 4242, 7, 2));
    expect(findMission(id)!.map).not.toEqual(makeRoom(def.id, 4243, 7, 2)!.map);
    for (const bad of [`dungeon:${def.id}:1:0:0`, `dungeon:${def.id}:1:21:0`, `dungeon:${def.id}:1:5:4`, `dungeon:${def.id}:99999999999:5:0`, 'dungeon:X:1:5:0', `dungeon:${def.id}:1:5`]) expect(parseRoomId(bad), bad).toBeUndefined();
    expect(findMission('dungeon:no-such-place:1:5:0')).toBeUndefined();
  });

  it('nothing heals between rooms: wounds, losses and packs are carried', () => {
    const run: Run = { ...startRun(def.id, 77, def.from, 'easy'), room: 1, party: ['justine', 'ethan', 'kenny'], hp: [0.5, 0.25, 0, 1], items: [['potion'], [], [], ['potion', 'potion']], scores: [600] };
    const mission = findMission(runRoomId(run))!;
    const built = buildBattle(content, gameData, mission, hero, run.party, run.level);
    const fresh = createGame(mission, built.content, 'easy', 5, built.opts);
    const s = createGame(mission, built.content, 'easy', 5, carryInto(run, built.opts));
    const mine = s.units.filter((u) => u.side === 'player');
    const full = fresh.units.filter((u) => u.side === 'player');
    // The fallen companion does not take the field.
    expect(full).toHaveLength(4);
    expect(mine.map((u) => u.name)).toEqual([full[0]!.name, full[1]!.name, full[3]!.name]);
    expect(mine[0]!.hp).toBe(Math.round(full[0]!.maxHp * 0.5));
    expect(mine[1]!.hp).toBe(Math.round(full[1]!.maxHp * 0.25));
    expect(mine[2]!.hp).toBe(full[3]!.maxHp);
    expect(mine[0]!.items).toEqual(['potion']);
    expect(mine[2]!.items).toEqual(['potion', 'potion']);
    // The first room is entered whole.
    const first = { ...run, room: 0, hp: [], items: [] };
    expect(carryInto(first, built.opts)).toBe(built.opts);
  });

  it('a won room moves the delve on with the party as the battle left it', () => {
    let run: Run | undefined = startRun(def.id, 31337, def.from, 'easy');
    const first = fight(run, 11);
    expect(first.state.outcome).toBe('victory');
    const next = afterRoom(run, first.state, first.size, 512, first.party)!;
    expect(next.room).toBe(1);
    expect(next.party).toEqual(first.party);
    expect(next.scores).toEqual([512]);
    expect(next.hp).toHaveLength(4);
    const mine = first.state.units.filter((u) => u.side === 'player' && !u.summonerId);
    mine.forEach((u, i) => expect(next.hp[i]).toBeCloseTo(u.state === 'active' ? u.hp / u.maxHp : 0, 2));
    expect(runSchema.safeParse(next).success).toBe(true);
    // The whole delve on easy: three rooms and the boss.
    run = next;
    let cleared = false;
    for (let room = 1; room < ROOM_COUNT && run; room++) {
      const r = fight(run, 11 + room);
      if (r.state.outcome !== 'victory') break;
      if (room === BOSS_ROOM) cleared = true;
      run = afterRoom(run, r.state, r.size, 500, r.party);
    }
    expect(cleared).toBe(true);
    // After the boss the run is over.
    expect(run).toBeUndefined();
  });

  it('a lost room ends the delve', () => {
    const run = startRun(def.id, 5, def.from, 'hard');
    const lost = { outcome: 'defeat', units: [] } as unknown as GameState;
    expect(afterRoom(run, lost, 4, 0)).toBeUndefined();
  });

  it('a run is saved on the commander and a bad run is refused', () => {
    const p = { ...newProfile(hero, 1), dungeon: { ...startRun(def.id, 9, def.from, 'normal'), room: 2, hp: [1, 0.4, 0, 0.9], scores: [500, 480] } };
    expect(profileSchema.safeParse(p).success).toBe(true);
    expect(profileSchema.safeParse({ ...p, dungeon: { ...p.dungeon, room: 4 } }).success).toBe(false);
    expect(profileSchema.safeParse({ ...p, dungeon: { ...p.dungeon, hp: [2] } }).success).toBe(false);
    expect(runTotal([500, 480, 510, 700])).toBe(2190);
    expect(clearKey(def.id)).toBe(`dungeon:${def.id}`);
  });

  it('a boss strikes whoever holds the most threat, and a wipe sets every grudge to nothing', () => {
    const run: Run = { ...startRun(def.id, 123, def.from, 'easy'), room: BOSS_ROOM, party: ['justine', 'ethan', 'kenny'], hp: [1, 1, 1, 1], scores: [1, 2, 3] };
    const mission = findMission(runRoomId(run))!;
    const built = buildBattle(content, gameData, mission, hero, run.party, run.level);
    const s = createGame(mission, built.content, 'easy', 3, carryInto(run, built.opts));
    const boss = s.units.find((u) => u.templateId === def.boss.templateId)!;
    const [a, b] = s.units.filter((u) => u.side === 'player');
    // Stand two of the party beside the boss. The one with the grudge is struck, even on easy.
    boss.pos = { q: 3, r: 3 };
    a!.pos = { q: 3, r: 4 };
    b!.pos = { q: 4, r: 3 };
    for (const u of s.units) if (u.side === 'enemy' && u.id !== boss.id) u.state = 'fallen';
    a!.threat = 0;
    b!.threat = 40;
    const strike = planOrders(built.content, s, 'enemy', 'easy').find((o) => o.unitId === boss.id);
    expect(strike?.targetId).toBe(b!.id);
    a!.threat = 80;
    expect(planOrders(built.content, s, 'enemy', 'easy').find((o) => o.unitId === boss.id)?.targetId).toBe(a!.id);
    // The wipe.
    const wipe = built.content.templates[def.boss.templateId]!.abilities.find((x) => x.effects.some((e) => e.kind === 'calm'))!;
    const after = resolveTurn(built.content, s, [], [{ unitId: boss.id, path: [], abilityId: wipe.id, targetId: boss.id }]).state;
    for (const u of after.units.filter((x) => x.side === 'player')) expect(u.threat).toBe(0);
  });

  it('the dungeon text and the Chronicler keep to the rules of the voice', () => {
    for (const l of [...chronicler.dungeon.enter, ...chronicler.dungeon.deeper, ...chronicler.dungeon.cleared, ...chronicler.dungeon.lost]) expect(sentenceCount(l), l).toBeLessThanOrEqual(3);
    const all = JSON.stringify(dungeonText) + JSON.stringify(chronicler.dungeon);
    expect(/dungeon master/i.test(all)).toBe(false);
  });
});
