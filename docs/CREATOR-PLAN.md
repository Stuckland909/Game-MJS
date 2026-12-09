<creator_plan>

<what_this_is>
Plan for the character creator. Claude wrote it in Matt's art chat on 9 December 2026. An early copy reached the game session that morning, and the game session built the creator board from it at Matt's word. This copy is of 11:15 UTC. It carries the decisions Matt made after the early copy and the day's painting. The tag birthday-release stands. When the decisions ship is for Matt and the game session.

Claude read the game repository at commit 94b9c5e, the one tagged birthday-release.
</what_this_is>

<request>
Matt's request of 07:57, in short. The paintings serve a character creator at the start of the game and wherever else a character is made. The figure changes with the people and class chosen. Only classes open to that people are selectable. A switch shows the level 1, level 10 or level 20 painting.
</request>

<decisions>
Matt's decisions of 9 December, 08:45.
1. The figure shows from the front only, for now. No turning.
2. A people takes only its kindred callings. Every other class is closed to it.
3. The Dwarf's kindred callings gain the Priest, so Izzee's Dwarf Priest stays open.
4. Matt is not the Starborn Warden.

Matt's decisions of 9 December, 10:50.
5. A path painting shows only on a hero of the people painted.
6. Each path sheet keeps the person from its class painting. The repaints are done.
7. The Ally's new people or class: "choose one". Claude chose a Dragonblood Warden of the Aegis path. Matt is free to overturn it.
</decisions>

<the_table>
From `kin` in src/game/config/races.json, with the Priest added for the Dwarf.
- Human: every class.
- Elf: Ranger, Druid, Wizard, Spellcaster, Rogue.
- Dwarf: Titan, Warrior, Cleric, Paladin, Priest.
- Starborn: Wizard, Spellcaster, Warlock, Priest.
- Forgeborn: Titan, Warden, Warrior, Monk.
- Dragonblood: Paladin, Berserker, Warden, Cleric, Monk.
- Dark Elf: Rogue, Warlock, Witch Doctor, Priest, Ranger.
- Orc: Berserker, Warrior, Witch Doctor, Ranger, Druid.

That opens 48 of the 120 pairings and closes 72. Every class stays open to at least three peoples.
</the_table>

<what_the_rule_touches>
- The cast. Jus, Ety, Becks, Izzee, Kenny and Basher keep an open pairing. The nameless Ally starts as a Starborn Warden, which the rule closes. He becomes a Dragonblood Warden of the Aegis path: the same class, path and kit on a people that takes the Warden.
- The paintings. The game holds 206. A player reaches 79 of them under the rule. The other 127 belong to closed pairings.
- The kindred edge. Every hero who is not Human now always has it. It becomes the people's edge.
- Saves. A save made before the rule sometimes holds a closed pairing. Let it stand.
- Three classes show a face from a closed pairing in the pickers: the Witch Doctor, a Dwarf, the Warlock, an Elf, and the Warden, a Starborn. The face is the class's emblem, so it stays.
</what_the_rule_touches>

<designs>
Three screens, as pictures in docs/creator. The same three sit on Matt's design canvas, page "Game screens", section "Next phase: the character creator".
- Creator-Wide.png: 1280 by 800. A Human Wizard, man, at level 10. Every class is open.
- Creator-Wide-Closed.png: an Orc Berserker, woman, at level 20. Ten classes are closed.
- Creator-Phone.png: 390 by 844. A Dragonblood Paladin at level 1.

The layout is the game's own. Peoples sit at the side as faces. Classes run along the foot as chips with faces. One large figure stands on a parchment stage. With it sit the Woman and Man switch and the level switch. Two panels describe the people and the class. One button leads on: "Next: path and name".
</designs>

<behaviour>
- One creator serves every place a character is made: the first run, a new commander, a seat in shared play and the company editor.
- Choosing a people or a class swaps the figure. The lookup is by people, class and gender, as today.
- Choosing a people closes the classes outside its callings. A closed class shows dimmed with a lock, does not select, and says "Closed to this people". If the class in hand closes, the first open class takes its place.
- The level switch chooses which of the three tiers shows. It is a view. Where a mode starts a character above level 1, it also sets that level. Open for Matt.
- The people panel lists the callings. The class panel names the people's edge.
- The path step follows. Each class has a painting for each of its three paths, on one people and one gender. A hero of that people wears it. A hero of another people keeps the pairing's own painting.
</behaviour>

<what_the_paintings_cover>
- People, class and gender: every open pairing has a painting in both genders, once the pack of 9 December is merged. That is 96 paintings on 48 pairings.
- Level 1, 10 and 20: every painting holds all three.
- Paths: 30 path paintings came on 9 December, two for each class. The class painting stands for the third path. Each path painting shows one people and one gender.
- The 17 owed paintings of closed pairings are dropped from the plan, unless Matt asks for them.
</what_the_paintings_cover>

<turning_later>
Set aside by Matt for now. The notes stay for the day it returns.
- A flat painting does not turn. Four views need two new paintings for each figure at each tier. With 48 open pairings and two genders that is 96 to 192 new images.
- Eight views need about three times that. A smooth turn needs 3D models, which the art chat's tools do not make.
- Test one figure from the side and the back before spending credits.
</turning_later>

<data_the_game_will_need>
- The closed pairs, read from `kin`, with the line the player reads.
- The Priest in the Dwarf's `kin`.
- The Ally's starter as a Dragonblood Warden, Aegis, with the look dragonblood-warden.
- A path on a subject, for the 30 path paintings, and a step in the lookup for a hero of the people painted.
- A choice on the 127 pictures of closed pairings: ship them, or leave them out and save about 5 MB.
</data_the_game_will_need>

<order>
1. Done on 9 December by the art chat: the 18 second paintings and the 30 path paintings.
2. Done on 9 December by the game session: the creator board, with every class open and the front only.
3. Next for the game session: the closed table, the Ally's starter and the path step in the lookup. docs/PAIRINGS-2026-12-09b.md gives each.
4. Turning, if Matt returns to it.
</order>

<open_for_matt>
1. Whether the level switch is a view only. The game session built it as a view.
2. Whether the pictures of closed pairings stay in the game.
3. Whether a save that holds a closed pair stands. Claude's advice is yes.
4. Whether to paint the paths on more peoples.
</open_for_matt>

</creator_plan>
