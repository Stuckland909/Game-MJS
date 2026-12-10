import { describe, expect, it } from 'vitest';
import { chronicler, dungeons, gameData, makeSkirmish, missions } from '../../../src/game/config';
import { derive as buildHero } from '../../../src/game/core/character';
import { sentenceCount } from '../../../src/game/core/chronicler';
import { readyHero } from '../../../src/game/core/duel';
import { BRED_TIER, bredDue, bredMounts, DRACO_LEVEL, droppable, featProgress, FLAWLESS_NEEDED, noteFeats, rareEarned, rareMounts, RARE_TIER, WAGERS_NEEDED, type BattleFacts, type Feats } from '../../../src/game/core/mounts';
import { profileSchema, newProfile } from '../../../src/game/core/save';
import { mountOf, paceOf } from '../../../src/game/core/travel';

const last = missions[missions.length - 1]!.id;
const hardWin = (over: Partial<BattleFacts> = {}): BattleFacts => ({ missionId: missions[0]!.id, kind: 'campaign', last: false, won: true, difficulty: 'hard', lost: 0, wagerWon: false, simulated: false, level: 16, campaignDone: false, ...over });
const after = (battles: BattleFacts[]): { feats: Feats; earned: string[] } => {
  let feats: Feats = {};
  let earned: string[] = [];
  for (const b of battles) {
    feats = noteFeats(feats, b);
    earned = rareEarned(feats, b);
  }
  return { feats, earned };
};

describe('rare combat mounts', () => {
  it('there are four, each with a feat, a level to ride and two abilities, and none can drop', () => {
    const rare = rareMounts(gameData);
    expect(rare.map((r) => r.name).sort()).toEqual(['Basilisk', 'Draco', 'Momma Bear', 'Olophant']);
    for (const r of rare) {
      expect(r.feat, r.id).toBeTruthy();
      expect(r.minLevel, r.id).toBeGreaterThanOrEqual(15);
      expect(r.abilities, r.id).toHaveLength(2);
      // One ability strikes an enemy and one supports an ally.
      expect(r.abilities!.map((a) => a.target).sort(), r.id).toEqual(['ally', 'enemy']);
    }
    const ids = new Set(rare.map((r) => r.id));
    expect(droppable(gameData).some((r) => ids.has(r.id))).toBe(false);
    for (const m of missions) for (const id of m.rewards ?? []) expect(ids.has(id), `${m.id} ${id}`).toBe(false);
    for (let seed = 1; seed <= 40; seed++) for (const id of makeSkirmish(seed, 20).rewards ?? []) expect(ids.has(id)).toBe(false);
    const abilityIds = rare.flatMap((r) => r.abilities!.map((a) => a.id));
    expect(new Set(abilityIds).size).toBe(8);
  });

  it('nothing but a real win on hard counts', () => {
    for (const bad of [hardWin({ last: true, missionId: last, difficulty: 'normal' }), hardWin({ last: true, missionId: last, won: false }), hardWin({ last: true, missionId: last, simulated: true }), hardWin({ last: true, missionId: last, difficulty: 'easy' })]) {
      expect(noteFeats({}, bad)).toEqual({});
      expect(rareEarned({}, bad)).toEqual([]);
    }
  });

  it('the Olophant comes for a hard win on the last mission', () => {
    expect(after([hardWin({ last: true, missionId: last, lost: 2 })]).earned).toEqual(['olophant']);
    expect(after([hardWin({ missionId: missions[5]!.id, lost: 2 })]).earned).toEqual([]);
  });

  it('Momma Bear comes after four different missions won on hard with no one lost', () => {
    const wins = missions.slice(0, FLAWLESS_NEEDED).map((m) => hardWin({ missionId: m.id }));
    expect(after(wins.slice(0, 3)).earned).toEqual([]);
    expect(featProgress('momma-bear', after(wins.slice(0, 3)).feats)).toBe('3 of 4');
    expect(after(wins).earned).toEqual(['momma-bear']);
    // The same mission four times is one mission, and a win with losses is no count.
    expect(after([wins[0]!, wins[0]!, wins[0]!, wins[0]!]).earned).toEqual([]);
    expect(after(wins.map((w) => ({ ...w, lost: 1 }))).earned).toEqual([]);
    // Skirmishes do not count toward her.
    expect(after(wins.map((w, i) => ({ ...w, kind: 'skirmish' as const, missionId: `skirmish:${i + 1}:16` }))).feats).toEqual({});
  });

  it('the Basilisk comes after the wager is won on hard in three different missions', () => {
    const wins = missions.slice(0, WAGERS_NEEDED).map((m) => hardWin({ missionId: m.id, wagerWon: true, lost: 1 }));
    expect(after(wins.slice(0, 2)).earned).toEqual([]);
    expect(featProgress('basilisk', after(wins.slice(0, 2)).feats)).toBe('2 of 3');
    expect(after(wins).earned).toEqual(['basilisk']);
    expect(after(wins.map((w) => ({ ...w, wagerWon: false }))).earned).toEqual([]);
  });

  it('Draco comes for a hard skirmish won whole at high level once the campaign is done', () => {
    const sk = hardWin({ kind: 'skirmish', missionId: 'skirmish:5:18', level: DRACO_LEVEL, campaignDone: true });
    expect(after([sk]).earned).toEqual(['draco']);
    expect(after([{ ...sk, level: DRACO_LEVEL - 1 }]).earned).toEqual([]);
    expect(after([{ ...sk, campaignDone: false }]).earned).toEqual([]);
    expect(after([{ ...sk, lost: 1 }]).earned).toEqual([]);
    expect(after([{ ...sk, kind: 'campaign' }]).earned).toEqual([]);
  });

  it('a rider of level 15 gains the mount\'s abilities, and a lower rider gains nothing from it', () => {
    for (const r of rareMounts(gameData)) {
      const low = { ...readyHero(gameData, 'warrior', 14, 'Mark'), kit: { mount: { id: r.id, tier: RARE_TIER } } };
      const high = { ...readyHero(gameData, 'warrior', 15, 'Mark'), kit: { mount: { id: r.id, tier: RARE_TIER } } };
      const plainLow = buildHero(gameData, readyHero(gameData, 'warrior', 14, 'Mark'));
      const plainHigh = buildHero(gameData, readyHero(gameData, 'warrior', 15, 'Mark'));
      const ridden = buildHero(gameData, high);
      expect(buildHero(gameData, low), r.id).toEqual(plainLow);
      expect(mountOf(gameData, low), r.id).toBeUndefined();
      expect(ridden.abilities.length, r.id).toBe(plainHigh.abilities.length + 2);
      expect(ridden.move, r.id).toBeGreaterThan(plainHigh.move);
      expect(ridden.startItems.length, r.id).toBe(plainHigh.startItems.length + (r.carry ?? 0));
      expect(paceOf(mountOf(gameData, high)), r.id).toBeGreaterThan(paceOf());
      for (const a of r.abilities!) expect(ridden.abilities.some((x) => x.id === a.id), a.id).toBe(true);
    }
    // The mount's strike serves a caster as well as a fighter.
    const wizard = buildHero(gameData, { ...readyHero(gameData, 'wizard', 15, 'Mark'), kit: { mount: { id: 'olophant', tier: RARE_TIER } } });
    const base = gameData.loot.items.find((r) => r.id === 'olophant')!.abilities![0]!.effects[0]!;
    const got = wizard.abilities.find((a) => a.id === 'mount-trample')!.effects[0]!;
    expect(base.kind === 'damage' && got.kind === 'damage' && got.amount > base.amount).toBe(true);
  });

  it('feats are saved on the profile and bad feats are refused', () => {
    const p = { ...newProfile(readyHero(gameData, 'warrior', 5, 'Mark'), 1), feats: { flawless: ['m1-laying-plans'], wagers: [] } };
    expect(profileSchema.safeParse(p).success).toBe(true);
    expect(profileSchema.safeParse({ ...p, feats: { flawless: 'all' } }).success).toBe(false);
    expect(profileSchema.safeParse({ ...p, feats: { flawless: Array.from({ length: 41 }, (_, i) => `m${i}`) } }).success).toBe(false);
  });

  it('the Chronicler keeps to three sentences when a rare mount arrives', () => {
    for (const l of chronicler.rareMount) expect(sentenceCount(l), l).toBeLessThanOrEqual(3);
  });
});

describe('the mounts the peoples breed', () => {
  const bred = bredMounts(gameData);

  it('there are eight, one from each people, each given at a level of its own', () => {
    expect(bred.map((r) => r.id)).toEqual(['valley-charger', 'greenwood-stag', 'ridge-ram', 'lamp-lizard', 'brass-strider', 'steppe-wolf', 'sky-ray', 'ember-runner']);
    expect(bred.map((r) => r.level)).toEqual([5, 7, 9, 10, 11, 13, 14, 16]);
    expect(new Set(bred.map((r) => r.bredBy)).size).toBe(8);
    for (const r of bred) {
      expect(gameData.races.some((x) => x.id === r.bredBy), r.id).toBe(true);
      // The level that gives it is the level that rides it, so a kit from a code cannot wear one early.
      expect(r.minLevel, r.id).toBe(r.level);
      expect(r.rare, r.id).toBeUndefined();
      expect(r.abilities, r.id).toBeUndefined();
      expect(r.desc.length, r.id).toBeGreaterThan(20);
    }
  });

  it('none of them drops or comes as spoils, anywhere', () => {
    const ids = new Set(bred.map((r) => r.id));
    expect(droppable(gameData).some((r) => ids.has(r.id))).toBe(false);
    for (const m of missions) for (const id of m.rewards ?? []) expect(ids.has(id), `${m.id} ${id}`).toBe(false);
    for (const d of dungeons) for (const id of d.rewards) expect(ids.has(id), `${d.id} ${id}`).toBe(false);
    for (let seed = 1; seed <= 40; seed++) for (const id of makeSkirmish(seed, 20).rewards ?? []) expect(ids.has(id)).toBe(false);
    // The three mounts found in the field still drop.
    expect(droppable(gameData).filter((r) => r.kind === 'mount').map((r) => r.id).sort()).toEqual(['courier-strider', 'hill-mule', 'saltmarsh-pony']);
  });

  it('a mount built for speed moves further, and one built for carrying brings more saddlebags', () => {
    const fast = bred.filter((r) => (r.mods?.move ?? 0) >= 2);
    const strong = bred.filter((r) => (r.mods?.move ?? 0) === 1);
    expect(fast.map((r) => r.id)).toEqual(['valley-charger', 'greenwood-stag', 'steppe-wolf', 'sky-ray', 'ember-runner']);
    expect(strong.map((r) => r.id)).toEqual(['ridge-ram', 'lamp-lizard', 'brass-strider']);
    for (const r of fast) expect(r.carry, r.id).toBe(1);
    for (const r of strong) expect(r.carry, r.id).toBeGreaterThanOrEqual(2);
    // None outruns the fastest rare mount, and none strikes in battle as the rare four do.
    const rareMove = Math.max(...rareMounts(gameData).map((r) => r.mods?.move ?? 0));
    for (const r of bred) expect(r.mods?.move ?? 0, r.id).toBeLessThanOrEqual(rareMove);
    expect(BRED_TIER).toBeLessThan(RARE_TIER);
  });

  it('is due when the commander reaches its level, and only once', () => {
    expect(bredDue(gameData, 1, {})).toEqual([]);
    expect(bredDue(gameData, 4, {})).toEqual([]);
    expect(bredDue(gameData, 5, {})).toEqual(['valley-charger']);
    expect(bredDue(gameData, 9, {})).toEqual(['valley-charger', 'greenwood-stag', 'ridge-ram']);
    expect(bredDue(gameData, 9, { 'valley-charger': BRED_TIER, 'greenwood-stag': BRED_TIER })).toEqual(['ridge-ram']);
    // A save already far along is given every one its level has passed.
    expect(bredDue(gameData, 20, {})).toEqual(bred.map((r) => r.id));
    expect(bredDue(gameData, 20, Object.fromEntries(bred.map((r) => [r.id, BRED_TIER])))).toEqual([]);
  });

  it('serves its rider from its level on and gives nothing below it', () => {
    for (const r of bred) {
      const kit = { mount: { id: r.id, tier: BRED_TIER } };
      const low = { ...readyHero(gameData, 'warrior', r.level! - 1, 'Mark'), kit };
      const high = { ...readyHero(gameData, 'warrior', r.level!, 'Mark'), kit };
      const plain = buildHero(gameData, readyHero(gameData, 'warrior', r.level!, 'Mark'));
      const ridden = buildHero(gameData, high);
      expect(mountOf(gameData, low), r.id).toBeUndefined();
      expect(buildHero(gameData, low), r.id).toEqual(buildHero(gameData, readyHero(gameData, 'warrior', r.level! - 1, 'Mark')));
      expect(ridden.move, r.id).toBe(plain.move + (r.mods?.move ?? 0));
      expect(ridden.startItems.length, r.id).toBe(plain.startItems.length + (r.carry ?? 0));
      expect(ridden.abilities.length, r.id).toBe(plain.abilities.length);
      expect(paceOf(mountOf(gameData, high)), r.id).toBeGreaterThan(paceOf());
    }
  });
});
