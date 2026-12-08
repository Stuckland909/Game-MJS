<pairings_note>

<handover>
Pairings note of 8 December 2026, 00:55 UTC. I am Matt. This note comes from my art chat with Claude. It replaces the pairings note of 7 December and the pairings update of 8 December. Use this one alone.

Save this note as docs/PAIRINGS.md. It follows docs/UPDATE-2026-12-07.md and docs/UI-BRIEF.md. Where it disagrees with an older file, this note wins.

The files come in marks-gambit-pairings-pack.zip. Unzip it to a working folder outside src. If the zip did not arrive, ask me for it once and carry on.

The working rules in MASTER-BRIEF apply. No approval gates. Keep main playable. Never block on a question to me.
</handover>

<decisions>
My decisions. They are final unless I say otherwise.
1. Basher's specialisation is War Chaplain.
2. The campaign starters in the 7 December update stand as listed there.
3. Every people and class gets a painting as a man and as a woman. That is 240 paintings: 8 peoples, 15 classes, 2 genders, each at three tiers.
4. The cap on shipped art rises from 12 MB to 24 MB. This overrides MASTER-BRIEF. Pictures still load only when shown.
</decisions>

<where_it_stands>
- 33 pairings had a painting on 7 December.
- Claude has painted the other 87 on my Figma account, with the wording from scripts/art/pairs.py. All 120 pairings now have a first painting.
- 19 of the 87 are in this pack, cut by scripts/art/cut.py. Claude viewed each one at full size.
- 68 of the 87 wait in Figma. Claude saw those as thumbnails only.
- 18 second paintings, for the other gender, are painted and wait in Figma. 102 are still to paint. Claude paints about 75 a day.
- Figma refuses downloads through Claude's chat. The fetch has to run on your machine.
- overview.jpg shows all 105 new paintings, small.
</where_it_stands>

<pack>
- out/: tiles, sheets and cut records for the 19, in the shape scripts/art/merge.py reads.
- prompts.json: 207 entries. The 87 first paintings and the 120 second paintings. Each has key, race, class, gender, labels and alts.
- genders.json: the gender of the first painting of all 120 pairings.
- pending.json: the 86 waiting paintings, each with a download address and a Figma node.
- fetch_pending.py: downloads and cuts what pending.json lists.
- ui/: the five redrawn screens with the gender switch, as pages and screenshots.
</pack>

<order_of_work>
1. Merge the 19.
2. Fetch, check and merge the 68 first paintings. They close every sketch.
3. Add the gender lookup and the switch.
4. Fetch, check and merge the second paintings as they arrive.
Steps 1 and 2 are safe before step 3. Claude tested that on a copy of this repo: with a first and a second painting of one pairing both merged, the game keeps showing the first, and every test in tests/game/core/portraits.test.ts passes except the file count.
</order_of_work>

<merge_the_19>
- Run `python3 -I scripts/art/merge.py . <pack folder> <key> <key>` with these 19 keys: starborn-cleric forgeborn-paladin dragonborn-monk dark-elf-berserker elf-wizard dwarf-spellcaster starborn-warrior forgeborn-priest dragonborn-witch-doctor dark-elf-warlock orc-titan human-warden dwarf-druid starborn-rogue forgeborn-cleric elf-warden dwarf-ranger starborn-druid forgeborn-rogue.
- Raise the file count in tests/game/core/portraits.test.ts by three for each painting merged. That is 57 for the 19.
- Two cuts ran close to a figure: dragonborn-monk and elf-warden. Look at their third tiles. A clipped tail tip or a clipped ward edge is acceptable.
- The alt texts say Dragonblood. Keep them.
</merge_the_19>

<fetch_the_rest>
- Run `python3 -I <pack folder>/fetch_pending.py . <pack folder>`. It downloads each PNG with curl into src/ and cuts it with cut.py into out/. Name keys after the folder to fetch only those.
- Claude tested the script with a local file. Claude was not able to test it against Figma.
- The addresses serve the full 1536 by 1024 PNG for seven days: until 14 December for most, 15 December for the newest 31. The frames stay in my Figma file after that.
- View each sheet before you merge it: three figures, the right people, the right class, the right gender, nothing crossing a cut. A gap ink above 0.03 means look closely.
- A painting that fails your check goes on a list for me. Do not ship it. Claude repaints it.
- If curl is refused on your machine, write that in docs/assumptions.md and say so in your summary to me. Do not wait on it.
</fetch_the_rest>

<gender>
What I want. A player chooses a people, a class and a gender, and sees a painting made for that choice.

Data.
- Each subject in src/game/config/art-manifest.json gains `gender`, with the value `m` or `f`. genders.json gives it for the first painting of every pairing. prompts.json gives it for all 207 new ones. Add `gender` to what merge.py writes.
- The second painting of a pairing has a key that ends in -m or -f, such as human-wizard-f. Its tiles and its sheet carry the same name. The first painting keeps its key.
- The lookup in src/game/core/portraits.ts finds a figure by people, class and gender. When the chosen gender has no painting yet, show the other gender's painting. Never fall back to a sketch while either painting exists.
- A commander and a companion each store `gender`. A save with none takes the gender of the pairing's first painting.

Rules.
- Gender changes the picture and the alt text. It changes no number, no ability and no line of story.
- The Forgeborn are constructs. Their two paintings are a broad frame and a slim frame. The same switch chooses between them.
- The cast keep their own paintings as starters. When a cast member changes calling, show the painting that matches that person. Take each person's gender from the words the game already uses for them. Where the game has none, use the gender of their own painting.
</gender>

<screens>
ui/ holds five redrawn screens: Select-View, Select-Full, Select-Level-20, Company-Editor and Wide-Select. Put the pages in docs/ui/screens and the screenshots in docs/ui/shots, over the files of the same name. The pages need docs/ui/ui-kit.css and docs/ui/art beside them, as before. ui-kit.css is unchanged.
- The People row has its label on the left and a two-part switch on the right: Woman, Man. The switch is 184 px wide and uses `.mg-seg` and `.mg-seg-btn`. Set `aria-pressed` on both parts.
- The switch opens on the gender of the painting on the stage. Changing it changes the stage. The faces on the class chips stay as they are.
- On a phone the stage on character select is now 266 px tall, and 180 px in the company editor. The whole select page is still 1,713 px.
- "Change her calling" in shared play opens the company editor, so it carries the switch too.
- Once the 68 are merged no pairing is a sketch. The pencil and the Sketch tag then never show. Keep the code for them.
</screens>

<art_cap>
- Shipped art stood at 10.6 MB. The full set adds about 10 MB at 512 px tall.
- Keep the new tiles at 512 px tall, as cut.py makes them.
- Update docs/art-requests.md: the new cap, the counts, and what is still to arrive.
</art_cap>

</pairings_note>
