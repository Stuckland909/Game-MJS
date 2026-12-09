<pairings_note>

<handover>
Art chat note of 8 December 2026, 11:05 UTC. I am Matt. This note comes from my art chat with Claude. I asked Claude to tell you everything the art chat knows and you do not. It replaces docs/PAIRINGS.md. Save it over that file.

Claude read this repository at commit b66ffce before writing it, with docs/assumptions.md and docs/art-requests.md. Every "you have" and "you lack" below comes from that reading.

The files reach you two ways, with the same paintings and the same notes.
- The branch art-chat/handover-2026-12-08 of this repository. Claude pushed it at my word, from main at b66ffce. It holds this note as docs/PAIRINGS.md, the update as docs/UPDATE-2026-12-07.md and the pack as docs/art/pairings/pack-2026-12-08. It touches nothing under src. Merge it into main, or copy those paths from it, then do the work on main.
- marks-gambit-pairings-pack.zip, from me. Unzip it to a working folder outside src.
Use whichever you have. On the branch, the pack folder in the commands below is docs/art/pairings/pack-2026-12-08. Remove that folder once the 43 and Basher's tiles are merged.

The working rules in MASTER-BRIEF apply. No approval gates. Keep main playable. Never block on a question to me.
</handover>

<what_you_lack>
The short list. Each line has a section below.
1. My update of 7 December. You recorded twice that it never arrived. Its open parts are written out in this note: the name Dragonblood, Basher's repaint and her dogs, and the rules for the cast in shared play.
2. 43 more second paintings, cut and checked. They are in the pack.
3. How Figma counts images. Both chats seem to draw on one daily allowance.
4. When the last 59 paintings arrive.
5. A way to reach the art chat with no courier: Claude reads this repository.
6. The art chat's image counts, which docs/art-requests.md says it lacks.
</what_you_lack>

<decisions>
My decisions. They are final unless I say otherwise.
1. The people is called Dragonblood. It replaces the two earlier names. I decided this on 7 December, after my thirteen answers of 6 December.
2. Basher's specialisation is War Chaplain.
3. The campaign starters are the painted pairings, as the game has them now.
4. In shared play, each person selects the character they play.
5. Basher's dogs are Sapphire and Bandit, both Shih Tzus. Her painting is redone to match.
6. Every people and class gets a painting as a man and as a woman. That is 240 paintings.
7. The cap on shipped art is 40 MB, raised from 24 MB by Matt on 9 December 2026. A test holds it. Pictures still load only when shown.
8. Basher remains fixed. Nobody chooses her people, her class or her path, in the campaign or in shared play. I said so on 8 December.
</decisions>

<dragonblood>
The game shows the earlier spelling at b66ffce. docs/assumptions.md says the name waits for my update. This is the update.
- Show the name Dragonblood everywhere a player or a reader sees it. This overrides answer 5 of my thirteen answers.
- The word is the same for one, for many and as a describing word: "a Dragonblood paladin", "the Dragonblood breathe fire".
- Keep the id and the file name of the race tile as they are, so saves, codes and art still load. (On 9 December Matt had the id and every file name changed to dragonblood as well.) A name change needs no new rules version.
- Where the old spelling sits at b66ffce: the name in src/game/config/races.json, ten alt texts in src/game/config/art-manifest.json with the race tile among them, tests/game/core/calling.test.ts, tests/game/core/newfolk.test.ts, e2e/cast.spec.ts, e2e/muster.spec.ts, scripts/art/pairs.py, docs/art/pairing-prompts.json, docs/art-requests.md and the World Bible.
- docs/assumptions.md and docs/ART-BRIEF.md are records. Add an entry to the first. Leave the old lines in both.
- Add a test: no display string in the content files holds either earlier name. Ids are exempt.
</dragonblood>

<basher>
The game holds her three tiles of 6 December. Claude repainted her sheet on 7 December: a gnome, with two Shih Tzus at every tier and a round shield at all three.
- Which dog is which. Bandit is black and white with a dark mask of fur across his eyes. Sapphire is gold and white with a sapphire-blue bow in her topknot. This is Claude's assignment, and I will swap it if I prefer. It closes line 974 of the World Bible.
- The files are in the pack, in the folder marks-gambit-update-7-dec. Each replaces a file of the same name.
- tiers/basher-t1.webp, tiers/basher-t2.webp and tiers/basher-t3.webp go to src/game/art/cast/tiers/.
- sheets/basher.jpg goes to docs/art/sheets/.
- basher-manifest-record.json holds the new widths, sizes, cuts and alt texts. Merge those values into her record in src/game/config/art-manifest.json. Keep `reserved`, `gender` and every other field you added. Raise the manifest version.
- The new tiles are 474, 466 and 596 px wide. Her record also holds `focus` and `thumb`, which you added on 8 December. Run scripts/art/focus.py and scripts/art/thumbs.py again for her.
- The tiles are 1024 px tall, as before, and a little smaller in total.
</basher>

<shared_play>
What I want. People who play together select the character they play. Becks plays Becks from her own phone. Nobody needs a campaign save first.

You built the seat picker from the interface brief with no update in hand. These are the points where the update asks for more than docs/assumptions.md says the game does.
- Basher's seat is shut. The update puts all eight on offer: Mark, Jus, Ety, Matt, Becks, Izzee, Kenny and Basher. You asked which people she plays as. She remains fixed: she commands as her own ready-made Gnome Cleric, a War Chaplain, at the battle's level, and nobody chooses a people for her. I confirmed that on 8 December. If the rules do not carry a Gnome commander by the 9th, keep her seat shut and tell me.
- "Change this calling" shows only on a device with a saved commander. The update asks for no save. A person who takes a cast seat chooses that character's people, class and path on their own device, from the lists the company screen uses. The starter is already selected, so one tap accepts it.
- Each device remembers its last choice for each character, so the next game takes one tap.
- The choice travels in the link or code as callings do today, and passes the same schema checks. Where two devices disagree about a character, the word of the person playing that character stands.
- A cast commander carries the character's name, title, gift, words, token shape and painting. Build it with `callingSheet` at the battle's level, then add the gift. Check its strength with the bot against a ready commander of the same class.
- One of each. You have this rule already. The update also asks that a refused claim names the character.
- Pass and play, the duel by post and the shared command keep the old setup page. The update asks for the cast first in every commander picker. Order: the warband, then co-op and the duel by post, then pass and play.
- The update lists saved commanders and ready commanders after the cast. The warband picker has no ready commanders now. Record which way you keep it.
- The update says shared battles give no experience, score or gear. Your notes of 8 December on co-op spoils and live rooms are newer, and they stand.
- If this is not finished and tested by the 9th, keep it behind a switch and tag without it.
</shared_play>

<campaign_starters>
Nothing to do. The six starters in src/game/config/companions.json match the update's list, and the lock is gone.
- I told Claude on 7 December that I am happy with the painted starters. Lines 941 and 942 of the World Bible still mark Jus and Ety "Open for Matt". They are answered: the painted starters stand.
</campaign_starters>

<update_file>
The update as Claude first wrote it is on the branch as docs/UPDATE-2026-12-07.md, and in the zip in the folder marks-gambit-update-7-dec. Keep it at that path as a record.
- Claude wrote it against commit 0f80cc9, so its paths are old. Where it differs from this note, this note wins.
- Three of its lines are out of date: the lock it describes is gone, Basher's specialisation is settled, and live rooms no longer wait on my account.
</update_file>

<where_it_stands>
- All 120 pairings have a first painting, and all 120 are in the game.
- 61 of the 120 second paintings are painted. 18 are in the game. The other 43 are in the pack, cut by scripts/art/cut.py.
- Claude downloaded the 43 through my computer and viewed every one: three figures, the right people, the right class, the right gender.
- 59 second paintings are still to paint.
- overview.jpg shows the 43, small.
</where_it_stands>

<pack>
- out/: tiles, sheets and cut records for the 43, in the shape scripts/art/merge.py reads.
- keys.txt: the 43 keys in out/, on one line.
- prompts.json: the same 207 entries as docs/art/pairings/prompts.json.
- genders.json: as before.
- pending.json and fetch_pending.py: in the zip only. pending.json is empty, because nothing waits in Figma.
- marks-gambit-update-7-dec/: Basher's files and the update of 7 December.
</pack>

<order_of_work>
The birthday is 10 December. The release tag goes on the evening of 9 December.
1. Dragonblood. It is one name in the data, the alt texts, the tests and the docs.
2. Basher's repainted tiles.
3. Merge the 43.
4. The gaps in shared play.
5. The last 59, when the next pack arrives on 9 December. Tag without them if they are late. The switch already covers a painting that is still to come.
</order_of_work>

<merge_the_43>
- Run `python3 -I scripts/art/merge.py . <pack folder> $(cat <pack folder>/keys.txt)`.
- Then find the heads with scripts/art/focus.py and scripts/art/thumbs.py, as docs/art-requests.md says.
- Raise the file count in tests/game/core/portraits.test.ts by 129, three for each painting. It stands at 477, so it becomes 606.
- Claude merged the 43 on a copy of the repo at b66ffce and ran every unit test with the count at 606. 456 passed and 2 failed. Both sit in tests/game/core/portraits.test.ts, and both lean on a pairing that was painted once.
- The first is "shows the painting of the gender chosen". It expects the Orc Paladin as a man only. The Orc Paladin as a woman is in this pack.
- The second is "shows a companion who chose as the figure picked". It expects Ethan as an Elf Ranger to wear Jus's painting. The Elf Ranger as a man is in this pack, so the lookup now shows him. That is your own rule at work.
- Give both tests new examples. After the last 59 no pairing is painted once, so test that fallback on a small made-up manifest.
- Two cuts ran close to a figure: dark-elf-witch-doctor-m and human-monk-m. Look at their third tiles. Claude accepted both. A ring of runes loses an edge, and a sash end reaches the cut.
- The Dragonblood man and woman look much alike. That is expected for that people.
- The alt texts say Dragonblood. Keep them.
- The private preview holds 512 files, by your own note. The 43 add 129. Your note says Cloudflare Pages has no such limit.
- Update docs/art-requests.md: 61 second paintings in the game, 59 to come.
</merge_the_43>

<figma>
- Figma gives my account about 75 images a day. The count returns to zero at 00:00 UTC.
- Both chats seem to draw on that one allowance, though each paints in its own file. On 7 December the art chat made 74 pairing sheets and one sheet for Basher, and the next was refused. On 8 December it made 74, you made one Orc Paladin, and the next was refused.
- I asked Claude to paint the last 59 at once. Figma refused at 10:45 UTC on 8 December: the day's credits are spent. I am content to wait for the reset.
- Make no image on my Figma account on 9 December until Claude reports the 59 done. After that about 16 are left for the day.
</figma>

<the_last_59>
- Claude paints them from 00:10 UTC on 9 December and sends one more pack that morning. It comes as a branch named art-chat/handover-2026-12-09 or as a zip from me. That pack replaces this one.
- If my computer is on, the pack holds them cut, as this one does. If it is off, the pack lists them in pending.json and you fetch them with fetch_pending.py, as you did on 8 December.
- View each sheet before you merge it. A gap ink above 0.03 means look closely.
- A painting that fails your check goes on a list for me. Do not ship it. Claude repaints it.
</the_last_59>

<reaching_the_art_chat>
- Claude reads this repository before every run. It writes only to branches named art-chat/, only when I ask, and never to main.
- Add a heading "For the art chat" at the top of docs/art-requests.md. Put there what you need from the art chat: a painting that failed your check, a repaint, a file that did not arrive, a question about a pack.
- Claude reads that heading at 00:10 UTC on 9 December and before each pack. The answer comes in the next note.
- If a file a note names is in neither the branch nor what I gave you, write that under the same heading and ask me once.
</reaching_the_art_chat>

<counts>
For docs/art-requests.md, which says the art chat keeps its own count.
- Since 7 December the art chat counts 149 images in its own Figma file: 87 first paintings, 61 second paintings and one sheet for Basher.
- The images of 5 and 6 December, for the cast, the peoples and the covers, are not in that number.
</counts>

<gender>
These rules stand. The game follows them at b66ffce.

What I want. A player chooses a people, a class and a gender, and sees a painting made for that choice.

Data.
- Each subject in src/game/config/art-manifest.json has `gender`, with the value `m` or `f`.
- The second painting of a pairing has a key that ends in -m or -f, such as human-wizard-f. Its tiles and its sheet carry the same name. The first painting keeps its key.
- The lookup in src/game/core/portraits.ts finds a figure by people, class and gender. When the chosen gender has no painting yet, show the other gender's painting. Never fall back to a sketch while either painting exists.
- A commander and a companion each store `gender`. A save with none takes the gender of the pairing's first painting.

Rules.
- Gender changes the picture and the alt text. It changes no number, no ability and no line of story.
- The Forgeborn are constructs. Their two paintings are a broad frame and a slim frame. The same switch chooses between them.
- The cast keep their own paintings as starters. When a cast member changes calling, show the painting that matches that person. Take each person's gender from the words the game already uses for them. Where the game has none, use the gender of their own painting.
</gender>

<screens>
docs/ui/screens holds the five redrawn screens: Select-View, Select-Full, Select-Level-20, Company-Editor and Wide-Select. Nothing in this pack changes them.
- The reference pages say Dragonblood. They were right.
- No pairing is a sketch now. The pencil and the Sketch tag never show for a pairing. Keep the code for them.
</screens>

<art_cap>
- Shipped art stands at 15.4 MB by your count in docs/art-requests.md.
- The 43 add about 1.8 MB. The last 59 add about 2.5 MB. The full set lands near 20 MB.
- Keep the new tiles at 512 px tall, as cut.py makes them.
</art_cap>

<checks>
Each of these needs a test before the change shows to a player.
- No display string holds either earlier name.
- Basher's three tiles load, and her manifest record matches the files.
- A device with no save joins a warband, takes a seat as a cast character, picks a calling and fights. The other devices show that character with the same calling and painting.
- A second seat does not get a character that is already taken, and the message names the character.
- A code with a cast commander confirms on another device, and the same code with the calling changed is refused.
- The unit tests and the browser tests pass.
</checks>

</pairings_note>
