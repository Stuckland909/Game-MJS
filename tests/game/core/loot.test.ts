import { describe, expect, it } from 'vitest';
import { content, gameData, missions } from '../../../src/game/config';
import { planOrders } from '../../../src/game/core/ai';
import { buildBattle, derive, quickStartSheet, tierMods, validateSheet, KIT_SLOTS, type Sheet } from '../../../src/game/core/character';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { cleanKit, compare, gearOf, rollDrops, rollSpoils, takeGear, tierOdds, wear } from '../../../src/game/core/loot';
import { decodeProfile, encodeProfile, newProfile, takeSpoils, tidyGear } from '../../../src/game/core/save';
import type { GameState } from '../../../src/game/core/types';

const loot = gameData.loot;
const mission = (id: string) => missions.find((m) => m.id.startsWith(id))!;

/** A won battle of mission one, bot against bot. */
function win(seed: number, difficulty: 'easy' | 'normal' | 'hard' = 'easy'): { state: GameState; content: typeof content } {
  const m = mission('m1');
  const b = buildBattle(content, gameData, m, quickStartSheet('Mark'));
  let state = createGame(m, b.content, difficulty, seed, b.opts);
  while (state.outcome === 'ongoing') state = resolveTurn(b.content, state, planOrders(b.content, state, 'player', 'normal', 1), planOrders(b.content, state, 'enemy', difficulty)).state;
  return { state, content: b.content };
}

describe('gear tiers', () => {
  it('rise in rating and in strength, lowest first', () => {
    expect(loot.tiers.map((t) => t.name)).toEqual(['Common', 'Fine', 'Rare']);
    for (let i = 1; i < loot.tiers.length; i++) {
      expect(loot.tiers[i]!.rating).toBeGreaterThan(loot.tiers[i - 1]!.rating);
      expect(loot.tiers[i]!.scale).toBeGreaterThan(loot.tiers[i - 1]!.scale);
    }
  });

  it('every piece grows stronger with each tier, and its whole-number perks and drawbacks stay as written', () => {
    for (const item of loot.items) {
      let last = 0;
      for (let tier = 0; tier < loot.tiers.length; tier++) {
        const mods = tierMods(loot, item, tier);
        const sum = (['hpPct', 'damagePct', 'physPct', 'spellPct', 'healPct', 'companionHpPct'] as const).reduce((a, k) => a + Math.max(0, mods[k] ?? 0), 0) + Math.max(0, mods.defence ?? 0) * 100;
        expect(sum, `${item.id} at tier ${tier}`).toBeGreaterThan(last);
        last = sum;
        expect(mods.move).toBe(item.mods?.move);
        expect(mods.initiative).toBe(item.mods?.initiative);
        expect(mods.enemyMorale).toBe(item.mods?.enemyMorale);
        if ((item.mods?.defence ?? 0) < 0) expect(mods.defence).toBe(item.mods?.defence);
      }
    }
    const pearl = gearOf(gameData, 'river-pearl')!;
    expect(tierMods(loot, pearl, 0).hpPct).toBe(8);
    expect(tierMods(loot, pearl, 2).hpPct).toBe(19.2);
  });

  it('there are three common mounts, each adds movement and saddlebags', () => {
    // Common mounts are found in the field. Rare ones are earned by feats and bred ones come with a level.
    const mounts = loot.items.filter((r) => r.kind === 'mount' && !r.rare && r.level === undefined);
    expect(mounts).toHaveLength(3);
    for (const m of mounts) {
      expect(m.mods?.move ?? 0).toBeGreaterThan(0);
      expect(m.carry ?? 0).toBeGreaterThan(0);
    }
    for (const m of missions) {
      expect(m.rewards, m.id).toHaveLength(3);
      for (const id of m.rewards!) expect(gearOf(gameData, id), id).toBeDefined();
    }
    // Every piece that can drop is found on exactly one field. Rare mounts are earned and bred mounts come with a level, never found. Warband spoils come from co-op alone.
    const all = missions.flatMap((m) => m.rewards ?? []);
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(loot.items.filter((r) => !r.rare && !r.coop && r.level === undefined).length);
  });
});

describe('drops', () => {
  it('states the odds of each tier, and more rolls lean toward the higher tiers', () => {
    const once = tierOdds([70, 26, 4], 1);
    expect(once.map((x) => Math.round(x * 100))).toEqual([70, 26, 4]);
    const thrice = tierOdds([70, 26, 4], 3);
    expect(thrice.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(thrice[0]!).toBeCloseTo(0.7 ** 3, 10);
    expect(thrice[2]!).toBeGreaterThan(once[2]!);
    expect(tierOdds([0, 65, 35], 2)[0]).toBe(0);
    expect(tierOdds([0, 0, 0], 2)).toEqual([0, 0, 0]);
    // The tiers themselves: each one rates higher and multiplies more than the one below.
    for (let t = 1; t < loot.tiers.length; t++) {
      expect(loot.tiers[t]!.rating).toBeGreaterThan(loot.tiers[t - 1]!.rating);
      expect(loot.tiers[t]!.scale).toBeGreaterThan(loot.tiers[t - 1]!.scale);
    }
    // A boss never drops the lowest tier, and drops the highest more often than a common enemy does.
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const boss = tierOdds(loot.drops.boss, loot.drops.rolls[d]);
      const enemy = tierOdds(loot.drops.enemy, loot.drops.rolls[d]);
      expect(boss[0]).toBe(0);
      expect(boss[2]!).toBeGreaterThan(enemy[2]!);
    }
  });

  it('a boss always drops, a lost battle drops nothing, and the same battle drops the same gear', () => {
    const { state, content: c } = win(11);
    expect(state.outcome).toBe('victory');
    const drops = rollDrops(loot, c, mission('m1'), state);
    expect(rollDrops(loot, c, mission('m1'), state)).toEqual(drops);
    const captain = state.units.find((u) => u.templateId === 'raider-captain')!;
    expect(c.templates['raider-captain']!.boss).toBe(true);
    if (captain.state !== 'active') {
      const fromBoss = drops.filter((d) => d.boss);
      expect(fromBoss).toHaveLength(1);
      expect(fromBoss[0]!.tier).toBeGreaterThanOrEqual(1); // a boss never drops the lowest tier
    }
    for (const d of drops) expect(mission('m1').rewards).toContain(d.id);
    expect(rollDrops(loot, c, mission('m1'), { ...state, outcome: 'defeat' })).toEqual([]);
    expect(rollDrops(loot, c, { ...mission('m1'), practice: true }, state)).toEqual([]);
  });

  it('ordinary enemies drop at about the stated rate, and harder battles find better gear', () => {
    const tally = (difficulty: 'easy' | 'hard'): { rate: number; mean: number } => {
      const { state, content: c } = win(7, 'easy');
      let defeated = 0;
      let dropped = 0;
      let tiers = 0;
      for (let seed = 1; seed <= 400; seed++) {
        const s: GameState = { ...state, seed, difficulty, units: state.units.map((u) => (u.side === 'enemy' ? { ...u, state: 'fallen' as const } : u)) };
        const drops = rollDrops(loot, c, mission('m1'), s).filter((d) => !d.boss);
        defeated += s.units.filter((u) => u.side === 'enemy' && c.templates[u.templateId]?.boss !== true).length;
        dropped += drops.length;
        tiers += drops.reduce((a, d) => a + d.tier, 0);
      }
      return { rate: dropped / defeated, mean: tiers / Math.max(1, dropped) };
    };
    const easy = tally('easy');
    const hard = tally('hard');
    expect(easy.rate).toBeGreaterThan(loot.drops.chance.easy - 0.03);
    expect(easy.rate).toBeLessThan(loot.drops.chance.easy + 0.03);
    expect(hard.rate).toBeGreaterThan(loot.drops.chance.hard - 0.04);
    expect(hard.rate).toBeLessThan(loot.drops.chance.hard + 0.04);
    expect(hard.mean).toBeGreaterThan(easy.mean);
    // A boss never drops the lowest tier, and an ordinary enemy seldom drops the highest.
    expect(loot.drops.boss[0]).toBe(0);
    expect(loot.drops.enemy[2]!).toBeLessThan(loot.drops.boss[2]!);
  });

  it('a win offers the three pieces of that field, and a wager won rolls better', () => {
    const { state } = win(11);
    const spoils = rollSpoils(loot, mission('m1'), state);
    expect(spoils.map((s) => s.id)).toEqual(mission('m1').rewards);
    let plain = 0;
    let wagered = 0;
    for (let seed = 1; seed <= 300; seed++) {
      plain += rollSpoils(loot, mission('m1'), { ...state, seed }).reduce((a, s) => a + s.tier, 0);
      wagered += rollSpoils(loot, mission('m1'), { ...state, seed }, true).reduce((a, s) => a + s.tier, 0);
    }
    expect(wagered).toBeGreaterThan(plain);
    expect(rollSpoils(loot, mission('m1'), { ...state, outcome: 'defeat' })).toEqual([]);
  });
});

describe('the kit', () => {
  const sheet = (): Sheet => quickStartSheet('Mark');

  it('keeps the best tier of each piece and fills an empty slot at once', () => {
    let got = takeGear(gameData, {}, sheet(), 'fordstone', 1);
    expect(got.kept).toBe(true);
    expect(got.owned).toEqual({ fordstone: 1 });
    expect(got.sheet.kit?.charm).toEqual({ id: 'fordstone', tier: 1 });
    // A worse copy is not kept. A better one replaces it and the worn piece rises with it.
    expect(takeGear(gameData, got.owned, got.sheet, 'fordstone', 0).kept).toBe(false);
    got = takeGear(gameData, got.owned, got.sheet, 'fordstone', 2);
    expect(got.owned.fordstone).toBe(2);
    expect(got.sheet.kit?.charm).toEqual({ id: 'fordstone', tier: 2 });
    // A second charm is held but does not push out the one in use.
    got = takeGear(gameData, got.owned, got.sheet, 'quartermasters-ledger', 0);
    expect(got.sheet.kit?.charm?.id).toBe('fordstone');
    expect(compare({ fordstone: 1 }, 'fordstone', 2)).toBe('better');
    expect(compare(got.owned, 'fordstone', 2)).toBe('same');
    expect(compare(got.owned, 'fordstone', 1)).toBe('worse');
    expect(compare(got.owned, 'river-pearl', 0)).toBe('new');
    const swapped = wear(gameData, got.owned, got.sheet, 'charm', 'quartermasters-ledger');
    expect(swapped.kit?.charm).toEqual({ id: 'quartermasters-ledger', tier: 0 });
    expect(wear(gameData, got.owned, got.sheet, 'charm').kit?.charm).toBeUndefined();
    // A piece goes in its own slot only, and only if it is held.
    expect(wear(gameData, got.owned, got.sheet, 'relic', 'fordstone')).toBe(got.sheet);
    expect(wear(gameData, got.owned, got.sheet, 'mount', 'hill-mule')).toBe(got.sheet);
  });

  it('changes the hero in battle: more HP, more movement, potions in the saddlebags', () => {
    const plain = derive(gameData, sheet());
    const geared: Sheet = { ...sheet(), kit: { charm: { id: 'fordstone', tier: 2 }, mount: { id: 'hill-mule', tier: 0 }, relic: { id: 'raiders-spyglass', tier: 1 } } };
    expect(validateSheet(gameData, geared)).toEqual([]);
    const d = derive(gameData, geared);
    expect(d.maxHp).toBeGreaterThan(plain.maxHp);
    expect(d.move).toBe(plain.move + 1);
    expect(d.vision).toBe(plain.vision + 1);
    expect(d.initiative).toBe(plain.initiative - 1);
    expect(d.startItems.filter((i) => i === 'potion').length).toBe(plain.startItems.filter((i) => i === 'potion').length + 2);
    const rare = derive(gameData, { ...sheet(), kit: { charm: { id: 'fordstone', tier: 2 } } });
    const common = derive(gameData, { ...sheet(), kit: { charm: { id: 'fordstone', tier: 0 } } });
    expect(rare.maxHp).toBeGreaterThan(common.maxHp);
    // A piece in the wrong slot breaks the rules.
    expect(validateSheet(gameData, { ...sheet(), kit: { mount: { id: 'fordstone', tier: 0 } } }).join(' ')).toMatch(/Unknown mount/);
    expect(KIT_SLOTS).toEqual(['mount', 'charm', 'relic']);
  });

  it('stored saves and save codes cannot wear gear they do not hold', () => {
    const cheat = newProfile({ ...sheet(), kit: { charm: { id: 'river-pearl', tier: 2 }, relic: { id: 'beacon-ember', tier: 2 } } }, 1);
    const tidy = tidyGear(gameData, { ...cheat, gear: { 'beacon-ember': 1, 'no-such-thing': 2 } });
    expect(tidy.sheet.kit).toEqual({});
    expect(tidy.gear).toEqual({ 'beacon-ember': 1 });
    expect(cleanKit(gameData, { 'beacon-ember': 2 }, cheat.sheet).kit).toEqual({ relic: { id: 'beacon-ember', tier: 2 } });
    const decoded = decodeProfile(gameData, missions.map((m) => m.id), encodeProfile(cheat));
    expect(decoded.ok && decoded.profile.sheet.kit).toEqual({});
  });

  it('spoils are taken once', () => {
    const p = { ...newProfile(sheet(), 1), spoils: { missionId: 'm1-laying-plans', options: [{ id: 'fordstone', tier: 2 }, { id: 'raiders-spyglass', tier: 0 }] } };
    expect(takeSpoils(gameData, p, 'river-pearl', 2)).toBe(p);
    const taken = takeSpoils(gameData, p, 'fordstone', 2);
    expect(taken.gear).toEqual({ fordstone: 2 });
    expect(taken.spoils).toBeUndefined();
    expect(taken.sheet.kit?.charm).toEqual({ id: 'fordstone', tier: 2 });
    expect(takeSpoils(gameData, taken, 'raiders-spyglass', 3)).toBe(taken);
  });
});
