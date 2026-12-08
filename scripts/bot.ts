/**
 * Bot-versus-bot win rates. A competent bot takes the player's seat.
 * Targets: easy 80%+, normal 55-70%, hard 35-50%.
 * Usage: npm run bot [-- runs] [m3] [--class=ranger,titan] [--diff=normal,hard] [--specs] [--parties] [--offset=1000] [--company=close] [--race=dwarf]
 * --company fields the family under a set of callings, as a player would choose them at the start. Without it the ready-made units fight.
 */
import { planOrders } from '../src/game/core/ai';
import { readyHero } from '../src/game/core/duel';
import { createGame, resolveTurn } from '../src/game/core/game';
import type { Difficulty } from '../src/game/core/types';
import { buildBattle, fitGear, suggestedParty, openOptions, quickStartSheet, talentTiers, validateSheet, type Sheet } from '../src/game/core/character';
import { applyCallings, soundParty, type Calling, type Callings } from '../src/game/core/calling';
import { artManifest, content as readyContent, gameData, missions, roster } from '../src/game/config';

const runs = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 200);
const TARGET: Record<Difficulty, [number, number]> = { easy: [80, 100], normal: [55, 70], hard: [35, 50] };
let failed = false;

// The player's seat fields each class in turn, as a first-time player would.
const martial: Partial<Sheet> = { stats: { str: 8, agi: 5, vig: 7, int: 2, spi: 4, pre: 4 }, freeLean: ['str', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'soldier' };
const devout: Partial<Sheet> = { stats: { str: 2, agi: 6, vig: 6, int: 6, spi: 8, pre: 6 }, freeLean: ['spi', 'vig'], traits: ['hardy', 'unshakeable-doggedness'], backgroundId: 'scholar' };
const BUILD: Record<string, Partial<Sheet>> = { warrior: martial, ranger: martial, warden: martial, titan: martial, priest: devout, rogue: martial, paladin: martial, monk: martial, cleric: devout, druid: devout, berserker: martial };
const sheetFor = (classId: string): Sheet => {
  const s: Sheet = { ...quickStartSheet('Mark'), ...(BUILD[classId] ?? {}), classId };
  fitGear(gameData, s);
  return s;
};
const args = process.argv.slice(2);
// Companies a player might choose, each named by the painted figures picked for Jus, Ety, Kenny, Becks and Izzee.
const COMPANIES: Record<string, [string, string, string, string, string]> = {
  close: ['ally', 'jus', 'izzee', 'becks', 'izzee'],
  painted: ['jus', 'ety', 'kenny', 'becks', 'izzee'],
  newfolk: ['druid', 'rogue', 'cleric', 'paladin', 'monk'],
  casters: ['mark', 'warlock', 'spellcaster', 'witchdoctor', 'ally'],
  nohealer: ['rogue', 'jus', 'monk', 'ety', 'warlock'],
};
const figure = (look: string): Calling => {
  const f = artManifest.subjects[look];
  if (!f) throw new Error(`No painted figure is called ${look}`);
  return { raceId: f.race, classId: f.class, look };
};
const companyName = args.find((a) => a.startsWith('--company='))?.split('=')[1];
const picks = companyName ? COMPANIES[companyName] : undefined;
if (companyName && !picks) throw new Error(`Unknown company: ${companyName}. Try one of ${Object.keys(COMPANIES).join(', ')}.`);
const callings: Callings | undefined = picks ? Object.fromEntries(['justine', 'ethan', 'kenny', 'becks', 'izzee'].map((id, i) => [id, figure(picks[i]!)])) : undefined;
const baseContent = applyCallings(readyContent, gameData, callings);
// A chosen company is offered a party mended for its roles, as the game offers it. The ready-made units keep the party as written.
const pool = roster.map((c) => c.templateId);
const partyFor = (mission: (typeof missions)[number], hero: Sheet): string[] => (callings ? soundParty(baseContent, gameData, mission, hero, pool) : suggestedParty(baseContent, gameData, mission, hero));
const all = args.includes('--parties');
const everySpec = args.includes('--specs');
const flag = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const onlyClass = flag('class')?.split(',');
const onlyDiff = flag('diff')?.split(',');
// A different block of seeds from the one the tuning used, so the check is an honest one.
const offset = Number(flag('offset') ?? 0);
const warrior = sheetFor('warrior');
// Each class with its suggested party, then other parties from the roster with the Quick start Wizard.
const heroes: [string, Sheet, string[] | undefined, string | undefined][] = [
  ...gameData.classes
    .filter((c) => c.available && (!onlyClass || onlyClass.includes(c.id)))
    .flatMap((c) => {
      const specs = everySpec ? (c.specs ?? []).filter((x) => x.available).map((x) => x.id) : [undefined];
      return specs.map((spec): [string, Sheet, undefined, string | undefined] => [spec ? `${c.id}/${spec}` : c.id, sheetFor(c.id), undefined, spec]);
    }),
  ...(all
    ? ([
        ['wiz+maren', quickStartSheet('Mark'), ['justine', 'maren', 'kenny'], undefined],
        ['wiz+osric', quickStartSheet('Mark'), ['osric', 'ethan', 'kenny'], undefined],
        ['war+both', warrior, ['osric', 'maren', 'kenny'], undefined],
      ] as [string, Sheet, string[], undefined][])
    : []),
];

/** The hero as a player would arrive at this mission: its level, a specialisation (the first unless named) and the first talent of each tier. */
function heroAt(base: Sheet, level: number, specId?: string): Sheet {
  // The ready commander of the class: the same one the tuning and the duel setup use.
  const s = readyHero(gameData, base.classId, level, 'Mark', specId);
  // --race fields the same build as another people. Only a Human has free stat points to place.
  const raceId = process.argv.slice(2).find((x) => x.startsWith('--race='))?.split('=')[1];
  if (raceId && raceId !== s.raceId) {
    const race = gameData.races.find((r) => r.id === raceId);
    if (!race) throw new Error(`Unknown people: ${raceId}`);
    s.raceId = raceId;
    s.freeLean = s.freeLean.slice(0, race.freeLean);
  }
  const problems = validateSheet(gameData, s);
  if (problems.length) throw new Error(`Bot hero breaks the rules: ${problems.join(' ')}`);
  return s;
}

const only = args.find((a) => /^m\d/.test(a));
for (const mission of missions.filter((m) => !only || m.id.startsWith(only))) {
  for (const [heroName, sheet, party, specId] of heroes) {
    if (specId && mission.level < 10) continue;
    for (const diff of (['easy', 'normal', 'hard'] as Difficulty[]).filter((d) => !onlyDiff || onlyDiff.includes(d))) {
      let wins = 0;
      let turns = 0;
      const hero = heroAt(sheet, mission.level, specId);
      const { content, opts } = buildBattle(baseContent, gameData, mission, hero, party ?? partyFor(mission, hero));
      for (let seed = 1; seed <= runs; seed++) {
        let s = createGame(mission, content, diff, (seed + offset) * 7919, opts);
        while (s.outcome === 'ongoing') {
          s = resolveTurn(content, s, planOrders(content, s, 'player', 'normal', 1), planOrders(content, s, 'enemy', diff)).state;
        }
        if (s.outcome === 'victory') wins++;
        turns += s.turn - 1;
      }
      const rate = (100 * wins) / runs;
      const [lo, hi] = TARGET[diff];
      const ok = rate >= lo && rate <= hi;
      if (!ok) failed = true;
      console.log(`${mission.id.padEnd(26)} ${heroName.padEnd(26)} ${diff.padEnd(6)} win ${rate.toFixed(1).padStart(5)}%  avg turns ${(turns / runs).toFixed(1)}  target ${lo}-${hi}%  ${ok ? 'OK' : 'OUTSIDE'}`);
    }
  }
}
process.exitCode = failed ? 1 : 0;
