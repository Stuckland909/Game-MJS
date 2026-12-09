import { describe, expect, it } from 'vitest';
import personal from '../../../src/game/config/personal.json';
import { content, gameData, missions, roster } from '../../../src/game/config';
import { buildBattle, quickStartSheet } from '../../../src/game/core/character';
import { createGame, resolveTurn } from '../../../src/game/core/game';
import { distance } from '../../../src/game/core/hex';
import { spokenLines, winLine, type Voice } from '../../../src/game/core/voice';

const voices: Record<string, Voice | undefined> = Object.fromEntries(roster.filter((c) => c.voice).map((c) => [c.templateId, c.voice]));

function field(seed = 4242) {
  const mission = missions[0]!;
  const { content: c, opts } = buildBattle(content, gameData, mission, quickStartSheet('Mark'), ['justine', 'ethan', 'basher']);
  return { c, s: createGame(mission, c, 'easy', seed, opts) };
}

describe("Basher's own words", () => {
  it('are the four lines Matt approved, in her dialect', () => {
    expect(voices['basher']).toEqual({
      battleStart: 'Wasson, my lovers. Blessings first, bashings after.',
      afterWin: "Proper job. Told 'ee I'd sort 'un dreckly.",
      hold: 'Giss on. I never stood still in me life.',
      surrender: "Leave 'un be, you two. He's had enough.",
    });
  });

  it('are said once a battle each: at the start, when left to hold and when an enemy surrenders', () => {
    const { c, s } = field();
    const basher = s.units.find((u) => u.templateId === 'basher')!;
    const said = new Set<string>();
    const one = resolveTurn(c, s, [], []);
    expect(spokenLines(voices, s, one.state, one.events, said).map((x) => x.line)).toEqual([voices['basher']!.battleStart]);
    // Turn two with no order: she holds, and says so once.
    const two = resolveTurn(c, one.state, [], []);
    expect(spokenLines(voices, one.state, two.state, two.events, said).map((x) => x.line)).toEqual([voices['basher']!.hold]);
    const three = resolveTurn(c, two.state, [], []);
    expect(spokenLines(voices, two.state, three.state, three.events, said)).toEqual([]);
    // An enemy lays down arms: the dogs are called off, once.
    const foe = three.state.units.find((u) => u.side === 'enemy')!;
    const yielded = [{ t: 'surrender' as const, unitId: foe.id }];
    expect(spokenLines(voices, two.state, three.state, yielded, said).map((x) => x.line)).toEqual([voices['basher']!.surrender]);
    expect(spokenLines(voices, two.state, three.state, yielded, said)).toEqual([]);
    expect(said.size).toBe(3);
    expect(basher.name).toBe('Basher');
  });

  it('has a word after a win while she stands, and none after a defeat', () => {
    const { s } = field();
    expect(winLine(voices, { ...s, outcome: 'victory' })?.line).toBe(voices['basher']!.afterWin);
    expect(winLine(voices, { ...s, outcome: 'defeat' })).toBeUndefined();
    const fallen = { ...s, outcome: 'victory' as const, units: s.units.map((u) => (u.templateId === 'basher' ? { ...u, state: 'fallen' as const } : u)) };
    expect(winLine(voices, fallen)).toBeUndefined();
  });
});

describe('Yappers', () => {
  it('is on her card: the dogs are Bandit and Sapphire', () => {
    const t = content.templates['basher']!;
    expect(t.passives).toContain('yappers');
    expect(t.abilities.find((a) => a.id === 'basher-dogs')!.desc).toMatch(/Bandit and Sapphire/);
  });

  it('reveals a hidden enemy within two hexes at the end of the turn, and leaves one further off hidden', () => {
    const { c, s } = field();
    const basher = s.units.find((u) => u.templateId === 'basher')!;
    const foes = s.units.filter((u) => u.side === 'enemy');
    expect(foes.length).toBeGreaterThan(1);
    const near = foes[0]!;
    const far = foes[1]!;
    // Put one enemy two hexes from her and hide both.
    const spot = s.units.map((u) => u.pos);
    const free = (q: number, r: number): boolean => !spot.some((p) => p.q === q && p.r === r);
    const at = [-2, -1, 0, 1, 2].flatMap((dq) => [-2, -1, 0, 1, 2].map((dr) => ({ q: basher.pos.q + dq, r: basher.pos.r + dr }))).find((h) => distance(h, basher.pos) === 2 && free(h.q, h.r))!;
    const hidden = { kind: 'stealth' as const, turns: 5 };
    const staged = { ...s, units: s.units.map((u) => (u.id === near.id ? { ...u, pos: at, statuses: [hidden] } : u.id === far.id ? { ...u, statuses: [hidden] } : u)) };
    expect(distance(far.pos, basher.pos)).toBeGreaterThan(2);
    const after = resolveTurn(c, staged, [], []).state;
    expect(after.units.find((u) => u.id === near.id)!.statuses.some((x) => x.kind === 'stealth')).toBe(false);
    expect(after.units.find((u) => u.id === far.id)!.statuses.some((x) => x.kind === 'stealth')).toBe(true);
  });
});

describe('the lines Matt approved from the art brief', () => {
  it('sit on the cards: a note for each of the family, for Basher, for Mark and for the Chronicler', () => {
    const note = (name: string): string | undefined => (personal.companions as { name: string; note?: string }[]).find((c) => c.name === name)?.note;
    expect(note('Jus')).toBe('Often overlooked, and the best judge of character at the table.');
    expect(note('Ety')).toBe('Holds the line, with Izzee at his shoulder.');
    expect(note('Becks')).toBe('The Ally raises the ward and Becks goes through the gap.');
    expect(note('Kenny')).toBe('The lights are on and nobody is home. Everyone adores him.');
    expect(note('Basher')).toBe('Little, old, Cornish and quite mad. Where she goes, the two dogs go.');
    // Jus's own message to Mark, as Matt passed it on. No one else has sent one yet, and none is made up.
    const message = (name: string): string | undefined => (personal.companions as { name: string; message?: string }[]).find((c) => c.name === name)?.message;
    expect(message('Jus')).toBe('The bards could write a thousand songs about our adventures, and they\u2019d still miss how much I love you');
    for (const c of personal.companions as { name: string; message?: string }[]) if (c.name !== 'Jus') expect(c.message, c.name).toBeUndefined();
    expect(personal.playerNote).toBe('Plans ten years ahead and improvises the next ten minutes. It works.');
    expect(personal.chroniclerNote).toBe('Has read every campaign and lost a few.');
    // Izzee's note speaks of a dwarf healer, so it shows only while Izzee is one.
    const izzee = (personal.companions as { name: string; note?: string; noteWhen?: unknown }[]).find((c) => c.name === 'Izzee')!;
    expect(izzee.note).toBe('The dwarf healer who keeps Ety on his feet.');
    expect(izzee.noteWhen).toEqual({ raceId: 'dwarf', role: 'healer' });
    // The Ally is a nameless companion and not Matt, so the note that keeps his name out shows again.
    expect(note('The Ally')).toBe('He asked me to leave his name out. I have left everything else in.');
    expect(note('Matt')).toBeUndefined();
  });
});
