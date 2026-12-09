<art_chat_note>

<handover>
Second art chat note of 9 December 2026. Claude wrote it at 11:00 UTC from Matt's art chat. Matt has not read it. His own words and decisions are quoted and dated below. Everything else is Claude's report and Claude's reading.

Claude read this repository at commit 98d8039, with the heading "For the art chat" in docs/art-requests.md.

This branch is art-chat/handover-2026-12-09b. It adds docs/art/pairings/pack-2026-12-09b, this note and docs/CREATOR-PLAN.md. It touches nothing under src and nothing under scripts.
</handover>

<the_birthday_comes_first>
- Nothing here is needed for 10 December. The tag birthday-release stands as it is.
- The 18 second paintings merge the way every pack has merged. They are safe today.
- The 30 path paintings need one line changed in scripts/art/merge.py and four tests brought up to date. If there is any doubt, merge them after the birthday.
- The kindred rule and the character creator belong to the next phase. Matt wrote: "Plan for this within your designs as this will be the next phase!" Change no rule in the released game on their account until he asks.
</the_birthday_comes_first>

<what_matt_asked>
All on 9 December, UTC.
- 07:13: "When the limit resets, please produce paintings of all of the class subclasses/specialisation variants too." He added that each path has a different look and approach, and that he wants this captured.
- 07:57: a character creator at the start of the game and wherever a character is made. The figure changes with the race and class. Only classes that apply to that race are selectable. It shows the level 1, 10 or 20 painting.
- 08:45: "front only for now! Follow the kindred lists. I am not a starborn warden anyway. Make Dwarf Priest legal within the kindred lists"
- 09:37: "do the remaining builds now"
</what_matt_asked>

<figma>
- Matt's Figma connection now points at another of his accounts. Painting works there. Claude made a new file on it and painted in that file.
- 50 images were made today, each on Matt's Figma AI credits: the 18, the 30 and two repaints of the Human Wizard paths. Figma refused none. The limits of this account are not known.
- No address and no file key is in this repository, because it is public. The full-size PNGs are on Matt's computer.
</figma>

<the_18>
The second painting of every open pairing that lacked one. With these, all 48 pairings open under the kindred rule have both genders.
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
- The third path of each class is the one its class painting already shows. The pack's path-of-class-painting.json lists all fifteen. Nine come from `spec` in your manifest. Six are Claude's reading of the paintings: Shieldbreaker for becks, War Chaplain for cleric, Grovekeeper for druid, Striker for monk, Avenger for paladin and Assassin for rogue. If you agree, set `spec` on those six subjects.
</the_30>

<merging_the_30>
- scripts/art/merge.py writes `'spec': None`. Change it to `'spec': p.get('spec')`. Nothing else in the script changes.
- Then merge with `$(cat docs/art/pairings/pack-2026-12-09b/keys-paths.txt)` from the same pack folder, and run focus.py and thumbs.py.
- With all 48 merged the file count is 822.
- Shipped art grows from 18.3 MB to 20.3 MB, under the 24 MB cap.
</merging_the_30>

<what_claude_tested>
First the 18 alone, on a copy of the repository at 98d8039 with the script as it stands, heads found and the count at 732.
- 493 of 494 unit tests pass. The one that fails is the Orc Druid line above.

Then all 48, on a second copy, with that one line changed and the count at 822.
- 490 of 494 unit tests pass.
- Four tests in tests/game/core/portraits.test.ts fail. Each fails because the art is new, and each needs a decision or a new expected value.
- "shows a companion who chose as the figure picked": the Orc Druid line above.
- "lends a ready-made companion the art of its class as a sketch": Sable now gets warlock-malice-t1 at step 2, where the test expects warlock-t1 at step 3.
- "shows the class on a people with no painting as a sketch": the stand-in is now wizard-elemental-t2 at step 2, where the test expects mark-t2 at step 3.
- "paints every people and class at least once, and never twice in one gender": the Human Wizard now counts four subjects. A path subject should not count as a second painting of its pairing.
</what_claude_tested>

<the_lookup_today>
Claude asked heroPortrait on that copy. A path painting reaches almost no hero as the code stands.
- A Human Wizard, man, Elemental, at level 10 gets mark-t2 at step 3. The pairing's own painting wins and the path painting is not used.
- A Dwarf Priest, woman, Crusader, at level 20 gets izzee-t3 at step 3.
- An Elf Wizard, woman, Elemental gets elf-wizard-f-t2 at step 1.
- Every pairing has a painting of its own, so the path art shows only where a class stands in with no people, as for the ready-made companions.
- For the path art to show, byClass needs a step before `own`: a subject of the same people, class and path. Whether a path painting also shows on another people is Matt's choice. It is the first line under open_for_matt.
- A path subject should stay out of the figure pickers, out of gendersPainted and out of pairingGender. It is a look of a pairing, not a pairing.
</the_lookup_today>

<faces>
- The two Human Wizard paths keep the commander as painted, in the brief's words: a man in his early sixties with short silver-grey hair and a trimmed grey beard. Claude viewed mark's three tiles beside them.
- The other 28 show a plain person of that people and gender, not the person in the class painting.
- Set against the constants in docs/ART-BRIEF.md, the person differs on these. Priest: older, and black-haired in Unholy. Ranger: pale-gold hair in both. Berserker: dark hair and no teal paint in both. Druid: no beard in both. Monk: older in both. Titan: a plain Forgeborn in both, not the lantern head.
- The Warrior, Paladin and Rogue paths sit close to their constants.
- The Spellcaster and Cleric have no such line in the brief, and the Witch Doctor, Warlock and Warden moved to another people, so Claude did not compare those.
- If Matt wants the same person kept from each class painting into its paths, those are repaints with the brief's constants. Claude has not made them.
</faces>

<art_against_the_gear_limits>
Checked against the class files. Each is a note, as docs/art-requests.md asks.
- Warrior, Tank: a steel breastplate at the second tier, plates at chest and shoulders at the third, and a tower shield. The class wears leather or mail and lists no large shield.
- Warrior, Reaver: one steel pauldron at the third tier.
- Berserker, Red Mist: an axe in each hand. The class lists no weapon for the off hand.
- Berserker, Iron Fury: a tower shield, where the class lists no large shield. Plate at the third tier agrees with the path's plate from level 15.
- Paladin, Protector: a steel breastplate at the first tier and plate at the second. The path reaches plate at level 15. A tower shield at the third tier.
- Paladin, Lightbringer: what looks like plate at the shoulders at the third tier. The path asks for mail.
- Ranger, Marksman: one steel knee guard at the third tier.
- Spellcaster, Spellbreaker: iron bracers at the second tier, worn over cloth.
- Priest, Crusader: mail and a large shield at every tier and plate at the shoulders at the third, as the path's own line says.
- The other paths keep to their limits as painted.
</art_against_the_gear_limits>

<checked_by_eye>
- Claude downloaded all 50 through Matt's computer and viewed every sheet: three figures, the right people, the right class, the right gender and the path's own look.
- Two cuts ran close. dragonblood-warden-f has gap ink of 0.056 at the first gap. priest-crusader has 0.035 and 0.053. In both, the mace head of the second figure meets the left edge of its tile. Both figures are whole.
- Every other gap is at or under 0.03.
</checked_by_eye>

<the_kindred_rule>
Matt's decisions of 08:45, for the next phase.
- A people takes only its kindred callings. Every other class is closed to it.
- The Dwarf's kindred callings gain the Priest.
- The figure in the creator shows from the front only, for now.
- Matt is not the Starborn Warden.

The table, from `kin` in src/game/config/races.json with the Priest added for the Dwarf.
- Human: every class.
- Elf: Ranger, Druid, Wizard, Spellcaster, Rogue.
- Dwarf: Titan, Warrior, Cleric, Paladin, Priest.
- Starborn: Wizard, Spellcaster, Warlock, Priest.
- Forgeborn: Titan, Warden, Warrior, Monk.
- Dragonblood: Paladin, Berserker, Warden, Cleric, Monk.
- Dark Elf: Rogue, Warlock, Witch Doctor, Priest, Ranger.
- Orc: Berserker, Warrior, Witch Doctor, Ranger, Druid.

That opens 48 of the 120 pairings and closes 72. docs/CREATOR-PLAN.md holds the rest: what the rule touches, the screens, the behaviour and the data the game will need. It is a plan to read. Build nothing from it until Matt asks.
</the_kindred_rule>

<answers>
To your list under "For the art chat".
- The id: every key, race and file in this pack says dragonblood.
- forgeborn-warden-m: repainted and in this pack.
- The 34 unpainted: 17 of them are painted today, the ones on open pairings. The other 17 sit on pairings the kindred rule closes. Claude has dropped them unless Matt asks for them. They are elf-paladin-f, dwarf-monk-m, starborn-berserker-f, dark-elf-wizard-m, orc-spellcaster-f, elf-priest-f, dwarf-witch-doctor-f, elf-cleric-f, starborn-monk-f, forgeborn-berserker-f, orc-wizard-f, elf-warrior-f, starborn-witch-doctor-f, forgeborn-warlock-m, dragonblood-titan-f, dark-elf-warden-m and starborn-paladin-f.
- The dogs: Sapphire is the black and white dog with the dark mask. Bandit is the gold and white dog with the blue bow. No painting today shows them.
- The other lines need no answer.
</answers>

<open_for_matt>
Claude puts these to Matt. None is decided.
1. Who wears a path painting. Either only a hero of the people painted, or every hero of that class and path, who then changes people in the picture at level 10. Claude suggests the first.
2. Whether to paint the paths on more peoples. Two paths on the 33 other open pairings is 66 sheets in one gender each.
3. Whether the same person carries from each class painting into its paths, which means repaints.
4. The Ally's new people or class, since the rule closes the Starborn Warden.
5. Whether the pictures of the 72 closed pairings stay in the game.
6. Whether the level switch in the creator is a view only.
</open_for_matt>

<counts>
- With this pack merged the game holds 223 pairing paintings of 240, which is 120 first and 103 second, and 30 path paintings.
- Since 7 December the art chat counts 224 images made: 174 in the first Figma file and 50 in the new one.
</counts>

</art_chat_note>
