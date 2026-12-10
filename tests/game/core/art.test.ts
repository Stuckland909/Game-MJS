import { describe, expect, it } from 'vitest';
import { content, dungeons, gameData, makeRoom, makeSkirmish, missions, tutorialMission } from '../../../src/game/config';
import { clashHands, stance } from '../../../src/game/ui/clash';
import { artUrl, fieldArt, fieldFor, foeArt, handsArt, handStyle, hasMountArt, mountPicture, placeArt, titleArt } from '../../../src/game/ui/art';

describe('the painted art', () => {
  it('holds a painting for every mount in the game', () => {
    const mounts = gameData.loot.items.filter((r) => r.kind === 'mount');
    expect(mounts.length).toBe(15);
    for (const m of mounts) {
      expect(hasMountArt(m.id), m.id).toBe(true);
      const tag = mountPicture(m.id);
      expect(tag).toContain('<img');
      expect(tag).toMatch(/alt="[^"]{20,}"/);
    }
    expect(mountPicture('no-such-mount')).toBe('');
  });

  it('holds a figure of its own kind for every enemy a battle can field', () => {
    const fields = [...missions, tutorialMission, makeSkirmish(11, 1), makeSkirmish(12, 10), makeSkirmish(13, 20)];
    for (const d of dungeons) for (let room = 0; room < 4; room++) {
      const m = makeRoom(d.id, 7, 12, room);
      if (m) fields.push(m);
    }
    const kinds = new Set(fields.flatMap((m) => m.enemies.map((e) => e.templateId)));
    expect(kinds.size).toBeGreaterThan(10);
    for (const kind of kinds) {
      const t = content.templates[kind]!;
      const own = foeArt(kind, t.role, t.boss === true);
      expect(own?.url, kind).toBeTruthy();
      // A beast must never be drawn as a soldier: its figure differs from the fallback for its role.
      const fallback = foeArt('no-such-kind', t.role, false);
      if (!['guard', 'shieldman', 'marauder', 'war-shaman', 'medic', 'wizard-apprentice'].includes(kind)) expect(own?.url, kind).not.toBe(fallback?.url);
    }
  });

  it('gives the raiders of the ford and the outrider figures of their own', () => {
    const own = (kind: string) => foeArt(kind, content.templates[kind]!.role, content.templates[kind]!.boss === true)?.url;
    expect(own('brigand')).toBe(artUrl('foe-brigand'));
    expect(own('slinger')).toBe(artUrl('foe-slinger'));
    expect(own('raider-captain')).toBe(artUrl('foe-raider-captain'));
    expect(own('outrider')).toBe(artUrl('foe-outrider'));
    for (const name of ['foe-brigand', 'foe-slinger', 'foe-raider-captain', 'foe-outrider']) expect(artUrl(name), name).toBeTruthy();
    // Every unit the thirteen missions field has a painting of its own kind.
    const fielded = new Set(missions.flatMap((m) => m.enemies.map((e) => e.templateId)));
    const urls = [...fielded].map(own);
    expect(new Set(urls).size).toBe(fielded.size);
  });

  it('gives the dungeon lords, the dungeon guards and the drill yard figures of their own', () => {
    const own = (kind: string) => foeArt(kind, content.templates[kind]!.role, content.templates[kind]!.boss === true)?.url;
    const eight = ['cellar-king', 'vault-warden', 'hollow-king', 'hollow-warden', 'pit-warden', 'risen-soldier', 'sparring-partner', 'sparring-slinger'];
    for (const kind of eight) {
      expect(content.templates[kind], kind).toBeDefined();
      expect(own(kind), kind).toBe(artUrl(`foe-${kind}`));
      expect(own(kind), kind).toBeTruthy();
    }
    // The first fight Mark sees shows recruits, not soldiers of the Ashen Company.
    for (const e of tutorialMission.enemies) expect([artUrl('foe-marauder'), artUrl('foe-crossbowman'), artUrl('foe-shieldman')], e.templateId).not.toContain(own(e.templateId));
    // The two old stand-ins have no user left and are gone.
    expect(artUrl('foe-king')).toBeUndefined();
    expect(artUrl('foe-warden')).toBeUndefined();
  });

  it('paints the place of every mission and every dungeon, with words for a reader who cannot see it', () => {
    for (const id of [...missions.map((m) => m.id), ...dungeons.map((d) => d.id)]) {
      const place = placeArt(id);
      expect(place?.url, id).toBeTruthy();
      expect(place!.alt.length, id).toBeGreaterThan(30);
      expect(place!.alt, id).not.toMatch(/[<>"]/);
    }
    expect(missions.length + dungeons.length).toBe(16);
    // A skirmish and anything unknown keep the painted field.
    expect(placeArt(makeSkirmish(11, 1).id)).toBeUndefined();
    // The drill yard has its own place too, with words for a reader who cannot see it.
    expect(placeArt(tutorialMission.id)?.url).toBe(artUrl('place-tutorial'));
    expect(placeArt(tutorialMission.id)?.alt).toMatch(/^The drill yard in morning light/);
    expect(placeArt('no-such-place')).toBeUndefined();
  });

  it('falls back by role for a kind it has never seen', () => {
    expect(foeArt('unknown', 'tank', false)?.url).toBe(artUrl('foe-shieldman'));
    expect(foeArt('unknown', 'healer', false)?.url).toBe(artUrl('foe-shaman'));
    expect(foeArt('unknown', 'damage', false)?.url).toBe(artUrl('foe-marauder'));
    expect(foeArt('unknown', 'damage', true)?.url).toBe(artUrl('foe-warlord'));
  });

  it('paints a field for every kind of ground and picks one for a whole map', () => {
    for (const t of ['plain', 'forest', 'brush', 'hill', 'water', 'rock'] as const) expect(fieldArt(t).url, t).toBeTruthy();
    expect(fieldArt(undefined).key).toBe('plain');
    expect(fieldFor(['plain', 'plain', 'plain', 'plain', 'plain', 'plain', 'plain', 'forest'])).toBe('plain');
    expect(fieldFor(['plain', 'forest', 'forest', 'water', 'plain'])).toBe('forest');
    expect(fieldFor([])).toBe('plain');
  });

  it('holds both pairs of hands and the title painting', () => {
    expect(handsArt(false)).toBeTruthy();
    expect(handsArt(true)).toBeTruthy();
    expect(handsArt(true)).not.toBe(handsArt(false));
    expect(titleArt()).toBeTruthy();
  });
  it('keeps every figure\'s head below the name plaque and lays the fallen on the ground', () => {
    for (const [kind, t] of Object.entries(content.templates)) {
      const fig = foeArt(kind, t.role, t.boss === true)!;
      for (let d = 1; d <= 4; d++) {
        const up = stance(d, fig.size, fig.lift, false);
        expect(up.h + up.feet, `${kind} at ${d}`).toBeLessThanOrEqual(0.7701);
        expect(up.h, `${kind} at ${d}`).toBeGreaterThan(0.1);
        const down = stance(d, fig.size, fig.lift, true);
        expect(down.feet, `${kind} down at ${d}`).toBeGreaterThanOrEqual(0.2);
        expect(down.feet, `${kind} down at ${d}`).toBe(stance(d, fig.size, 0, true).feet);
      }
    }
  });
  it('paints the commander\'s hands for each way of fighting', () => {
    for (const style of ['sword', 'staff', 'fists', 'daggers', 'bow', 'mace'] as const) expect(handsArt(style), style).toBeTruthy();
    expect(handStyle({ classId: 'monk', weapon: 'none', caster: false })).toBe('fists');
    expect(handStyle({ classId: 'rogue', weapon: 'sword', caster: false })).toBe('daggers');
    expect(handStyle({ classId: 'ranger', weapon: 'bow', caster: false })).toBe('bow');
    expect(handStyle({ classId: 'paladin', weapon: 'sword', caster: false })).toBe('mace');
    expect(handStyle({ classId: 'warrior', weapon: 'mace', caster: false })).toBe('mace');
    expect(handStyle({ classId: 'warrior', weapon: 'sword', caster: false })).toBe('sword');
    expect(handStyle({ classId: 'wizard', weapon: 'staff', caster: true })).toBe('staff');
    expect(handStyle({ caster: true })).toBe('staff');
    expect(handStyle({ caster: false })).toBe('sword');
    // Every class in the game ends on a painting that exists.
    for (const c of gameData.classes) expect(handsArt(handStyle({ classId: c.id, caster: false })), c.id).toBeTruthy();
  });
  it('draws no painted hands for a commander in a changed shape', () => {
    const hero = { name: 'Mark', hp: 10, maxHp: 10, down: false, caster: true };
    expect(clashHands({ ...hero, statuses: [] })).toBeTruthy();
    expect(clashHands({ ...hero, statuses: ['transform'] })).toBeUndefined();
    expect(clashHands({ ...hero, statuses: [], hands: 'none' })).toBeUndefined();
    expect(clashHands({ ...hero, statuses: [], hands: 'mace' })).toBeTruthy();
  });
});
