/**
 * Tunes how strong a companion of each class is when a player picks that class for one of the family.
 *
 * The missions were balanced around three ready-made companions: Jus held the front, Ety dealt damage and Kenny mended.
 * A companion who chooses fields the opening kit of a class instead. This script finds, for each class, the strength
 * at which that companion is worth what the ready-made companion in the same role was worth: the bot wins as often
 * with one as with the other. The numbers go into src/game/config/callings.json.
 *
 * Usage: npm run callings [-- runs] [--class=druid,monk] [--check]
 * --check prints the win rate at the stored strength and searches for nothing.
 */
import { planOrders } from '../src/game/core/ai';
import { applyCallings, type Callings } from '../src/game/core/calling';
import { buildBattle } from '../src/game/core/character';
import { readyHero } from '../src/game/core/duel';
import { createGame, resolveTurn } from '../src/game/core/game';
import { artManifest, content, gameData, missions } from '../src/game/config';

const args = process.argv.slice(2);
const runs = Number(args.find((a) => /^\d+$/.test(a)) ?? 50);
const onlyClass = args.find((a) => a.startsWith('--class='))?.split('=')[1]?.split(',');
const check = args.includes('--check');

// Four missions across the first book and two commanders, one at range and one in the line.
const FIELDS = ['m1-', 'm2-', 'm4-', 'm7-'].map((p) => missions.find((m) => m.id.startsWith(p))!);
const HEROES = ['wizard', 'warrior'];
const PARTY = ['justine', 'ethan', 'kenny'];
const SLOT: Record<string, string> = { tank: 'justine', damage: 'ethan', healer: 'kenny' };

/** The bot's win rate on normal, as a percentage, with the given callings at the given strength. */
function winRate(callings: Callings | undefined, strength: number): number {
  const base = applyCallings(content, gameData, callings, { hp: strength, damage: strength });
  let wins = 0;
  let games = 0;
  for (const m of FIELDS) {
    for (const cls of HEROES) {
      const b = buildBattle(base, gameData, m, readyHero(gameData, cls, m.level, 'Mark'), PARTY);
      for (let seed = 1; seed <= runs; seed++) {
        let s = createGame(m, b.content, 'normal', (seed + 5000) * 7919, b.opts);
        while (s.outcome === 'ongoing') s = resolveTurn(b.content, s, planOrders(b.content, s, 'player', 'normal', 1), planOrders(b.content, s, 'enemy', 'normal')).state;
        if (s.outcome === 'victory') wins++;
        games++;
      }
    }
  }
  return (100 * wins) / games;
}

const aim = winRate(undefined, 1);
console.log(`ready-made party: ${aim.toFixed(1)}% over ${FIELDS.length * HEROES.length * runs} battles`);

const out: Record<string, number> = {};
for (const cls of gameData.classes.filter((c) => c.available && (!onlyClass || onlyClass.includes(c.id)))) {
  const look = Object.entries(artManifest.subjects).find(([, s]) => !s.reserved && s.class === cls.id)?.[0];
  if (!look) throw new Error(`No painted figure for ${cls.id}`);
  const f = artManifest.subjects[look]!;
  const role = cls.role ?? 'damage';
  const slot = SLOT[role] ?? 'ethan';
  const callings: Callings = { [slot]: { raceId: f.race, classId: f.class, look } };
  if (check) {
    const k = gameData.companionStrength?.[cls.id] ?? 1;
    console.log(`${cls.id.padEnd(13)} ${role.padEnd(7)} in ${slot.padEnd(8)} strength ${k.toFixed(2)}  win ${winRate(callings, k).toFixed(1)}%  aim ${aim.toFixed(1)}%`);
    continue;
  }
  // A stronger companion never loses more often, so the search halves a bracket.
  let lo = 0.5;
  let hi = 1.5;
  let best = { k: 1, gap: Infinity, rate: 0 };
  for (let i = 0; i < 6; i++) {
    const k = Math.round(((lo + hi) / 2) * 100) / 100;
    const rate = winRate(callings, k);
    if (Math.abs(rate - aim) < best.gap) best = { k, gap: Math.abs(rate - aim), rate };
    if (rate < aim) lo = k;
    else hi = k;
  }
  out[cls.id] = best.k;
  console.log(`${cls.id.padEnd(13)} ${role.padEnd(7)} in ${slot.padEnd(8)} strength ${best.k.toFixed(2)}  win ${best.rate.toFixed(1)}%  aim ${aim.toFixed(1)}%`);
}
if (!check) console.log(JSON.stringify(out));
