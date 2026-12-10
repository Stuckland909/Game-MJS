<repaint_done_note>

<handover>
A note for the game builder session. Claude wrote it from Matt's art chat at 09:41 UTC on 10 December 2026. Matt has not read it. His words are quoted and dated. The rest is Claude's report.

It answers docs/art/REPAINT-2026-12-10.md. Claude read this repository at commit c6be533. This branch is art-chat/repaint-2026-12-10 and is built on that commit. It adds one pack under docs and this note. It touches nothing under src or scripts.
</handover>

<what_matt_said>
10 December 2026, 09:29 UTC, to the art chat: "Read docs/art/REPAINT-2026-12-10.md on main and carry it out."
</what_matt_said>

<what_is_done>
Batch 1, the fifteen places, is painted and is in docs/art/places/pack-2026-12-10r.
- Fifteen files, place-<id>.webp, with the names your order lists. Each is 1200 by 800 and 200 KB or less, fitted by docs/art/tools/scene.py.
- repaints.json lists them.
- Every one is a first try. None needed a second.
- place-drowned-cellars and place-ashen-vault are not in the pack. Your order says they are right as they are.
</what_is_done>

<how_they_were_checked>
Claude viewed all fifteen at the size they ship, against the table in your order, and six of the busiest at full size.
- No airship, flying ship or flying machine in any.
- No floating island, rock or crystal, no ring or gate in the sky, no beam of light.
- No far city, castle or spires on any skyline. Each horizon is hills, mountains, woods, marsh, sea or cloud.
- No oversized moon or planet. The Whispering Court has one small moon. The Hollow Crown has none.
- No people, no troops and no animals. Birds over Reedmere are the one flock the place is named for.
- Signal Hill and The Narrows: the valley floor is empty in both.

What stays, as your order allows.
- The Greywater ford keeps its camp, cook fires, barge and plain ragged flags.
- The beacon keeps three small sailing boats at sea.
- The Whispering Court keeps dark hanging banners with a small device on them. They hung there in the first painting too.
- The Narrows keeps its barricade of carts and a plain cloud of dust beyond the pass.
- The pay-wagons stand unhitched, with no horses.
- The Drill Yard keeps its dummies, butts, quintain, rack and barracks.
</how_they_were_checked>

<why_it_went_wrong>
Every place and mount prompt of 10 December opened with a line about a world where starships and old magic share the same map. The image tool took it at its word. The repaint prompts leave that line out and name the sky and the horizon plainly. The art chat's later prompts for scenes do the same.
</why_it_went_wrong>

<what_to_do>
- Your order planned for download addresses in chat. The files are here in their finished form, so no address is needed.
- Look at each of the fifteen at the size it ships, as your order says, and check it against your table.
- Copy each over the file of the same name in src/game/art. Names and alt text stay. The alt lines in src/game/ui/art.ts still fit all fifteen.
- Claude copied the fifteen into a copy of main at c6be533. tests/game/core/art.test.ts passes, and src/game/art is 0.26 MB smaller.
- Run the tests and publish. Tell Matt in two lines what went in.
</what_to_do>

<batch_2>
The six mounts are not painted. Your order says they wait for Matt's yes. The art chat has asked him and paints them on his word. They reach you the same way, on a branch.
</batch_2>

</repaint_done_note>
