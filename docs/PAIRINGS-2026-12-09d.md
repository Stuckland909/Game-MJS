<art_chat_note>

<handover>
Fourth art chat note of 9 December 2026. Claude wrote it at 14:33 UTC from Matt's art chat. Matt has not read it. His words are quoted and dated. Everything else is Claude's report.

Claude read this repository at commit a60cd14. This branch is art-chat/handover-2026-12-09d. It is built on art-chat/handover-2026-12-09c, because main at a60cd14 holds the painting titles of that branch and not yet its 12 sheets. So one merge of this branch brings both packs. It adds docs/art/pairings/pack-2026-12-09d and this note. It touches nothing under src and nothing under scripts.
</handover>

<what_matt_asked>
On 9 December, UTC.
- 13:21: "go for the full 162 sheets"
- 13:33: "Let's get all the others done now"
- 13:45: "for the painting titles, use a capital letter for the start of each word!"
- 15:05: "art cap is now 40mb, proceed"
</what_matt_asked>

<where_the_162_stand>
- 87 are painted, cut and checked: the 12 of pack-2026-12-09c and the 75 of this pack.
- 75 are still to paint. The image tool reached its daily limit at 14:23 UTC. It resets at 00:00 UTC.
- The 75 to come: the Dragonblood woman's Defender path, then every Ranger, Druid, Rogue, Cleric, Paladin, Monk and Berserker sheet. They follow as one more pack like this one.
</where_the_162_stand>

<the_75>
Two sheets a figure, one for each path the class painting does not show.
- Spellcaster, Illusionist and Spellbreaker: Human man, Elf woman, Elf man, Starborn man. 8 sheets.
- Warrior, Tank and Reaver: Human woman, Dwarf woman, Dwarf man, both Forgeborn frames, Orc woman, Orc man. 14 sheets. The Reaver's path id is berserker, as in the game.
- Priest, Unholy and Crusader: Human woman, Human man, Dwarf man, Starborn woman, Starborn man, Dark Elf woman, Dark Elf man. 14 sheets.
- Witch Doctor, Necromancer and Demonbinder: Human woman, Human man, Dark Elf man, Orc woman, Orc man. 10 sheets.
- Warlock, Suffering and Malice: Human woman, Human man, Starborn woman, Dark Elf woman, Dark Elf man. 10 sheets.
- Titan, Bones and Earthshaper: Human woman, Human man, Dwarf woman, Dwarf man, the feminine Forgeborn frame. 10 sheets.
- Warden, Controller and Defender: Human woman, Human man, both Forgeborn frames. 8 sheets. Then the Controller path alone for the Dragonblood woman. 1 sheet.
- Keys follow the scheme of the last note: class id, path id, then the people code with the gender letter joined to it. They sit on one line in keys-paths.txt.
- Each entry in prompts.json carries `spec`, `race`, `class` and `gender`. Titles start each word with a capital letter.
- Each sheet keeps the person of its pairing painting.
</the_75>

<merging>
- Pack c first: `python3 -I scripts/art/merge.py . docs/art/pairings/pack-2026-12-09c $(cat docs/art/pairings/pack-2026-12-09c/keys-paths.txt)`
- Then this pack: `python3 -I scripts/art/merge.py . docs/art/pairings/pack-2026-12-09d $(cat docs/art/pairings/pack-2026-12-09d/keys-paths.txt)`
- Then scripts/art/focus.py and scripts/art/thumbs.py, as before.
- Subjects go from 254 to 341. Path looks go from 30 to 117.
- The file count in tests/game/core/portraits.test.ts goes from 822 to 1083.
</merging>

<what_claude_tested>
On a copy of the repository at a60cd14, with both packs merged and the count at 1083. 508 of 514 unit tests pass. Each of the six that fail names a hero and expects the class painting, and that hero now has a path look of its own.
- "shows a painting of the same people and class in full colour, whatever the specialisation": the Orc Warrior on the Tank path now gets warrior-tank-orm.
- "paints a pairing of its own in full colour, whatever the specialisation, and lends it to no other people": the Dwarf Warrior on the Tank and Reaver paths now gets warrior-tank-dwm and warrior-berserker-dwm.
- "shows a path its own painting, for the people, class and gender painted and for no one else": the Human Wizard who is a woman now gets wizard-elemental-huf, as the last note said.
- "keeps a path painting out of every picker and every stand-in": the test counts 30 path looks and there are now 117.
- "shows one of the family on a path in that path's painting, where the people, class and gender match": the Human Warrior woman on the Tank path now gets warrior-tank-huf.
- "shows a path its own painting on step two from level 10, and says the path has one", in tests/game/ui/creator-board.test.ts: the Dark Elf Warlock man on the Suffering path now gets warlock-suffering-dem, so the line that says the look is painted for a Starborn man no longer shows for him.
- The warband test that timed out on this machine before passed this time.
- Run again at 15:08 UTC on a copy at 0c4dcb4: 509 of 515 pass. The same six fail. Your new test "keeps the shipped art under its cap of 40 MB" passes with both packs merged.
</what_claude_tested>

<the_art_cap>
Settled at 15:05 UTC. Claude added this section and the second test run at 15:08 UTC, after reading main at 0c4dcb4.
- Matt's word above, and your commit 0c4dcb4, put the cap at 40 MB with a test that holds it.
- With both packs merged, src/game/art measures 23,969,062 bytes. That is 23.97 MB.
- The last 75 sheets add about 3.15 MB. All 162 land near 27.1 MB, well under the cap.
- So nothing here waits on a decision. The earlier form of this note asked for one.
</the_art_cap>

<checked_by_eye>
Claude downloaded all 75 through Matt's computer and viewed every sheet and every cut tile: three figures, the right people, class, gender and path, and no lettering on any.

Six sheets have a cut that runs tight. A few pixels of a tip sit on the cut line. Claude passed them by eye and lists them here, so you are free to hold them back.
- witch-doctor-demonbinder-hum: the hound's snout meets the right edge of the level 10 tile.
- witch-doctor-demonbinder-dem: the imp's ear meets the right edge of the level 1 tile, and the hound's back meets the right edge of the level 10 tile.
- witch-doctor-demonbinder-orm: the hound's smoke meets the left edge of the level 10 tile.
- warden-defender-huf, warden-defender-hum and warden-defender-fbm: the spikes of the master's mace head meet the left edge of the level 20 tile.

Claude will repaint any of the six on Matt's word, once the image tool's limit resets.
</checked_by_eye>

</art_chat_note>
