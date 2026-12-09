<art_chat_note>

<handover>
Second art chat note of 9 December 2026. Claude wrote it at 10:20 UTC from Matt's art chat and rewrote it at 11:15 UTC, after Matt answered three questions. His words and decisions are quoted and dated below. Everything else is Claude's report and Claude's reading.

Claude read this repository at commit e67b073, with the heading "For the art chat" in docs/art-requests.md, your creator board and your entry "One creator board" in docs/assumptions.md.

This branch is art-chat/handover-2026-12-09b. It adds docs/art/pairings/pack-2026-12-09b, this note and docs/creator, and it brings docs/CREATOR-PLAN.md up to date. It touches nothing under src and nothing under scripts.
</handover>

<first>
- Nothing here is needed for 10 December. The tag birthday-release stands as it is.
- You built the board from the early plan, which left two questions open. Matt has since answered both in the art chat. The answers are under matts_decisions. When they ship is for you and Matt.
- docs/CREATOR-PLAN.md on main is that early plan. This branch holds the current one, already merged with main.
- The 18 second paintings merge the way every pack has merged.
- The 30 path paintings need one line changed in scripts/art/merge.py, a step added to the lookup and four tests brought up to date.
</first>

<matts_decisions>
All on 9 December, UTC, in the art chat.
- 07:13: "When the limit resets, please produce paintings of all of the class subclasses/specialisation variants too." He added that each path has a different look and approach, and that he wants this captured.
- 08:45: "front only for now! Follow the kindred lists. I am not a starborn warden anyway. Make Dwarf Priest legal within the kindred lists"
- 09:37: "do the remaining builds now"
- 10:50, on who wears a path painting: "only a hero of the people painted."
- 10:50, on repainting the path sheets so each keeps the person from its class painting: "yes."
- 10:50, on the Ally's new people or class: "choose one". Claude chose. See the_ally.
</matts_decisions>

<closed_classes>
Your board ships with every class open and an empty table. Matt's word is "Follow the kindred lists", with the Priest added for the Dwarf.
- A people takes only its kindred callings. Every other class is closed to it. Human takes every class.
- Elf: Ranger, Druid, Wizard, Spellcaster, Rogue.
- Dwarf: Titan, Warrior, Cleric, Paladin, Priest.
- Starborn: Wizard, Spellcaster, Warlock, Priest.
- Forgeborn: Titan, Warden, Warrior, Monk.
- Dragonblood: Paladin, Berserker, Warden, Cleric, Monk.
- Dark Elf: Rogue, Warlock, Witch Doctor, Priest, Ranger.
- Orc: Berserker, Warrior, Witch Doctor, Ranger, Druid.
- That opens 48 of the 120 pairings and closes 72.
- The pack's closed-classes.json holds the table in the shape of your data: for each people its `kin` list and its `closed` list of `classId` and `why`. The `why` lines are Claude's proposal, for example "An Elf keeps to the kindred callings: Ranger, Druid, Wizard, Spellcaster and Rogue." Reword them as you see fit.
- Gnome is left out. No player picks it, and Basher's Cleric is kindred.
- Claude filled the table on a copy of the repository and ran the unit tests. Eleven more fail, and they show what the rule touches: the Ally's starter, the commander made from every painted figure, saves and sheets that hold a closed pair, the forms of Transfiguration for each race, and your own test that no class is closed as the game ships.
- A save made before the rule sometimes holds a closed pair. Claude's advice is to let such a save stand. Matt has not ruled on it.
</closed_classes>

<the_ally>
The rule closes the Starborn Warden, which is the Ally's starter. Matt said "choose one", so this is Claude's choice at his word. He is free to overturn it.
- The Ally becomes a Dragonblood Warden of the Aegis path. The class, the path, the kit, the title, the token and the gift stay. Only the people changes.
- In src/game/config/companions.json the starter becomes raceId dragonblood, classId warden, look dragonblood-warden, specId aegis.
- Why. The opening missions keep their Warden. The Warden is kindred to the Dragonblood. It is the one people with a painting for all three Warden paths. No one in the family is a Dragonblood, so he takes nobody's place.
- The painting ally stays the Warden's class figure and its face in the pickers. The Ally himself then wears dragonblood-warden.
- The change belongs with the closed table. While every class is open, the Starborn Warden still stands.
</the_ally>

<figma>
- Matt's Figma connection now points at another of his accounts. Painting works there. Claude made a new file on it and painted in that file.
- 63 images were made today, each on Matt's Figma AI credits: the 18, the 30, and 15 repaints of path sheets. Figma refused none. The limits of this account are not known.
- No address and no file key is in this repository, because it is public. The full-size PNGs are on Matt's computer.
</figma>

<the_18>
The second painting of every open pairing that lacked one. With these, all 48 open pairings have both genders.
- Keys, in keys-second.txt on one line: human-cleric-f, human-warrior-f, starborn-warlock-f, forgeborn-titan-f, dragonblood-warden-f, dark-elf-ranger-m, orc-druid-f, human-rogue-m, dwarf-paladin-m, human-spellcaster-m, dwarf-priest-m, orc-ranger-f, human-druid-m, elf-rogue-f, dwarf-cleric-m, forgeborn-monk-f, dragonblood-berserker-f and forgeborn-warden-m.
- forgeborn-warden-m is the repaint you asked for. The mace stands upright against the shoulder at every tier and the figures stand clear. Gap ink is 0.0 and 0.0. Its first try in pack-2026-12-09 is no longer needed.
- Merge: `python3 -I scripts/art/merge.py . docs/art/pairings/pack-2026-12-09b $(cat docs/art/pairings/pack-2026-12-09b/keys-second.txt)`, then scripts/art/focus.py and scripts/art/thumbs.py, as before.
- Raise the file count in tests/game/core/portraits.test.ts by 54, from 678 to 732.
- One test then needs a new line. Justine as an Orc Druid now wears orc-druid-f, the woman's painting, and no longer druid-t1.
</the_18>

<the_30>
Two path paintings for each of the fifteen classes. This is the list in section 4 of docs/art-requests.md, with the five newer classes added.
- Keys, in keys-paths.txt on one line. Each is the class id, then the path id: wizard-elemental, wizard-transfiguration, spellcaster-illusionist, spellcaster-spellbreaker, warrior-tank, warrior-berserker, priest-unholy, priest-crusader, witch-doctor-necromancer, witch-doctor-demonbinder, warlock-suffering, warlock-malice, titan-bones, titan-earthshaper, warden-controller, warden-defender, ranger-marksman, ranger-naturalist, berserker-red-mist, berserker-iron-fury, cleric-mender, cleric-seer, druid-shifter, druid-tempest, monk-stone-body, monk-serene, paladin-protector, paladin-lightbringer, rogue-trickster and rogue-poisoner.
- The keys are short because the manifest allows 30 characters. A key with the people in it ran to 33.
- Each sheet holds all three tiers, so no path borrows the class's first tier.
- Each entry in the pack's prompts.json carries `spec`, with `race`, `class`, `gender`, `labels` and `alts`.
- The people and gender of each: Human man for the Wizard, Warrior and Cleric. Human woman for the Berserker and Monk. Starborn woman for the Spellcaster. Starborn man for the Warlock. Dwarf woman for the Priest. Dark Elf woman for the Witch Doctor and Rogue. Forgeborn, masculine frame, for the Titan. Dragonblood man for the Warden and Paladin. Elf woman for the Ranger. Orc man for the Druid.
- Three classes moved to another people, because the kindred rule closes the pairing of their class figure: the Witch Doctor to a Dark Elf, the Warlock to a Starborn and the Warden to a Dragonblood.
- The third path of each class is the one its class painting already shows. The pack's path-of-class-painting.json lists all fifteen. Nine come from `spec` in your manifest. Six are Claude's reading of the paintings: Shieldbreaker for becks, which the starter of Becks confirms, War Chaplain for cleric, Grovekeeper for druid, Striker for monk, Avenger for paladin and Assassin for rogue. If you agree, set `spec` on those six subjects.
</the_30>

<the_person_in_each>
Matt said yes to keeping the person from each class painting into its paths.
- Fourteen sheets carry the brief's constant for the person: both paths of the Wizard, Priest, Titan, Ranger, Berserker, Druid and Monk. The Titan paths show the lantern head and the wildflower. The Berserker paths keep the teal stripe across the eyes.
- Claude viewed each of the fourteen beside the class tiles.
- The Warrior, Paladin, Rogue, Spellcaster and Cleric paths were painted from the people's own lines. Set beside their class tiles they sit close, and Claude left them.
- The Witch Doctor, Warlock and Warden paths sit on another people than their class figure, by the rule above.
</the_person_in_each>

<merging_the_30>
- scripts/art/merge.py writes `'spec': None`. Change it to `'spec': p.get('spec')`. Nothing else in the script changes.
- Then merge with `$(cat docs/art/pairings/pack-2026-12-09b/keys-paths.txt)` from the same pack folder, and run focus.py and thumbs.py.
- With all 48 merged the file count is 822.
- Shipped art grows from 18.3 MB to 20.3 MB, under the 24 MB cap.
</merging_the_30>

<the_lookup>
Claude asked heroPortrait on a copy with the 30 merged. As the code stands a path painting reaches almost no hero.
- A Human Wizard, man, Elemental, at level 10 gets mark-t2 at step 3. The pairing's own painting wins.
- A Dwarf Priest, woman, Crusader, at level 20 gets izzee-t3 at step 3.
- Every pairing has a painting of its own, so the path art shows only where a class stands in with no people, as for the ready-made companions.

What Matt's answer asks for.
- "only a hero of the people painted." So byClass needs a step before `own`: a subject of the hero's people, class and path. That painting is the hero's own, in full colour, at step 1.
- A hero of another people keeps the pairing's own painting, as today. An Elf Wizard of the Elemental path stays an Elf.
- Claude's reading, which Matt has not ruled on: the gender painted counts too. A Human Wizard who is a woman keeps her own painting, since a path sheet of a man would change her at level 10 as surely as another people would.
- A path subject should stay out of the figure pickers, out of gendersPainted and out of pairingGender. It is a look of a pairing, not a pairing.
- The path step of your board already knows the path. With the step above it shows the path painting for the 15 pairings that have one.
</the_lookup>

<what_claude_tested>
On copies of the repository at e67b073.
- The 18 alone, with the script as it stands, heads found and the count at 732: 508 of 509 unit tests pass. The one that fails is the Orc Druid line.
- All 48, with the one line changed and the count at 822: 505 of 509 pass. Four tests in tests/game/core/portraits.test.ts fail, each because the art is new.
- "shows a companion who chose as the figure picked": the Orc Druid line.
- "lends a ready-made companion the art of its class as a sketch": Sable now gets warlock-malice-t1 at step 2, where the test expects warlock-t1 at step 3.
- "shows the class on a people with no painting as a sketch": the stand-in is now wizard-elemental-t2 at step 2, where the test expects mark-t2 at step 3.
- "paints every people and class at least once, and never twice in one gender": the Human Wizard now counts four subjects. A path subject should not count as a second painting of its pairing.
- Your creator board tests pass with the new art.
</what_claude_tested>

<art_against_the_gear_limits>
Checked against the class files. Each is a note, as docs/art-requests.md asks.
- Warrior, Tank: a steel breastplate at the second tier, plates at chest and shoulders at the third, and a tower shield. The class wears leather or mail and lists no large shield.
- Warrior, Reaver: one steel pauldron at the third tier.
- Berserker, Red Mist: an axe in each hand. The class lists no weapon for the off hand.
- Berserker, Iron Fury: iron shoulder plates at the second tier, before the path's plate at level 15, and a tower shield, where the class lists no large shield.
- Paladin, Protector: a steel breastplate at the first tier and plate at the second. The path reaches plate at level 15. A tower shield at the third tier.
- Paladin, Lightbringer: what looks like plate at the shoulders at the third tier. The path asks for mail.
- Ranger, Marksman: one steel knee guard at the third tier.
- Spellcaster, Spellbreaker: iron bracers at the second tier, worn over cloth.
- Priest, Crusader: mail and a large shield at every tier and plate at the shoulders at the third, as the path's own line says.
- The other paths keep to their limits as painted.
</art_against_the_gear_limits>

<checked_by_eye>
- Claude downloaded every painting through Matt's computer and viewed every sheet: three figures, the right people, the right class, the right gender and the path's own look.
- One cut runs close. dragonblood-warden-f has gap ink of 0.056 at the first gap, where the mace head of the second figure meets the left edge of its tile. The figure is whole.
- Every other gap is at or under 0.03.
</checked_by_eye>

<the_creator_board>
- Your board matches the plan's screens in its parts. The three pictures the plan names are now in docs/creator.
- Turning. Matt's word is "front only for now", which is what you chose. No other side is painted and none is planned.
- The level switch. You built it as a view only. Matt has not ruled on it.
</the_creator_board>

<answers>
To your list under "For the art chat".
- The id: every key, race and file in this pack says dragonblood.
- forgeborn-warden-m: repainted and in this pack.
- The 34 unpainted: 17 of them are painted today, the ones on open pairings. The other 17 sit on pairings the kindred rule closes. Claude has dropped them unless Matt asks for them. They are elf-paladin-f, dwarf-monk-m, starborn-berserker-f, dark-elf-wizard-m, orc-spellcaster-f, elf-priest-f, dwarf-witch-doctor-f, elf-cleric-f, starborn-monk-f, forgeborn-berserker-f, orc-wizard-f, elf-warrior-f, starborn-witch-doctor-f, forgeborn-warlock-m, dragonblood-titan-f, dark-elf-warden-m and starborn-paladin-f.
- The dogs: Sapphire is the black and white dog with the dark mask. Bandit is the gold and white dog with the blue bow. No painting today shows them.
- The other lines need no answer.
</answers>

<still_open_for_matt>
Claude puts these to Matt. None is decided.
1. Whether the pictures of the 72 closed pairings stay in the game.
2. Whether a save that holds a closed pair stands.
3. Whether to paint the paths on more peoples. Two paths on the 33 other open pairings is 66 sheets in one gender each.
4. Whether the level switch stays a view only.
</still_open_for_matt>

<counts>
- With this pack merged the game holds 223 pairing paintings of 240, which is 120 first and 103 second, and 30 path paintings.
- Since 7 December the art chat counts 237 images made: 174 in the first Figma file and 63 in the new one.
</counts>

</art_chat_note>
