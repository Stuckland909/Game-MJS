import { describe, expect, it } from 'vitest';
import { artManifest, gameData } from '../../../src/game/config';
import manifestRaw from '../../../src/game/config/art-manifest.json';
import { callingSheet, validCalling } from '../../../src/game/core/calling';
import { closedWhy, openClassFor, validateSheet, type GameData } from '../../../src/game/core/character';
import { readyHero } from '../../../src/game/core/duel';
import { artManifestSchema, heroPortrait, shippedFiles, turnView, viewFile, viewsOf, VIEW_IDS, type Portrait } from '../../../src/game/core/portraits';
import { viewBoard, wholeFigure, type Board } from '../../../src/game/ui/creator-board';
import { viewSelect } from '../../../src/game/ui/select';
import { heroPicture } from '../../../src/game/ui/portrait';

const WHY = 'The deep clans swore off pacts after the Long Dark.';
/** The game's own data with one class closed to one people. The real table is empty, so the rule is tried on a copy. */
const shut: GameData = { ...gameData, races: gameData.races.map((r) => (r.id === 'dwarf' ? { ...r, closed: [{ classId: 'warlock', why: WHY }] } : r)) };
const dwarf = shut.races.find((r) => r.id === 'dwarf')!;

describe('classes closed to a people', () => {
  it('closes no class to anyone in the game as it ships', () => {
    for (const r of gameData.races) for (const c of gameData.classes) expect(closedWhy(r, c.id), `${r.id} ${c.id}`).toBeUndefined();
  });

  it('gives the reason for a closed pair and nothing for an open one', () => {
    expect(closedWhy(dwarf, 'warlock')).toBe(WHY);
    expect(closedWhy(dwarf, 'warrior')).toBeUndefined();
    expect(closedWhy(undefined, 'warlock')).toBeUndefined();
  });

  it('refuses a sheet and a calling of a closed pair, and says why', () => {
    const sheet = { ...readyHero(shut, 'warlock', 1, 'Mark'), raceId: 'dwarf' };
    expect(validateSheet(shut, sheet).join(' ')).toContain(`No Dwarf is a Warlock. ${WHY}`);
    expect(validateSheet(gameData, sheet).join(' ')).not.toContain('No Dwarf');
    expect(callingSheet(shut, 'Mark', { raceId: 'dwarf', classId: 'warlock' })).toBeUndefined();
    expect(validCalling(shut, { raceId: 'dwarf', classId: 'warlock' })).toBe(false);
    expect(validCalling(shut, { raceId: 'elf', classId: 'warlock' })).toBe(true);
    expect(validCalling(gameData, { raceId: 'dwarf', classId: 'warlock' })).toBe(true);
  });

  it('falls to the first open kindred calling when the class in hand is closed', () => {
    expect(openClassFor(dwarf, shut.classes, 'warrior')).toBe('warrior');
    const next = openClassFor(dwarf, shut.classes, 'warlock');
    expect(next).toBe(dwarf.kin!.classes[0]);
    const allKinShut = { ...dwarf, closed: [{ classId: 'warlock', why: WHY }, ...dwarf.kin!.classes.map((classId) => ({ classId, why: WHY }))] };
    const open = openClassFor(allKinShut, shut.classes, 'warlock');
    expect(open && !closedWhy(allKinShut, open)).toBe(true);
  });
});

const front = (): Extract<Portrait, { kind: 'art' }> => {
  const p = heroPortrait(artManifest, gameData.classes, { name: 'Mark', raceId: 'human', classId: 'wizard', look: 'mark' }, 't1');
  if (p.kind !== 'art') throw new Error('expected a painting');
  return p;
};
const side = (file: string) => ({ file, w: 600, h: 900, focus: [0.4, 0.12] as [number, number] });
// The sides are not painted yet. These stand in for them: real files, so the stage has something to draw.
const RIGHT = 'tiers/mark-t2.webp';
const BACK = 'tiers/mark-t3.webp';

describe('the sides of a painting', () => {
  it('has the front only while nothing else is painted', () => {
    const p = front();
    expect(viewsOf(p)).toEqual(['front']);
    expect(viewFile(p, 'back')?.file).toBe(p.file);
    expect(turnView(p, 'front', 1)).toBe('front');
    expect(viewsOf({ kind: 'crest' } as Portrait)).toEqual(['front']);
  });

  it('turns through every side painted, and mirrors a flank painted from one side only', () => {
    const p = { ...front(), turn: { right: side(RIGHT), back: side(BACK) } };
    expect(viewsOf(p)).toEqual(VIEW_IDS);
    expect(turnView(p, 'front', 1)).toBe('right');
    expect(turnView(p, 'front', -1)).toBe('left');
    expect(turnView(p, 'left', 1)).toBe('front');
    expect(viewFile(p, 'right')).toMatchObject({ file: RIGHT, mirrored: false, focus: [0.4, 0.12] });
    expect(viewFile(p, 'left')).toMatchObject({ file: RIGHT, mirrored: true, focus: [0.6, 0.12] });
    expect(viewFile(p, 'back')).toMatchObject({ file: BACK, mirrored: false });
  });

  it('counts a side among the files the game ships, and takes it in the manifest', () => {
    const raw = structuredClone(manifestRaw) as { subjects: Record<string, { tiers: Record<string, unknown>[] }> };
    const tile = raw.subjects['mark']!.tiers[0]!;
    tile['views'] = { right: { file: 'tiers/mark-t1-right.webp', w: 600, h: 900, kb: 80 } };
    const m = artManifestSchema.parse(raw);
    expect(shippedFiles(m)).toContain('tiers/mark-t1-right.webp');
    expect(shippedFiles(artManifest)).not.toContain('tiers/mark-t1-right.webp');
    const p = heroPortrait(m, gameData.classes, { name: 'Mark', raceId: 'human', classId: 'wizard', look: 'mark' }, 't1');
    expect(viewsOf(p)).toEqual(['front', 'right', 'left']);
    tile['views'] = { right: { file: '../mark.webp', w: 600, h: 900, kb: 80 } };
    expect(artManifestSchema.safeParse(raw).success).toBe(false);
  });
});

const board = (over: Partial<Board> = {}): Board => {
  const face = heroPicture({ name: 'Mark', raceId: 'dwarf', classId: 'warlock', specId: undefined, xp: 0 }, 't1');
  return {
    act: 'pick',
    classAction: 'pick-look',
    title: 'Dwarf Warlock',
    raceId: 'dwarf',
    classId: 'warlock',
    role: 'damage',
    gender: 'm',
    tier: 't1',
    view: 'front',
    stage: face,
    peoples: gameData.races.map((r) => ({ id: r.id, name: r.name, face, on: r.id === 'dwarf' })),
    classes: gameData.classes.map((c) => ({ id: c.id, classId: c.id, name: c.name, face, on: c.id === 'warlock' })),
    hand: '',
    ...over,
  };
};

describe('the creator board', () => {
  it('shows every people and every class once, with one of each picked', () => {
    const html = viewBoard(board());
    expect(html.match(/data-action="pick-race"/g)).toHaveLength(gameData.races.length);
    expect(html.match(/data-action="pick-look"/g)).toHaveLength(gameData.classes.length);
    expect(html.match(/class="mg-face is-on"/g)).toHaveLength(1);
    expect(html.match(/class="mg-pick is-on"/g)).toHaveLength(1);
    expect(html).toContain('data-action="pick-gender"');
    expect(html).toContain('data-action="pick-tier"');
  });

  it('hides the arrows and the side marker while the figure has one side', () => {
    const html = viewBoard(board());
    expect(html).not.toContain('mg-turn');
    expect(html).not.toContain('mg-view-mark');
    expect(html).not.toContain('data-turns');
  });

  it('shows the arrows and names the side once more than one is painted', () => {
    const stage = { ...front(), turn: { right: side(RIGHT) } };
    const html = viewBoard(board({ stage, view: 'left' }));
    expect(html.match(/data-action="pick-turn"/g)).toHaveLength(2);
    expect(html).toContain('data-turns="1"');
    expect(html).toContain('>Left side<');
    expect(html).toContain('mark-t2');
    expect(html).toContain('scaleX(-1)');
    // A side that is not painted falls back to the front.
    expect(viewBoard(board({ stage, view: 'back' }))).toContain('>Front<');
    expect(wholeFigure(stage, 'right', { name: 'Mark' })).not.toContain('scaleX');
  });

  it('locks a closed class, sends no pick for it, and says why when asked', () => {
    const classes = board().classes.map((c) => (c.id === 'titan' ? { ...c, closed: WHY } : c));
    const html = viewBoard(board({ classes, said: `No Dwarf is a Titan. ${WHY}` }));
    expect(html).toContain('data-action="pick-shut" data-id="titan" aria-disabled="true"');
    expect(html).not.toContain('data-action="pick-look" data-id="titan"');
    expect(html.match(/data-action="pick-look"/g)).toHaveLength(gameData.classes.length - 1);
    expect(html).toContain(`role="status">`);
    expect(html).toContain(`No Dwarf is a Titan. ${WHY}`);
  });

  it('carries the one it is for on every tap in the company editor', () => {
    const html = viewBoard(board({ act: 'muster', classAction: 'muster-class', who: 'jus' }));
    const taps = html.match(/data-action="muster-[a-z]+"[^>]*/g) ?? [];
    expect(taps.length).toBeGreaterThan(20);
    expect(taps.every((t) => t.includes('data-who="jus"') || t.includes('muster-tier'))).toBe(true);
  });

  it('escapes what it is given', () => {
    const html = viewBoard(board({ title: '<b>x</b>', said: '<i>no</i>', who: '"><script>' }));
    expect(html).not.toContain('<b>x</b>');
    expect(html).not.toContain('<i>no</i>');
    expect(html).not.toContain('<script>');
  });
});

describe('the pick screen in two steps', () => {
  const base = { name: 'Mark', look: 'mark', raceId: 'human', specId: 'arcane', gender: 'm' as const, tier: 't1' as const, view: 'front' as const, note: '', back: 'title' };

  it('picks the people and the class first, then goes on', () => {
    const html = viewSelect({ ...base, step: 'who' });
    expect(html).toContain('data-action="pick-next"');
    expect(html).toContain('Next: path and name');
    expect(html).not.toContain('id="pick-name"');
    expect(html).not.toContain('data-action="pick-go"');
  });

  it('picks the path and the name second, and can go back', () => {
    const html = viewSelect({ ...base, step: 'path' });
    expect(html).toContain('data-action="pick-back"');
    expect(html).toContain('id="pick-name"');
    expect(html).toContain('data-action="pick-spec"');
    expect(html).toContain('Begin as Mark');
    expect(html).toContain('Human Wizard, Arcane path');
    expect(html).not.toContain('data-action="pick-race"');
  });

  it('shows a path its own painting on step two from level 10, and says the path has one', () => {
    const stage = (html: string) => /mg-path-stage[\s\S]*?<img[^>]*src="([^"]*)"/.exec(html)?.[1] ?? '';
    const elemental = (tier: 't1' | 't2' | 't3') => viewSelect({ ...base, specId: 'elemental', tier, step: 'path' });
    expect(elemental('t1')).toContain('The Elemental path has a look of its own from then on.');
    expect(stage(elemental('t1'))).toContain('mark-t1');
    expect(stage(elemental('t2'))).toContain('wizard-elemental-t2');
    expect(stage(elemental('t3'))).toContain('wizard-elemental-t3');
    // The level switch is on step two, so the look can be seen before the game begins.
    expect(elemental('t2')).toContain('data-action="pick-tier"');
    // Arcane is the path the class figure is painted in. It has no other look.
    const arcane = viewSelect({ ...base, tier: 't2', step: 'path' });
    expect(arcane).not.toContain('has a look of its own');
    expect(stage(arcane)).toContain('mark-t2');
    // A Dark Elf Warlock has the Suffering look of its own.
    const darkElf = viewSelect({ ...base, look: 'warlock', raceId: 'dark-elf', specId: 'suffering', tier: 't3', step: 'path' });
    expect(darkElf).toContain('The Suffering path has a look of its own from then on.');
    expect(stage(darkElf)).toContain('warlock-suffering-dem-t3');
    // A people with no painting of the path says so, since the figure will not change.
    const dwarf = viewSelect({ ...base, look: 'warlock', raceId: 'dwarf', specId: 'suffering', tier: 't3', step: 'path' });
    expect(dwarf).toContain('The Suffering look is not painted for a Dwarf yet. This figure keeps its own painting.');
    expect(stage(dwarf)).toMatch(/dwarf-warlock(-[mf])?-t3/);
    expect(viewSelect({ ...base, look: 'warlock', raceId: 'elf', specId: 'malice', step: 'path' })).toContain('is not painted for an Elf yet');
    // The path the class painting shows has no other look, so nothing is said.
    expect(viewSelect({ ...base, look: 'warlock', raceId: 'dwarf', specId: 'desolation', step: 'path' })).not.toContain('painted for');
    // Step one shows the people and class, never a path.
    expect(viewSelect({ ...base, specId: 'elemental', tier: 't2', step: 'who' })).not.toContain('wizard-elemental');
  });
});
