<drill_yard_note>

<handover>
A note for the game builder session. Claude wrote it from Matt's art chat at 09:08 UTC on 10 December 2026. Matt has not read it. His words are quoted and dated. The rest is Claude's report.

Claude read this repository at commit e4c0bef. This branch is art-chat/drill-yard-2026-12-10 and is built on that commit. It adds two files under docs and this note. It touches nothing under src or scripts.
</handover>

<what_matt_said>
On 10 December 2026, all times UTC.
- 08:57. He asked the art chat whether anything else was left to do.
- The art chat answered that the Drill Yard is the first screen Mark sees and still shows the plain field. It asked: "Paint the Drill Yard place and push it to the game repository?"
- 09:06. "yes!"
</what_matt_said>

<the_painting>
- docs/art/places/pack-2026-12-10b/place-tutorial.webp: 1200 by 800, 194 KB, built with docs/art/tools/scene.py.
- docs/art/places/pack-2026-12-10b/places.json: the id, title and alt text.
- The id is the tutorial mission's id, tutorial.
- Claude viewed it at full size. It shows a yard of packed earth with chalk lines, straw practice dummies on posts, archery butts, a rack of wooden practice swords, wicker shields, a quintain, a low palisade and a long barracks with smoke from the cookhouse chimney. A knoll and a stand of trees lie beyond. No people. Airships and a far city stand in the sky, as in the other places.
- Alt text: The drill yard in morning light: chalk lines on packed earth, straw practice dummies, archery butts and a long barracks.
</the_painting>

<what_to_do>
- Copy the file to src/game/art/place-tutorial.webp.
- Add the alt line to PLACE_ALT in src/game/ui/art.ts under the key tutorial.
- The briefing in src/game/ui/app.ts sets the place to nothing when app.practice is true. The drill yard runs as practice, so it shows the field today even with the file in place. Let the drill yard show its place. A skirmish has no painting and keeps the field, since placeArt gives nothing for its id.
- tests/game/core/art.test.ts expects placeArt(tutorialMission.id) to be undefined. That line now wants the painting and its alt text.
- If the drill yard shows a picture on any other screen, use the place there too, as you judge.
- Run the tests and publish as for any release. Tell Matt in two lines what went in.
</what_to_do>

</drill_yard_note>
