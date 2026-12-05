# Assumptions

Defaults chosen while building, per the master brief's rule 3. Matt corrects what he dislikes.

## Content and scope
- Mission 1 uses a fixed party (Mark the Wizard, Guard, Archer, Medic) until the character creator (queue item 3) and companion roster (item 5) exist.
- The Wizard in mission 1 is a starter kit (Arcane Bolt, Ember Burst, Frost Bind). The full Wizard with three specialisations arrives in queue item 4.
- Sun Tzu quotes: Project Gutenberg answered HTTP 503 "Temporarily Down for Maintenance" on 4 December 2026. `src/game/config/quotes.json` is empty and the game shows the principle text alone. Retry the download, then fill quotes word for word from `docs/sources/`.
- The damage type "water and frost" is stored as `frost` in data and shown as "water and frost".

## Rules
- Each unit acts once per turn in initiative order: it walks its path, then uses its ability from where it stands.
- Initiative ties break with the battle's seeded random number generator, per turn.
- Entering a hex next to an enemy (its zone of control) ends movement. An occupied hex stops a unit one hex short, and the report says so.
- A unit with no move and no ability braces: +20% defence for that turn.
- Flanking: +25% damage when another unit of the attacker's side stands next to the target.
- Defence = armour + terrain (forest 20%, hill 10%) + brace, capped at 60%. Damage rounds to the nearest whole point, minimum 1.
- Forest and brush conceal: a unit there is seen only from an adjacent hex.
- A status that lands on a unit which already acted this turn lasts one extra turn, so a stun always costs the victim an action.
- Taunt forces the victim's attack onto the taunter when the taunter is in range.
- Threat: damage dealt adds threat, healing adds half, taunts add 30. Threat decays 20% per turn. The computer opponent favours the highest-threat target in reach.
- Supply: a path to a friendly supply source that avoids enemy units and hexes next to two or more enemies.
- Surrounded: three adjacent enemies, or two with no free hex to fall back to.
- Morale runs 0 to 10. Out of supply -2 per turn, surrounded -2, a nearby ally falling -1, otherwise +1. At 0 a unit surrenders. The hero never surrenders.
- Capturable supply sources change side when an enemy unit ends a turn on them.
- The computer opponent sees through fog of war. It never sees the player's orders. Revisit for hard difficulty if it feels unfair.

## Difficulty
- Enemy HP multiplier: easy 0.8, normal 1.25, hard 1.35. The computer opponent also plans more carefully on normal and hard.
- Missions may add units from a minimum difficulty (`minDifficulty`).
- Bot results, 200 battles each, mission 1: easy 100%, normal 65%, hard 40%.

## Scoring
- Outcome (400): 250 for victory plus 150 shared across optional objectives.
- Economy (300): 120 for speed, 150 for losing no one, 60 for enemies taken by surrender.
- Art (300): per mission. Mission 1 rates planning: the share of ordered attacks that found their target.
- Difficulty multiplies the total (1.0, 1.5, 2.0).

## Technical
- Schemas use the zod library. Play by post will use lz-string.
- Each new battle draws a fresh seed. The seed and the sealed order log are saved, so the battle rebuilds exactly.
- Opening the site with `?e2e` exposes a test hook that tells the Playwright test which taps a bot would make. Without it nothing is exposed.
- The repository is public on GitHub. The brief asks for a private repository. Matt to decide.

## Effect engine (queue item 2)
- Effects beyond the brief's list, added because designs need them: `rest` (the caster skips its next turn), `morale` (Shrieker), `recoil` (Necromancer's backlash), `drain` (Leech), `silence`, `dr` (damage reduction) and `convert` (damage conversion) as separate kinds.
- Ward substances follow the brief's table. Strong: the ward blunts 90% of the hit at half wear. Weak: it soaks one for one at double wear and loses a further half of the hit, so it breaks fast. Other types: one for one.
- Damage conversion stores each hit as a DOT spread over the stated turns. DOT ticks pass through wards, shields and damage reduction, and are not converted again.
- Stealth: an enemy can target a stealthed unit only from an adjacent hex. Attacking reveals it. Stealthed enemies are hidden from the player's map unless one of the party is adjacent.
- Summons, minions and decoys vanish when their summoner falls or surrenders. They have no morale, never surrender and do not count as losses.
- A decoy copies its maker's look and name, has 1 HP and cannot use abilities. The computer opponent treats it as real.
- Transform keeps the same share of HP in the new form and reverts when its turns run out.
- Resurrect costs the caster the stated share of current HP, and lowers its maximum HP by the same amount for the rest of the battle.
- Portal: links the caster's hex to a hex the party has visited. A friendly unit that ends its move on either end comes out at the other if it is free.
- Rewind restores position and HP from the start of the turn and can bring back a unit that fell during the turn.
- Glide: each hex costs 1, zones of control are ignored, and water may be crossed but not stopped on.
- Abilities may carry an `area` radius, a `spell` flag (silence blocks spells) and `charges` (uses per battle).
- Rules data version is now 2. Saves from version 1 are ignored.
