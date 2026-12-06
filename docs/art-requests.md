# Art requests

The list of painted art the game still lacks, in the order set by `docs/ART-BRIEF.md`. Matt works down it in his art chat and brings the files here. Each image spends credits on his Figma account, so the order matters.

Kept by hand after each art pack. The numbers below come from the lookup in `src/game/core/portraits.ts` on 6 December 2026, manifest version 2.

## Where the game stands

Counted on the evening of 6 December 2026 with the lookup in `src/game/core/portraits.ts`. The game has 8 peoples and 15 classes.

- **Painted and exact.** 33 of the 120 race and class pairs. 81 of the 360 race, class and specialisation combinations.
- **Stand-ins for a hero.** The other 279 combinations show a ledger sketch. No hero falls through to a race tile or a crest card.
- **Choosing at the start.** The player picks the commander's class from one painted figure a class, then may change the people. A pairing that is painted shows in full colour. One that is not shows as a sketch and the screen says so. The six who choose (Jus, Ety, Matt, Becks, Izzee, Kenny) pick a people and a class from lists, and wear the painting of that pairing where there is one.
- **Roster of fourteen.** Basher is in full colour in her own painting, which no one else may wear. The seven ready-made companions (Maren, Osric, Brannoc, Sable, Tamsin, Garrow, Nettle) borrow the art of their class as a ledger sketch. **Stand-ins in use on the roster: 7.**
- **Painted on 6 December.** One plain Human Cleric in the afternoon. Eighteen pairings in the evening: Elf Spellcaster, Dwarf Warrior, Starborn Priest, Forgeborn Witch Doctor, Dragonborne Warlock, Dark Elf Titan, Orc Warden, Human Ranger, Elf Druid, Dwarf Rogue, Dark Elf Monk, Orc Berserker, Dwarf Wizard, Forgeborn Warrior, Dragonborne Priest, Dark Elf Witch Doctor, Orc Warlock and Human Titan. Each is one image on Matt's Figma account, made with the brief's prompt wording, viewed before it shipped, and painted with no specialisation so it stays in colour whatever is taken.
- **Why it stopped at eighteen.** Figma refused further images that evening: the account's AI credits were spent. Seven refused calls made no image. The allowance resets at midnight UTC.
- **Images made on Matt's Figma account so far: 56.**

## The 87 pairings still to paint

The prompts are ready, in the order they should be painted, in `docs/art/pairing-prompts.json`. The order spreads the work so that every people and every class gains a painting early. The first three: **Starborn Cleric, Forgeborn Paladin, Dragonborne Monk.**

To add one: generate the image at 1536 by 1024 from its prompt, save it as a PNG, then run `python3 -I scripts/art/cut.py <image> <key> <outdir>` and `python3 -I scripts/art/merge.py . <dir holding prompts.json and out/> <key>`. `cut.py` finds the two gaps between the three figures and writes three WebP tiles 512 px tall. `merge.py` copies them in and adds the manifest entry. Then raise the file count in `tests/game/core/portraits.test.ts` by three.

**The 12 MB limit.** Shipped art stands at 10.6 MB. A new pairing costs about 50 KB at 512 px tall. About 25 more pairings fit under 12 MB. All 87 need about 4.4 MB, which takes the total to about 15 MB. That is Matt's call: lift the limit, or shrink the first cast from 1024 px tall to 768.

**Specialisation paintings.** None were made this round. Race and class pairings came first because every player meets them at the start. A specialisation shows from level 10.

Every request below gives the race, class and specialisation, what stays constant, then the three tiers in a sentence each. Each was checked against the gear limits in the class files.

## 1. The commander's path

Where the player sees it: title screen, hero sheet, save slots, party line, debrief, Hall of Commanders, the level 10 and level 20 cards.

Since 6 December the player picks any of the fifteen figures, so this request now covers every figure painted in one specialisation: the t2 and t3 looks for the two specialisations each one lacks. The Human Wizard comes first, because the default name is Mark. Section 4 lists the rest in build order.

**1a. Human Wizard, Elemental.** Gear limit: cloth or no armour, staff or wand, tome or nothing in the off hand.
Constant: Mark as painted, a man in his early sixties with short silver-grey hair and a trimmed grey beard.
- t1: the Novice wizard already painted serves. No new image.
- t2 Elemental wizard: layered navy robes with brass trim, a staff whose head holds four small stones for earth, wind, water and fire, and a small flame and a curl of water turning over his open palm.
- t3 Master of elements: floor-length navy regalia with brass filigree, the four elements circling his staff as rock, gale, wave and fire, and scorched and frosted ground at his feet.

**1b. Human Wizard, Transfiguration.** Same gear limit.
Constant: as above.
- t1: the Novice wizard already painted serves.
- t2 Transfigurer: navy and teal robes with brass trim, a staff carved with beast heads, and the ghost outline of a warhound at his side.
- t3 Master of shapes: navy regalia with brass filigree, a staff crowned with a griffin, and one arm caught mid-change into a wing of feathers.

**1c. Wizard, Arcane, on the other seven races.** Elf, Dwarf, Starborn, Forgeborn, Dragonborn, Dark Elf, Orc. One sheet each, built as Mark's sheet is built: the plain navy robe and wooden staff at t1, the navy and teal robes with the armillary staff and hex ward at t2, the star-chart regalia with orbiting rings at t3. The body and face follow the race tile already painted. These matter only if a player builds a Wizard who is not Human.

## 2. Companions

Where the player sees it: the party line on every briefing, the party cards, and the roster.

**2a and 2b are withdrawn.** Since 6 December Jus and Ety have no fixed class. Each wears the figure the player picks, in full colour, so nothing needs repainting. The two requests are kept below as a record.

**Repaints where the World Bible differed from the art pack (withdrawn).**

**2a. Jus, Warrior, Tank.** The pack painted Jus as an Elf Ranger, Scout. The game has her as the party's tank, "Mumma Bear". Gear limit: mail or plate, a sword, mace or axe, and a shield or large shield. Race: the World Bible does not state one. Elf as painted unless Matt says otherwise.
Constant: the woman already painted, with grey-green eyes and dark hair streaked with silver in a long braid.
- t1 Shieldbearer: a mail shirt over a green gambeson, a plain arming sword and a round iron-rimmed shield.
- t2 Tank: mail and steel pauldrons under a moss-green tabard with a brass leaf clasp, a mace and a tall shield.
- t3 Bulwark: brass-trimmed plate with a green cloak, a glowing mace and a large shield with a glowing rim.

**2b. Ety, Ranger, Marksman.** The pack painted Ety as a Human Warrior, Soldier. The game has him as the party's ranged damage, "Tabletop General". Gear limit: leather, cloth or no armour, a bow or crossbow, nothing in the off hand.
Constant: the man already painted, broad-shouldered, late twenties, short brown hair, light stubble and an easy grin.
- t1 Bowman: a quilted jerkin, a plain short bow and a small quiver.
- t2 Marksman: fitted leather with a teal scarf and the brass hexagon-and-star crest on a bracer, a longbow and a full quiver.
- t3 Master marksman: dark tooled leather with brass trim, a teal and navy half cloak, and a great bow with a glowing string.

The faster fix is the other way round: make Jus the Ranger and Ety the Warrior in the game. That changes the rules and the mission 1 party, so it is Matt's call. See `docs/assumptions.md`.

**Companions with no sheet.** Each is an original character, not one of Matt's family. The line in quotes is the game's own.

**2c. Maren, Wizard, Elemental.** "A weather-witch from the salt marshes." Cloth, staff or wand. Sketch of the Human Wizard today.
**2d. Osric, Priest, Crusader.** "A road-chaplain who has kept every promise he ever made." Mail, plate from level 15, a sword or mace and a large shield. Sketch of the Dwarf Priest today.
**2e. Brannoc, Warden, Controller.** "Kept the gate of a river town for twenty years." Cloth or leather, a staff, wand, dagger or sword. Sketch of the Starborn Warden today.
**2f. Garrow, Titan, Groundbreaker.** "A quarryman from the high valleys who carries a club the size of a gatepost." Leather or mail, a club, hammer or great mace, no shield. Sketch of the Forgeborn Titan today. Until 6 December these four showed a crest card, because the paintings of their classes belonged to named family members. Those paintings are now figures anyone may pick, so they may stand in as sketches.
**2g. Sable, Warlock, Malice.** "Signed a bargain young and has read every line of it since." Cloth, a staff, wand or dagger, with a spite hound at heel. Sketch of the Desolation warlock today.
**2h. Tamsin, Spellcaster, Chronomancer.** "Mends clocks for a living and is never late." Cloth, a dagger, staff or wand. Sketch of the Starborn chronomancer today.
**2i. Nettle, Witch Doctor, Hexer.** "Sells cures at the front door and curses at the back." Cloth or leather, a staff or dagger. Sketch of the dwarf hexer today.

For 2c to 2i the race is not stated anywhere. Matt chooses it, or the painter does and the World Bible follows.

**2j. The Ally.** Painted as a Starborn Warden, Aegis, visor closed. He is not in the game yet. No image is needed. A decision is: see the questions for Matt.

## 3. Enemy units for missions 1 and 2

Where the player sees it: nowhere as a portrait today. The first-person clash already shows painted enemy figures from the art of 6 December (raider, shieldman, crossbowman, shaman, warlord, wolf and others). Tier tiles in the pack's style would replace them. Units in missions 1 and 2: Raider, Raider Captain, Slinger, Shieldman, Crossbowman, War Shaman.

## 4. The remaining specialisations

In build queue order. Each needs t2 and t3 only: the class's painted t1 serves.

- Warrior: Tank, Berserker. Berserker: two-handed weapon, no shield, leather or mail.
- Priest: Unholy, Crusader.
- Ranger: Marksman, Naturalist.
- Warden: Controller, Defender.
- Warlock: Suffering, Malice.
- Spellcaster: Illusionist, Spellbreaker.
- Titan: Bones, Earthshaper.
- Witch Doctor: Necromancer, Demonbinder.
- The five new classes, once Matt approves their specialisations. The game has Druid (Shifter, Grovekeeper, Tempest), Rogue (Assassin, Trickster, Poisoner), Cleric (Mender, War Chaplain, Seer), Paladin (Protector, Lightbringer, Avenger) and Monk (Striker, Stone Body, Serene). The brief proposed other names. See `docs/assumptions.md`.

## 5. Minions, beasts, demons and forms

Not painted as tier tiles. The clash shows painted beasts and fiends already. Still to do in the pack's style: the Warlock minions, the Demonbinder's demons, the Naturalist's beasts, and the forms of all eight races.

## 6. Mounts

The seven mounts have paintings of their own from 6 December. Nothing is owed here unless Matt wants them redone in the pack's style.

## Art against the gear limits

No art may break an armour or weapon limit without a note. These do, against the classes as built. Each is also listed in `docs/assumptions.md`.

- **Becks.** Carries a shield in a berserker look. Already in the brief's known issues.
- **The Rogue at t2.** A hand crossbow at the hip, as decoration. Already in the brief's known issues.
- **Ety at t3.** Part plate. A Soldier wears leather or mail.
- **The Ally at t2 and t3.** Plate. An Aegis wears cloth, leather or mail.
- **Basher at t2 and t3, and so any Cleric.** Mail and a breastplate. The Cleric as built wears leather or no armour. The brief proposed mail or lighter.
- **The Paladin at every tier.** Plate. The Paladin as built wears leather or mail, and only the Protector reaches plate, at level 15. The brief proposed plate or lighter.
