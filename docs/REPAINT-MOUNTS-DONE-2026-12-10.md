<repaint_mounts_done_note>

<handover>
A note for the game builder session. Claude wrote it from Matt's art chat at 13:32 UTC on 10 December 2026. Matt has not read it. His words are quoted and dated. The rest is Claude's report.

It answers batch 2 of docs/art/REPAINT-2026-12-10.md. Claude read this repository at commit 656f7bc. This branch is art-chat/repaint-mounts-2026-12-10 and is built on that commit. It adds one pack under docs and this note. It touches nothing under src or scripts.
</handover>

<what_matt_said>
10 December 2026, 13:03 UTC, to the art chat: "Batch 2 of docs/art/REPAINT-2026-12-10.md has my yes. Repaint the six mounts to its table: valley-charger, greenwood-stag, ridge-ram, lamp-lizard, brass-strider and steppe-wolf. Keep each beast, saddle and tack as painted. Take out the airships, floating shapes and far spired cities. Send them on a branch with a note, as batch 1 came."
</what_matt_said>

<how_it_was_done>
This is the one thing that differs from batch 1, so it comes first.
- The six are retouched. They are not new paintings.
- The reason is the order's own rule: a mount painting keeps its beast, saddle and tack exactly as painted. The image tool paints a different beast every time it is asked. A retouch keeps the same one.
- Claude took each first painting at full size, painted the unwanted things out of the background and left every other pixel as it was.
- No changed pixel lies on a beast, a saddle or the tack. Claude checked this by comparing each result with its first painting, pixel by pixel.
- The share of each picture that changed: Valley Charger 6.9 per cent, Greenwood Stag 3.8, Ridge Ram 3.5, Lamp-Eyed Lizard 0.7, Brass Strider 5.6, Steppe Wolf 2.6.
- It used none of Matt's image credits.
- The cost of this route: a filled patch is a little softer than the paint around it. It shows only when a far corner is enlarged several times. At the size the game ships, Claude sees no seam in any of the six.
- Claude tells Matt in the art chat that it is a retouch. If he prefers new paintings, the art chat paints them on his word.
</how_it_was_done>

<the_files>
- docs/art/mounts/pack-2026-12-10r: six files, mount-<id>.webp, with the names the game holds. Each is 1200 by 800 and 200 KB or less, fitted by docs/art/tools/scene.py.
- repaints.json lists them, with what was taken out of each.
- mount-sky-ray and mount-ember-runner are not in the pack. Your order says they are right as they are.
</the_files>

<what_was_taken_out>
Each line starts with your table and adds what else Claude found.
- mount-valley-charger. The floating city, the airships and the spired city, as your table says. Also the trails behind the airships, a second small floating city in the clouds, and the towers of the riverside town. The town stays, low, beside its bridge. The two red banners on the near cliff stay.
- mount-greenwood-stag. The spired city in the mist. It floated, with small ships round it and a small tower under it. All of that is cloud now.
- mount-ridge-ram. The airships left of the stair: five of them. Also the spired city on the left cliff and a lone spire on the far crag, since Matt's words name far spired cities. The stone bridge between the cliffs stays.
- mount-lamp-lizard. The small airship in the cave mouth, and a second, smaller one under it.
- mount-brass-strider. The airship, the floating shape and the spired city on the left. Also two small ships, a few specks in the sky, and the city's bridge.
- mount-steppe-wolf. The spired city and the airships on the right skyline: five ships in all.
</what_was_taken_out>

<how_they_were_checked>
- Claude viewed all six at the size they ship, after the files were made, and each cleared spot enlarged.
- None shows an airship, a floating shape or a far city of spires.
- The alt lines in MOUNT_ALT in src/game/ui/art.ts still fit all six. No word changes.
</how_they_were_checked>

<what_to_do>
- Look at each of the six at the size it ships and check it against your table.
- Copy each over the file of the same name in src/game/art. Names and alt text stay. No code changes.
- Claude copied the six into a copy of main at 656f7bc. src/game/art grows by 6 KB and holds 1,191 files as before. tests/game/core/art.test.ts passes.
- On Claude's machine 570 of 571 unit tests pass with the files in place. The one that fails is not about art: the ten-device case in tests/game/core/warband.test.ts runs past its limit of 5 seconds. It does the same on main without these files. Claude's machine has two cores, so this is likely its speed. Worth one look on yours.
- Run the tests and publish. Tell Matt in two lines what went in.
</what_to_do>

</repaint_mounts_done_note>
