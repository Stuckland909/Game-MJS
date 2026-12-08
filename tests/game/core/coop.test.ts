import { describe, expect, it } from 'vitest';
import { content, dungeons, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, levelOf, quickStartSheet } from '../../../src/game/core/character';
import { awardCoop, COOP_PAID_MAX, coopKey, coopOnly, coopPrize } from '../../../src/game/core/coop';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { rollDrops } from '../../../src/game/core/loot';
import { droppable } from '../../../src/game/core/mounts';
import { decodeProfile, encodeProfile, newProfile, profileSchema, XP_DEFEAT, XP_REPEAT_WIN } from '../../../src/game/core/save';
import type { GameState } from '../../../src/game/core/types';

const m1 = missions.find((m) => m.id.startsWith('m1'))!;
const profile = () => newProfile(quickStartSheet('Mark'), 1000);

/** A finished battle of mission one, bot against bot. */
function fight(seed: number, difficulty: 'easy' | 'normal' | 'hard' = 'easy'): { state: GameState; content: typeof content } {
  const b = buildBattle(content, gameData, m1, quickStartSheet('Mark'));
  let state = createGame(m1, b.content, difficulty, seed, b.opts);
  while (state.outcome === 'ongoing') state = resolveTurn(b.content, state, planOrders(b.content, state, 'player', 'normal', 1), planOrders(b.content, state, 'enemy', difficulty)).state;
  return { state, content: b.content };
}
const won = (() => {
  for (let seed = 1; seed < 40; seed++) {
    const f = fight(seed);
    if (f.state.outcome === 'victory') return f;
  }
  throw new Error('no win found');
})();
const lost: GameState = { ...won.state, outcome: 'defeat' };

describe('warband spoils', () => {
  it('are six pieces, three charms and three relics, in line with the gear a solo battle gives', () => {
    const pool = coopOnly(gameData);
    expect(pool.map((r) => r.kind).sort()).toEqual(['charm', 'charm', 'charm', 'relic', 'relic', 'relic']);
    const solo = droppable(gameData).filter((r) => r.kind !== 'mount');
    const top = (key: 'damagePct' | 'hpPct' | 'companionHpPct' | 'healPct'): number => Math.max(...solo.map((r) => r.mods?.[key] ?? 0));
    for (const r of pool) {
      expect(r.desc.length).toBeGreaterThan(20);
      for (const key of ['damagePct', 'hpPct', 'companionHpPct', 'healPct'] as const) expect(r.mods?.[key] ?? 0, `${r.id} ${key}`).toBeLessThanOrEqual(top(key));
    }
  });

  it('never drop in a solo battle: no mission, dungeon or skirmish table names one', () => {
    const ids = new Set(coopOnly(gameData).map((r) => r.id));
    expect(droppable(gameData).some((r) => ids.has(r.id))).toBe(false);
    for (const m of missions) for (const id of m.rewards ?? []) expect(ids.has(id), `${m.id} ${id}`).toBe(false);
    for (const d of dungeons) for (const id of d.rewards) expect(ids.has(id), `${d.id} ${id}`).toBe(false);
    for (let seed = 1; seed <= 30; seed++) for (const d of rollDrops(gameData.loot, won.content, m1, { ...won.state, seed })) expect(ids.has(d.id)).toBe(false);
  });

  it('pay each seat a piece of its own from the battle, the same on every replay', () => {
    const ids = new Set(coopOnly(gameData).map((r) => r.id));
    const a = coopPrize(gameData, won.state, 0, 2, {});
    expect(a && ids.has(a.id)).toBe(true);
    expect(coopPrize(gameData, won.state, 0, 2, {})).toEqual(a);
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) for (const seat of [0, 1, 2, 3]) seen.add(coopPrize(gameData, { ...won.state, seed }, seat, 4, {})!.id);
    expect(seen.size).toBe(ids.size);
    expect(coopPrize(gameData, lost, 0, 2, {})).toBeUndefined();
  });

  it('prefer a piece the commander lacks', () => {
    const pool = coopOnly(gameData);
    const owned = Object.fromEntries(pool.slice(1).map((r) => [r.id, 2]));
    for (let seed = 1; seed <= 20; seed++) expect(coopPrize(gameData, { ...won.state, seed }, 0, 2, owned)!.id).toBe(pool[0]!.id);
  });
});

describe('what a battle fought together pays', () => {
  const o = { key: coopKey('w', 'abcd2345'), mission: m1, state: won.state, seat: 0, players: 2, now: 5000 };

  it('pays a win the experience of a repeat win, the dropped gear and one piece of warband spoils', () => {
    const paid = awardCoop(gameData, won.content, profile(), o)!;
    expect(paid.award.won).toBe(true);
    expect(paid.award.xp.gained).toBe(XP_REPEAT_WIN);
    expect(paid.profile.sheet.xp).toBe(XP_REPEAT_WIN);
    expect(paid.award.xp.after).toBe(levelOf(paid.profile.sheet));
    expect(paid.award.drops).toEqual(rollDrops(gameData.loot, won.content, m1, won.state).map((d) => expect.objectContaining({ id: d.id, tier: d.tier })));
    const prize = paid.award.prize!;
    expect(coopOnly(gameData).some((r) => r.id === prize.id)).toBe(true);
    expect(prize.status).toBe('new');
    expect(paid.profile.gear?.[prize.id]).toBe(prize.tier);
    // An empty slot takes the piece at once.
    const kind = coopOnly(gameData).find((r) => r.id === prize.id)!.kind;
    expect(paid.profile.sheet.kit?.[kind]).toBeDefined();
    expect(paid.profile.coop).toEqual(['wabcd2345']);
    expect(paid.profile.wins).toEqual({});
    expect(profileSchema.safeParse(paid.profile).success).toBe(true);
  });

  it('pays a game once', () => {
    const paid = awardCoop(gameData, won.content, profile(), o)!;
    expect(awardCoop(gameData, won.content, paid.profile, o)).toBeUndefined();
    expect(awardCoop(gameData, won.content, paid.profile, { ...o, key: coopKey('w', 'zzzz9999') })).toBeDefined();
    expect(awardCoop(gameData, won.content, profile(), { ...o, state: { ...won.state, outcome: 'ongoing' } })).toBeUndefined();
  });

  it('pays a defeat a little experience and no gear', () => {
    const paid = awardCoop(gameData, won.content, profile(), { ...o, state: lost })!;
    expect(paid.award).toEqual({ won: false, xp: { gained: XP_DEFEAT, before: 1, after: 1 }, drops: [] });
    expect(paid.profile.gear ?? {}).toEqual({});
  });

  it('remembers a bounded list of paid games, and the save code carries it', () => {
    let p = profile();
    for (let i = 0; i < COOP_PAID_MAX + 5; i++) p = awardCoop(gameData, won.content, p, { ...o, key: coopKey('c', 1000 + i), state: lost })!.profile;
    expect(p.coop!.length).toBe(COOP_PAID_MAX);
    expect(p.coop!.at(-1)).toBe(`c${1000 + COOP_PAID_MAX + 4}`);
    const back = decodeProfile(gameData, missions.map((m) => m.id), encodeProfile(awardCoop(gameData, won.content, profile(), o)!.profile));
    expect(back.ok).toBe(true);
    if (back.ok) expect(back.profile.coop).toEqual(['wabcd2345']);
  });

  it('makes a key from a warband id or a seed, and nothing else', () => {
    expect(coopKey('w', 'AB-cd 23')).toBe('wabcd23');
    expect(coopKey('c', 123456789)).toBe('c123456789');
  });
});
