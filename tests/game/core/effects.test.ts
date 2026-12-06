import { describe, expect, it } from 'vitest';
import { createGame, resolveTurn, type Content } from '../../../src/game/core/game';
import { key } from '../../../src/game/core/hex';
import { missionSchema, type MissionData } from '../../../src/game/core/schemas';
import type { AbilityDef, Effect, GameEvent, GameState, Order, Unit, UnitTemplate } from '../../../src/game/core/types';

/** A flat test field. Party at row 4, foes at row 2. Axial q equals column minus floor(row / 2). */
const field: MissionData = missionSchema.parse({
  id: 'test-field',
  order: 99,
  chapter: 'T',
  chapterTitle: 'Test',
  title: 'Test field',
  honour: 'the Tested',
  principle: 'Test.',
  briefing: ['Test.'],
  maxTurns: 30,
  map: ['.......', '.......', '.......', '...~...', '.......', '.......', '.......'],
  party: [
    { templateId: 'caster', hero: true, at: [2, 4] },
    { templateId: 'friend', at: [3, 4] },
  ],
  enemies: [
    { templateId: 'foe', at: [2, 2] },
    { templateId: 'foe', at: [5, 1] },
  ],
  supply: [
    { id: 'home', side: 'player', at: [3, 6], capturable: false },
    { id: 'camp', side: 'enemy', at: [3, 0], capturable: false },
  ],
  objectives: [{ id: 'rout', text: 'Rout.', kind: 'rout', optional: false }],
  art: 'planning',
  debrief: { win: 'w', loss: 'l' },
});

const base = (id: string, extra: Partial<UnitTemplate> = {}): UnitTemplate => ({
  id,
  name: id,
  title: id,
  role: 'damage',
  shape: 'circle',
  maxHp: 40,
  move: 3,
  initiative: 5,
  defence: 0,
  vision: 4,
  abilities: [],
  ...extra,
});

const ab = (effects: Effect[], extra: Partial<AbilityDef> = {}): AbilityDef => ({ id: 'x', name: 'X', desc: '', target: 'enemy', range: 6, cooldown: 0, effects, ...extra });
const hit = (amount: number, dtype: 'physical' | 'frost' | 'fire' = 'physical'): AbilityDef => ab([{ kind: 'damage', amount, dtype }], { id: 'hit' });

function setup(casterAbilities: AbilityDef[], foeAbilities: AbilityDef[] = [], more: Record<string, UnitTemplate> = {}, casterExtra: Partial<UnitTemplate> = {}) {
  const content: Content = {
    templates: {
      caster: base('caster', { initiative: 9, abilities: casterAbilities, ...casterExtra }),
      friend: base('friend', { initiative: 7, abilities: [hit(5)] }),
      foe: base('foe', { initiative: 3, abilities: foeAbilities }),
      ...more,
    },
    items: { potion: ab([{ kind: 'heal', amount: 15 }], { id: 'potion', name: 'Potion', target: 'self', range: 0 }) },
  };
  const state = createGame(field, content, 'normal', 1);
  // Normal difficulty scales enemy HP. Reset to template values so sums are easy to read.
  for (const u of state.units) if (u.side === 'enemy') u.hp = u.maxHp = 40;
  const unit = (id: string): Unit => state.units.find((u) => u.id === id)!;
  return { content, state, caster: unit('p0'), friend: unit('p1'), foe: unit('e0'), foe2: unit('e1') };
}

const turn = (content: Content, state: GameState, player: Order[], enemy: Order[] = []) => resolveTurn(content, state, player, enemy);
const has = (events: GameEvent[], fx: string): boolean => events.some((e) => e.t === 'fx' && e.fx === fx);
const u = (s: GameState, id: string): Unit => s.units.find((x) => x.id === id)!;

describe('effect engine', () => {
  it('ward: stone blunts physical blows and shatters under frost', () => {
    const wardAb = ab([{ kind: 'ward', substance: 'stone', amount: 20, turns: 3 }], { target: 'self', range: 0 });
    let t = setup([wardAb], [hit(20, 'physical')]);
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(u(r.state, 'p0').hp).toBe(38); // 90% of 20 blunted
    t = setup([wardAb], [hit(20, 'frost')]);
    r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(has(r.events, 'ward-break')).toBe(true);
    expect(u(r.state, 'p0').hp).toBe(30); // soaks 10 at double wear, then breaks
  });

  it('damage reduction cuts damage by its percentage', () => {
    const t = setup([ab([{ kind: 'dr', percent: 75, turns: 1 }], { target: 'self', range: 0 })], [hit(20)]);
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(u(r.state, 'p0').hp).toBe(35);
  });

  it('damage conversion turns a hit into damage over time', () => {
    const t = setup([ab([{ kind: 'convert', turns: 2, over: 3 }], { target: 'self', range: 0 })], [hit(18)]);
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(u(r.state, 'p0').hp).toBe(40);
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [{ q: 0, r: 5 }] }]);
    expect(u(r.state, 'p0').hp).toBe(34);
  });

  it('silence stops spells and leaves weapon strikes alone', () => {
    const spell = ab([{ kind: 'damage', amount: 10, dtype: 'fire' }], { id: 'spell', spell: true });
    const t = setup([ab([{ kind: 'silence', turns: 1 }])], [spell, hit(4)]);
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'e0' }], [{ unitId: 'e0', path: [], abilityId: 'spell', targetId: 'p0' }]);
    expect(has(r.events, 'silenced')).toBe(true);
    expect(u(r.state, 'p0').hp).toBe(40);
    const t2 = setup([ab([{ kind: 'silence', turns: 1 }])], [spell, hit(4)]);
    r = turn(t2.content, t2.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'e0' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(u(r.state, 'p0').hp).toBe(36);
  });

  it('swap exchanges positions with an ally', () => {
    const t = setup([ab([{ kind: 'swap' }], { target: 'ally' })]);
    const a = key(t.caster.pos);
    const b = key(t.friend.pos);
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'p1' }]);
    expect(key(u(r.state, 'p0').pos)).toBe(b);
    expect(key(u(r.state, 'p1').pos)).toBe(a);
  });

  it('stealth hides a unit from distant attackers and attacking reveals it', () => {
    const t = setup([ab([{ kind: 'stealth', turns: 3 }], { target: 'self', range: 0 }), hit(5)], [hit(10)]);
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(has(r.events, 'hidden')).toBe(true);
    expect(u(r.state, 'p0').hp).toBe(40);
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [], abilityId: 'hit', targetId: 'e0' }]);
    expect(has(r.events, 'revealed')).toBe(true);
  });

  it('summons appear, expire, and vanish with their summoner', () => {
    const imp = base('imp', { maxHp: 10 });
    const t = setup([ab([{ kind: 'summon', templateId: 'imp', turns: 2 }], { target: 'hex', range: 2 })], [], { imp });
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetHex: { q: 1, r: 3 } }]);
    const summoned = r.state.units.find((x) => x.templateId === 'imp')!;
    expect(summoned.state).toBe('active');
    expect(summoned.summonerId).toBe('p0');
    r = turn(t.content, r.state, []);
    expect(u(r.state, summoned.id).state).toBe('fallen');
    expect(has(r.events, 'vanish')).toBe(true);
  });

  it('a decoy looks like its maker and cannot act', () => {
    const t = setup([ab([{ kind: 'decoy', turns: 3 }], { target: 'hex', range: 2 }), hit(5)]);
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetHex: { q: 1, r: 3 } }]);
    const decoy = r.state.units.find((x) => x.decoy)!;
    expect(decoy.name).toBe(`${u(r.state, 'p0').name}'s double`);
    const r2 = turn(t.content, r.state, [{ unitId: decoy.id, path: [], abilityId: 'hit', targetId: 'e0' }]);
    expect(u(r2.state, 'e0').hp).toBe(40);
  });

  it('a shield prints a result line with its size', () => {
    const t = setup([ab([{ kind: 'shield', amount: 11, turns: 2 }], { target: 'self', range: 0 })]);
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }]);
    expect(r.events.some((e) => e.t === 'fx' && e.fx === 'shield' && e.n === 11)).toBe(true);
  });

  it('transform takes a form, keeps the HP share, and reverts when it ends', () => {
    const bear = base('bear', { maxHp: 80, abilities: [hit(12)] });
    const t = setup([ab([{ kind: 'transform', templateId: 'bear', turns: 2 }], { target: 'self', range: 0 })], [], { bear });
    t.caster.hp = 20;
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x' }]);
    expect(u(r.state, 'p0').templateId).toBe('bear');
    expect(u(r.state, 'p0').hp).toBe(40);
    r = turn(t.content, r.state, []);
    expect(u(r.state, 'p0').templateId).toBe('caster');
    expect(u(r.state, 'p0').maxHp).toBe(40);
    expect(has(r.events, 'revert')).toBe(true);
  });

  it('resurrect raises a fallen ally at a cost to the caster for the rest of the battle', () => {
    const t = setup([ab([{ kind: 'resurrect', fraction: 1 / 3, hpCostFraction: 0.5 }], { target: 'fallen-ally' })]);
    t.friend.state = 'fallen';
    t.friend.hp = 0;
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'p1' }]);
    expect(u(r.state, 'p1').state).toBe('active');
    expect(u(r.state, 'p1').hp).toBe(13);
    expect(u(r.state, 'p0').hp).toBe(20);
    expect(u(r.state, 'p0').maxHp).toBe(20);
  });

  it('terrain change raises a wall and the ground later settles back', () => {
    const t = setup([ab([{ kind: 'terrain', terrain: 'rock', turns: 2 }], { target: 'hex', range: 3 })]);
    const hex = { q: 1, r: 3 };
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetHex: hex }]);
    expect(r.state.map.terrain[key(hex)]).toBe('rock');
    r = turn(t.content, r.state, []);
    expect(r.state.map.terrain[key(hex)]).toBe('plain');
  });

  it('a portal carries an ally between two visited hexes and the caster rests', () => {
    const t = setup([ab([{ kind: 'portal', turns: 4 }, { kind: 'rest', turns: 1 }], { target: 'hex', range: 8 })]);
    const far = { q: 1, r: 6 };
    const near = { ...t.caster.pos };
    t.state.visited.push(key(far));
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetHex: far }]);
    expect(has(r.events, 'portal-open')).toBe(true);
    // Turn 2: the caster must rest, so its move order is lost.
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [{ q: -1, r: 5 }] }]);
    expect(r.events.some((e) => e.t === 'stunned' && e.unitId === 'p0')).toBe(true);
    expect(key(u(r.state, 'p0').pos)).toBe(key(near));
    // Turn 3: the caster steps aside and the friend walks onto the near end and comes out at the far end.
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [{ q: -1, r: 5 }] }, { unitId: 'p1', path: [near] }]);
    expect(has(r.events, 'portal')).toBe(true);
    expect(key(u(r.state, 'p1').pos)).toBe(key(far));
  });

  it('conjured items can be used once', () => {
    const t = setup([ab([{ kind: 'conjure', itemId: 'potion', count: 1 }], { target: 'ally' })]);
    t.friend.hp = 10;
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'p1' }]);
    expect(u(r.state, 'p1').items).toEqual(['potion']);
    r = turn(t.content, r.state, [{ unitId: 'p1', path: [], abilityId: 'item:potion' }]);
    expect(u(r.state, 'p1').hp).toBe(25);
    expect(u(r.state, 'p1').items).toEqual([]);
  });

  it('rewind returns a unit that fell this turn to its place and HP at the start of the turn', () => {
    const rewind = ab([{ kind: 'rewind' }], { target: 'ally', charges: 1 });
    const t = setup([rewind], [hit(60)], {}, { initiative: 1 });
    t.friend.hp = 30;
    const start = key(t.friend.pos);
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'p1' }], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p1' }]);
    expect(u(r.state, 'p1').state).toBe('active');
    expect(u(r.state, 'p1').hp).toBe(30);
    expect(key(u(r.state, 'p1').pos)).toBe(start);
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'p1' }]);
    expect(has(r.events, 'no-charges')).toBe(true);
  });

  it('blink, charge and glide move units in their own ways', () => {
    const blink = ab([{ kind: 'movement', mode: 'blink', turns: 0 }], { id: 'blink', target: 'hex', range: 4 });
    const charge = ab([{ kind: 'movement', mode: 'charge', turns: 0 }, { kind: 'damage', amount: 10, dtype: 'physical' }], { id: 'charge', range: 4 });
    const glide = ab([{ kind: 'movement', mode: 'glide', turns: 2 }], { id: 'glide', target: 'self', range: 0 });
    let t = setup([blink, charge, glide]);
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'blink', targetHex: { q: -1, r: 6 } }]);
    expect(key(u(r.state, 'p0').pos)).toBe('-1,6');
    t = setup([blink, charge, glide]);
    r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'charge', targetId: 'e0' }]);
    expect(u(r.state, 'e0').hp).toBe(32); // 10, less 20% because the idle foe braces
    expect(Math.max(Math.abs(u(r.state, 'p0').pos.q - u(r.state, 'e0').pos.q), Math.abs(u(r.state, 'p0').pos.r - u(r.state, 'e0').pos.r))).toBe(1);
    // Glide: cross the water hex at column 3, row 3 (axial 2,3).
    t = setup([blink, charge, glide]);
    t.friend.pos = { q: 5, r: 6 };
    t.caster.pos = { q: 1, r: 4 };
    r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'glide' }]);
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [{ q: 2, r: 3 }, { q: 3, r: 2 }] }]);
    expect(key(u(r.state, 'p0').pos)).toBe('3,2');
  });

  it('morale, recoil, drain and dispel do what they say', () => {
    const t = setup(
      [
        ab([{ kind: 'morale', amount: 4 }], { id: 'shriek' }),
        ab([{ kind: 'damage', amount: 20, dtype: 'physical' }, { kind: 'recoil', fraction: 0.25 }], { id: 'recoil' }),
        ab([{ kind: 'damage', amount: 20, dtype: 'physical' }, { kind: 'drain', fraction: 0.5 }], { id: 'drain' }),
        ab([{ kind: 'dispel', amount: 2 }], { id: 'dispel' }),
      ],
      [ab([{ kind: 'shield', amount: 10, turns: 5 }], { id: 'guard', target: 'self', range: 0 })],
    );
    let r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'shriek', targetId: 'e0' }]);
    expect(u(r.state, 'e0').morale).toBeLessThanOrEqual(7);
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [], abilityId: 'recoil', targetId: 'e0' }]);
    expect(u(r.state, 'p0').hp).toBe(36); // 16 dealt to a bracing foe, a quarter comes back
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [], abilityId: 'drain', targetId: 'e0' }]);
    expect(u(r.state, 'p0').hp).toBe(40);
    r = turn(t.content, r.state, [], [{ unitId: 'e0', path: [], abilityId: 'guard' }]);
    expect(u(r.state, 'e0').statuses.some((s) => s.kind === 'shield')).toBe(true);
    r = turn(t.content, r.state, [{ unitId: 'p0', path: [], abilityId: 'dispel', targetId: 'e0' }]);
    expect(u(r.state, 'e0').statuses.some((s) => s.kind === 'shield')).toBe(false);
  });

  it('area abilities reach every enemy in the radius and spare allies', () => {
    const t = setup([ab([{ kind: 'damage', amount: 10, dtype: 'fire' }], { area: 1 })]);
    t.foe2.pos = { q: 2, r: 2 };
    t.friend.pos = { q: 1, r: 3 };
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'x', targetId: 'e0' }]);
    expect(u(r.state, 'e0').hp).toBeLessThan(40);
    expect(u(r.state, 'e1').hp).toBeLessThan(40);
    expect(u(r.state, 'p1').hp).toBe(40);
  });

  it('resistances scale damage by type', () => {
    const t = setup([hit(20, 'fire')]);
    t.content.templates['foe']!.resist = { fire: 0.5 };
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'hit', targetId: 'e0' }]);
    expect(u(r.state, 'e0').hp).toBe(32); // 20 halved by resistance, less 20% for bracing
  });

  it('a minion takes the field with its master and vanishes when the master falls', () => {
    const hound = base('hound', { maxHp: 12 });
    const t = setup([], [hit(99)], { hound }, { minion: 'hound' });
    const minion = t.state.units.find((x) => x.templateId === 'hound')!;
    expect(minion.summonerId).toBe('p0');
    const r = turn(t.content, t.state, [], [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }]);
    expect(u(r.state, minion.id).state).toBe('fallen');
    expect(r.state.outcome).toBe('defeat');
  });

  it('a Scout-style passive grants stealth for holding position', () => {
    const t = setup([hit(5)], [], {}, { passives: ['stealth-on-hold'] });
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [] }]);
    expect(u(r.state, 'p0').statuses.some((s) => s.kind === 'stealth')).toBe(true);
  });

  it('dogged: one blow that would fell the unit leaves it on 1 HP, once per battle', () => {
    const t = setup([], [hit(99)], {}, { passives: ['dogged'] });
    const order = [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }];
    const r1 = turn(t.content, t.state, [], order);
    expect(u(r1.state, 'p0').hp).toBe(1);
    expect(has(r1.events, 'dogged')).toBe(true);
    const r2 = turn(t.content, r1.state, [], order);
    expect(u(r2.state, 'p0').state).toBe('fallen');
  });

  it('stoneblood: the unit cannot be knocked back', () => {
    const push = ab([{ kind: 'knockback', hexes: 2 }], { id: 'push' });
    const moved = setup([], [push]);
    const stood = setup([], [push], {}, { passives: ['stoneblood'] });
    const order = [{ unitId: 'e0', path: [], abilityId: 'push', targetId: 'p0' }];
    const a = turn(moved.content, moved.state, [], order);
    const b = turn(stood.content, stood.state, [], order);
    expect(key(u(a.state, 'p0').pos)).not.toBe(key(moved.caster.pos));
    expect(key(u(b.state, 'p0').pos)).toBe(key(stood.caster.pos));
    expect(has(b.events, 'unmoved')).toBe(true);
  });

  it('void-touched: the first spell of a battle carries no cooldown, the second does', () => {
    const spell = ab([{ kind: 'damage', amount: 5, dtype: 'arcane' }], { id: 'spell', cooldown: 3, spell: true });
    const t = setup([spell], [], {}, { passives: ['void-touched'] });
    const order = [{ unitId: 'p0', path: [], abilityId: 'spell', targetId: 'e0' }];
    const r1 = turn(t.content, t.state, order);
    expect(u(r1.state, 'p0').cooldowns['spell'] ?? 0).toBe(0);
    const r2 = turn(t.content, r1.state, order);
    expect(u(r2.state, 'p0').cooldowns['spell']).toBeGreaterThan(0);
  });

  it('stout-brace: bracing blocks 30% in place of 20%', () => {
    const plain = setup([], [hit(20)]);
    const stout = setup([], [hit(20)], {}, { passives: ['stout-brace'] });
    const order = [{ unitId: 'e0', path: [], abilityId: 'hit', targetId: 'p0' }];
    expect(u(turn(plain.content, plain.state, [], order).state, 'p0').hp).toBe(40 - 16);
    expect(u(turn(stout.content, stout.state, [], order).state, 'p0').hp).toBe(40 - 14);
  });

  it('resolve: morale loss is halved', () => {
    const scare = ab([{ kind: 'morale', amount: 4 }], { id: 'scare' });
    const order = [{ unitId: 'p0', path: [], abilityId: 'scare', targetId: 'e0' }];
    const plain = setup([scare]);
    const firm = setup([scare]);
    firm.content.templates['foe']!.passives = ['resolve'];
    // A supplied unit steadies by one point at the end of the turn.
    expect(u(turn(plain.content, plain.state, order).state, 'e0').morale).toBe(10 - 4 + 1);
    expect(u(turn(firm.content, firm.state, order).state, 'e0').morale).toBe(10 - 2 + 1);
  });

  it('unaware: the unit ignores every loss of morale', () => {
    const scare = ab([{ kind: 'morale', amount: 6 }], { id: 'scare' });
    const t = setup([scare]);
    t.content.templates['foe']!.passives = ['unaware'];
    const r = turn(t.content, t.state, [{ unitId: 'p0', path: [], abilityId: 'scare', targetId: 'e0' }]);
    expect(u(r.state, 'e0').morale).toBe(10);
    expect(has(r.events, 'unfazed')).toBe(true);
  });
});
