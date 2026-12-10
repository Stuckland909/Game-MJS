# Art requests

## For the art chat

The art chat reads this heading before each pack. What the game needs from it goes here.

- **The id is now `dragonblood`.** As of 9 December 2026, at Matt's word, the people's id and every file name say dragonblood: keys, races, tiles and sheets. A pack that still uses the first id in its keys merges as before, and `scripts/art/merge.py` writes the new names. New packs should use the new keys, for example `dragonblood-paladin-f`.
- Nothing failed the check on the pack of 8 December (43 second paintings and Basher's three tiles). No repaint is asked for.
- Merged on 9 December: 24 of the 25 paintings in `docs/art/pairings/pack-2026-12-09`. Every sheet, tile and face was viewed first. Four head points on top tiers were set by hand: dwarf-warlock-m, forgeborn-ranger-f, elf-warlock-f and dark-elf-spellcaster-m.
- Held back: **forgeborn-warden-m**. The mace of the third figure reaches into the second figure, so its head is cut in half in tile 3 and its tip shows in tile 2. No upright cut divides them: the column count never falls to zero between the two. It needs a repaint with the figures further apart. Until then the Forgeborn Warden keeps its first painting for both genders. Its files stay in the pack folder, which is why that folder is still there.
- The 34 unpainted and the one held back are welcome after the release too. Nothing in the game waits for them. A new pack merges the same way.
- No image is made on Matt's Figma account from the game's side. Figma refuses until credits are added, and any new credits belong to the 34 first.
- Basher's commander seat is open. Matt asked for it on 8 December. Gnome is now a people the rules hold in reserve, and she commands as a Gnome Cleric of the War Chaplain path with her own painting. No player can pick Gnome, so no Gnome painting is asked for.
- Matt swapped the dogs' names on 8 December. Sapphire is the black and white dog with the dark mask. Bandit is the gold and white dog with the blue bow. The paintings carry no names, so nothing needs a repaint. Please use the names this way round in any later prompt.
- Shared play is built as the note of 8 December asked, for the six who choose: no save needed, the calling travels in the code, one of each, the family first in every picker. Nothing sits behind a switch.
- The private preview page holds 512 files at most. It shows a part of the cast only. The real game ships every file.

The list of painted art the game still lacks, in the order set by `docs/ART-BRIEF.md`. Matt works down it in his art chat and brings the files here. Each image spends credits on his Figma account, so the order matters.

Kept by hand after each art pack. The numbers below come from the lookup in `src/game/core/portraits.ts` on 8 December 2026, after the pairings pack of that day. `docs/PAIRINGS.md` is the note that came with it.

## Open order: repaint of 10 December

Matt's word of 10 December: "Get the art chat to repaint them." The order is `docs/art/REPAINT-2026-12-10.md`.

- **Batch 1, the fifteen places, is done and in the game.** They came on the branch art-chat/repaint-2026-12-10 with the note `docs/REPAINT-DONE-2026-12-10.md`. No airship, floating rock, far city or figure is left in any of them.
- **Batch 2, the six mounts, is open and has Matt's yes.** His word of 10 December: "Yes get them repainted". Please paint valley-charger, greenwood-stag, ridge-ram, lamp-lizard, brass-strider and steppe-wolf to the table in the order: the same beast, saddle and tack, with the airships, floating shapes and far spired cities taken out. Send them as batch 1 came, on a branch with a note.

## Where the game stands

Counted on 8 December 2026. The game has 8 peoples and 15 classes.

- **First paintings: 120 of 120.** Every people and class has a painting of its own at three tiers. No hero a player can build shows a sketch.
- **Second paintings, for the other gender: 61 of 120.** 18 came in the first pack of 8 December and 43 in the art chat's hand-over of the same day.
- **Second paintings: 103 of 120 are in.** The art chat's hand-over of 9 December (second note) brought 18 more, forgeborn-warden-m among them. 17 pairings still show their first painting for both genders. The game holds 223 of 240 paintings.
- **Path paintings: 192 are in.** Every pairing open under the kindred lists has both genders in every path, at levels 10 and 20. The 72 closed pairings have none. A path painting shows from level 10 for a hero of the same people, class, path and gender, and for no one else.
- **The switch.** Character select and the company editor carry Woman and Man beside the People label. It changes the picture and the alt text and nothing else.
- **Roster of fourteen.** Basher is in full colour in her own painting, which no one else may wear. The six who choose wear the painting of their calling in their own gender. Since 10 December the seven invented companions (Maren, Osric, Brannoc, Sable, Tamsin, Garrow, Nettle) each have a people and a gender and wear a painting of their own in full colour. No one on the roster is a ledger sketch now.
- **Checked by eye on 8 December:** all 105 sheets of the first pack, then all 43 of the hand-over and Basher's three new tiles. None failed. Cuts that run close and were accepted: Starborn Berserker (third axe tip), Dragonblood Warden (tail tip on the first two tiles), Dark Elf Warden (ward edge), Dark Elf Witch Doctor as a man (a ring of runes loses an edge), Human Monk as a man (a sash end reaches the cut).
- **Basher** was repainted on 7 December with her two Shih Tzus at every tier and a round shield at all three. Her tiles are 474, 466 and 596 px wide.
- **Shipped art: 30.0 MB of the 40 MB cap**, in 1,187 files, as of 10 December. A path look ships levels 10 and 20 only. The merge leaves a path sheet's first tile out.
- **Images made from this session on Matt's first Figma file: 57.** The 57th is an Orc Paladin, made on 8 December at Matt's word before the pack arrived. The pack held one too, and the pack's ships.
- **Images the art chat counts in its own Figma file since 7 December: 149.** 87 first paintings, 61 second paintings and one sheet for Basher. The images of 5 and 6 December are not in that number.
- **Figma's allowance** is about 75 images a day for Matt's account, and both chats seem to draw on it. It returns to zero at 00:00 UTC.

## Adding the paintings still to come

The second painting of a pairing has a key that ends in `-m` or `-f`, such as `human-wizard-f`. Its entry in `prompts.json` names the gender.

1. Fetch and cut: `python3 -I <pack folder>/fetch_pending.py . <pack folder> <key> ...` reads the download addresses in the pack's `pending.json`, downloads each PNG and runs `scripts/art/cut.py`, which writes three WebP tiles 512 px tall and a record of the cuts.
2. Look at each sheet: three figures, the right people, class and gender, nothing important across a cut. A gap ink above 0.03 means look closely. A painting that fails goes on a list for Matt and is not shipped.
3. Merge: `python3 -I scripts/art/merge.py . <pack folder> <key> ...` copies the tiles and writes the subject, with its gender, into `src/game/config/art-manifest.json`.
   Then find the heads: `python3 -I scripts/art/focus.py . /tmp/focus.json` and `python3 -I scripts/art/thumbs.py . /tmp/focus.json`. The faces on the class rail are framed from these points, so look at them before they ship.
4. Raise the file count in `tests/game/core/portraits.test.ts` by three for each painting merged.

`docs/art/pairings/` keeps the pack's `prompts.json`, `genders.json` and `fetch_pending.py`. A new pack brings its own `pending.json` with fresh addresses. The addresses last seven days and are not kept in the repo.

**The cap is 24 MB,** raised from 12 MB by the pairings note. Shipped art stands at 15.4 MB. A painting costs about 45 KB at 512 px tall, so the 102 to come add about 4.6 MB and the full set lands near 20 MB. Pictures still load only when shown.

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

**1c. Wizard, Arcane, on the other seven races.** Elf, Dwarf, Starborn, Forgeborn, Dragonblood, Dark Elf, Orc. One sheet each, built as Mark's sheet is built: the plain navy robe and wooden staff at t1, the navy and teal robes with the armillary staff and hex ward at t2, the star-chart regalia with orbiting rings at t3. The body and face follow the race tile already painted. These matter only if a player builds a Wizard who is not Human.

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

## 3. Enemy units

Done on 10 December for the nine units the 13 missions field: brigand, slinger, raider captain, shieldman, crossbowman, war shaman, marauder, outrider and warlord. Each has a painted figure of its own in the first-person clash. The pack is `docs/art/enemies/pack-2026-12-10`. Its parchment tiles, 512 px tall, are kept there for a screen that wants a portrait. No screen uses them yet.

Eight more went in later the same day: the lords of the three dungeons, the hollow warden, the pit warden, the risen soldier and the two volunteers of the drill yard. The old stand-ins `foe-king` and `foe-warden` are gone.

Still borrowing a figure: guard, archer, medic and wizard apprentice.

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

The seven mounts have paintings of their own from 6 December. Eight more came on 10 December, one bred by each people, each with a painting: `docs/art/mounts/pack-2026-12-10`. Nothing is owed here.

## 7. Places

Done on 10 December: a painted scene for each of the 13 missions and the 3 dungeons, as `src/game/art/place-<id>.webp`. The briefing shows it, and so does each card on the Dungeons screen. Names and alt text are in `docs/art/places/pack-2026-12-10/places.json`. The Drill Yard got its own on the same day, from `docs/art/places/pack-2026-12-10b`: 17 place paintings in all. A skirmish has no place and keeps the field painting.

## Art against the gear limits

No art may break an armour or weapon limit without a note. These do, against the classes as built. Each is also listed in `docs/assumptions.md`.

- **Becks.** Carries a shield in a berserker look. Already in the brief's known issues.
- **The Rogue at t2.** A hand crossbow at the hip, as decoration. Already in the brief's known issues.
- **Ety at t3.** Part plate. A Soldier wears leather or mail.
- **The Ally at t2 and t3.** Plate. An Aegis wears cloth, leather or mail.
- **Basher at t2 and t3, and so any Cleric.** Mail and a breastplate. The Cleric as built wears leather or no armour. The brief proposed mail or lighter.
- **The Paladin at every tier.** Plate. The Paladin as built wears leather or mail, and only the Protector reaches plate, at level 15. The brief proposed plate or lighter.
