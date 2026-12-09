<creator_plan>

<what_this_is>
Plan for the character creator, the phase after the birthday release. Claude wrote it in Matt's art chat on 9 December 2026, from his request of 07:57 that day. It is a plan with open decisions marked. It is not yet a brief for the game session.
</what_this_is>

<request>
Matt's request, in short. The paintings serve a character creator at the start of the game and wherever else a character is made. The figure turns through 360 degrees. It changes with the people and class chosen. Only classes open to that people are selectable. A switch shows the level 1, level 10 or level 20 painting.
</request>

<designs>
On the canvas, page "Game screens", section "Next phase: the character creator".
- Creator-Wide: 1280 by 800. A Human Wizard, man, at level 10.
- Creator-Wide-Closed: an Orc Berserker, woman, at level 20. Three classes are shown closed as an example only.
- Creator-Phone: 390 by 844. A Dragonblood Paladin at level 1.
- Source: ui/screens_d.py. Reference pages and shots: ui/out/ref.

The layout is the game's own. Peoples sit at the side as faces. Classes run along the foot as chips with faces. One large figure stands on a parchment stage. Above it sit the Woman and Man switch and the level switch. Two arrows turn the figure, and a marker names the view. Two panels describe the people and the class. One button leads on: "Next: path and name".
</designs>

<behaviour>
- One creator serves every place a character is made: the first run, a new commander, a seat in shared play and the company editor.
- Choosing a people or a class swaps the figure. The lookup is by people, class and gender, as today.
- The level switch chooses which of the three tiers shows. It is a view. Where a mode starts a character above level 1, it also sets that level. Open for Matt.
- Turning: drag on the figure, press an arrow, or use the left and right keys. With one view painted, the arrows and the marker hide.
- A star marks a kindred calling. A lock marks a class closed to the people. A closed class does not select, and the screen says why.
- The path step follows. From level 10 the figure shows the path's own painting, once those exist.
</behaviour>

<what_the_paintings_cover>
- People, class and gender: 240 pairings. 205 are in the game. 35 are owed for 1 January.
- Level 1, 10 and 20: every painting holds all three.
- Paths: 45 looks, asked for on 9 December, to paint from 1 January.
- Turning: not covered. Each painting is one view from the front.
</what_the_paintings_cover>

<turning>
A flat painting does not turn. The choices follow.
1. Four views: front, right side, back and left side. The front exists, and the left side mirrors the right. That is two new views for each figure at each tier: between 240 and 480 new images for the 240 pairings.
2. Eight views: about three times that.
3. True 3D models, for a smooth turn. The art chat's tools do not make 3D models.

The risk: an image model drifts when it paints the same figure from another side. Test before spending. One pairing, side and back, at three tiers.

Claude's advice: run the test in January, then paint four views if the figure holds.

A second test needs no credits: cutting the parchment away, so a figure stands on a scene.
</turning>

<closed_classes>
- Today every people takes every class. The game's races.json gives each people kindred callings: a small edge, and no bar.
- Matt asks for classes closed to a people. The table is his to set.
- A warning. If closed means "not kindred", two family starters break: Matt, a Starborn Warden, and Izzee, a Dwarf Priest.
- All 120 pairs are painted, so closing a pair costs no art.
</closed_classes>

<data_the_game_will_need>
- A view on each picture: front, right, back or left. File names such as human-wizard-t2-right.webp.
- A table of closed pairs, with the reason the player reads.
- A path on a subject, for the 45 path paintings.
- Room for the art. The tiles of the 240 pairings come to about 10 MB. Three views of each come to about 30 MB, over today's cap of 24 MB. Load a view when the player turns to it.
</data_the_game_will_need>

<order>
1. 1 January: the 35 owed paintings, then the 45 paths.
2. The turn test, a few images.
3. Matt chooses: four views, eight views or the front only.
4. The brief for the game session, with the screens above.
</order>

<open_for_matt>
1. Turning: four views, eight views, or the front only for now.
2. The table of closed classes, or all classes open with kindred stars.
3. Whether the level switch is a view only.
</open_for_matt>

</creator_plan>
