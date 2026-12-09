<art_brief>

<handover>
Version 2, 6 December 2026. I am Matt. This file comes from my art chat with Claude on 5 and 6 December. It holds every art decision from that chat, the design rules for races, classes and the cast, and the list of art files that come with it.

Version 2 replaces version 1 in full. It adds three races, five classes and one companion.

It adds to docs/MASTER-BRIEF.md and leaves the rest of that file in force. Save it as docs/ART-BRIEF.md. Where the two files disagree on how a character looks or how art is drawn, this file wins. Where they disagree on rules, names, gear limits or story, MASTER-BRIEF and the World Bible win. The one exception is the new content in this version: the three races, the five classes and Basher exist nowhere else yet, so this file is their source.

The art comes in marks-gambit-art-pack.zip. It holds 76 image files, art-manifest.json and a copy of this file. The asset_pack section lists every file. If the zip did not arrive with this file, ask me for it once and carry on with the fallbacks.

The working rules in MASTER-BRIEF apply here too. No approval gates. Keep main playable. Never block on a question to me. Record every assumption in docs/assumptions.md.
</handover>

<decisions_log>
Decisions I made in the art chat. They are final unless I say otherwise.
- I rejected flat vector character figures. The design standard has to be far higher.
- Characters use painted fantasy concept art, in the style of the reference images I gave Claude, to a high standard.
- A character's look progresses as the character levels up.
- Each race has its own distinct design, and each class has its own distinct design. A player tells which is which by looking.
- I added three races: Dragonblood, Dark Elf and Orc.
- I added five classes: Druid, Rogue, Cleric, Paladin and Monk.
- I added a companion called Basher. She is a little old cleric with a thick Cornish accent. She is a little mad and crazy. Two tiny pet dogs follow her everywhere.
- I brought the painted set to this session. I have not signed off each sheet one by one. Treat it as the current art, and build so that a changed image file drops in with no code change.
</decisions_log>

<changes_to_master_brief>
My decisions change eight points in MASTER-BRIEF. Apply them and record each in docs/assumptions.md.
1. setting_and_look says to draw everything with SVG and CSS. Character art now departs from that line on purpose. Characters use painted image files that ship inside the repo. The map, the unit tokens, the interface, the dispatches and the turn reports stay SVG and CSS.
2. The rest of that line still holds. No external images, no external fonts, no CDNs. Every art file lives in the repo and is served from the same site.
3. player_and_device says units differ by shape as well as colour. That holds for map tokens. Painted art never appears at token size, because it is unreadable on a 44 px hex.
4. definition_of_done gains the art checks at the end of this file.
5. The no-franchise rule covers art. Every design here is original. Claude checked each image for likeness to a franchise character and found none. Flag any you spot.
6. Races rise from five to eight. Classes rise from nine to fourteen. At three specialisations each, that is forty-two specialisations. The creator screen, the companion roster, the gear limits, the balance band and the bot script cover all of them.
7. The rule on distinct classes covers the new five. None merges with an existing class or specialisation, and none reuses a kit. The new_rules section gives defaults that keep them apart.
8. Rule 5 in how_to_work still holds. A new race or class stays behind the "Coming in the next expansion" card until it passes its checks. Build queue item 8 gains the new classes after Witch Doctor, in this order: Cleric, Rogue, Paladin, Druid, Monk. Cleric comes first because Basher needs it. The three races enter the data when their defaults are in.
</changes_to_master_brief>

<style>
The look is painted digital concept art for a fantasy role-playing game. Realistic proportions. Crisp detail on cloth, leather, mail, brass and fur. Dramatic rim lighting. Each figure stands full length, head to toe, with margin around it. The ground is plain warm parchment with a soft shadow under the feet. No text, label, number, border, logo or watermark sits inside any image.

World touches. Starships and old magic share the map. Magic shows as teal light, hexagonal wards, brass armillary rings and star charts. Science fiction shows in small ways: fine brass circuitry, a holographic star map, a glowing core.

Rules for every figure:
- Practical, fully covering clothing and armour on every character.
- The same face and build across all three tiers of one character.
- Gear obeys the armour and weapon limits in MASTER-BRIEF and in new_rules. Tier 1 shows starter clothing, which sits at or below the class armour. Art that breaks a limit at any tier is wrong and goes on the request list.
- Original designs only.
- No flat vector, cartoon, chibi or pixel style for characters.
- Do not redraw or approximate a painted character in SVG. Where art is missing, use the fallbacks section.
- Do not alter the image files beyond resizing and format conversion.

Wording used for the images so far. Reuse it for new art so the set stays consistent.
- Opening, to reuse word for word: "Professional fantasy RPG character concept art sheet for an original science-fantasy world where starships and old magic share the same map. Painterly digital illustration with crisp detail, realistic proportions, rich materials and dramatic rim lighting, the quality of top-tier game concept art."
- Framing for a progression sheet: three full-body figures of the same character, side by side, evenly spaced, head to toe with margin, on a plain warm parchment background with soft ground shadows, showing progression from left to right.
- Closing, to reuse word for word: "No text, no labels, no numbers, no watermark, no logos, no border."
- The tier descriptions under classes and cast are the middle of each prompt.
</style>

<tiers>
Three visual tiers per character.
- t1, from level 1. Novice. Plain, humble, practical gear. A basic weapon. No magic effect, or one faint one.
- t2, from level 10. The specialisation shows. Class colours, the signature item and the first clear magical effect.
- t3, at level 20. Legendary. Ornate gear, glowing detail and the signature effect at full scale. Any minion or beast stands at full size.

The silhouette grows at each tier. The face and build stay the same.

The move to t2 happens when the player picks a specialisation at level 10. The move to t3 happens at the level cap. A respec between missions changes the specialisation, and the art follows the current one.
</tiers>

<races>
Eight races. Each reads from silhouette and skin or surface before any gear goes on. Two race lineups show them in the same novice kit to prove it.

The first five.
- Human. Average height and build. The baseline the others differ from.
- Elf. Tall and slender, with long pointed ears, sharp features and pale-gold hair.
- Dwarf. About two thirds of human height. Broad and stocky, with thick braids or a beard and heavy boots.
- Starborn. Tall. Deep indigo skin with small glowing freckles like constellations, silver-white hair and softly glowing pale eyes.
- Forgeborn. Human height. A body of brass and copper plates with visible joints and rivets, a glowing teal core in the chest, and a sculpted metal face with round lens eyes.

The three new races.
- Dragonblood. A head and more taller than a human, and heavily built. A dragon's head with a long snout and swept-back horns, bronze-gold scales over the whole body, clawed hands and feet, and a long heavy tail. Proud and noble.
- Dark Elf. The elf build: tall and slender with ears longer than an Elf's. Smooth ash-grey skin, long straight white hair, pale silver eyes and fine silver markings on the cheekbones. Poised and watchful.
- Orc. The broadest race. Taller than a human and far wider, heavily muscled, with grey-green skin, two short tusks rising from the lower jaw, a heavy brow and black hair in a topknot. Calm, proud and steady. Never savage.

Telling the elves apart: the Elf is fair with gold hair, and the Dark Elf is ash grey with white hair.

Files: races/human.webp, races/elf.webp, races/dwarf.webp, races/starborn.webp, races/forgeborn.webp, races/dragonblood.webp, races/dark-elf.webp, races/orc.webp.

The lineups: sheets/races.jpg holds Human, Elf, Dwarf, Starborn and Forgeborn from left to right. sheets/races-new.jpg holds a human for scale, then Dragonblood, Dark Elf and Orc.

Kenny, under cast, shows a giant Forgeborn build.
</races>

<classes>
Fourteen classes. Each has a silhouette, a signature item and a colour that no other class shares.

The first nine. The class lineup, sheets/classes.jpg, shows them at t2 in this order from left to right: Wizard, Spellcaster, Warrior, Priest, Witch Doctor, Warlock, Titan, Warden, Ranger.
- Wizard. Long robes and a tall staff topped with a brass armillary sphere that holds a teal star. Hexagonal ward sigils. Navy, teal and brass. Painted as Mark: Human, Arcane.
- Spellcaster. A slender wand, a floating brass hourglass and turning rings of light. Plum, silver and sand gold. Painted as a Starborn Chronomancer.
- Warrior. Mail and plate, a tabard, a one-handed weapon and a shield. Steel with one strong tabard colour. Painted twice: Ety as a Human Soldier in teal, and Becks as a Human shieldmaiden in rust red.
- Priest. Cloth vestments and a staff topped with a glowing sun disc. A halo at high level. Ivory and gold. Painted as Izzee: Dwarf, Angelic.
- Witch Doctor. A long leather coat hung with bone charms and feathers, a carved mask and a staff of green witchfire. Bog green, bone and dark leather. Painted as a Dwarf Hexer.
- Warlock. Black robes veined with ember orange, a ritual dagger and a tome, with one permanent minion at his side. Painted as an Elf of Desolation with his Ember Fiend. The minion grows with the tier: cat size, hound size, then towering.
- Titan. Giant scale. Far taller and twice as broad as any other class, with an enormous blunt two-handed weapon. Painted as Kenny: Forgeborn, Groundbreaker. The lineup shows a stone-grey giant in that slot. Scale and weapon carry the class. Colour follows the race.
- Warden. Armour with glowing seams and a hexagonal ward of light cast from a bracer. Indigo and teal light. Painted as the Ally: Starborn, Aegis.
- Ranger. A hooded cloak over leather armour, a longbow, a quiver and a hawk. Forest green and leather brown. Painted as Jus: Elf, Scout.

The five new classes. No painted lineup holds them together. Use each class's t2 tile.
- Druid. Hide, bark and living leaves, a living staff in leaf, antlers and a small animal at the feet. Russet, leaf gold and moss green with warm amber light. Painted as an Orc.
- Rogue. Hooded fitted leather, twin daggers, a half-mask and shadow smoke at high level. Charcoal, wine red and cold silver. Painted as a Dark Elf.
- Cleric. Mail under a tabard, a blunt mace, a shield and a censer. White, cobalt blue and silver, with an eight-pointed star. Painted as Basher: Human.
- Paladin. Full plate, a two-handed greatsword, a cape, written oaths sealed to the armour and a banner at high level. Polished steel, white, crimson and gold, with a flame inside a hexagon. Painted as a Dragonblood.
- Monk. No armour. Layered robes with a wide sash, hand wraps, a staff, brass rings and visible wind. Sand, charcoal and ochre. Painted as a Human.

Telling close classes apart.
- Cleric and Priest. The Priest wears cloth in ivory and gold and carries a sun staff. The Cleric wears mail in white and cobalt and carries a mace and a shield.
- Cleric, Paladin and the Priest's Crusader. The Crusader has no art yet. When it is painted, keep it in Priest ivory and gold with a large shield and a sun emblem. The Paladin carries a two-handed sword and no shield.
- Paladin and Warrior. The Warrior carries a shield and shows no holy light.
- Druid and Ranger. The Ranger wears a cloak and carries a bow. The Druid wears living plants and carries a living staff.
- Druid and Witch Doctor. The Witch Doctor shows bone, feathers, a mask and sickly green fire. The Druid shows leaves, blossom, antlers and amber light.
- Rogue and Ranger Scout. The Rogue has no bow. Twin daggers and dark leather.
- Rogue and Warlock. The Warlock wears robes with ember orange and keeps a minion. The Rogue wears fitted leather with wine red and silver.
- Monk. The only class with no armour and no metal weapon.

Tier detail for the classes with no cast member.

Spellcaster, Starborn Chronomancer. Files: tiers/spellcaster-t1.webp, tiers/spellcaster-t2.webp, tiers/spellcaster-t3.webp.
- t1 Novice spellcaster. A plain violet cloth robe, a slender wand and a small brass hourglass on a belt chain.
- t2 Chronomancer. Plum and silver robes embroidered with clock-face rings, a wand trailing glowing sand, a floating hourglass and clockwork rings of light around one hand.
- t3 Master of hours. Plum, silver and sand-gold vestments, great clock rings turning behind her, streams of sand rising around her, fading echoes of herself and a staff with an hourglass at its head.

Witch Doctor, Dwarf Hexer. Files: tiers/witchdoctor-t1.webp, tiers/witchdoctor-t2.webp, tiers/witchdoctor-t3.webp.
- t1 Novice hexer. A patched leather coat, a string of knucklebone charms, a gnarled root staff and a clay curse-jar leaking green smoke.
- t2 Hexer. A long coat stitched with hex sigils, a carved bogwood mask pushed up on the forehead, sealed jars and knotted cords at the belt, a staff hung with green lanterns and curse-smoke at the hands.
- t3 Grand hexer. A mantle of dark leather and raven feathers, a full carved mask with glowing green eyes, curse sigils circling him and a staff crowned with a cage of witchfire.

Warlock, Elf of Desolation, with Ember Fiend. Files: tiers/warlock-t1.webp, tiers/warlock-t2.webp, tiers/warlock-t3.webp.
- t1 Novice warlock. A plain black robe, a charred wand and a small worn tome. The fiend is cat size and sits at his heel.
- t2 Warlock of Desolation. Black and ember robes with scorched hems and brass clasps, a ritual dagger and an open tome. The fiend is hound size.
- t3 Lord of embers. Black robes veined with molten light, a crown of floating embers and an obsidian staff with a burning core. The fiend towers behind him.

Druid, Orc. Files: tiers/druid-t1.webp, tiers/druid-t2.webp, tiers/druid-t3.webp.
Constant: a big, broad, older orc man with a grey-streaked black beard in braids and calm, kind eyes. Hide, bark and plants, never metal.
- t1 Novice druid. A rough wool tunic and a hide vest, a belt of woven reeds with seed pouches, a crooked wooden staff with one green leaf and a sparrow on his shoulder.
- t2 Druid. A mantle of russet autumn leaves and moss, a crown of small antlers, a necklace of acorns and river stones, a living staff in leaf and blossom, vines around his forearms and a fox at his feet.
- t3 Archdruid. Great stag antlers hung with blossom, a long cloak of living leaves that turns from green through gold to red, bark over his shoulders, a staff that is a young tree with glowing sap and fireflies, flowers at his feet, an owl on one antler and the fox at his side.

Rogue, Dark Elf. Files: tiers/rogue-t1.webp, tiers/rogue-t2.webp, tiers/rogue-t3.webp.
Constant: a lean, agile dark elf woman with white hair in a tight braid, pale silver eyes and a sly half-smile. Leather only.
- t1 Novice rogue. A patched grey hooded jerkin, a dark scarf, a single plain dagger, a coil of rope and a pouch of lockpicks.
- t2 Rogue. Fitted charcoal leather with many buckles and pouches, a wine-red scarf and hood, a half-mask at the neck, two curved daggers and a bandolier of throwing knives. A small hand crossbow hangs at the hip as decoration.
- t3 Master rogue. Midnight-black leather with silver filigree, a silver half-mask over the lower face, two daggers that gleam with cold light, and a hood and cloak whose edges dissolve into shadow smoke with faint afterimages.

Paladin, Dragonblood. Files: tiers/paladin-t1.webp, tiers/paladin-t2.webp, tiers/paladin-t3.webp.
Constant: a tall Dragonblood knight with bronze-gold scales, swept-back horns and a long tail. A two-handed sword at every tier, held point down. No shield.
- t1 Squire. A quilted arming doublet, a plain steel breastplate, a plain white tabard and a long sword.
- t2 Paladin. Full polished steel plate with gold trim, a white surcoat with a crimson flame inside a hexagon, a crimson cape, a greatsword with a golden glow, and written oaths fixed to one pauldron with red wax seals.
- t3 Grand paladin. Gilded plate engraved with fine script, a great white and crimson cape, a greatsword blazing with white-gold fire, a banner on the back with the crimson sigil, a soft crown of light between the horns and golden light at the feet.

Monk, Human. Files: tiers/monk-t1.webp, tiers/monk-t2.webp, tiers/monk-t3.webp.
Constant: an athletic woman in her thirties with cropped dark hair with a grey streak and calm, focused eyes. No armour and no blade. A balanced fighting stance.
- t1 Novice monk. A plain undyed linen tunic and trousers, a rope belt, cloth hand and foot wraps and a wooden quarterstaff.
- t2 Monk. Layered sand and charcoal robes with a wide ochre sash, bound forearms and shins, brass rings on both wrists, a brass-capped staff, wooden counting beads and a swirl of pale wind around her leading hand.
- t3 Grandmaster. Flowing robes with the sash ends streaming, brass rings orbiting her forearms, ribbons of wind around her fists and feet, softly glowing eyes and small stones lifting around her. She hovers a hand's breadth above the ground.

The Cleric's tiers are under cast, as Basher.

Each of the fourteen classes has one painted progression. Nine show a named specialisation. The five new classes show no specialisation yet. See coverage.
</classes>

<new_rules>
I gave Claude names only for the three races and five classes. Every line in this section is Claude's proposal, written so the build does not wait on me. Use each as a default, record it in docs/assumptions.md and expect me to correct what I dislike. Add any new effect to the set in core/ where a design needs one, as MASTER-BRIEF allows.

Race defaults, in the same form as the starter content in MASTER-BRIEF.
- Dragonblood. Lean: Strength and Presence. Trait: Dragon breath, one short cone of fire per battle. Starting beast: fire lizard. Forms: Salamander at 10, Horned Drake at 14, Great Wyrm at 20.
- Dark Elf. Lean: Agility and Spirit. Trait: Night-eyed, no loss of vision at nightfall or in darkness. Starting beast: cave bat. Forms: Night Bat at 10, Cave Panther at 14, Moon Wraith at 20.
- Orc. Lean: Strength and Spirit. Trait: Unbroken, survives the first killing blow of each battle on 1 HP. Starting beast: ram. Forms: Ram at 10, Aurochs at 14, Mammoth at 20.

Class defaults. Each gives HP and damage on the five tiers, armour, weapons, the role in one line, and three specialisations.

Druid. Medium HP, low damage. Leather or lighter, with no metal. Staff or club. Tends the ground and the party over time.
- Grove. Healing over time on several allies at once, with a cleanse on a long cooldown.
- Bramble. Grows thorn hexes that damage and slow any enemy that enters.
- Tempest. Calls fog, rain or wind over the whole map for a few turns. The weather treats both sides alike.

Rogue. Low HP, high damage. Leather. Two one-handed weapons, each a dagger or a sword. No shield. Strikes from where the enemy is not looking.
- Assassin. One heavy strike on a flanked or unaware target, on a long cooldown.
- Saboteur. Lays traps and cuts supply. An enemy unit next to the Saboteur counts as out of supply.
- Duellist. Parries the first attack against it each turn and strikes back.

Cleric. Medium HP, low damage. Mail or lighter. A one-handed mace with a small shield or a shield. No blades. Front-line support who stands in the fight.
- Chaplain. Steadies morale and adds a little protection for allies in adjacent hexes.
- Exorcist. Banishes summons, minions and raised dead, and strips shadow effects. Strongest against the Warlock, the Witch Doctor and the Unholy Priest.
- Hospitaller. Heals allies in adjacent hexes only, and carries extra consumables.

Paladin. High HP, medium damage. Plate or lighter. A two-handed sword or hammer. No shield. An oath-bound knight who commits to one thing per battle.
- Justicar. Marks one enemy as judged and deals extra damage to it until it falls or surrenders.
- Standard-bearer. Plants a banner in a hex. Allies within 2 hexes hold their morale and gain initiative while it stands.
- Avenger. Grows stronger each time an ally falls.

Monk. Medium HP, medium damage, extra movement. Cloth only. Staff or bare hands. A mobile fighter who wins by position.
- Windstep. Strikes, then moves again in the same turn.
- Stillwater. Takes less damage for each turn it holds its hex, up to a cap.
- Turning Hand. Turns the first attack against it onto an adjacent enemy, and throws one enemy into a neighbouring hex.

Bare hands is a new weapon type. Add it to the gear data.

Basher's fixed specialisation on the companion roster: Exorcist.

Each new specialisation needs abilities at levels 10, 14 and 20 and three talent pairs, as every other does. Design them from these one-line roles. Keep them hidden until they pass the balance band.
</new_rules>

<cast>
Nine characters. Each entry gives the race, class and specialisation as painted, then what stays constant, then the three tiers.

Status words. "Mine" means I gave it to Claude. "Proposal" means Claude chose it without sight of the World Bible. The World Bible wins. Where it differs from a proposal, tell me in the next status, show that character with the sketch treatment under fallbacks, and add a repaint to the request list.

Every face is invented. None is a likeness of a real person.

Mark. The hero. Human Wizard, Arcane. Wizard is mine. Human and Arcane are proposals.
Constant: a man in his early sixties with short silver-grey hair and a trimmed grey beard.
- t1 Novice wizard. A plain deep-navy cloth robe with a rope belt, worn boots, a leather satchel and a wooden staff with a small brass ring at the top.
- t2 Arcane wizard. Layered navy and teal robes with brass trim, a high collar, a short mantle embroidered with brass constellations, a staff topped with a brass armillary sphere holding a teal star, and a hexagonal ward sigil over his open palm.
- t3 Archmage. Floor-length navy regalia with brass filigree and glowing teal runes, a mantle lined with a star chart, armillary rings orbiting a bright star at the head of his staff, hex wards orbiting him and a small holographic star map at his hand.
Files: tiers/mark-t1.webp, tiers/mark-t2.webp, tiers/mark-t3.webp.

Jus. The keen eye. Elf Ranger, Scout. All three are proposals. From my book notes: she is often overlooked, she is the better judge of character, and she is to be a highlight.
Constant: a mature elf woman with grey-green eyes and dark hair streaked with silver in a long braid.
- t1 Novice ranger. A plain green wool hooded cloak, a leather jerkin, a short hunting bow and a small quiver.
- t2 Scout. A layered moss-green cloak with a brass leaf clasp, fitted leather armour with bracers, a recurve longbow, a hawk feather in her hood and a small hawk on her forearm.
- t3 Master scout. A cloak that shimmers like forest shadow and fades at the hem, dark tooled leather with brass leaf filigree, a pale longbow strung with a thread of teal light, glowing arrows and a great hawk on her shoulder.
Files: tiers/jus-t1.webp, tiers/jus-t2.webp, tiers/jus-t3.webp.

Ety. The front line. Human Warrior, Soldier. All three are proposals. From my book notes: he is paired with Izzee.
Constant: a broad-shouldered man in his late twenties with short brown hair, light stubble and an easy grin.
- t1 Recruit. A quilted gambeson, a dented kettle helmet under one arm, a plain arming sword and a round wooden shield.
- t2 Soldier. A mail hauberk under a teal tabard with a brass hexagon-and-star crest, steel pauldrons and greaves, a one-handed sword and a heater shield with the same crest.
- t3 Champion. Mail and part plate trimmed in brass with faint teal runes, a teal and navy surcoat, a glowing rune-etched sword, a tall shield with a glowing crest and a fur-collared cloak.
Files: tiers/ety-t1.webp, tiers/ety-t2.webp, tiers/ety-t3.webp.

The Ally. Mark's closest ally. Starborn Warden, Aegis. All three are proposals. He carries no name, by my choice. "The Ally" is a label from the art chat. Follow the World Bible on what the game calls him.
Constant: his visor stays closed at every tier and his face never shows. A single curved band of teal light crosses the visor. Indigo skin with glowing freckles shows at the neck and hands.
- t1 Novice warden. A padded indigo tunic with plain steel shoulder plates, a plain closed helm, a mace at his belt and a brass bracer casting one small hexagon of teal light.
- t2 Aegis. Indigo plate and mail with glowing teal seams, a half cape lined with stars, a sheathed short sword and a bracer casting a large ward shield of honeycomb light.
- t3 Grand aegis. Indigo and brass armour with teal inlay, a crested helm, a long cape lined with a starfield and both bracers casting a dome of hex light around him.
Files: tiers/ally-t1.webp, tiers/ally-t2.webp, tiers/ally-t3.webp.

Becks. The shieldmaiden. Human Warrior in the berserker style. Shieldmaiden and berserker style are mine. Human is a proposal. From my book notes: she is paired with the Ally.
Constant: a strong woman in her late twenties with honey-blonde braids, a stripe of teal war paint across her eyes and a fearless grin. She carries a round shield at every tier.
- t1 Raider. A rough leather jerkin over a rust-red tunic, a wolf-fur collar, a hand axe and a plain round wooden shield with an iron boss.
- t2 Shieldmaiden. A leather and mail cuirass, a heavy wolf-fur mantle, a bearded war axe and a round shield painted in teal and cream quarters.
- t3 Warlord. Scale and mail with brass knotwork, a white bear-fur mantle, a rune-carved axe with a red glow and a brass-rimmed shield with glowing knotwork.
Files: tiers/becks-t1.webp, tiers/becks-t2.webp, tiers/becks-t3.webp.

Izzee. The healer. Dwarf Priest, Angelic. Dwarf and healer are mine. Angelic is a proposal. From my book notes: she is paired with Ety.
Constant: a short, stout, cheerful young dwarf woman with thick ginger braids and rosy cheeks. Cloth only at every tier, and a staff only.
- t1 Novice healer. A plain undyed linen robe with a rope belt, a wooden staff with a small sun charm and a satchel of herbs.
- t2 Angelic priest. An ivory robe with gold trim and a teal stole, a satchel of remedies with glass vials, a staff topped with a glowing sun disc and a healing light over her open palm.
- t3 High priest. Layered ivory and gold vestments embroidered with sunbursts, a halo of golden light, faint wings of light at her back and a tall staff crowned with a blazing sun.
Files: tiers/izzee-t1.webp, tiers/izzee-t2.webp, tiers/izzee-t3.webp.

Kenny. The companion. Forgeborn Titan, Groundbreaker. All three are proposals. Mine: he is fun and loveable, and the lights are on with nobody home. Claude painted that as a lantern for a head, with a small door hanging open and nothing inside but warm light.
Constant: the lantern head with two glowing windows for eyes and a curved slot for a smile, the open door, and a wildflower in one hand. He grows larger and better made at each tier.
- t1 Newly built. A small patchwork body of dented scrap tin and copper, a battered tin lantern head, a fence-post club on one shoulder and a single wildflower.
- t2 Groundbreaker. A taller body of riveted copper with green verdigris bands, a large brass lantern head, an iron-banded great club, a small bird on the lantern roof and a wildflower.
- t3 Colossus. A towering body of polished brass and copper with engraved runes and a glowing furnace porthole in the chest, a lantern head as bright as a lighthouse with moths around it, a great hammer with a stone head, a bird's nest on his shoulder and a bunch of wildflowers.
Files: tiers/kenny-t1.webp, tiers/kenny-t2.webp, tiers/kenny-t3.webp.

Basher. The mad cleric. Human Cleric. New on 6 December. Mine: a little old cleric with a thick Cornish accent, a little mad and crazy, with two tiny pet dogs that follow her everywhere. Human, her look and her specialisation are proposals. She is in no earlier file. Add her to the companion roster and to the World Bible from this entry.
Constant: a tiny, wiry old woman in her seventies with a wild cloud of white hair, bright eyes and a huge gleeful grin. A blunt weapon far too big for her, and never a blade. Two tiny scruffy dogs at her heels at every tier, one sandy and one black and white.
- t1 Novice cleric. A patched grey wool habit, odd striped socks above sturdy boots, a wooden cudgel on her shoulder, a small round wooden shield with a white eight-pointed star on her back and a tin lantern at her belt. The dogs sit at her feet and look up at her.
- t2 Cleric. A mail hauberk under a white tabard with cobalt trim and a silver star, a steel flanged mace on her shoulder, a round star shield, a silver censer trailing pale blue smoke and a crooked steel cap. The dogs wear tiny blue and white tabards.
- t3 High cleric. Silver-trimmed mail and breastplate under a white and cobalt mantle, a mace with a glowing star for a head raised high, a blazing star shield, a ring of star-lights around her and pale blue hexagons of light under her feet. The dogs wear tiny silver armour and glowing collars.
Files: tiers/basher-t1.webp, tiers/basher-t2.webp, tiers/basher-t3.webp.
Her voice. She speaks in a thick Cornish accent. Write her lines in dialect in the content files. Useful words: "my lover", "my handsome", "proper job", "dreckly", "wasson", "giss on". She is mad in the fearless, gleeful sense. Keep her warm and funny, and never a figure of pity.
Her dogs. They are part of her art and her map token. They are not separate units. They have no names yet. Refer to them as "the dogs" until I give names.
Proposed trait: Yappers. Her dogs bark at hidden enemies, so a stealthed enemy next to her is revealed. Cost: Basher herself gains nothing from stealth.

The Chronicler. The story guide. No race, class or tiers.
A lean man in his seventies with a bald crown, wild white hair at the sides, a large white moustache, round brass spectacles and a dry half-smile. A long oxblood travelling coat over a navy waistcoat with brass buttons, a teal scarf, a satchel full of sealed dispatches, a quill behind his ear, a campaign ledger under one arm and a sealed envelope in his hand. A small brass star-chart device hangs from his belt.
Files: chronicler/figure.webp, chronicler/head-wry.webp, chronicler/head-stern.webp, chronicler/props.webp.
</cast>

<asset_pack>
marks-gambit-art-pack.zip unpacks to four folders, one manifest and a copy of this file.

tiers/. 45 files, 4.7 MB. One figure per file, cut from the progression sheets. WebP, 1024 px tall, 362 to 686 px wide, 54 to 186 KB each. Named subject-t1.webp, subject-t2.webp and subject-t3.webp for these fifteen subjects: mark, jus, ety, ally, becks, izzee, kenny, basher, spellcaster, witchdoctor, warlock, druid, rogue, paladin, monk.

races/. 8 files, 0.4 MB. One figure per race, cut from the two race lineups. WebP, 864 px tall. human.webp, elf.webp, dwarf.webp, starborn.webp, forgeborn.webp, dragonblood.webp, dark-elf.webp, orc.webp.

chronicler/. 4 files, 0.3 MB. WebP. figure.webp, head-wry.webp, head-stern.webp, props.webp.

sheets/. 19 files, 9.6 MB. The full painted sheets as JPEG. Progression sheets are 1536 by 1024 px. The three lineups are 1536 by 864 px. mark.jpg, jus.jpg, ety.jpg, ally.jpg, becks.jpg, izzee.jpg, kenny.jpg, basher.jpg, chronicler.jpg, spellcaster.jpg, witchdoctor.jpg, warlock.jpg, druid.jpg, rogue.jpg, paladin.jpg, monk.jpg, races.jpg, races-new.jpg, classes.jpg.

art-manifest.json, version 2. One record per subject with race, class, specialisation, character name where there is one, and three tier records. Each tier record holds the file path, width, height, size in KB, a display label and alt text. The specialisation is null for the five new classes. The manifest also holds the race files, the Chronicler files and the order of figures in the three lineups.

Where to put them.
- Ship tiers/, races/ and chronicler/ with the game. That is 57 files and 5.4 MB.
- Keep sheets/ in the repo for reference, outside the deployed site. They are the source for any new cut.
- Move the manifest into the config folder beside the other data files. Write a schema for it and validate it like every other data file.
- Follow the repo's own layout. Record the paths you choose in docs/assumptions.md.

Notes on the files.
- Every image keeps its parchment ground. None has transparency. Show them on parchment cards, where the ground matches the dispatch look. Leave background removal for a later item.
- Tile widths differ because a level 20 figure is wider than a level 1 figure. Lay out by height and let the width follow.
- Race tiles hold their true relative heights within each lineup. Show all eight at one shared tile height so the dwarf stays short and the orc stays huge.
- Progression tiles are not to scale against each other. Each figure fills its own tile, so Izzee the dwarf stands as tall in her tile as Kenny does in his.
- On the druid and monk sheets the figures overlap. Claude cleared the neighbour's stray parts from those tiles and filled the gaps with parchment. The full sheets are untouched.
- The single class figures are not cut from the class lineup, because the figures overlap. Use each class's own t2 tile to stand for the class.
</asset_pack>

<where_art_appears>
In priority order. The first four matter most for the birthday release.
1. Hero sheet and character card. Show the hero's tile for the current tier.
2. Creator screen. The race step shows the eight race tiles. The class step shows each class by its t2 tile, with the three tiers side by side for the selected class so the player sees what the hero becomes. Quick start shows Mark at t1.
3. Party screen and companion roster. Show each companion's tile at the tier that matches the party's level.
4. The Chronicler. Use head-wry for most lines and head-stern for a costly win or a defeat. Use figure for the opening, the level 10 choice and the handover of my letters. Use props as decoration on dispatches.
5. The tier change. At level 10 and at level 20 the Chronicler presents the hero's new look on a dispatch card. One tap skips it. It respects the reduced-motion setting.
6. Locked content. A race or class that is still behind the "Coming in the next expansion" card shows its art on that card. The art is ready before the rules are.
7. Debrief and Hall of Commanders. A small crop of the hero's current tile beside the score.
8. The map. SVG tokens only. No painted art.
9. Turn reports. Typewriter type only. No painted art.
</where_art_appears>

<technical>
- Look up art through the manifest. No screen holds a file path of its own.
- Tier lookup lives in core/ as a pure function of level: t1 below 10, t2 from 10 to 19, t3 at 20. Test it.
- Every image element carries its width, its height and the alt text from the manifest.
- Loading. The game shell paints first. Art loads after first paint and never blocks play. Keep the three-second target in MASTER-BRIEF.
- Offline. Cache art with the service worker as it loads. After first paint, warm the cache with the hero's three tiles, the current companions' tiles, the Chronicler files and the race tiles. A missing image offline falls back to the crest card under fallbacks.
- Budget. Every shipped image stays under 200 KB. The 57 files total 5.4 MB today. Raise the question with me before the shipped art passes 12 MB.
- Treat the manifest as untrusted data like every other content file. Validate it against its schema and escape every string from it.
- Put painted art behind a feature flag until it passes the checks at the end of this file. Main stays playable with the flag off.
- A replaced image keeps its file name. A new image adds a record to the manifest and raises the manifest version.
- Race and class names reach the screen from one string each in the content files. A rename is then one edit.
</technical>

<fallbacks>
Fifteen painted progressions exist. The game allows far more combinations. When a hero or unit has no exact art, look up in this order and stop at the first match.
1. The same race, class and specialisation.
2. The same class and specialisation in another race.
3. The same class in any specialisation.
4. The race tile.
5. A parchment crest card: the class colour, the class crest in SVG and the character's name.

The five new classes are painted with no specialisation. That art counts as an exact match for every specialisation of the class on the painted race, until a specialisation gets art of its own.

Sketch treatment. Any art from steps 2 to 4 stands in for something else, so show it as a sketch from the Chronicler's ledger: greyscale with a light sepia tint. Full colour means the art matches the character. This keeps my rule that a player tells race and class by looking, because the game never passes a stand-in off as the real thing.

Write every miss to docs/art-requests.md with the race, class, specialisation and tier, and where the player sees it.
</fallbacks>

<coverage>
Painted now.
- Races: all eight, at novice level, in one kit.
- Classes: all fourteen have one full progression. The first nine also stand together at t2 in the class lineup.
- Specialisations with a progression: Arcane, Chronomancer, Soldier, Angelic, Hexer, Desolation, Groundbreaker, Aegis, Scout. Becks adds a second Warrior look.
- The Chronicler.

Not painted yet.
- Eighteen specialisations of the first nine classes.
- The fifteen specialisations of the five new classes, beyond the one class look each.
- Every class on a race other than the one it was painted on.
- Enemy forces.
- Warlock minions for Suffering and Malice, Demonbinder demons, Naturalist beasts and Transfiguration forms, including the starting beasts and forms of the three new races.
- Mounts, including the four rare combat mounts.
- Gear, missions, the travel map and the title screen.
</coverage>

<request_list>
I get new art made in my art chat with Claude and bring the files here. Each image spends credits on my Figma account, so the order matters. Keep docs/art-requests.md in this order and I will work down it.
1. Mark's path. Wizard, Arcane, on the other seven races. Then Elemental and Transfiguration on Human.
2. Any companion in the World Bible roster with no sheet, and any repaint where the World Bible differs from a proposal under cast.
3. Enemy units for missions 1 and 2.
4. The remaining specialisations in build queue order: Warrior Tank and Berserker, Priest Unholy and Crusader, Ranger Marksman and Naturalist, Warden Controller and Defender, Warlock Suffering and Malice, Spellcaster Illusionist and Spellbreaker, Titan Bones and Earthshaper, Witch Doctor Necromancer and Demonbinder. Then the new classes once I approve their specialisations.
5. Minions, beasts, demons and Transfiguration forms.
6. Mounts.

Write each request the way the tiers are written under cast: race, class, specialisation, what stays constant, then t1, t2 and t3 in one sentence each. Check each request against the gear limits before it goes on the list.
</request_list>

<known_issues>
- The people's first working name. MASTER-BRIEF bans names from Dungeons and Dragons, and that first name is the name of a playable race in that game. The design itself is original. Default: keep it as a working name behind one string. I will decide the final name. It matters most for the book, which goes on public sale.
- Dark Elf and Orc are common fantasy words. Keep the designs to what this file describes.
- Close kits. The Cleric and the Paladin sit near the Priest's Crusader. The Druid sits near the Ranger's Naturalist and the Wizard's Transfiguration. The Rogue sits near the Ranger's Scout. The defaults in new_rules keep them apart. Flag any overlap the balance pass finds.
- Becks and the Berserker rule. MASTER-BRIEF limits the Berserker to two-handed weapons. Becks carries a shield at every tier. Default: she plays as a Soldier with a berserker look. The gear-limit tests stay as they are. I will decide whether to add an exception.
- Proposals. Race, class and specialisation for Jus, Ety, the Ally and Kenny are Claude's proposals. So are Human and Arcane for Mark, Human for Becks, Angelic for Izzee, and Human and Exorcist for Basher. The art chat had no sight of the World Bible.
- Faces are invented. I have not asked for likenesses yet.
- Basher's shield is round at t1 and t2 and kite-shaped at t3.
- The Rogue at t2 wears a small hand crossbow at the hip. It is decoration. The Rogue default has no crossbow.
- The Titan in the class lineup is a stone-grey giant. Kenny is a copper construct. Both are valid Titans.
- The Warrior in the class lineup carries a red shield with a lion. The party crest is the brass hexagon and star on teal, as on Ety. Use Ety's crest wherever the party banner shows.
- The Ally's level 20 helm has a crest. His visor is still closed.
- The art is AI-generated. An image model made each sheet in one pass on 6 December 2026, through my Figma account. Claude cut the sheets into tiles and cleared overlaps on two of them. Say so plainly if the game ever shows credits.
- Working names in MASTER-BRIEF stay working names here: Spellcaster, Demonbinder, Hexer, Malice, Earthshaper, Aegis. Every specialisation name in new_rules is a working name too.
</known_issues>

<map_tokens>
Keep the token scheme the game already uses. If it has none, use shape for role and colour for class.
- Tank: a square or shield shape. Healer: a cross. Damage: a diamond or triangle. Hero: a circle with a brass ring.
- Colours for the first nine: Wizard navy, Spellcaster plum, Warrior steel with the tabard colour, Priest ivory, Witch Doctor bog green, Warlock black with ember orange, Titan copper, Warden indigo, Ranger forest green.
- Colours for the new five: Druid russet, Rogue charcoal with wine red, Cleric white with a cobalt ring, Paladin crimson, Monk ochre.
- One simple glyph per class inside the shape: armillary ring, hourglass, sword, sun, mask, flame, hammer, hexagon, arrow, then leaf, dagger, eight-pointed star, flame in a hexagon, and ring.
- Fourteen colours crowd the wheel, so the glyph carries the class. Check each pair that sits close: Cleric and Priest, Rogue and Warlock, Druid and Titan, Wizard and Warden.
- Basher's token shows two small dots at its foot for the dogs.
Tokens stay readable at 44 px and in greyscale.
</map_tokens>

<title_screen>
Eight cover options exist on my design canvas: four directions, each as a game cover and a book cover. A is Strategy Table. B is Sealed Dispatch. C is Long Ridge. D is Pulp Paperback. I have not chosen one. Keep the current title screen and build nothing new for it from this file.
</title_screen>

<draft_lines>
Claude wrote these lines. I have not approved them. Hold them in the content files as drafts, marked as drafts, and show none of them to the player until I approve.

Card notes in the Chronicler's voice.
- Mark. "Plans ten years ahead and improvises the next ten minutes. It works."
- Jus. "Often overlooked, and the best judge of character at the table."
- Ety. "Holds the line, with Izzee at his shoulder."
- The Ally. "He asked me to leave his name out. I have left everything else in."
- Becks. "The Ally raises the ward and Becks goes through the gap."
- Izzee. "The dwarf healer who keeps Ety on his feet."
- Kenny. "The lights are on and nobody is home. Everyone adores him."
- Basher. "Little, old, Cornish and quite mad. Where she goes, the two dogs go."
- The Chronicler. "Has read every campaign and lost a few."

Basher's own lines, in dialect.
- At the start of a battle. "Wasson, my lovers. Blessings first, bashings after."
- After a win. "Proper job. Told 'ee I'd sort 'un dreckly."
- When ordered to hold her hex. "Giss on. I never stood still in me life."
- When an enemy surrenders, to the dogs. "Leave 'un be, you two. He's had enough."
</draft_lines>

<questions_for_matt>
Ask these once, in one message, and keep building.
- Which sheets I want changed.
- The correct race, class and specialisation for Mark, Jus, Ety, the Ally, Becks, Izzee and Kenny, checked against the World Bible.
- Basher: her race, her specialisation, and the names and breeds of her two dogs.
- The final name for the dragon people. It is Dragonblood, decided on 7 December 2026.
- The new classes: approve the three specialisations for each, or give me yours.
- The new races: approve the leans, traits, starting beasts and forms, or give me yours.
- Becks: a Soldier with a berserker look, or an exception that lets a Berserker carry a shield.
- Likenesses: age, hair and build for each person, or invented faces as now.
- The sketch treatment for stand-in art: keep it or change it.
- The draft lines: approve, edit or drop.
- The cover direction: A, B, C or D.
- How many more images I will fund.
</questions_for_matt>

<status_updates>
Add one line to each three-line status in MASTER-BRIEF: the art gaps. Give the number of stand-ins in use and the top three entries in docs/art-requests.md.
</status_updates>

<definition_of_done_additions>
For the birthday release, on top of MASTER-BRIEF:
- Every file named in the manifest exists, and every shipped art file is named in the manifest. A test proves it.
- Every visible race, class, companion and guide appearance resolves to an image or to a stated fallback. No broken image shows anywhere.
- The hero's portrait changes at level 10 and at level 20. A test proves the tier lookup.
- Every stand-in shows the sketch treatment. Every exact match shows full colour.
- Every image carries alt text from the manifest.
- First load meets the three-second target with art deferred.
- The game plays offline after the first visit, with the current save's art available.
- Map tokens differ by shape as well as colour.
- No flat vector character figure shows where a painted one exists.
- No art breaks an armour or weapon limit without an entry in known_issues.
- No new race or class is playable until it passes the same checks as the rest. Until then it shows as a locked card with its art.
</definition_of_done_additions>

<reference>
- Painted on 6 December 2026 in two batches: thirteen sheets, then six. Nineteen sheets in all. The tool reported the image model as gpt-image-2.5-flare.
- The same nineteen sheets sit in a Figma file in my drafts named "Mark's Gambit character art".
- My design canvas holds the sheets and the eight covers: https://claude.ai/artifact/MsHckHR6RfU9pMyuBM3MxU. It is private to my account.
- The first, rejected art was flat SVG. Two of the eight covers, C and D, still use those figures as silhouettes.
</reference>

</art_brief>
