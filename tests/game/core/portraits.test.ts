import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { artManifest, roster as companions, content, gameData } from '../../../src/game/config';
import manifestRaw from '../../../src/game/config/art-manifest.json';
import { artManifestSchema, classPicture, companionPortrait, genderOf, gendersPainted, heroPortrait, pairingGender, racePicture, shippedFiles, tierForLevel, TIER_IDS, titleCase, type Portrait } from '../../../src/game/core/portraits';
import { castFiles, castUrl, chroniclerImg, companionPicture, crestCard, figures, figureTile, heroPicture, missingCastFiles, pictureCard, setPainted } from '../../../src/game/ui/portrait';
import { quickStartSheet } from '../../../src/game/core/character';

const classes = gameData.classes;
const art = (p: Portrait) => {
  if (p.kind !== 'art') throw new Error('expected a painting');
  return p;
};

describe('the tier a hero wears', () => {
  it('is the first look below level 10, the second from 10 to 19 and the third at 20', () => {
    for (let l = 1; l <= 9; l++) expect(tierForLevel(l)).toBe('t1');
    for (let l = 10; l <= 19; l++) expect(tierForLevel(l)).toBe('t2');
    expect(tierForLevel(20)).toBe('t3');
    expect(tierForLevel(25)).toBe('t3');
  });

  it('agrees with the levels the manifest states', () => {
    for (const t of artManifest.tiers) {
      expect(tierForLevel(t.fromLevel)).toBe(t.id);
      if (t.fromLevel > 1) expect(tierForLevel(t.fromLevel - 1)).not.toBe(t.id);
    }
  });

  it('changes the hero portrait at level 10 and again at level 20', () => {
    const mark = { name: 'Mark', raceId: 'human', classId: 'wizard', specId: 'arcane' };
    const files = [9, 10, 19, 20].map((l) => art(heroPortrait(artManifest, classes, mark, tierForLevel(l))).file);
    expect(files).toEqual(['tiers/mark-t1.webp', 'tiers/mark-t2.webp', 'tiers/mark-t2.webp', 'tiers/mark-t3.webp']);
  });
});

describe('the art manifest and the files', () => {
  it('names only files the build holds, and the build holds only files it names', () => {
    expect(missingCastFiles()).toEqual([]);
    expect(castFiles()).toEqual([...shippedFiles(artManifest)].sort());
    // 139 figures at three tiers, the three tiles of Matteus, 48 small copies of the tall tiles, 8 peoples and 4 of the Chronicler.
    expect(castFiles().length).toBe(1119);
  });

  it('keeps the shipped art under its cap of 40 MB', () => {
    // Matt raised the cap from 24 MB to 40 MB on 9 December 2026. Pictures load only when shown.
    const size = (dir: string): number =>
      readdirSync(dir, { withFileTypes: true }).reduce((sum, e) => sum + (e.isDirectory() ? size(`${dir}/${e.name}`) : statSync(`${dir}/${e.name}`).size), 0);
    const mb = size(fileURLToPath(new URL('../../../src/game/art', import.meta.url))) / (1024 * 1024);
    expect(mb).toBeGreaterThan(10);
    expect(mb).toBeLessThan(40);
  });

  it('names no file twice', () => {
    const files = shippedFiles(artManifest);
    expect(new Set(files).size).toBe(files.length);
  });

  it('gives every picture a size and alt text', () => {
    for (const s of Object.values(artManifest.subjects)) for (const t of s.tiers) {
      expect(t.alt.length).toBeGreaterThan(10);
      expect(t.w).toBeGreaterThan(0);
      // The first cast was cut 1024 tall. The pairings painted since are 512 tall, to keep the art within its budget.
      expect([512, 1024]).toContain(t.h);
    }
    // Race tiles share one height so the creator can lay them out side by side.
    expect(new Set(Object.values(artManifest.races).map((r) => r.h)).size).toBe(1);
  });

  it('holds a tile for every race and a progression for every class in the game', () => {
    for (const r of gameData.races) expect(art(racePicture(artManifest, r.id)).file, r.id).toBe(`races/${r.id}.webp`);
    for (const c of classes) for (const t of TIER_IDS) expect(classPicture(artManifest, classes, c.id, t).kind, c.id).toBe('art');
  });

  it('refuses a manifest that points outside the art folders, is too heavy or has lost its alt text', () => {
    const bad = (edit: (m: typeof manifestRaw) => void) => {
      const copy = structuredClone(manifestRaw);
      edit(copy);
      return artManifestSchema.safeParse(copy).success;
    };
    expect(bad(() => undefined)).toBe(true);
    expect(bad((m) => { m.races.human.file = '../../secrets.webp'; })).toBe(false);
    expect(bad((m) => { m.races.human.file = 'https://example.com/x.webp'; })).toBe(false);
    expect(bad((m) => { m.races.human.file = 'races/human.png'; })).toBe(false);
    expect(bad((m) => { m.races.human.kb = 200; })).toBe(false);
    expect(bad((m) => { m.races.human.alt = ''; })).toBe(false);
    expect(bad((m) => { m.subjects.mark.tiers[0]!.tier = 't2'; })).toBe(false);
    expect(bad((m) => { (m.chronicler as Record<string, unknown>)['head-wry'] = undefined; })).toBe(false);
  });
});

describe('finding a hero a picture', () => {
  const look = (raceId: string, classId: string, specId?: string, name = 'Hero') => heroPortrait(artManifest, classes, { name, raceId, classId, specId }, 't2');

  it('shows an exact match in full colour', () => {
    const p = art(look('human', 'wizard', 'arcane', 'Mark'));
    expect(p).toMatchObject({ file: 'tiers/mark-t2.webp', sketch: false, step: 1 });
    expect(p.alt).toMatch(/^Mark as an arcane wizard/);
  });

  it('counts a hero with no specialisation yet as a match on race and class', () => {
    expect(art(heroPortrait(artManifest, classes, { name: 'Mark', raceId: 'human', classId: 'wizard' }, 't1'))).toMatchObject({ file: 'tiers/mark-t1.webp', sketch: false });
  });

  it('shows the class on a people with no painting as a sketch', () => {
    expect(art(look('gnome', 'wizard', 'arcane'))).toMatchObject({ file: 'tiers/mark-t2.webp', sketch: true, step: 2 });
    expect(art(look('gnome', 'wizard', 'elemental'))).toMatchObject({ file: 'tiers/mark-t2.webp', sketch: true, step: 3 });
  });

  it('shows a painting of the same people and class in full colour, whatever the specialisation', () => {
    // A Dwarf Witch Doctor is painted as a Hexer. No path painting is a Dwarf's, so the painting stays and step 3 marks the path.
    expect(art(look('dwarf', 'witch-doctor', 'necromancer'))).toMatchObject({ file: 'tiers/witchdoctor-t2.webp', sketch: false, step: 3 });
    expect(art(look('orc', 'warrior', 'soldier'))).toMatchObject({ file: 'tiers/orc-warrior-t2.webp', sketch: false, step: 1 });
    expect(art(look('elf', 'warrior', 'tank'))).toMatchObject({ subject: 'elf-warrior', sketch: false, step: 1 });
    expect(art(look('orc', 'paladin'))).toMatchObject({ file: 'tiers/orc-paladin-t2.webp', sketch: false, step: 1 });
  });

  it('counts art painted with no specialisation as exact for every specialisation on the painted race', () => {
    expect(art(look('orc', 'druid', 'grovekeeper'))).toMatchObject({ file: 'tiers/druid-t2.webp', sketch: false, step: 1 });
    for (const s of ['shifter', 'grovekeeper', 'tempest']) expect(art(look('dwarf', 'druid', s))).toMatchObject({ subject: 'dwarf-druid', sketch: false, step: 1 });
    expect(art(look('human', 'druid', 'grovekeeper'))).toMatchObject({ file: 'tiers/human-druid-t2.webp', sketch: false, step: 1 });
  });

  it('shows the painting of the gender chosen, and the other one while that gender is not painted', () => {
    const as = (raceId: string, classId: string, gender?: 'm' | 'f', extra: { look?: string } = {}) => art(heroPortrait(artManifest, classes, { name: 'Hero', raceId, classId, gender, ...extra }, 't1'));
    // A Human Wizard is painted twice. With no gender named, the first painting shows.
    expect(as('human', 'wizard').subject).toBe('mark');
    expect(as('human', 'wizard', 'm').subject).toBe('mark');
    expect(as('human', 'wizard', 'f')).toMatchObject({ subject: 'human-wizard-f', sketch: false, step: 1 });
    // The figure picked gives way to the gender chosen, once that gender is painted.
    expect(as('human', 'wizard', 'f', { look: 'mark' }).subject).toBe('human-wizard-f');
    expect(as('human', 'wizard', undefined, { look: 'human-wizard-f' }).subject).toBe('human-wizard-f');
    // An Orc Paladin is painted as a man and as a woman, and each choice shows its own.
    expect(gendersPainted(artManifest, 'orc', 'paladin').sort()).toEqual(['f', 'm']);
    expect(as('orc', 'paladin', 'f')).toMatchObject({ subject: 'orc-paladin-f', sketch: false });
    expect(as('orc', 'paladin', 'm')).toMatchObject({ subject: 'orc-paladin', sketch: false });
    expect(pairingGender(artManifest, 'elf', 'ranger')).toBe('f');
    expect(genderOf(artManifest, { raceId: 'orc', classId: 'paladin', gender: 'f' })).toBe('f');
  });

  it('shows the other painting, in colour, while the gender chosen is still to be painted', () => {
    // A manifest with one painting taken away stands for a pairing painted once.
    const { 'orc-paladin-f': _gone, ...rest } = artManifest.subjects;
    const once = { ...artManifest, subjects: rest };
    const as = (gender?: 'm' | 'f') => art(heroPortrait(once, classes, { name: 'Hero', raceId: 'orc', classId: 'paladin', gender }, 't1'));
    expect(gendersPainted(once, 'orc', 'paladin')).toEqual(['m']);
    expect(as('f')).toMatchObject({ subject: 'orc-paladin', sketch: false });
    expect(as('m')).toMatchObject({ subject: 'orc-paladin', sketch: false });
    expect(as()).toMatchObject({ subject: 'orc-paladin', sketch: false });
    // The choice is kept, so her own painting shows the day it arrives.
    expect(genderOf(once, { raceId: 'orc', classId: 'paladin', gender: 'f' })).toBe('f');
  });

  it('paints every people and class at least once, and never twice in one gender', () => {
    for (const r of gameData.races) for (const c of classes) {
      const g = Object.values(artManifest.subjects).filter((s) => !s.reserved && !s.path && s.race === r.id && s.class === c.id).map((s) => s.gender);
      expect(g.length, `${r.id} ${c.id}`).toBeGreaterThanOrEqual(1);
      expect(new Set(g).size, `${r.id} ${c.id}`).toBe(g.length);
    }
  });

  it('paints a pairing of its own in full colour, whatever the specialisation, and lends it to no other people', () => {
    for (const s of [undefined, 'soldier']) expect(art(look('dwarf', 'warrior', s))).toMatchObject({ file: 'tiers/dwarf-warrior-t2.webp', sketch: false, step: 1 });
    // The Tank and the Reaver are painted for a Dwarf, so those paths show their own look.
    expect(art(look('dwarf', 'warrior', 'tank')).subject).toBe('warrior-tank-dwf');
    expect(art(look('dwarf', 'warrior', 'berserker')).subject).toBe('warrior-berserker-dwf');
    expect(art(look('orc', 'warlock'))).toMatchObject({ file: 'tiers/orc-warlock-t2.webp', sketch: false });
    expect(art(look('elf', 'warrior'))).toMatchObject({ subject: 'elf-warrior', sketch: false });
    // On a people with no painting the class's first figure stands in, never the Dwarf.
    expect(art(look('gnome', 'warrior')).subject).toBe('ety');
    expect(art(look('gnome', 'warrior')).sketch).toBe(true);
  });

  it('never paints a class with a look made for one character alone', () => {
    // Becks is painted in a berserker look with a shield. A Berserker hero carries no shield, so Becks never stands for the class.
    expect(art(look('human', 'warrior', 'berserker')).subject).toBe('warrior-berserker');
    expect(art(look('gnome', 'warrior', 'berserker')).subject).toBe('ety');
  });

  it('shows a path its own painting, for the people, class and gender painted and for no one else', () => {
    const as = (raceId: string, classId: string, specId: string, extra: { gender?: 'm' | 'f'; look?: string } = {}, tier: 't1' | 't2' | 't3' = 't2') => art(heroPortrait(artManifest, classes, { name: 'Hero', raceId, classId, specId, ...extra }, tier));
    // A Human Wizard on the Elemental path wears that path's painting from level 10, over the figure picked.
    for (const t of ['t2', 't3'] as const) expect(as('human', 'wizard', 'elemental', { look: 'mark' }, t)).toMatchObject({ file: `tiers/wizard-elemental-${t}.webp`, sketch: false, step: 1 });
    // A path is taken up at level 10. Below it the hero keeps the class painting.
    expect(as('human', 'wizard', 'elemental', { look: 'mark' }, 't1').subject).toBe('mark');
    expect(as('human', 'wizard', 'transfiguration').subject).toBe('wizard-transfiguration');
    // The path painted in the class figure keeps the class figure.
    expect(as('human', 'wizard', 'arcane', { look: 'mark' }).subject).toBe('mark');
    // Each gender of a people wears its own painting of the path.
    expect(as('human', 'wizard', 'elemental', { gender: 'f' }).subject).toBe('wizard-elemental-huf');
    expect(as('elf', 'wizard', 'elemental', { gender: 'm' }).subject).toBe('wizard-elemental-elm');
    expect(as('elf', 'ranger', 'marksman').subject).toBe('ranger-marksman');
    expect(as('elf', 'ranger', 'marksman', { gender: 'm' }).subject).toBe('ranger-marksman-elm');
    expect(as('orc', 'druid', 'shifter').subject).toBe('druid-shifter');
    expect(as('orc', 'druid', 'shifter', { gender: 'f' }).subject).toBe('druid-shifter-orf');
    // A people with no painting of the path keeps the pairing's own painting. It never borrows another people's.
    expect(as('orc', 'wizard', 'elemental').subject).toBe('orc-wizard');
    expect(as('dwarf', 'warlock', 'suffering', { gender: 'f' }).subject).toMatch(/^dwarf-warlock/);
    // With one gender of a path taken away, the other gender keeps the pairing's own painting.
    const { 'wizard-elemental-huf': _gone, ...rest } = artManifest.subjects;
    const once = { ...artManifest, subjects: rest };
    expect(art(heroPortrait(once, classes, { name: 'Hero', raceId: 'human', classId: 'wizard', specId: 'elemental', gender: 'f' }, 't2')).subject).toBe('human-wizard-f');
  });

  it('keeps a path painting out of every picker and every stand-in', () => {
    const paths = Object.entries(artManifest.subjects).filter(([, s]) => s.path);
    expect(paths.length).toBe(192);
    // No two path paintings are of the same people, class, path and gender.
    expect(new Set(paths.map(([, s]) => `${s.race} ${s.class} ${s.spec} ${s.gender}`)).size).toBe(192);
    for (const [id, s] of paths) {
      expect(s.spec, id).toBeTruthy();
      expect(classes.find((c) => c.id === s.class)?.specs?.some((x) => x.id === s.spec), id).toBe(true);
      expect(figures().some((f) => f.look === id), id).toBe(false);
      // Picked by name it gives way to the pairing's own painting.
      expect(art(heroPortrait(artManifest, classes, { name: 'Hero', raceId: s.race, classId: s.class, look: id }, 't1')).subject, id).not.toBe(id);
    }
    // No path painting stands in for a class on another people, with the path or without.
    for (const r of gameData.races) for (const c of classes) for (const sp of [undefined, ...(c.specs ?? []).map((x) => x.id)]) {
      const p = art(heroPortrait(artManifest, classes, { name: 'Hero', raceId: r.id, classId: c.id, specId: sp }, 't2'));
      const sub = artManifest.subjects[p.subject ?? ''];
      if (sub?.path) expect(`${sub.race} ${sub.class} ${sub.spec}`, p.subject).toBe(`${r.id} ${c.id} ${sp}`);
    }
    // A path is taken up at level 10, so its look holds levels 10 and 20 and ships no tile for level 1.
    for (const [id, s] of paths) {
      expect(s.tiers.map((t) => t.tier), id).toEqual(['t2', 't3']);
      expect(castFiles(), id).not.toContain(`tiers/${id}-t1.webp`);
    }
    const three = structuredClone(artManifest);
    three.subjects['wizard-elemental']!.tiers.unshift({ ...three.subjects['mark']!.tiers[0]! });
    expect(artManifestSchema.safeParse(three).success).toBe(false);
    const two = structuredClone(artManifest);
    two.subjects['mark']!.tiers.shift();
    expect(artManifestSchema.safeParse(two).success).toBe(false);
    // A path painting must name its path.
    const copy = structuredClone(artManifest) as { subjects: Record<string, { spec: string | null }> };
    copy.subjects['wizard-elemental']!.spec = null;
    expect(artManifestSchema.safeParse(copy).success).toBe(false);
  });

  it('shows a painting\'s title with a capital letter at the start of each word', () => {
    expect(titleCase('Lord of embers')).toBe('Lord of Embers');
    expect(titleCase('Novice warlock')).toBe('Novice Warlock');
    expect(titleCase('Mountain-breaker')).toBe('Mountain-Breaker');
    expect(titleCase('of the hours')).toBe('Of the Hours');
    expect(titleCase("Mark's own")).toBe("Mark's Own");
    expect(titleCase('<i>')).toBe('<I>');
    expect(art(heroPortrait(artManifest, classes, { name: 'Hero', raceId: 'dark-elf', classId: 'warlock', gender: 'f' }, 't3')).label).toBe('Lord of Embers');
    // Every title a player can see starts each word with a capital, bar a small joining word.
    for (const s of Object.values(artManifest.subjects)) for (const t of s.tiers) expect(titleCase(t.label), t.label).toMatch(/^[A-Z][^ -]*([ -]([A-Z][^ -]*|of|the|and|in|to|a|an|at|for|with|on))*$/);
  });

  it('falls back to the race tile, then to a crest card', () => {
    expect(art(heroPortrait(artManifest, classes, { name: 'X', raceId: 'orc', classId: 'no-such-class' }, 't1'))).toMatchObject({ file: 'races/orc.webp', sketch: true, step: 4 });
    expect(heroPortrait(artManifest, classes, { name: 'X', raceId: 'no-such-race', classId: 'no-such-class' }, 't1')).toEqual({ kind: 'crest', step: 5 });
  });

  it('does not call another hero Mark in the alt text', () => {
    expect(art(look('human', 'wizard', 'arcane', 'Ada')).alt).toBe('An arcane wizard in navy and teal robes with a brass orrery staff and a hex ward over his palm');
    expect(art(heroPortrait(artManifest, classes, { name: 'Ada', raceId: 'forgeborn', classId: 'titan' }, 't1')).alt).toMatch(/^Newly built: a small scrap-metal body/);
  });

  it('resolves every race, class and specialisation a player can build to a picture or a stated fallback', () => {
    let exact = 0;
    let sketch = 0;
    for (const r of gameData.races) for (const c of classes) for (const s of [undefined, ...(c.specs ?? []).map((x) => x.id)]) for (const t of TIER_IDS) {
      const p = heroPortrait(artManifest, classes, { name: 'Hero', raceId: r.id, classId: c.id, specId: s }, t);
      expect(p.kind).toBe('art');
      if (p.kind === 'art') {
        expect(castUrl(p.file), p.file).toBeTruthy();
        if (p.sketch) sketch++; else exact++;
      }
    }
    // Every people and class has a painting of its own, so no hero a player can build is a sketch.
    expect(exact).toBeGreaterThan(0);
    expect(sketch).toBe(0);
  });
});

describe('finding a companion a picture', () => {
  const pic = (id: string, level = 1, calling?: { raceId: string; classId: string; look?: string; gender?: 'm' | 'f'; specId?: string }) => {
    const c = companions.find((x) => x.id === id)!;
    return companionPicture(c, content.templates[c.templateId]!.name, level, calling);
  };

  it('gives a companion who has yet to choose a crest card and no painting', () => {
    for (const id of ['justine', 'ethan', 'kenny', 'becks', 'izzee']) expect(pic(id), id).toEqual({ kind: 'crest', step: 5 });
  });

  it('shows a companion who chose as the figure picked, in full colour, at every tier', () => {
    // Justine is a woman. As an Orc Druid she wears the Orc Druid painted as a woman, and not the figure picked, who is a man.
    expect(art(pic('justine', 1, { raceId: 'orc', classId: 'druid', look: 'druid' }))).toMatchObject({ file: 'tiers/orc-druid-f-t1.webp', sketch: false });
    expect(art(pic('ethan', 1, { raceId: 'orc', classId: 'druid', look: 'druid' }))).toMatchObject({ file: 'tiers/druid-t1.webp', sketch: false });
    expect(art(pic('justine', 12, { raceId: 'elf', classId: 'ranger', look: 'jus' }))).toMatchObject({ file: 'tiers/jus-t2.webp', sketch: false });
    // Ety is a man. As an Elf Ranger he wears the Elf Ranger painted as a man, and not the figure picked, who is a woman.
    expect(art(pic('ethan', 12, { raceId: 'elf', classId: 'ranger', look: 'jus' }))).toMatchObject({ file: 'tiers/elf-ranger-m-t2.webp', sketch: false });
    expect(art(pic('kenny', 20, { raceId: 'human', classId: 'cleric', look: 'cleric' }))).toMatchObject({ file: 'tiers/cleric-t3.webp', sketch: false });
  });

  it('shows one of the family on a path in that path\'s painting, where the people, class and gender match', () => {
    expect(art(pic('ethan', 12, { raceId: 'human', classId: 'warrior', specId: 'tank' }))).toMatchObject({ file: 'tiers/warrior-tank-t2.webp', sketch: false });
    expect(art(pic('justine', 12, { raceId: 'human', classId: 'warrior', specId: 'tank' }))).toMatchObject({ file: 'tiers/warrior-tank-huf-t2.webp', sketch: false });
    // A people with no painting of the path keeps the pairing's own, in her gender.
    expect(art(pic('justine', 12, { raceId: 'elf', classId: 'warrior', specId: 'tank' })).subject).toMatch(/^elf-warrior/);
    expect(art(pic('justine', 20, { raceId: 'elf', classId: 'ranger', specId: 'naturalist', look: 'jus' }))).toMatchObject({ file: 'tiers/ranger-naturalist-t3.webp', sketch: false });
    expect(art(pic('justine', 9, { raceId: 'elf', classId: 'ranger', specId: 'naturalist', look: 'jus' }))).toMatchObject({ file: 'tiers/jus-t1.webp', sketch: false });
  });

  it('offers a painted figure for every class a player can pick', () => {
    const offered = figures();
    for (const c of classes.filter((x) => x.available)) expect(offered.some((f) => f.classId === c.id), c.id).toBe(true);
    for (const f of offered) for (const t of TIER_IDS) expect(castUrl(art(figureTile(f.look, t)).file), `${f.look} ${t}`).toBeTruthy();
  });

  it('holds Basher\'s three repainted tiles, and her record matches the files', () => {
    const b = artManifest.subjects.basher!;
    expect(b.cuts).toEqual([474, 940]);
    for (const t of b.tiers) {
      const path = fileURLToPath(new URL(`../../../src/game/art/cast/${t.file}`, import.meta.url));
      const bytes = readFileSync(path);
      // A lossy WebP: RIFF, WEBP, then a VP8 chunk that states the picture's width and height.
      expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF');
      expect(bytes.subarray(8, 16).toString('latin1')).toBe('WEBPVP8 ');
      expect(bytes.readUInt16LE(26) & 0x3fff, t.file).toBe(t.w);
      expect(bytes.readUInt16LE(28) & 0x3fff, t.file).toBe(t.h);
      expect(Math.abs(bytes.length / 1024 - t.kb), t.file).toBeLessThan(3);
      expect(bytes.length).toBeLessThan(200 * 1024);
      expect(castUrl(t.file), t.file).toBeTruthy();
      expect(t.focus, t.file).toBeDefined();
      expect(t.thumb, t.file).toBeDefined();
    }
    expect(b.tiers.map((t) => t.w)).toEqual([474, 466, 596]);
    // Both dogs are named in every alt text.
    for (const t of b.tiers) expect(t.alt).toMatch(/Bandit and Sapphire/);
    expect(b.reserved).toBe(true);
    expect(b.gender).toBe('f');
  });

  it('keeps the painting of Basher and her dogs for Basher alone', () => {
    expect(art(pic('basher'))).toMatchObject({ file: 'tiers/basher-t1.webp', sketch: false });
    expect(figures().some((f) => f.look === 'basher')).toBe(false);
    // A cleric of any name wears the plain cleric, and a calling that names her painting is not shown as her.
    expect(art(pic('kenny', 1, { raceId: 'human', classId: 'cleric', look: 'basher' })).file).toBe('tiers/cleric-t1.webp');
    expect(art(classPicture(artManifest, classes, 'cleric', 't1')).file).toBe('tiers/cleric-t1.webp');
  });

  it('shows each of the seven invented companions in a painting of their own people', () => {
    const own: Record<string, [string, string | undefined]> = {
      brannoc: ['forgeborn-warden-m', 'warden-controller-fbm'],
      maren: ['elf-wizard-f', 'wizard-elemental-elf'],
      nettle: ['orc-witch-doctor-f', undefined],
      garrow: ['dwarf-titan-m', undefined],
      osric: ['dwarf-priest-m', 'priest-crusader-dwm'],
      sable: ['dark-elf-warlock', 'warlock-malice-def'],
      tamsin: ['human-spellcaster', undefined],
    };
    expect(companions.filter((c) => c.joins).map((c) => c.id).sort()).toEqual(Object.keys(own).sort());
    for (const [id, [base, path]] of Object.entries(own)) {
      // Below level 10 each wears the painting of their people, class and gender, in full colour.
      expect(art(pic(id, 1)), id).toMatchObject({ subject: base, sketch: false });
      // From level 10 a path that is painted for them shows. The rest keep the class painting of their people.
      for (const level of [10, 20]) expect(art(pic(id, level)), `${id} at ${level}`).toMatchObject({ subject: path ?? base, sketch: false });
    }
  });

  it('drops a picked figure whose race or class no longer matches the calling, and keeps the person\'s own gender', () => {
    // Jus is painted as a woman. As an Elf Wizard she shows the woman's painting, not the figure once picked.
    const p = pic('justine', 1, { raceId: 'elf', classId: 'wizard', look: 'druid' });
    expect(art(p)).toMatchObject({ file: 'tiers/elf-wizard-f-t1.webp', sketch: false });
    // Kenny is painted on the broad frame. As a Forgeborn Paladin he shows the broad frame, the second painted.
    expect(art(pic('kenny', 1, { raceId: 'forgeborn', classId: 'paladin' })).subject).toBe('forgeborn-paladin-m');
    // A gender chosen in the editor wins over the person's own.
    expect(art(pic('kenny', 1, { raceId: 'forgeborn', classId: 'paladin', gender: 'f' })).subject).toBe('forgeborn-paladin');
  });

  it('gives every companion on the roster a picture or a crest card', () => {
    for (const c of companions) for (const level of [1, 10, 20]) {
      const p = companionPicture(c, content.templates[c.templateId]!.name, level);
      if (p.kind === 'art') expect(castUrl(p.file)).toBeTruthy();
    }
  });
});

describe('the picture card', () => {
  it('draws nothing while painted art is switched off', () => {
    setPainted(false);
    expect(pictureCard(heroPicture(quickStartSheet('Mark')), { name: 'Mark', classId: 'wizard' })).toBe('');
    expect(chroniclerImg('head-wry')).toBe('');
    setPainted(undefined);
  });

  it('carries the width, height and alt text of the manifest, and marks a stand-in as a sketch', () => {
    setPainted(true);
    const own = pictureCard(heroPicture(quickStartSheet('Mark')), { name: 'Mark', classId: 'wizard' });
    expect(own).toContain('width="464" height="1024"');
    expect(own).toContain('alt="Mark as a novice wizard in a plain navy robe with a wooden staff"');
    expect(own).not.toContain('sketch');
    expect(own).toContain('Novice Wizard');
    const standIn = pictureCard(heroPicture({ ...quickStartSheet('Mark'), raceId: 'gnome' }), { name: 'Mark', classId: 'wizard' });
    expect(standIn).toContain('class="picture sketch');
    expect(standIn).toContain('>Sketch<');
    setPainted(undefined);
  });

  it('shows the Chronicler with his alt text', () => {
    setPainted(true);
    expect(chroniclerImg('head-stern')).toContain('alt="The Chronicler peering sternly over his spectacles"');
    setPainted(undefined);
  });

  it('escapes the name on a crest card and every string from the manifest', () => {
    setPainted(true);
    expect(crestCard('<b>x</b>', 'wizard')).toContain('&lt;b&gt;x&lt;/b&gt;');
    const p: Portrait = { kind: 'art', file: 'tiers/mark-t1.webp', w: 1, h: 1, alt: '"><script>', label: '<i>', sketch: false, step: 1 };
    const html = pictureCard(p, { name: 'Mark' });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<i>');
    setPainted(undefined);
  });

  it('draws a crest card where nothing is painted', () => {
    setPainted(true);
    const html = pictureCard({ kind: 'crest', step: 5 }, { name: 'Maren', classId: 'wizard' });
    expect(html).toContain('crest-card');
    expect(html).toContain('Maren');
    expect(html).not.toContain('<img');
    setPainted(undefined);
  });
});

describe('the draft lines from the art brief', () => {
  it('are approved, none is held back now, and no source file reads the drafts folder', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve(__dirname, '../../../src/game');
    const drafts = JSON.parse(fs.readFileSync(path.join(root, 'config/drafts/art-brief-lines.json'), 'utf8')) as { status: string; heldBack: Record<string, { line: string }> };
    expect(drafts.status).toBe('approved');
    const lines = Object.values(drafts.heldBack).map((x) => x.line);
    // The Ally's line was held back while the companion carried Matt's name. It is back on the Ally's card.
    expect(lines.length).toBe(0);
    // No content file the game loads, and no source file, holds a held line or reads the drafts folder.
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'drafts' || e.name === 'art' ? [] : walk(path.join(dir, e.name))) : [path.join(dir, e.name)]));
    for (const file of walk(root)) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text.includes('drafts/'), file).toBe(false);
      for (const line of lines) expect(text.includes(line), `${file}: ${line}`).toBe(false);
    }
  });
});
