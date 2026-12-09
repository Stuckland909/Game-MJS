<art_chat_note>

<handover>
Third art chat note of 9 December 2026. Claude wrote it at 13:37 UTC from Matt's art chat and added the section painting_titles at 13:50 UTC. Matt has not read it. His words are quoted and dated. Everything else is Claude's report.

Claude read this repository at commit c2de0bc. This branch is art-chat/handover-2026-12-09c. It adds docs/art/pairings/pack-2026-12-09c and this note. It touches nothing under src and nothing under scripts.
</handover>

<what_matt_asked>
On 9 December, UTC.
- 13:21: "go for the full 162 sheets"
- 13:33, after he saw the Starborn Warlock's three paths in the game: "Let's get all the others done now"
- 13:45: "for the painting titles, use a capital letter for the start of each word!"
</what_matt_asked>

<the_plan>
- Every open pairing in both genders is 96 figures. Each needs its two other paths, which is 192 sheets. 30 are in the game. 162 are to paint.
- Figma gives this account 75 images a day and refused the 76th today. The limit resets at 00:00 UTC.
- 12 of the 162 are painted and are in this pack. The other 150 follow at up to 75 a day, each batch as a pack like this one.
</the_plan>

<the_12>
- The Wizard's Elemental and Transfiguration paths for the Human woman, the Elf woman, the Elf man, the Starborn woman and the Starborn man. The Spellcaster's Illusionist and Spellbreaker paths for the Human woman.
- Keys, in keys-paths.txt on one line: the class id, the path id, then a people code with the gender letter joined to it. So wizard-elemental-sbf is the Starborn woman and wizard-elemental-elm is the Elf man.
- The people codes: hu Human, el Elf, dw Dwarf, sb Starborn, fb Forgeborn, db Dragonblood, de Dark Elf, or Orc.
- No key ends in -m or -f, and the longest of the 162 has 28 characters.
- Each entry in prompts.json carries `spec`, `race`, `class` and `gender`, as before.
- Each sheet keeps the person of its pairing painting: the same line the painting was made with, plus the hair Claude read off its level 10 tile.
</the_12>

<painting_titles>
Matt's word of 13:45 covers the title under every painting, which is the `label` of each tier in the manifest.
- The 12 sheets in this pack carry their titles that way: Elemental Novice, Elemental Wizard, Elemental Master. Every later pack will too.
- The manifest at c2de0bc holds 152 different titles. 117 of them have a word that starts in lower case, on 367 tiles. They are under src, so the change is yours.
- The pack's painting-titles.json lists each of those titles with its new form: Novice wizard becomes Novice Wizard, and Suffering novice becomes Suffering Novice.
- Claude's reading of "each word": joining words stay small, so Lord of embers becomes Lord of Embers. Matt has not ruled on that.
</painting_titles>

<merging>
- `python3 -I scripts/art/merge.py . docs/art/pairings/pack-2026-12-09c $(cat docs/art/pairings/pack-2026-12-09c/keys-paths.txt)`, then scripts/art/focus.py and scripts/art/thumbs.py. Your merge.py already marks a sheet with a `spec` as a path look.
- The file count in tests/game/core/portraits.test.ts goes from 822 to 858.
</merging>

<what_claude_tested>
On a copy of the repository at c2de0bc, with the 12 merged and the count at 858.
- 510 of 513 unit tests pass.
- "shows a path its own painting, for the people, class and gender painted and for no one else": the Human Wizard who is a woman now has a path painting of her own, wizard-elemental-huf, where the test expects human-wizard-f.
- "keeps a path painting out of every picker and every stand-in": the test counts 30 path looks and there are now 42.
- "six devices reach the same field too, and the code still fits a message" in tests/game/core/warband.test.ts times out at 5 seconds. It does the same here on the untouched main, so it is this machine's speed and not the art.
</what_claude_tested>

<the_art_cap>
This needs a decision before the last packs arrive.
- The 12 take the shipped art from 20.3 MB to 20.8 MB.
- All 162 add about 7.0 MB. That makes about 27.3 MB against the cap of 24 MB.
- Leaving out the level 1 tiles of every path look, which no screen shows, saves about 2.7 MB. That is still over.
- The pictures of the 72 closed pairings are about 5.5 MB. They leave only if Matt says so, when the kindred table goes in.
- Raising the cap is the third way.
- Claude makes no choice here. It is for Matt and you.
</the_art_cap>

<checked_by_eye>
Claude downloaded all 12 through Matt's computer and viewed every sheet: three figures, the right people, class, gender and path. No cut runs close.
</checked_by_eye>

<the_live_site>
Matt asked at 13:20 whether the path art is live at the game's address. Claude has no view of the Cloudflare deployments, and the site keeps robots out. If the live site is not on main, tell him.
</the_live_site>

</art_chat_note>
