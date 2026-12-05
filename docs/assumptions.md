# Assumptions

Defaults chosen while building, per the master brief's rule 3. Matt corrects what he dislikes.

## Content and scope
- Mission 1 uses a fixed party (Mark the Wizard, Guard, Archer, Medic) until the character creator (queue item 3) and companion roster (item 5) exist.
- The Wizard in mission 1 is a starter kit (Arcane Bolt, Ember Burst, Frost Bind). The full Wizard with three specialisations arrives in queue item 4.
- Sun Tzu quotes: the Giles 1910 text comes from Project Gutenberg eBook 17405, saved at `docs/sources/art-of-war-giles-1910-pg17405.txt`. `src/game/config/quotes.json` holds seven quotes, one per planned mission. A test checks each one against the source word for word.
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

## Character, levels and saves (queue item 3)

- Stats: each starts at 4, with 10 points to spend, a floor of 2 and a ceiling of 8 before the race lean. Each point above or below 4 changes its number by 6%: Strength for physical damage, Vigour for HP, Intellect for spell damage, Spirit for healing, shields and wards. Agility adds 0.75 initiative per point, rounded. Presence adds one point of starting morale to each companion per point, and will scale summons and minions by 6% per point once a class uses them.
- Race lean: Elf +1 Agility and Intellect. Dwarf +1 Vigour and Strength. Starborn +1 Intellect and Presence. Forgeborn +1 Strength and Vigour, -1 Agility. Human places 2 free points on two different stats.
- Racial traits: Human Resolve halves morale loss. Elf Keen Sight adds 1 sight. Dwarf Stoneblood stops knockback. Starborn Void-touched removes the cooldown from the first spell of a battle. Forgeborn Self-repair restores 2 HP a turn.
- Traits: eight standard and the four from Matt. Benefits and costs are set by me to be small and visible. Matt's wording decides the theme, and the numbers are mine: Unshakeable Doggedness survives one lethal blow per battle at the cost of 1 initiative. Fighting Fit adds 1 move and costs 1 sight. Mind over Matter adds 12% spell damage and costs 10% HP. Family Pride adds 12% companion HP and costs 6% HP.
- HP tiers at level 1: lowest 24, low 30, medium 38, high 46, highest 56.
- Levels: 100 experience per level, cap 20. A first win on a mission gives 300, so about three levels. A repeat win gives 100 and a defeat gives 40. Each level adds 6% HP and 5% to damage, healing and shields. Companions level with the hero. Enemies scale to the mission's own level.
- Talents and specialisation reset free from the character sheet. Gear and banner change free between missions. Race, class, stats, traits and background are fixed once the commander is made, so the three slots hold three different builds.
- Sheet changes are locked while a battle is in progress, because a saved battle replays from its order log and needs the same sheet.
- Quick start builds a Human Wizard named Mark: Intellect 8, Strength 2, the rest 6, free points on Intellect and Vigour, traits Mind over Matter and Unshakeable Doggedness, Scholar background, cloth, staff, brass banner with a star.
- Names keep letters, digits, spaces, hyphens and apostrophes, up to 20 characters. Everything else is removed as it is typed.
- Save slots: three, in one versioned localStorage key. Each slot holds the sheet, best scores, titles and any battle in progress. Stored data is checked against the schema and the game rules on every load. A slot that fails is treated as empty.
- Save code: the slot as JSON, compressed with lz-string, with the prefix `MG1.`. Import checks length, schema and the game rules, so a code cannot carry an illegal character.
- Balance: mission 1 pivots on the hero. A hero who acts before the brigands wins far more often. The bot targets are measured with the Quick start hero. Rules version 3 sets enemy HP to 144% on normal and 155% on hard.
- The banner colour fills every unit in the party and the crest sits on a small plate at the top right of each one.
- Kenny: a companion Matt asked for on 5 December 2026, "fun and loveable, but the lights are on and nobody is home". He takes the healer's place in the mission 1 party with the stock Medic's numbers, so the balance holds. His abilities are renamed to fit him. His title "Heart of Gold" and his passive "Blissfully Unaware" (never loses morale, never surrenders) are my choices. Matt has not said whether Kenny is a real person, so the game gives him no backstory.


## Wizard and Warrior specialisations (queue item 4)

- A specialisation is chosen on the character sheet from level 10. The choice is free to change between missions. Changing it clears the talents of the old specialisation and refits gear to the new limits.
- Specialisation abilities arrive at levels 10, 14 and 20. Talents are one from a pair at levels 12, 15 and 18.
- Arcane: Planar Gate (portal for 3 turns, cooldown 8, the wizard rests the next turn), Conjure Provisions, Starfall. The travel-map use of the portal waits for the travel map in queue item 15.
- Elemental: Rock Wall, Quicksand, Convergence. The tree holds four branches of three steps. Levels 12, 15 and 18 each offer every open step. A step needs the one before it in its branch, and a build may touch two branches at most. Water opens frost. Wind opens gliding.
- Transfiguration: one form per race at this step, as the brief says. Human Warhound, Elf Stag, Dwarf Boar, Starborn Star Lynx, Forgeborn Scout Drone. A form replaces the hero's body and abilities for 3 turns on a cooldown of 5, and carries an "Own Shape" ability to return early. Forms scale with the hero's level and the form talents. The level 14 and 20 forms are shown as coming in the next expansion and arrive with queue item 13.
- Warrior: medium HP, move 3, initiative 5, leather or mail, any melee weapon. Strike, Pommel Blow, Guard Up. The class numbers are mine and were tuned against the bot.
- Tank: high HP, mail or plate, one-handed weapon with a shield or large shield, damage -15%. Berserker: low HP, two-handed weapons only, physical damage +15%. Soldier: medium HP, two one-handed weapons, or one with a small shield, shield or tome.
- Dual wield: the second weapon sits in the off-hand slot and gives its own bonus line.
- Balance is measured with two heroes now, the Quick start Wizard and a starter Warrior. Both sit inside the bot targets on mission 1.
- The other seven classes show in the creator as "Coming in the next expansion".
