# Mark's Gambit: World Bible

## 1. What this document is

Mark's Gambit is a browser game of turn-based tactics and role-playing. Matt is building it as a birthday gift for his dad, Mark. Mark loves strategy, science fiction and fantasy, and he is a devoted reader of Sun Tzu's The Art of War. He once played strategy games by post, mailing in his turns and receiving a printed report of the results. The game is built around those tastes.

This document describes the world the game is creating. It is written as a reference for an author. It says what exists, who the characters and peoples are, how the classes work, and what has been planned. It does not explain the software.

Every major item carries one of two labels.

- **In the game now.** The item is present in the game's content data.
- **Planned in the design brief.** The item is described in the design brief but is not built yet.

Where the data and the brief differ, the data is reported as it stands and the difference is flagged. Nothing in the main sections is invented. Section 13 lists open questions. Its last part holds a short list of optional ideas, each marked as a suggestion and not canon.

Names and titles are quoted exactly as the game spells them. The spelling is British, for example "Manoeuvring" and "Armour".

### Changed on the evening of 6 December 2026

Matt answered thirteen questions about the cast. Where an older entry in this document disagrees with the list below, the list stands.

- **No one is given a people or a class.** Mark, Jus, Ety, Matt, Becks, Izzee and Kenny each choose a people, a class and a specialisation at the start of a game. Each may also choose a name to fight under and two traits. The story must not fix any of these.
- **The Ally is in the company, and he is not Matt.** Matt said so on 9 December 2026. The Ally is a nameless companion. Matt is not a companion in the first release. See section 5.
- **Basher is a Gnome Cleric.** Her two dogs are Shih Tzus named Bandit and Sapphire.
- **The people is called Dragonblood.** Matt's decision of 7 December 2026, which replaces the two earlier names. The word is the same for one, for many and as a describing word. Since 9 December the id is `dragonblood` too. They breathe fire once a battle.
- **There is a fifteenth class, the Berserker,** made for Becks. The Warrior specialisation that held the name is now the Reaver.
- **The draft lines from the art brief are approved,** Basher's four among them, and her rule "Yappers".

## 2. Premise and tone

### The setting
**Planned in the design brief.** The game is set in an original science-fantasy universe where starships and old magic share the same map. The look is a starship strategy table laid over an old campaign map. The palette is deep navy, teal and brass. Dispatches are on parchment and turn reports are in typewriter type. The brief asks for familiar archetypes such as wizards, dwarves and elves, set in a world that borrows from nothing else.

The universe has no name yet. It has no map of nations, no history and no named villain in the content so far.

### Sealed orders
**In the game now.** The signature idea is sealed simultaneous orders. Told as fiction, it runs like this. Two commanders each write an order for every unit under their command. Each seals those orders in secret. Neither reads the other's mail. The seals are broken at the same moment and every order plays out together, unit by unit, from the fastest to the slowest. Then a written turn report arrives, in the manner of the result sheets that play-by-post war games once mailed to their players.

The consequences are part of the world's logic.

- An attack sometimes finds its target gone, because the enemy moved at the same moment. The in-game advice is to aim where the enemy will be, not where it was.
- A faster unit acts first. A quick archer can fell a brigand before it swings.
- A unit given no orders braces and takes less damage.
- The enemy never reads the player's orders.

The Chronicler's line on this, shown at the start of a mission, is: "Your orders are sealed in wax and so are theirs. Neither side reads the other's mail. Begin, {title}." The {title} is the commander's earned title.

### Field posts and dispatches
**Planned in the design brief.** Mission briefings arrive as dispatches, each with an envelope and a postmark. The Chronicler writes every briefing and every turn report. The turn report opens with a line such as "Both seals broken. Here is what the field saw." The motif is the field post, the army mail, the written account of a battle read the morning after.

### Sun Tzu as the spine of the campaign
**In the game now, in part.** The campaign is organised around The Art of War in the Lionel Giles 1910 translation. No screen in the game names the book. Quotes are signed "Sun Tzu" with chapter and verse, at Matt's request of 5 December 2026. Each mission maps to one chapter. Each mission teaches and rewards one principle. Each shows the principle in plain modern English, the chapter number and title, and one short attributed line from the translation. After the mission, a debrief rates how well the player applied that principle. Each mission also awards a title that joins the hero's name, such as "the Prepared".

The campaign is a course of study in generalship. Winning without fighting is the highest result. Deception, patience, supply and ground matter more than numbers. A Chronicler who "quotes Sun Tzu sparingly" voices this.

The Sun Tzu text is the only real-world text in this universe. All thirteen quotes are listed in section 10.

## 3. The Chronicler

**In the game now (lines, choices, wagers and twists). Planned in the design brief (the rest of the full role).**

The Chronicler is the story guide. The in-game name is "the Chronicler". The brief describes the character as an old strategist who has read every campaign and lost a few. The Chronicler is wise, dry and a little mischievous. They speak to the hero by name, race, class and title, and speak to the companions too. They quote Sun Tzu sparingly. They never use the term for a tabletop game master, though the role is the same. They guide the story the way a game master runs a tabletop session.

The Chronicler writes every turn report and every briefing.

### Appearances
**Planned in the design brief.** Fixed beats are the opening, the start and end of each mission, the level 10 specialisation choice and the finale. There are also one or two unannounced moments per mission. Each appearance runs to three sentences at most.

### Influence over the story
The Chronicler has three working tools. Each changes a battle through data, and none needs the player to read a rule. The first two are the player's to use. The third happens to both sides alike. Memory and letters are still planned and are listed last.

#### Choices
**In the game now.** Before each of missions 2 to 7 the Chronicler asks one question with two answers. Each answer changes the battle that follows. Mission 1 has no question. The question uses the hero's name where it says {name}.

- **Mission 2, The Beacon at Saltmarsh.** "The beacon can be reached at two hours, {name}. Which do you choose?"
  - "March at dawn." Clear light. The garrison is awake and watching. No change to the battle.
  - "March at dusk." Everyone in the party sees one hex less. The garrison is tired, and its morale starts 2 lower.
- **Mission 3, The Long Hedge.** "The river levies have offered you one thing, {name}, not two."
  - "Take the rations." The party starts with 10% more HP.
  - "Take the guide." Everyone in the party sees one hex further.
- **Mission 4, Signal Hill.** "We can strike their supply train on the way, {name}, or save our legs for the hill."
  - "Raid the train." The enemy starts with 10% less HP. The party starts with 5% less.
  - "Save your legs." The party starts with 5% more HP.
- **Mission 5, The Narrows.** "A levy shieldbearer has offered to stand with you in the pass, {name}."
  - "Take the shieldbearer." A Shieldbearer joins the party for this battle.
  - "Send word to the valley." The host hears the valley is roused. Enemy morale starts 2 lower.
- **Mission 6, The Whispering Court.** "My servants can do one more thing tonight, {name}."
  - "Put out the lamps." Everyone in the party sees one hex less. Enemy morale starts 2 lower.
  - "Water the wine." The enemy starts with 8% less HP.
- **Mission 7, Desperate Ground.** "One last choice before the river, {name}."
  - "Dig in overnight." The party starts with 10% more HP.
  - "Send word upriver." An Archer joins the party for this battle.

#### Wagers
**In the game now.** The data calls a wager a gambit. Before a battle the Chronicler may offer one optional wager. The player takes it or leaves it. A wager pays only on a win, and only when the win meets its terms. A loss pays nothing, whatever the terms. A won wager adds bonus score. The practice battle offers none.

There are five wagers. Each has an offer line, which the Chronicler speaks, and plain terms, which the dispatch shows.

- **The Unbroken Line.** Terms: win without losing anyone. Bonus score: 100. Offer: "A wager, {name}. Bring every one of yours home from this field and I will write it in the good ink."
- **Before the Kettle Boils.** Terms: win within a set number of turns. The limit is three fifths of the turns the mission allows, rounded up, and never fewer than 3. Bonus score: 100. Offer: "I have put a kettle on, {name}. Win before it boils and the dispatch will say so."
- **Into the Mist.** Terms: everyone in the party sees one hex less. Bonus score: 120. Offer: "There is a mist coming off the water, {name}. March into it by choice and I will count it to your credit."
- **One Fewer at the Fire.** Terms: the last companion stays behind. Bonus score: 150. Offer: "Leave one companion at the fire tonight, {name}. A win with three is worth more than a win with four."
- **Not a Drop.** Terms: win without destroying any enemy unit. The win must come by ground or by surrender. Bonus score: 200. Offer: "Here is a hard one, {name}. Win this field without a single enemy killed, by ground or by surrender alone."

One wager is offered per battle. The choice rotates with the mission and with the number of attempts so far, so a replayed mission may offer a different one. Not every wager suits every mission. Not a Drop is offered only where the mission can be won by capture or by holding ground. One Fewer at the Fire is offered only when the party has at least two companions to leave one behind.

When a wager is won the Chronicler says: "The wager is yours, {name}. I pay my debts in ink, and this one is paid." When it is lost: "The wager is mine this time, {name}. The field is still yours, which matters more."

A won wager also improves the odds of a better tier in the spoils of that battle.

#### Twists
**In the game now.** Four missions carry one twist each, an event that strikes at a set turn and treats both sides alike. The Chronicler warns of it one turn ahead. Missions 1, 2 and 5 have no twist.

- **Storm, mission 3, The Long Hedge.** It breaks on turn 5 and lasts 2 turns. Warning: "The sky is turning. A storm breaks next turn, and no bolt or arrow will carry as far." Arrival: "The storm is here. Every ranged attack reaches one hex less until it passes." End: "The storm has passed. Ranges are as they were."
- **Nightfall, mission 4, Signal Hill.** It falls on turn 6. Warning: "The light is going. From next turn nobody on this field will see as far." Arrival: "Night has fallen. Every unit sees one hex less." The data gives no line for the night ending.
- **Supply wagons, mission 6, The Whispering Court.** They arrive on turn 6. Warning: "I hear wheels. Supply wagons reach both sides next turn." Arrival: "The wagons are in. Every unit still standing has recovered up to a quarter of its HP."
- **Reinforcements, mission 7, Desperate Ground.** They arrive on turn 6. A Shieldbearer joins the party and a Marauder joins the enemy. Warning: "Dust on both roads. Each side has help arriving next turn." Arrival: "Reinforcements have reached both camps."

The brief's starter list also named a flooded ford. That twist is not built.

#### Still planned
**Planned in the design brief.**

- **Memory.** The Chronicler notes how the commander wins: by deception, patience, boldness or mercy. They remark on the pattern and award style titles: the Deceiver, the Patient, the Bold, the Merciful. The data holds win lines and pattern lines for these four styles.
- **Letters.** The Chronicler hands over the dedication and a closing letter, and makes clear that Matt wrote them.

### Lines in the game now
All quoted exactly. {name} is the hero's name. {title} is the hero's earned title. {from} is Matt.

- Opening: "Sit down, {name}. Every commander arrives certain of victory. The good ones leave certain of nothing but their supply lines."
- Mission start: "Your orders are sealed in wax and so are theirs. Neither side reads the other's mail. Begin, {title}."
- Costly win: "A victory, and an expensive one. Count your losses before you count your honours."
- Clean win: "Not a soul lost. I have read many campaigns, {name}, and few end so tidily."
- Merciful win: "They laid down their arms rather than die. That is a victory the history books undervalue."
- Loss: "Defeat is a teacher with a sharp tongue. It has taught me more than victory ever did."
- Turn report openings, three variants: "Both seals broken. Here is what the field saw." / "The orders met the ground. The ground had opinions." / "Read it slowly. The enemy wrote half of this."
- Handing over the letter: "One more dispatch, {name}. I did not write this one, and I would not presume to."
- Introducing the letter: "{name}, these words are not mine. {from} wrote them for you and asked me to carry them."

### Sample lines in the design brief
- After a win by deception: "You showed them one army and fought with another. I approve, and I will deny saying so."

## 4. The hero: Mark

**In the game now (the creator and the fixed hero). Planned in the design brief (the full creation flow).**

The hero is a wizard named Mark, a commander who leads a party of four. The dedication that greets the player reads:

"In honour of Mark, the ultimate explorer across legends and tales from a whole host of complex universes and existences."

A private letter from Matt closes the campaign. It is not reproduced here.

### The creator choices as character facts
The creator screen runs before mission 1. The brief gives these steps.

1. **Name.** The default is Mark.
2. **Race.** One of five (section 6).
3. **Class.** One of fourteen (section 7).
4. **Stats.** Six: Strength, Agility, Vigour, Intellect, Spirit and Presence. Agility sets initiative. Presence sets companion morale and the strength of summons and minions.
5. **Two traits** from a list of twelve. Each gives one benefit and one cost.
6. **Background.** One small starting perk.
7. **Armour and weapon type,** within the limits of the class.
8. **Banner.** A colour and a crest, shown on every unit in the party.

**Changed on 7 December 2026, by Matt's interface brief: a ready start.** Character select opens on a Human Wizard on the Arcane path, named Mark, and each of the six who choose begins on a starter. Every part can be changed, and nothing is stored until the player begins. The paragraph below describes the game before that change. See `docs/assumptions.md`.

**Changed on 6 December 2026, by Matt's word: nothing is chosen for the player.** The title names no commander. "Begin: choose who you will be" opens a screen of fifteen painted figures, at least one for each of the fourteen classes. The player types a name and picks a figure, and that figure is the commander at level 1, painted at level 1, level 10 and level 20. The eight creator steps above remain behind "Build a commander step by step". The old "Quick start" is gone from the title. Its ready Wizard still exists in the rules as the hero of the drill yard and of the tests. That Mark is a Human Wizard with a Scholar background. His two traits are "Mind over Matter" and "Unshakeable Doggedness". He wears cloth, carries a staff and flies a brass banner with a star crest. His highest stat is Intellect and his lowest is Strength.

### The hero as played in mission 1
**In the game now.** In the first mission the Quick start hero is a Wizard, drawn on the map as a star, with 32 HP, a move of 3, initiative 6 and vision of 4 hexes. A hero made in the creator has different numbers, set by the choices above. The hero's three spells are:

- "Arcane Bolt": a dart of raw arcane force. Range 3. No cooldown.
- "Ember Burst": a gout of flame. Heavy damage, slow to recover. Range 3. Cooldown of 3 turns.
- "Frost Bind": light frost damage that roots the target for a turn. Range 3. Cooldown of 3 turns.

The Wizard class tree (section 7) adds talents at levels 3, 6 and 9 that reshape these spells.

### Banner colours and crests
**In the game now.** Six banner colours: Brass, Teal, Azure, Violet, Silver and Jade. Six crests: star, tower, wing, flame, anvil and eye.

### Backgrounds
**In the game now.** Five backgrounds, each with a small perk.

- Soldier: armour +5%.
- Scholar: spell damage +6%.
- Wanderer: sees one hex further.
- Envoy: enemies start with 1 less morale.
- Smith: HP +6%.

### The twelve traits
**In the game now.** Each trait has one benefit and one cost. Eight are general. Four are personal to Mark.

General traits:

- **Night Owl.** Sees one hex further. Acts a little later (initiative -1).
- **Cautious.** Armour +8%. Damage -8%.
- **Bold.** Damage +10%. HP -10%.
- **Scholar.** Spell damage +12%. Acts a little later (initiative -1).
- **Hardy.** HP +12%. Damage -8%.
- **Silver Tongue.** Enemies start each battle with 2 less morale, so they surrender sooner. HP -8%.
- **Stubborn.** Bracing blocks 30% instead of 20%. Sees one hex less.
- **Tinkerer.** Starts each battle with a healing potion. Damage -6%.

### The four personal traits
**In the game now.** These four are drawn from Mark's own character. The file's own descriptions are given first, then what the game does with each.

- **Unshakeable Doggedness.** "Never gives up when he is on the quest for something." Once per battle, a blow that would fell him leaves him standing on 1 HP. Cost: "Slow and steady: initiative -1."
- **Fighting Fit.** "Very fit, healthy and well, thanks to a near-crazed fitness obsession." He moves one hex further each turn. Cost: "Eyes on the stopwatch: sees one hex less."
- **Mind over Matter.** "Can convince himself of anything, and sometimes of the most outlandish things." Spell damage +12%. Cost: "The body disagrees: HP -10%."
- **Family Pride.** "Supports, defends and takes pride in his family." Companions have 12% more HP. Cost: "He takes their knocks to heart: HP -6%."

In the world these read as the habits of a commander. He is stubborn past the point of sense, quick on his feet, persuasive even to himself, and protective of the people who follow him.

### Titles
**Planned in the design brief.** Each victory earns a title tied to the mission's Sun Tzu principle. The title joins the hero's name on every turn report. The seven mission titles are listed in section 10.

## 5. The companions and the roster

### The family choose their own callings
**In the game now, from 6 December 2026, by Matt's word.** Jus, Ety, Kenny, Becks and Izzee have no race and no class until the player picks one for each. The pick is made on the "Your company" screen, straight after the commander is chosen and before the first battle. Each pick is one of the fifteen painted figures, so each has a picture at every tier. A calling can change between battles and never during one.

What stays fixed for each of the five, whatever is picked:

- The name, the trait and its title: Jus "Mumma Bear", Ety "Tabletop General", Kenny "Heart of Gold", Becks "Shieldmaiden", Izzee "Dwarf Healer". The titles "Shieldmaiden" and "Dwarf Healer" stand even where the calling picked is neither. Whether they should change with the calling is open for Matt.
- The words Matt gave about each of them.
- One gift, an ability of their own that they keep under any calling: Jus keeps "Stand Behind Me", Ety keeps "Follow Through", Kenny keeps "Share a Sandwich", Becks keeps "Shield Charge" and Izzee keeps "Field Dressing".
- Kenny never loses morale under any calling.

Everything else comes from the calling: the race, the role, the hit points and the three opening abilities of the class, at a companion's strength.

**The author should not write Jus as a tank, Ety as an archer, Kenny as a healer, Becks as a berserker or Izzee as a dwarf.** Each of those was the ready-made unit. The entries below describe those ready-made units. They now fight only in the drill yard, where the Chronicler says he has "handed out parts", and in a shared game where no one has chosen. Basher does not choose: Matt named her a cleric.

### Jus, "Mumma Bear"
**In the game now.** Jus is a tank. Her title is "Mumma Bear", which is also her trait. The file says she "will do anything to support and defend her family. Spots the detail everyone else misses and never forgets a thing."

She is a square-shaped unit with 44 HP, a move of 3, initiative 3, 30% defence and vision of 4 hexes. Her abilities:

- "Strike": a sword blow. Range 1. 7 physical damage.
- "Challenge": taunt every enemy within 3 hexes for 2 turns. Cooldown of 3 turns.
- "Stand Behind Me": "Mumma Bear shields an ally from 12 damage for 2 turns." Range 2. Cooldown of 3 turns.

Her kit says she draws enemies to herself, then covers a friend with her own protection. She sees a little further than the stock shield-bearer, which fits the file's note that she spots detail.

### Ety, "Tabletop General"
**In the game now.** Ety is a ranged damage dealer. His title is "Tabletop General", which is also his trait. The file says he is "A detective and a ranked tabletop wargamer. Once a 'Gunna', now a man who follows through."

He is a triangle-shaped unit with 26 HP, a move of 3, initiative 7, 10% defence and vision of 5 hexes, the widest in the party. His abilities:

- "Shot": a steady arrow. Range 3. 8 physical damage.
- "Follow Through": "No more "gunna". A careful, heavy arrow." Range 3. 13 physical damage. Cooldown of 2 turns.

The roster lists his calling as "Ranger, Marksman". His abilities are those of the stock Archer, with the heavy shot renamed. His long vision suits a detective and a wargamer who reads the whole board.

### Kenny, "Heart of Gold"
**In the game now.** Kenny is the fourth member of the mission 1 party and the party's healer. Matt describes him as fun and loveable, with the lights on and nobody home. He is not a thinker. Matt calls him a crucial character.

Kenny looks after people in the only ways he knows. He has 26 HP, initiative 5 and 5% defence. He carries:

- "Share a Sandwich": "Kenny hands over half his lunch." Heals an ally for 11. Range 2.
- "Big Hug": "A hug that lasts a little too long." Shields an ally from 10 damage for 2 turns. Range 2. Cooldown of 3 turns.
- "Wild Swing": "He means well." 4 physical damage at range 1.

His trait is "Blissfully Unaware". He never loses morale and never surrenders, because he has not noticed the danger. When an enemy tries to frighten him, the turn report reads: "Kenny has not noticed that anything is wrong. Morale holds."

How Kenny met the others, and what he is to each of them, is open for the author.

### Becks, "Shieldmaiden"
**In the game now.** Matt added Becks on 5 December 2026. Becks is a shieldmaiden who fights as a berserker, and is Matt's partner. The game says: "A shieldmaiden and a badass. Matt's partner." Becks is a melee damage dealer with 36 HP, initiative 6 and 15% defence from the shield. Becks carries:

- "Axe Blow": "A hard cut from behind the shield." 10 physical damage at range 1.
- "Shield Charge": runs at an enemy up to 3 hexes away and strikes shield-first on arrival. 8 physical damage. Cooldown of 3 turns.
- "Battle Fury": 14 physical damage at range 1. Becks takes a quarter of the damage dealt. Cooldown of 2 turns.

The Chronicler says: "Becks carries a shield and has never once hidden behind it. Point Becks at the thickest part of their line and stand well clear." Becks's history and people are open for the author.

### Izzee, "Dwarf Healer"
**In the game now.** Matt added Izzee on 5 December 2026. Izzee is a dwarf, a healer, and Ety's partner. The game says: "A dwarf and a healer. Ety's partner." Izzee has 32 HP, initiative 4 and 15% defence, which makes a sturdier healer than Kenny. As a dwarf, Izzee cannot be knocked back. Izzee carries:

- "Field Dressing": "Clean cloth, steady hands and no fuss." Heals an ally for 10. Range 2.
- "Stone Ward": dwarf craft shields an ally from 12 damage for 2 turns. Range 2. Cooldown of 3 turns.
- "Hammer Tap": "A short swing from a short reach." 6 physical damage at range 1.

The Chronicler says: "Where Ety goes, Izzee goes. Izzee does not let a partner march alone." The line named a dwarf healer until 6 December 2026. Izzee's history is open for the author.

### The Ally, "Ward-bearer"
**In the game now. A nameless companion, and not Matt.** From 6 to 9 December 2026 this companion carried Matt's name. On 9 December Matt said: "I am not the ally, that is another bot character basically!" The companion is the Ally again. The game shows him as "The Ally", with the title "Ward-bearer" and the gift **Raise the Ward**, which he keeps under any calling. The player chooses his people, class, specialisation, name and traits as for the family. His card says "Mark's closest ally. He carries no name.", from the art brief, and carries the approved line: "He asked me to leave his name out. I have left everything else in." The Chronicler says: "The Ally marches with you today, {name}. He asked me to leave his name out. I have left everything else in." He starts as a Starborn Warden of the Aegis school, with the painting whose visor never opens. That painting is also a figure any player may pick.

**Matt himself is not a companion in the first release.** His answers of 9 December are kept for the day he joins: he starts as a Dragonblood Warlock, with no title for now. His trait and any line about him must be his own words.

### Basher, "Proper Mad"
**Changed on the evening of 6 December 2026.** Basher is a Gnome Cleric. Gnome is her people on her card and in the story. No player can pick it. On 8 December 2026 the rules took Gnome in as a people held in reserve, with the trait **Deep Pockets**, so that Basher can command in shared play as a Gnome Cleric of the War Chaplain path. As a commander she keeps her title, her token, her dogs and **Set the Dogs On 'Em**. Her dogs are two Shih Tzus, Bandit and Sapphire. Her rule **Yappers**: the dogs bark at anything that hides, so an enemy within 2 hexes of Basher cannot stay hidden, and Basher cannot be hidden herself. She speaks four lines in battle, approved by Matt: at the start, after a win, when she holds her ground, and when an enemy yields.

**In the game now.** Matt added Basher on 6 December 2026. Basher is a little old cleric with a thick Cornish accent, and a little mad with it. Her two very small dogs follow her everywhere. The game says exactly that, and no more. Basher is a healer with 24 HP, initiative 4 and 5% defence. Her nerve never breaks when others fall. Basher carries:

- "Proper Job": a blessing and a thump on the back. "There. Proper job, my lover." Heals an ally for 10. Range 2.
- "Set the Dogs On 'Em": her two very small dogs go for the ankles. 4 damage, and the target is rooted for a turn. Range 3. Cooldown of 3 turns. "Geddon, my beauties!"
- "Bless 'Ee Dreckly": "I'll bless 'ee dreckly." Then she does it at once. A shield soaks 10 damage for 2 turns. Range 2. Cooldown of 3 turns.
- "Clout": "A mace swung with more joy than aim." 5 physical damage at range 1.

The Chronicler says: "Basher has blessed the whole column twice, and the baggage mule once. Mind your ankles. Her two small dogs go where she goes, and they have opinions." The dogs have no names in the game. Basher's history, and the dogs' names, are open for the author.

### The Medic
**In the game now.** A stock healer named "Medic", title "Field Medic", exists in the data. Kenny is built on it. It carries "Mend", "Ward" and "Staff Strike". It is not in the mission 1 party.

### Other stock units
**In the game now.** Two stock units exist in the data without being in the mission 1 party. The "Guard", title "Shieldbearer", is the tank template on which Jus is built. The "Archer" is the ranged template on which Ety is built. The Guard has 44 HP, 30% defence and the same Strike and Challenge abilities as Jus. The Archer has 26 HP and the same Shot and Aimed Shot as Ety.

### The party and the roster
**In the game now, in part. The rest is planned in the design brief.** The party is the hero plus three companions, chosen before each mission from a roster. The roster holds one ready-made companion for each of the first nine classes, each with a fixed specialisation. The five newer classes have none yet. Companions level with the hero. The player commands every unit. No computer bots control allies. A sound party covers three roles: tank, healer and damage. The pre-mission screen warns when a role is missing and still lets the player go ahead. Companions take a first name and one trait. Where none is given, the brief asks for original characters.

### Maren, "Storm-reader"
**In the game now. An original character, not one of Matt's family.** A Wizard of the Elemental school and a ranged damage dealer. The game says: "A weather-witch from the salt marshes. Counts the seconds between flash and thunder out of habit." Her spells are **Spark** ("a crack of lightning from a clear sky"), **Gale** (a wall of wind that throws its target back) and **Mire** (the ground grips the target's boots). The Chronicler says of her: "Maren says rain by evening. She is seldom wrong, and never quiet about it."

### Osric, "Oathkeeper"
**In the game now. An original character, not one of Matt's family.** A Priest of the Crusader order and a second tank. The game says: "A road-chaplain who has kept every promise he ever made, including the foolish ones." He carries **Righteous Blow**, **Holy Strike**, **Oath of the Shield** (he swears to stand in the way, and nearby enemies must attack him) and **Lay on Hands**, which heals only himself. The Chronicler says of him: "Osric swore to see you through this. I have known him to keep worse promises."

### Brannoc, "Gatekeeper"
**In the game now. An original character, not one of Matt's family.** A Warden of the Controller school, and a tank. The game says: "Kept the gate of a river town for twenty years and let nobody through who had not earned it." He is a square-shaped unit with 40 HP, a move of 3, initiative 4, 20% defence and vision of 3 hexes. He carries **Strike** ("a measured blow"), **Rattle** ("a crack on the helm that stuns for a turn") and **Hobble** ("a thrown weight that slows the target for 2 turns"). The Chronicler says of him: "Brannoc kept a town gate for twenty years, {name}. Nothing passes him that he has not looked at twice."

### Sable, "Pact-bound"
**In the game now. An original character, not one of Matt's family.** A Warlock of the Malice school and a ranged damage dealer. The game says: "Signed a bargain young and has read every line of it since. Will not say what it cost." Sable is a star-shaped unit with 26 HP, a move of 3, initiative 5, 5% defence and vision of 4 hexes. Sable carries **Wither Bolt** ("a bolt of cold shadow"), **Ember Curse** (the target burns for 3 turns) and **Bone Ward** ("a shield of old bone absorbs 6 damage for 2 turns"). The Chronicler says: "Sable made a bargain once and has kept it to the letter. I would not ask about the letter."

### Tamsin, "Clock-watcher"
**In the game now. An original character, not one of Matt's family.** A Spellcaster of the Chronomancer school and a ranged damage dealer. The game says: "Mends clocks for a living and is never late. Finds everyone else slightly slow." Tamsin is a star-shaped unit with 26 HP, a move of 3, initiative 6, 5% defence and vision of 4 hexes. Tamsin carries **Gale Lash** ("a whip of hard wind"), **Quicken** (an ally acts sooner for 2 turns) and **Slow Time** ("time drags at the target for 2 turns"). The Chronicler says: "Tamsin says we are four minutes behind, {name}. She is usually right, and it is usually our fault."

### Garrow, "Hill-breaker"
**In the game now. An original character, not one of Matt's family.** A Titan of the Groundbreaker school, and the party's heaviest tank. The game says: "A quarryman from the high valleys who speaks rarely and carries a club the size of a gatepost." He is a hexagon-shaped unit with 50 HP, a move of 3, initiative 2, 20% defence and vision of 3 hexes. He carries **Slam** ("a two-handed blow with a great club"), **Bellow** (taunt every enemy within 3 hexes for 2 turns) and **Hurl Back** ("a swing that throws the target back 2 hexes"). The Chronicler says: "Garrow has said three words since breakfast, and two of them were to his club. Put him where the line must not move."

### Nettle, "Hedge-witch"
**In the game now. An original character, not one of Matt's family.** A Witch Doctor of the Hexer school and a ranged damage dealer. The game says: "Sells cures at the front door and curses at the back. Keeps both ledgers honest." Nettle is a diamond-shaped unit with 26 HP, a move of 3, initiative 4, 5% defence and vision of 4 hexes. Nettle carries **Grave Bolt** ("a dart of grave-cold"), **Rot Mark** ("a mark that rots for 3 turns") and **Creeping Blight** (blight spreads to every enemy within 1 hex of the target for 3 turns). The Chronicler says: "Nettle brought a cure for every ill and a curse for every cause. Ask for the right one."

### The roster and the party
**In the game now.** The roster holds thirteen companions, in this order: Jus, Ety, Kenny, Becks, Izzee, Basher, Maren, Osric, Brannoc, Sable, Tamsin, Garrow and Nettle. It holds one ready-made companion for each of the first nine classes, with Ety standing for the Ranger, plus the companions Matt named. Before each mission the player picks three. The game suggests a party by class. Warrior, Priest, Spellcaster, Witch Doctor, Titan and Warden heroes are suggested Jus, Ety and Maren. A Warlock hero is suggested Jus, Ety and Kenny. Druid, Cleric, Paladin and Monk heroes are suggested Jus, Ety and Maren. A Rogue hero is suggested Jus, Kenny and Maren. A Wizard or Ranger hero gets the mission's own party, which in mission 1 is Jus, Ety and Kenny. The player may change any of these. The game warns when the party lacks a tank, a healer or damage, and lets the player march anyway.

### What the Chronicler says of the family companions
**In the game now.** Of Jus: "Jus has already counted the enemy twice and noticed the one you missed. Whoever comes for this company must get past her first." Of Ety: "Ety has studied this ground as if it were a table with a ruler on it. He says he will follow through, and these days he does." These two lines were reworded on 6 December 2026 so that they hold under any calling. Of Kenny: "Kenny has brought sandwiches and asked which side we are on. Keep him near whoever is hurt." 

## 6. The eight peoples

**In the game now.** Each race gives a small stat lean, one racial trait, a starting beast and a set of three shape-change forms. The forms are used by the Wizard's Transfiguration specialisation. The pairing of race and class decides the playstyle. Each race has three built forms. The first comes at level 10, the second at level 14 and the third at level 20. Each form is a body of its own, with its own speed, strength and abilities, and each can be left at once with "Own Shape".

### Human
"Adaptable and stubborn in the best way. Humans hold their nerve when plans go wrong."
- Lean: two free points to place in any two stats.
- Trait **Resolve**: morale loss is halved.
- Starting beast: Warhound.
- Forms: Warhound, Bear, Griffin.
  - Warhound (level 10): fast and low to the ground. It bites, and its Harry slows the target for 2 turns.
  - Bear (level 14): slow and tough. Its Roar cuts the damage it takes by 30% for 2 turns.
  - Griffin (level 20): a flyer. Its Stoop dives on an enemy up to 5 hexes away and stuns it for a turn. Take Wing flies for 2 turns over rough ground and water.

### Elf
"Long-sighted people of the old forests. Quick of foot and quicker of thought."
- Lean: Agility and Intellect, one point each.
- Trait **Keen Sight**: sees one hex further through the fog.
- Starting beast: Hawk.
- Forms: Stag, Great Owl, Elder Oak.
  - Stag (level 10): a fast runner. Its Bound leaps at an enemy up to 4 hexes away and strikes on landing.
  - Great Owl (level 14): sees far and strikes unheard. Silent Flight crosses water unseen for 2 turns.
  - Elder Oak (level 20): a slow, sturdy tree. Grasping Roots roots every enemy within 1 hex for 2 turns, and Sap heals an ally within 2 hexes.

### Dwarf
"Miners and masons with stone in the blood. Hard to move and harder to break."
- Lean: Vigour and Strength, one point each.
- Trait **Stoneblood**: cannot be knocked back.
- Starting beast: Boar.
- Forms: Boar, Cave Bear, Stone Golem.
  - Boar (level 10): its Rush runs down an enemy up to 3 hexes away and knocks it back a hex.
  - Cave Bear (level 14): "claws that have dug through rock". Its Crush bears the target to the ground and stuns it for a turn.
  - Stone Golem (level 20): the slowest and hardest form. Quake slows every enemy within 1 hex of the target, and Bedrock raises a stone ward that soaks 16 damage for 3 turns.

### Starborn
"A star-faring people who carry a little of the void home with them."
- Lean: Intellect and Presence, one point each.
- Trait **Void-touched**: the first spell of each battle carries no cooldown.
- Starting beast: Star Lynx.
- Forms: Star Lynx, Void Ray, Nebula Wyrm.
  - Star Lynx (level 10): "claws like cold starlight". Its Fade slips out of sight for 2 turns.
  - Void Ray (level 14): a ranged glider. Its Sting strikes from range, and Numbing Barb silences the target for a turn.
  - Nebula Wyrm (level 20): Star Breath hurts every enemy within 1 hex of the target with arcane fire, and Starlit Scales shield it for 14 damage for 2 turns.

### Forgeborn
"Living constructs, built for a war nobody remembers. Strong, sturdy and a little slow."
- Lean: Strength and Vigour up one each, Agility down one.
- Trait **Self-repair**: regains 2 HP at the end of each turn.
- Starting beast: Clockwork Hound.
- Forms: Scout Drone, Siege Walker, Titan Frame.
  - Scout Drone (level 10): a quick machine that sees 6 hexes. Its Dart fires from range, and Jolt stuns the target for a turn.
  - Siege Walker (level 14): a slow gun platform. Bolt Thrower fires a heavy bolt from long range, and Mortar burns every enemy within 1 hex of the target.
  - Titan Frame (level 20): "a steel fist on a driving rod". Shockwave throws the target back a hex and stuns it, and Plating cuts the damage it takes by 40% for 2 turns.

### Dragonblood
**Changed on the evening of 6 December 2026, and renamed on 7 December.** The people is called Dragonblood. Beside their scales they now carry **Dragon Breath**: once a battle, a breath of fire at an enemy within 2 hexes that also burns every enemy next to it.

"A proud people with drake blood in them. Scaled, broad in the shoulder, and slow to forget a slight." Added on 6 December 2026 at Matt's request.
- Lean: Strength and Spirit, one point each.
- Trait **Scaled Hide**: armour +5%. Scales turn a blade that skin would not.
- Starting beast: Ember Drakeling, "small, warm and short of temper".
- Forms: Drakeling, Wyvern, Elder Drake.
  - Drakeling (level 10): its Snap bites with fire, and Cinder Spit sets a target up to 3 hexes away burning for 2 turns.
  - Wyvern (level 14): a flyer. Swoop falls on an enemy up to 5 hexes away and slows it for 2 turns. Climb flies for 2 turns over rough ground and water.
  - Elder Drake (level 20): Furnace Breath burns the target and every enemy within 1 hex of it, and Molten Scales cut the damage it takes by 30% for 2 turns.

### Dark Elf
"Elves who left the forests for the halls under the mountains. Quiet, patient, and at home where no lamp is lit." Added on 6 December 2026 at Matt's request.
- Lean: Agility and Presence, one point each.
- Trait **Light Step**: initiative +1 on the first turn of a battle. A Dark Elf has moved before the enemy has decided to.
- Starting beast: Dusk Bat, which "hears what the dark is hiding".
- Forms: Dusk Bat, Shadow Panther, Loom Spider.
  - Dusk Bat (level 10): the fastest form in the game. Half the damage of its Needle Bite returns as health, and Shriek silences the target for a turn.
  - Shadow Panther (level 14): Pounce leaps on an enemy up to 3 hexes away and stuns it for a turn. Melt Away steps out of sight for 2 turns.
  - Loom Spider (level 20): its Fang leaves venom behind. Web roots the target and every enemy within 1 hex of it for 2 turns, and Cocoon shields it for 14 damage.

### Orc
"Hill clans who settle arguments by wrestling and wars by charging. Loud, loyal, and stronger than they look, which is saying something." Added on 6 December 2026 at Matt's request.
- Lean: Strength and Vigour, one point each.
- Trait **Battle Fury**: physical damage +5%. An Orc hits as if it were personal.
- Starting beast: Ridge Wolf, which "runs with the clan and eats with it".
- Forms: Ridge Wolf, Aurochs, Hill Troll.
  - Ridge Wolf (level 10): Clan Howl shakes the nerve of every enemy within 2 hexes.
  - Aurochs (level 14): Trample runs down an enemy up to 3 hexes away and knocks it back a hex.
  - Hill Troll (level 20): the slowest form, and it mends itself each turn. Boulder stuns a target up to 4 hexes away, and Thick Hide cuts the damage it takes by 30% for 2 turns.

The histories of the three new peoples are open for the author. The game gives each one a single line and no more.

The Naturalist's beasts (section 7) have racial affinities. The brief says only that each race has its own starting beast with its own affinities. The affinities themselves are not described. In the game now, a Naturalist of level 10 or more may keep the beast of their race at their side.

## 7. The fifteen classes

All fifteen classes are playable now, each with all three specialisations. Each class has three shared abilities from level 1. It has a class tree with one talent from a pair at levels 3, 6 and 9. At level 10 the player picks one of three specialisations. Each specialisation adds abilities at levels 10, 14 and 20 and one talent from a pair at levels 12, 15 and 18. The level cap is 20. Talents and the specialisation itself can be changed freely between missions.

HP and damage use five tiers: lowest, low, medium, high, highest. The brief says never to merge two classes or specialisations, and never to reuse one kit under two names.

### Wizard
**In the game now.**
"A scholar of the old magic. Fragile, far-reaching, and the mind behind the plan." The first class built and the one given most care. Role: damage. Low HP. Cloth only, or no armour. Staff or wand. Tome in the off-hand. Starting spells: Arcane Bolt, Ember Burst and Frost Bind (section 4).

Class talents in the game now:

- Level 3: **Far Sight** (Arcane Bolt reaches one hex further) or **Quick Mind** (initiative +1, "You act before most foes").
- Level 6: **Kindling** (Ember Burst also sets the target alight for 2 turns) or **Deep Frost** (Frost Bind roots for 2 turns).
- Level 9: **Mana Shield** (gain a spell that shields you from damage for 2 turns, cooldown of 4) or **Overcharge** (spell damage +10%, HP -8%).

The three specialisations, chosen at level 10:

- **Arcane.** "Magic drawn from another plane. Conjures supplies and opens portals." Low HP. At level 10 it gains **Planar Gate**: a portal for 3 turns between where the wizard stands and a hex the party has already visited. Any ally who ends a move on either end steps through. The wizard rests the following turn, and the gate has the longest cooldown in the game. At level 14 it gains **Conjure Provisions**, which draws rations from another plane and hands them to an ally. At level 20 it gains **Starfall**, which tears the sky open over a target and strikes every enemy within 1 hex. Talents: Steady Gate or Planar Focus, Full Larder or Tonic (a healing potion in place of rations), Phase Step (a short blink) or Attuned. Planned in the design brief: on the travel map a portal returns the party to a place it has visited.
- **Elemental.** "Earth, wind, water and fire. Damage, and ground the enemy cannot cross." At level 10 it gains **Rock Wall**, a wall of rock on an empty hex that nothing crosses for 3 turns. At level 14 it gains **Quicksand**, which roots and slows every enemy near a target. At level 20 it gains **Convergence**, in which all four elements strike one target at once. The talent tree has four branches of three steps each, and the wizard's three talent points cover one or two branches, so the player specialises. Fire: Flame Lance, Scorch, Inferno. Water: Tide Lash, Ice Prison, Blizzard. Water talents open frost magic. Wind: Gust, Glide, Storm Front. Wind talents open gliding, which crosses any ground, water and gaps. Earth: Stone Skin, Bedrock, Earthquake.
- **Transfiguration.** "Takes the shape of beasts and stranger things. Each race has its own forms." The wizard changes into a beast or construct with its own body, speed and attacks, and can return to their own shape at will. In the game now, every race has three forms, at levels 10, 14 and 20. The Human takes the Warhound, the Bear and the Griffin. The Elf takes the Stag, the Great Owl and the Elder Oak. The Dwarf takes the Boar, the Cave Bear and the Stone Golem. The Starborn takes the Star Lynx, the Void Ray and the Nebula Wyrm. The Forgeborn takes the Scout Drone, the Siege Walker and the Titan Frame. Section 6 describes each. Talents: Lasting Shape or Quick Change, Thick Hide or Savage, Primal Bond or Scholar of Shapes.

### Spellcaster
**In the game now.** "Illusion, counter-magic and time itself. Wins by denying the enemy its plan." The second caster class. Role: damage. Low HP. Cloth or no armour. Dagger, staff or wand. Tome in the off-hand. Starting abilities: **Gale Lash** (a whip of cutting wind, 10 wind damage), **Stone Ward** (wraps an ally in a ward that soaks 7 damage for 2 turns) and **Binding Word** (3 earth damage, and the target is slowed for 1 turn). None of its trees repeats a Wizard tree.

Class talents: at level 3, Long Reach (Gale Lash reaches one hex further) or Quick Wits (initiative +1). At level 6, Thick Ward (Stone Ward soaks 10 and lasts 3 turns) or Lasting Bind (Binding Word slows for 2 turns). At level 9, Hardy (HP +10%) or Slip Step (a spell that blinks you to a free hex within 3).

- **Illusionist.** "Decoys, hidden allies and false signals. Wins by making the enemy aim at the wrong thing." Low HP. Level 10: **Mirror Image**, a false copy of the caster with 1 HP on a hex within 2, which fades after 3 turns and makes enemies waste orders. Level 14: **Veil**, which bends the light around an ally so enemies cannot see them for 2 turns. Level 20: **Befuddle**, which fills an enemy's head with false signals. It deals arcane damage, stuns for 1 turn and hurts the target's nerve. Talents: Twin Image (the image lasts 5 turns) or Sleight (spell damage +8%), Deep Veil (Veil lasts 3 turns) or Shroud (a spell that hides you for 2 turns), False Alarm (a spell that rattles an enemy's nerve) or Quick Hands (initiative +2). The brief calls this Sun Tzu's teaching on deception as a class.
- **Spellbreaker.** "Counterspell, silence and the stripping of wards. Strongest against other casters." Low HP. Level 10: **Null Bolt**, a bolt of dead arcane force that also stops the target casting for 1 turn. Level 14: **Unravel**, which tears 1 ward or enchantment off an enemy and deals 6 arcane damage. Level 20: **Anathema**, a field of dead magic. It hurts every enemy within 1 hex, strips each of one ward or enchantment and silences each for 1 turn. Talents: Long Hush (Null Bolt silences for 2 turns) or Spell Study (spell damage +8%), Deep Unravel (strips 3 wards or enchantments) or Break Rhythm (a spell that interrupts a slower spell), First Strike (initiative +2) or Hollow Ground (a spell that silences every enemy near a target).
- **Chronomancer.** "Time magic. Hastens allies, delays enemies and, once a battle, turns back the clock." Low HP. Level 10: **Quicken**, which makes an ally act much earlier for 2 turns. Level 14: **Slow Time**, 3 arcane damage and a slow for 2 turns. Level 20: **Rewind**. Once per battle it sends one friendly unit back to its position and HP at the start of the turn, and it can lift an ally who fell that turn. Talents: Long Hours (Quicken lasts 3 turns) or Hourglass (initiative +1), Heavy Minutes (Slow Time slows for 3 turns) or Stasis (a spell that freezes one enemy in time), Borrowed Time (a spell that hastens you and every ally within 1 hex) or Time Guard (a spell that makes one ally take 30% less damage for 2 turns).

### Warrior
**In the game now.** "Shield, blade and nerve. Holds the line or breaks it." Medium HP before a specialisation. Leather or mail. Starting abilities: **Strike**, **Pommel Blow** (a short stun) and **Guard Up** (takes less damage for 2 turns).

Class talents: at level 3, Heavy Hand or Iron Stance. At level 6, Ringing Blow (Pommel Blow also slows) or Second Wind (a breath that heals). At level 9, Battle Cry (a roar that shakes the morale of nearby enemies) or Veteran.

- **Tank.** High HP, lower damage, mail or plate, one weapon and a shield. Level 10: **Challenge**, a taunt on every enemy within 3 hexes, who must attack the Tank if they can reach. Level 14: **Shield Wall**, half damage for 2 turns. Level 20: **Unbreakable**, "a shield of sheer nerve" with a taunt. Talents: Loud Voice or Thick Plate, Shield Slam or Bulwark, Hold the Line (an order that protects every ally next to the Tank) or Iron Will.
- **Reaver.** Called Berserker until 6 December 2026, when that name went to the new class. Two-handed weapons only. Low HP, high damage. Level 10: **Charge**, a run at an enemy up to 4 hexes away with a strike on arrival. Level 14: **Reckless Swing**, a huge blow that costs the Berserker a quarter of the damage it deals. Level 20: **Whirlwind**, the weapon spun through every enemy alongside. Talents: Momentum or Blood Price (Strike heals), Frenzy or Brutal, Executioner or Battle Hardened.
- **Soldier.** Two one-handed weapons, or one with a shield or tome. Medium HP, medium damage. Level 10: **Twin Strike**, two quick blows on one target. Level 14: **Cover**, stepping in front of an ally. Level 20: **Forced March**, "a drilled order" that makes the Soldier and nearby allies act sooner. Talents: Drilled Hands or Field Dressing, Hamstring or Close Order, Captain (companions are tougher) or Tireless.

### Priest
**In the game now.** "Shadow or light. Ends lives or saves them." Low HP. Cloth or no armour. Staff, wand or mace. Starting abilities: **Smite** (a lance of holy light), **Mend** (closes an ally's wounds) and **Purify** (lifts one poison, burn or curse and steadies the ally).

Class talents: at level 3, Long Light or Gentle Hands. At level 6, Lingering Light (Mend leaves a thin shield) or Stern Word (a rebuke that silences an enemy caster). At level 9, Sanctuary (a prayer that protects everyone next to the Priest) or Devout.

- **Unholy.** Shadow magic. Calls on the undead and the shadow world. Cloth only. The frailest body and the hardest single blows. Level 10: **Shadow Bolt**. Level 14: **Raise the Dead**, which calls a fallen soldier out of the ground to fight for a few turns. The Risen Soldier carries "an old blade in a hand that no longer tires." Level 20: **Night Falls**, darkness that harms every enemy near a target and shakes their nerve. Talents: Grave Chill or Dark Study, Restless Dead or Siphon (heals the caster for half the damage dealt), Dread (breaks one enemy's nerve) or Shade Walk (steps half into the shadow world, unseen).
- **Angelic.** Heals self and allies through holy power. Staff only. Heals a little more with no armour at all. Level 10: **Radiant Mend**, a strong healing light at long reach. Level 14: **Circle of Light**, which heals everyone near the Priest. Level 20: **Benediction**, a radiant ward and a little healing for every ally nearby. Talents: Clear Sight or Overflow, Wide Circle or Guardian Light, Serenity or Halo.
- **Crusader.** Mail, a large shield and a holy blow held in reserve. Plate from level 15. One-handed sword or mace. It gives up Mend and Purify and heals only itself. Level 10: **Righteous Blow** and **Holy Strike**, "the weapon blazes". Level 14: **Lay on Hands**, which "works on no one else". Level 20: **Judgement**, "a verdict delivered by hand". Talents: Zeal or Stalwart, Consecrate or Deep Faith, Vow or Rally.

### Witch Doctor
**In the game now.** "Curses, bound demons and bargains with the dead." Role: damage. Low HP before a specialisation. Cloth or leather, or no armour. Staff, dagger, mace or club. Tome in the off-hand. Starting abilities: **Grave Bolt** (a bolt of grave-cold shadow), **Rot Mark** (2 shadow damage each turn for 3 turns) and **Bone Charm** (a charm of knotted bone that absorbs 5 damage for 2 turns).

Class talents: at level 3, Long Sight (Grave Bolt reaches one hex further) or Tough Hide (HP +8%). At level 6, Deep Rot Mark (Rot Mark lasts 4 turns) or Stronger Charm (Bone Charm absorbs 8). At level 9, Quick Hands (initiative +2) or Cleansing Smoke (a smoke that lifts one poison, burn or curse from an ally).

- **Necromancer.** "Sells part of their own life to call back the fallen. Heavy shadow blows that cost the caster a little blood." Medium HP. Cloth or leather. Staff, dagger, mace or club. Level 10: **Raise Fallen**. The caster pays half of current HP for the rest of the battle, and a fallen ally rises with one third of their maximum HP. Level 14: **Soul Lash**, 14 shadow damage, and the caster takes back one fifth of the damage dealt. Level 20: **Grave Rend**, "the strongest blow in the craft", 22 shadow damage with the same one fifth taken back. Talents: Deep Reserves (HP +10%) or Fell Study (spell damage +8%), Quick Grave (Raise Fallen returns after 6 turns instead of 8) or Lingering Lash (Soul Lash also rots its target), Grave Ward (takes 25% off all damage you take for 2 turns) or Bone Reach (Grave Rend reaches one hex further).
- **Demonbinder.** "Binds demons to fight at their side. Weak in their own hand, strong in the company they keep." Low HP. Cloth or leather. Staff, dagger or club. Each demon fights as a separate unit for a few turns. Level 10: **Call Cinder Imp**, which binds a Cinder Imp for 5 turns. It spits coals at range and sets targets smouldering. Level 14: **Call Gloom Hound**, a Gloom Hound for 5 turns, which bites and slows. Level 20: **Call Hollow Warden**, a Hollow Warden for 6 turns, "empty armour, full of a promise", which holds the line and draws every enemy eye for 2 turns. Talents: Firm Bonds (HP +8%) or Loud Oaths (summons grow stronger, spell damage +10%), Long Leash (the Cinder Imp stays for 7 turns) or Hunter's Pack (the Gloom Hound stays for 7 turns), Shared Pain (takes 25% off all damage you take for 2 turns) or Swift Binder (initiative +2 and move +1).
- **Hexer.** "Curses and dark magic. Lays rot on many foes at once and lets it stack. Never a burst, always a pressure." Low HP. Cloth or leather. Staff or dagger. Level 10: **Creeping Blight**, a rot that spreads. Every enemy within 1 hex of the target takes 3 shadow damage each turn for 4 turns. Level 14: **Choking Cloud**, a grey cloud. Every enemy within 2 hexes of the target takes 2 shadow damage each turn for 4 turns. Level 20: **Wide Curse**, a curse on a whole crowd. Every enemy within 2 hexes takes 4 shadow damage each turn for 4 turns and is slowed for 1 turn. Talents: Black Study (spell damage +8%) or Steady Curse (Rot Mark lasts 5 turns), Wider Blight (Creeping Blight reaches 2 hexes) or Evil Eye (a spell that silences a target for 1 turn), Deep Rot (Choking Cloud does 3 damage a turn) or Dread Mark (a spell that breaks an enemy's nerve).

### Warlock
**In the game now.** "Bargains with dark powers. Fights beside a bound minion from level 10." Role: damage. Low HP. Cloth or no armour. Staff, wand or dagger. Tome in the off-hand. Starting abilities: **Wither Bolt** (a bolt of rot from the hand, shadow damage), **Ember Curse** (a slow curse that burns for 3 fire damage a turn for 3 turns) and **Bone Ward** (bones rise around you, a shield of 6 for 2 turns). Every specialisation fields one bound minion of its own kind. The Warlock deals its own damage. This sets it apart from the Demonbinder, who commands summoned demons and barely attacks.

Class talents: at level 3, Dark Bargain (spell damage +6%) or Long Reach (Wither Bolt reaches one hex further). At level 6, Hot Curse (Ember Curse deals 4 a turn) or Thick Bones (Bone Ward shields for 9). At level 9, Soul Pact (HP +10%) or Hex of Weakness (a curse that slows).

- **Desolation.** "Burst damage. Big spells, long waits and an ember imp at your side." Low HP. Minion: the **Ember Imp**, "bound to a flame", whose Flare is 7 fire damage. Level 10: **Ruin**, a crushing blast of shadow with heavy damage. Level 14: **Rain of Cinders**, 10 fire damage to every enemy within 1 hex of the target. Level 20: **Oblivion**, "the target is unmade", 24 arcane damage. Talents: Black Fire (spell damage +8%) or Deeper Ruin (Ruin deals 18), Wide Ash (Rain of Cinders reaches 2 hexes) or Fel Spark (a quick fire spell), Imp Fury (minion HP +20%) or Final Word (Oblivion cools down a turn faster and deals 26).
- **Suffering.** "Damage over time. Loads its curses onto one target while a leech wraith feeds on it." Low HP. Minion: the **Leech Wraith**, "hungry for pain", whose Feast on Pain deals 5 shadow damage and heals the wraith for half of it. Level 10: **Agony**, 4 shadow damage a turn for 4 turns. Level 14: **Wasting Brand**, 3 fire damage a turn for 5 turns, and the target slows for a turn. Level 20: **Reap Torment**, 10 shadow damage, and the Warlock heals for half of it. Talents: Deep Agony (burns for 5 turns) or Cruel Study (spell damage +8%), Sharper Brand (4 a turn) or Silent Dread (a spell that silences), Hardy Wraith (minion HP +20%) or Hungry Reap (heals for all the damage dealt).
- **Malice.** "Steady damage every turn. A spite hound runs at your heel and bites whatever you curse." Low HP. Minion: the **Spite Hound**, "bred to bite", whose Pounce deals 6 physical damage and slows the target for a turn. Level 10: **Spiteful Bolt**, a quick bolt of 12 shadow damage. Level 14: **Venom Lash**, 6 fire damage and then 2 a turn for 3 turns. Level 20: **Cruel Flame**, a ring of black flame that deals 12 fire damage to every enemy within 1 hex of the target. Talents: Quick Spite (Spiteful Bolt has no wait) or Grim Focus (spell damage +8%), Lasting Venom (Venom Lash burns for 4 turns) or Quick Hands (initiative +1), Hound Pack (minion HP +20%) or Wider Flame (Cruel Flame deals 14).

### Titan
**In the game now.** "A mountain that walks. Absorbs what would fell an army." Role: tank. High HP before a specialisation. Leather, mail or plate. Sword, mace, axe, hammer, club, great mace or staff. Any shield, or a tome. Starting abilities: **Slam** (a heavy blow with whatever is in hand), **Shoulder Charge** (lean in and shove, and the target is slowed for 2 turns) and **Stone Skin** (take 30% less damage for 2 turns).

Class talents: at level 3, Big Bones (HP +8%) or Dense Hide (armour +6%). At level 6, Deep Roots (Stone Skin lasts 3 turns) or Rock Catch (a breath that heals you). At level 9, Rumble (a stamp that shakes the morale of every enemy within 2 hexes) or Mountain Blood (HP +10%).

- **Bones.** "The deepest well of HP in the field and the weakest blows. Turns aside or delays the worst bursts, and needs a healer to survive the wait." The highest HP tier. Mail or plate. Sword, mace or axe, with a shield. Level 10: **Bone Plate**, which takes 75% less damage for 1 turn. Level 14: **Borrowed Time**. For 2 turns all damage taken is held back, and it then lands as damage over time across the next 3 turns. Level 20: **Last Pillar**, a shield of living stone that absorbs 25 damage for 3 turns, with 25% less damage taken for 2 turns. Talents: Short Wait (Bone Plate is ready again after 3 turns) or Thick Bones (HP +10%), Share the Load (a guard that cuts an ally's damage taken) or Plate Skin (armour +8%), Long Patience (Borrowed Time holds damage for 3 turns) or Unbowed (HP +8% and initiative +1).
- **Groundbreaker.** "A giant with a great club. Draws every eye, hurls enemies back and stuns casters mid-spell. Blunt two-handed weapons only." High HP. Leather or mail. Club, hammer or great mace. Level 10: **Bellow**, which taunts every enemy within 3 hexes for 2 turns, so they must attack if they can reach. Level 14: **Hurl Back**, a sweep that knocks the target back 2 hexes. Level 20: **Skull Cracker**, a crushing overhead blow that stuns for 2 turns. A fast stun stops a slower spell. Talents: Big Lungs (Bellow lasts 3 turns) or Giant Frame (HP +10%), Ground Pound (a stamp that stuns every enemy next to you) or Heavy Swing (physical damage +10%), Boulder Throw (a throw that hits from range and slows) or Living Cliff (HP +8% and armour +4%).
- **Earthshaper.** "Raises walls and high ground and reshapes the field. Sturdy, and not much of a fighter. Walls are spells and need a calm hand." High HP. Leather or mail. Staff, mace or club. Level 10: **Raise Wall**, a wall of rock on an empty hex for 3 turns that nothing crosses. Level 14: **High Ground**, a hill lifted under a hex for 4 turns, where whoever stands sees and fights better. Level 20: **Sink the Field**, which turns a hex to water for 3 turns. Enemies in it are rooted for 2 turns and take 6 damage. Talents: Lasting Stone (Raise Wall lasts 5 turns) or Deep Footing (HP +10%), Thicket (a spell that grows brush to hide in) or Quarry Eye (spell damage +10%), Earthen Guard (a ward of stone for an ally) or Bedrock (HP +8% and armour +4%).

### Warden
**In the game now.** "A watchful guardian who denies the enemy room to act. Stuns, slows and holds them, or stands in the way." Role: tank. High HP before a specialisation. Cloth, leather or mail. Sword, mace, axe, dagger, wand or staff. Small shield, shield or tome. Starting abilities: **Strike** (a steady blow), **Rattle** (a hard knock to the head that stuns for a turn) and **Hobble** (a cut at the legs that slows for 2 turns).

Class talents: at level 3, Hard Lessons (armour +5%) or Quick Feet (initiative +1). At level 6, Snare (a snare that roots one enemy within 3 hexes for 1 turn) or Deep Cut (Hobble slows for 3 turns). At level 9, Watchful (vision +1) or Sturdy (HP +10%).

- **Controller.** "Stuns, silences and roots. Hits softly and never lets the enemy act as planned." Medium HP. Cloth or leather. Staff, wand, dagger or sword. Level 10: **Hush**, which silences an enemy within 3 hexes for 2 turns. Level 14: **Grasping Roots**, which roots every enemy within 1 hex of the target for 2 turns. Level 20: **Lockdown**, which stuns every enemy within 2 hexes for 1 turn and slows them for 2. The brief says it should be frustrating to fight against. Talents: Long Hush (Hush lasts 3 turns) or Quick Mind (initiative +2), Blinding Dust (a cloud that slows and silences one enemy within 3 hexes) or Stripped Bare (a spell that removes 1 beneficial effect from an enemy within 3 hexes), Iron Grip (Grasping Roots hold for 3 turns) or Keen Will (spell damage +10% and HP +6%).
- **Defender.** "Swaps places with an ally to pull them from danger, then takes the hits. Mail, never plate. High HP, low damage." Two one-handed weapons, or one with a small shield. Level 10: **Interpose**, which swaps places with a friendly unit within 4 hexes. The ally leaves the threat and the Defender takes it. Level 14: **Brace**, which takes 40% less damage for 2 turns. Level 20: **Bodyguard**, which swaps places with an ally within 4 hexes, then takes 30% less damage for 2 turns and taunts enemies within 2 hexes for 1 turn. Talents: Quick Step (Interpose is ready again after 2 turns) or Fitted Mail (armour +6%), Shove (a shove that knocks an enemy back a hex) or Broad Back (HP +12%), Rally Round (an order that makes you and every ally within 1 hex take 25% less damage for 2 turns) or Stalwart (HP +8% and armour +4%).
- **Aegis.** "Casts wards of stone, tide, radiance and gale on itself and its allies. Each substance turns some blows and fails against others." Medium HP. Cloth, leather or mail. The data gives it the healer role. Level 10: **Rampart Ward**, a stone ward on an ally within 4 hexes for 3 turns that soaks 14 damage. Stone blunts physical and wind hits, and frost wears it at double speed. Level 14: **Tide Bulwark**, a wall of water around the caster and every ally within 1 hex for 3 turns, each soaking 10. Tide blunts fire and earth hits, and wind wears it at double speed. Level 20: **Radiant Aegis**, light around an ally within 4 hexes for 3 turns that soaks 20 and clears 1 harmful effect. Light blunts shadow and arcane hits, and physical blows wear it at double speed. Talents: Gale Ward (a ward of wind for one ally) or Deep Stone (Rampart Ward soaks 20), Plain Bubble (a bubble that soaks any damage equally) or Warded Mind (shields and wards are 10% stronger), Gale Surge (a gale that wards you and every ally within 2 hexes) or Tidal Heart (HP +10%).

### Ranger
**In the game now.** "Bow, stealth and beasts. Strikes from where the enemy is not looking." Role: damage. Low HP before a specialisation. Cloth or leather, or no armour. Bow, crossbow, dagger, sword or staff. No off-hand. Starting abilities: **Aimed Shot** (a steady shot from range 3), **Hobbling Shot** (a shot at the legs from range 3 that slows for 2 turns) and **Slip Away** (melt into cover, hidden for 2 turns or until you attack).

Class talents: at level 3, Keen Eye (physical damage +8%) or Light Step (initiative +1). At level 6, Pinning Shot (Hobbling Shot slows for 3 turns) or Long Cover (Slip Away hides you for 3 turns). At level 9, Volley (a volley that hits every enemy within 1 hex of the target) or Wide Eyes (vision +1).

- **Marksman.** "Leather and a bow or crossbow. Low HP and high damage. Bursts enemies down from range, and falls fast once they reach you." Level 10: **Piercing Shot**, a hard shot from range 4 that bites deep. Level 14: **Rapid Fire**, two quick shots at one target from range 3. Level 20: **Killing Shot**, one huge shot from range 5. Talents: Long Draw (physical damage +8%) or Quick Nock (Piercing Shot is ready again after 2 turns), Poisoned Tips (a shot that poisons for 3 turns) or Steady Hands (initiative +1), Deadeye (physical damage +10%) or Arrow Storm (a storm of arrows that hits every enemy within 1 hex of the target).
- **Scout.** "Light and quick. Moves one hex further each turn. Holding position for a turn hides you for 3 turns, or until you attack. Entering brush hides you at once." Medium HP. Level 10: **Ambush Shot**, a shot from range 3 that suits an unseen archer. Level 14: **Smoke Bomb**, a smoke pot at the caster's feet. The caster is hidden for 2 turns and every enemy within 1 hex is slowed for 2. Level 20: **Shadow Run**, a dash of up to 4 hexes to an enemy and a strike, with 1 turn hidden after. Talents: Fleet Foot (move one hex further) or Knife Edge (physical damage +8%), Trip Wire (a snare that roots an enemy at range 3 for 1 turn) or Quick Reflexes (initiative +2), Sure Footed (armour +6%) or Vanish (a trick that hides you and hastens you for 2 turns).
- **Naturalist.** "Commands beasts that fight as separate units. Weak with the bow, but never alone. More beasts answer the call with levels." Medium HP. Bow, staff or dagger. It starts with a **Grey Wolf** at its side, a pack hunter whose Howl shakes the nerve of every enemy within 2 hexes. Level 10: **Call Bear**, a bear for 4 turns. Level 14: **Call Hawk**, a hawk that strikes from the air for 4 turns. Level 20: **Call Boar**, a mighty boar that breaks the line for 4 turns. Each call has a range of 2. Talents: Thick Hides (companions have 15% more HP) or Pack Bond (HP +10%), Beast Lore (a salve that heals an ally within 2 hexes, beasts too) or Wild Cry (a call that hastens you and every ally within 2 hexes for 2 turns), Alpha (companions have 20% more HP) or Second Pack (a call for a second wolf for 4 turns). From level 10 the Naturalist also has **Tame** and may keep the beast of their own race in place of the wolf. A third level 18 talent, **Dragon-Speaker**, lets a level 20 Naturalist tame a drake. See "Beasts, demons and taming" in section 10.

### Druid
**In the game now.** "A keeper of the wild places who wears the shapes of beasts." Role: damage. Low HP before a specialisation. Cloth or leather, or no armour. Staff, club or dagger. Tome in the off-hand, or none. Starting abilities: **Thornshot** (a barbed seed from range 3, 9 earth damage), **Dew Balm** (heals an ally within 3 hexes for 6) and **Nettle Sting** (2 earth damage, then 2 more each turn for 3 turns). It keeps its own caster kit and has no summons. This sets it apart from the Wizard's Transfiguration and the Ranger's Naturalist. Transfiguration is a Wizard specialisation and the Naturalist commands beasts. The Druid's own specialisation, the Shifter, becomes the beast.

Class talents: at level 3, Far Thorns (Thornshot reaches one hex further) or Green Thumb (healing and shields +8%). At level 6, Festering Sting (Nettle Sting lasts 4 turns) or Barkskin (a spell that hardens your skin into a shield of 10 for 3 turns). At level 9, Soft Rain (a shower that heals you and every ally within 2 hexes for 5) or Deep Roots (HP +10%).

- **Shifter.** "Wears the shapes of its own people, one more at levels 10, 14 and 20." Medium HP. Forms have 15% more HP and hit 10% harder. Between shapes it stays a druid, and its shields and haste carry into a form. Level 10: **Feral Surge**, which makes you act sooner for 2 turns and take 20% less damage. Level 14: **Heartwood Skin**, a shield of 16 for 3 turns. Level 20: **Call of the Herd**, which heals you and every ally within 2 hexes for 8 and makes each act sooner for 2 turns. Talents: Long Prowl (forms last 1 turn longer and the cooldown on changing shape is 1 turn shorter) or Feral Vigour (HP +8%, healing and shields +10%), Rending Instinct (forms deal 14% more damage) or Shed Skin (a spell that heals you for 10 and lifts two poisons, burns or curses), Apex (forms have 10% more HP and deal 8% more damage) or Second Growth (Heartwood Skin shields for 24 and recovers a turn sooner).
- **Grovekeeper.** "Tends the living line." Low HP. Healing and shields +12%, damage -8%. Regains 2 HP each turn. Level 10: **Heartvine**, which heals an ally within 4 hexes for 10 and wraps them in a shield of 6 for 3 turns. Level 14: **Grove Bloom**, which heals you and every ally within 2 hexes for 6 and lifts one poison, burn or curse. Level 20: **Briar Ring**, which roots every foe within 2 hexes for 1 turn and gives you and your allies within 2 hexes a shield of 8 for 3 turns. Talents: Long Tendril (Heartvine reaches 5 hexes) or Evergreen (HP +10%, armour +4%), Wide Bloom (Grove Bloom reaches 3 hexes) or Snaring Vines (a spell that deals 3 earth damage and roots an enemy for 1 turn), Lifebloom (healing and shields +12%) or Moss Haven (a spell that makes one ally take 30% less damage for 2 turns).
- **Tempest.** "Calls down lightning and gale. Wide bolts that hit whole groups, hard shoves and a sky-splitting finish." The lowest HP, with HP -15%, damage -12% and best at the back. Level 10: **Forked Lightning**, 3 wind damage to the target and every enemy within 1 hex of it. Level 14: **Cyclone Hurl**, 3 wind damage to the same group, and each is thrown back 2 hexes. Level 20: **Skybreak**, 5 wind damage to every enemy within 2 hexes of the target. Talents: Long Fork (Forked Lightning reaches one hex further) or Charged Air (spell damage +10%, HP -6%), Thunder Tail (Cyclone Hurl also slows for 2 turns) or Flash Flood (a spell that raises a pool on an empty hex that nothing crosses for 3 turns), Eye of the Storm (spell damage +8% and initiative +1) or Rolling Thunder (a spell that deals 7 wind damage and stuns one enemy for 1 turn).

### Rogue
**In the game now.** "A knife in the dark. Unseen until the blow lands." Role: damage. Low HP. Leather or no armour. Dagger or sword. No off-hand. Starting abilities: **Quick Cut** (8 physical damage at range 1), **Venom Edge** (3 damage, then 3 poison damage at the start of each of the next 3 turns, and poison ignores armour) and **Dusk Step** (hidden for 2 turns or until you attack). Like the Ranger it hides, but it fights at range 1 and has no bow, no beasts and no spells. It has the highest starting initiative of the five newer classes.

Class talents: at level 3, Opening Blow (a heavy stab of 14 damage that takes 4 turns to recover) or Soft Boots (initiative +2). At level 6, Deep Venom (Venom Edge poisons for 4 turns) or Long Shadow (Dusk Step hides you for 3 turns). At level 9, Knife Storm (a throw that deals 6 damage to every enemy next to you and hides you for 1 turn) or Spring Heels (move one hex further).

- **Assassin.** "One target, one cut." Low HP. Level 10: **Unseen Thrust**, a hard blow for 15 damage. Level 14: **Slip Behind**, a dart of up to 4 hexes to an enemy and a stab on arrival for 12 damage. Level 20: **Last Breath**, one cut for 24 damage. Talents: Keen Edge (physical damage +8%) or Quick Opener (Unseen Thrust is ready again after 2 turns), Cut the Cords (a cut that deals 8 damage and strips one beneficial effect) or Sharp Reflexes (initiative +2), Cold Nerve (physical damage +10%) or Patient Blade (Last Breath is ready again after 3 turns).
- **Trickster.** "False copies, swapped places and spiked ground." Low HP. It wins by wasting enemy turns, not by killing quickly. Level 10: **Straw Man**, a false copy with 1 HP that fades after 3 turns, while you are hidden for 2 turns or until you attack. Level 14: **Sleight of Hand**, which swaps places with an ally within 4 hexes and hides that ally for 2 turns or until they attack. Level 20: **Caltrop Field**, which deals 4 damage to every enemy within 2 hexes, slows each for 2 turns and roots each for 1. Talents: Stuffed Twice Over (Straw Man lasts 5 turns) or Quick Fingers (initiative +2), Warm Hand (Sleight of Hand also hastens the ally for 1 turn) or Dirty Shove (a shove that deals 4 damage and knocks an enemy back a hex), Smoke and Mirrors (a cloud that hides you and every ally within 2 hexes for 2 turns) or Eyes in the Dark (vision +1 and initiative +1).
- **Poisoner.** "Vials, fumes and slow death." Low HP, damage -6%. Poison goes through armour and stacks, so it wins long fights. Level 10: **Black Vial**, a vial thrown from range 3 for 3 damage, then 3 poison damage a turn for 3 turns. Level 14: **Choking Mist**, a cloud at range 3 that deals 2 damage to every enemy within 1 hex of the target, then 2 poison damage a turn for 3 turns. Level 20: **Slow Death**, a venom at range 3 for 4 damage, then 3 poison damage a turn for 4 turns. Talents: Strong Dose (Black Vial poisons for 4 turns) or Still Hands (physical damage +8%), Bitter Cure (a cure that lifts 2 poisons, burns or curses from an ally and heals 6) or Thick Fumes (Choking Mist spreads 2 hexes around its target), Lethal Brew (physical damage +10%) or Quick Brew (Slow Death is ready again after 3 turns).

### Cleric
**In the game now.** "A field chaplain who mends the line and steadies its nerve." Role: healer. Medium HP. Leather or no armour. Mace or sword. Small shield or tome in the off-hand. Starting abilities: **Mace Flare** (8 holy damage from range 2), **Salve** (heals an ally within 2 hexes for 8) and **Absolve** (lifts up to two poisons, burns or curses from an ally within 3 hexes and heals 3). It is sturdier than the Priest and heals from closer in. The Mender can raise a fallen ally, which no Priest specialisation does.

Class talents: at level 3, Long Reach (Salve reaches one hex further) or Warm Hands (healing and shields +8%). At level 6, Deep Absolution (Absolve lifts three afflictions and heals more) or Sober Talk (a spell that deals 4 holy damage to an enemy within 3 hexes and takes 3 morale from it). At level 9, Unflinching (HP +10%) or Soft Song (a hymn that heals you and every ally within 2 hexes for 5).

- **Mender.** "The strongest healing in the game." Medium HP, healing +22%, damage -20%. Cloth or leather, or no armour. Mace or staff. Tome in the off-hand, or none. Level 10: **Deep Mending**, which heals an ally within 3 hexes for 16, the strongest single heal there is. Level 14: **Mercy Rain**, which heals an ally within 4 hexes and every ally within 1 hex of them for 9. Level 20: **Second Dawn**. You pay a quarter of your current HP for the rest of the battle, and a fallen ally within 2 hexes rises with half their maximum HP. Talents: Quick Draught (Deep Mending returns after 1 turn) or Pure Hands (healing and shields +10%), Wide Rain (Mercy Rain reaches every ally within 2 hexes of its target) or Mercy Shield (a shield of 14 for 3 turns on one ally), Bottomless Cup (Second Dawn returns after 6 turns) or Cleansing Tide (a wash that lifts two afflictions from an ally and every ally within 1 hex of them and heals each for 4).
- **War Chaplain.** "Mail, mace and a shield." Low HP, damage -15%, healing -15%. Mail only. Mace or sword. Small shield or shield. Its light mends the allies around it and burns the enemies beside it in the same breath. Level 10: **Sunburst**, which heals every ally within 1 hex for 4 and deals 5 holy damage to every enemy within 1 hex. Level 14: **Iron Psalm**, a stone ward that soaks 5 damage for 3 turns on you and every ally within 2 hexes, and takes 1 morale from every enemy within 2 hexes. Level 20: **Tolling Light**, which heals every ally within 2 hexes for 5 and deals 6 holy damage to every enemy within 2 hexes, each losing 1 morale. Talents: Iron Hand (physical damage +8%) or Lasting Mail (armour +6%), Mending Grip (a mace blow for 8 damage that heals you for half of it) or Wide Sunburst (Sunburst reaches 2 hexes), Rousing Song (a verse that lifts one affliction and gives you and every ally within 2 hexes 25% less damage taken for 2 turns) or Hard Faith (HP +12%).
- **Seer.** "Reads the enemy's intent." Low HP, healing +12%. Cloth or leather. Mace, staff or wand. Tome, small shield or none. It strips blessings, silences casters and calms rage. It heals well, though not like a Mender. Level 10: **Lay Bare**, which strips 2 beneficial effects from an enemy within 4 hexes and deals 9 holy damage. Level 14: **Stilled Tongues**, which silences every enemy within 1 hex of the target for 2 turns. Level 20: **Field of Peace**, in which all enemy threat falls to nothing while you and every ally within 2 hexes heal 8 and take 20% less damage for 2 turns. Talents: Watcher's Eye (vision +1 and initiative +1) or Long Unveiling (Lay Bare strips 3 beneficial effects), Deep Hush (Stilled Tongues lasts 3 turns) or Fore-sight (a warning that hastens one ally for 1 turn and gives a shield of 8), Mind at Rest (healing and shields +10%) or Sharp Tongue (a truth that strips 2 beneficial effects from an enemy and takes 3 morale from it).

### Paladin
**In the game now.** "An oath in plate. Shields the weak and smites what threatens them." Role: tank. High HP before a specialisation. Leather or mail. Sword, mace, axe, two-handed sword, great mace or hammer. Small shield or shield, or none. Starting abilities: **Vowed Blow** (10 physical damage), **Sworn Shield** (a shield on one ally within 3 hexes that soaks 9 damage for 2 turns) and **Sunbrand** (12 holy damage to an enemy within 2 hexes). The Priest's Crusader carries a shield and heals only itself. The Warrior's Tank guards the allies beside it. The Paladin carries a shield and guards allies from range.

Class talents: at level 3, Oath of Steel (armour +5%) or Gentle Vow (a heal of 8 for an ally next to you). At level 6, Wide Vow (Sworn Shield also covers every ally within 1 hex of its target) or Call Out (a challenge that makes one enemy within 4 hexes attack you for 2 turns). At level 9, Oathbound (HP +10%) or Morning Light (a ward of radiant light that soaks 14 damage for 3 turns on an ally within 3 hexes).

- **Protector.** "Stands in front and puts the oath on others." High HP, damage -20%. Mail, and plate from level 15. Sword or mace. Shield or large shield. Level 10: **Stand Forth**, which makes every enemy within 2 hexes attack you for 2 turns if it can reach, and gives you and every ally within 2 hexes a shield of 6 for 2 turns. Level 14: **Shield the Weak**, a shield on one ally within 4 hexes that soaks 14 damage for 3 turns. Level 20: **Oath Unbroken**, which makes every enemy within 2 hexes attack you for 2 turns and gives you and every ally within 2 hexes 35% less damage taken for 3 turns. Talents: Long Stand (Stand Forth holds the enemy for 3 turns) or Oath Plate (armour +6%), Guard Oath (a guard that makes one ally within 4 hexes take 40% less damage for 2 turns) or Broad Vow (HP +12%), Steadfast Prayer (a prayer that heals you for 10 and cuts damage taken by 25% for 2 turns) or Unmoved (HP +8% and armour +4%).
- **Lightbringer.** "A healer in armour." Medium HP, healing +15%, damage -5%. Leather or mail. Mace or sword. Shield, small shield or tome. Level 10: **Healing Gleam**, which heals an ally within 3 hexes for 12. Level 14: **Lantern Ward**, a radiant ward on an ally within 4 hexes that soaks 14 damage for 3 turns and heals them 4. Level 20: **Break of Day**, which heals you and every ally within 2 hexes for 9, lifts one affliction and gives 20% less damage taken for 2 turns. Talents: Steady Light (armour +5%) or Long Gleam (Healing Gleam reaches 4 hexes), Sharp Light (a spell that deals 8 holy damage and slows an enemy within 2 hexes for 2 turns) or Warm Light (healing and shields +8%), Pure Heart (healing and shields +10%) or Lamp-bearer (a shield of 8 for 2 turns on one ally and every ally within 1 hex of them).
- **Avenger.** "A two-handed weapon and the light behind it." Low HP, the frailest of the three. Spell damage +15%. Leather only. Two-handed sword, great mace, hammer, sword or mace. Small shield or none. Level 10: **Avenging Rush**, a run at an enemy up to 4 hexes away and a strike on arrival for 10 holy damage. Level 14: **Searing Verdict**, a blow for 15 holy damage that takes 1 morale from the target. Level 20: **Sunfall**, which deals 12 holy damage to every enemy within 1 hex of a target within 4 hexes, each losing 2 morale. Talents: Sharpened Oath (spell damage +8%) or Hasty Vow (Avenging Rush returns after 2 turns), Tithe-taker (a radiant blow for 8 damage that heals you for half of it) or Hardened Zeal (HP +10%), Last Reckoning (one blow of 20 holy damage on a long cooldown) or Unbowed (HP +12%).

### Monk
**In the game now.** "A fighter with no weapon and no armour, who needs neither." Role: damage. Medium HP. No armour. Bare hands (id `fists` in the gear data), staff or dagger. No off-hand. Starting abilities: **Open Palm** (9 physical damage at range 1), **Pressure Point** (3 damage and a stun for 1 turn, and a fast stun stops a slower spell) and **Steady Breath** (heals you for 8 and lifts 1 poison, burn or curse). The Monk wears no armour and fights at arm's reach with no spells. The Warrior relies on mail and a shield. The Monk's tank specialisation relies on stances and shields of will. The Priest's Angelic heals from long reach, while the Monk's Serene heals from arm's reach.

Class talents: at level 3, Toughened Skin (armour +6%) or Light on the Feet (a burst of speed that hastens you for 2 turns). At level 6, Deeper Breath (Steady Breath heals 12) or Lingering Touch (Pressure Point also slows for 2 turns). At level 9, Hands in Pairs (two palm strikes of 5 damage each on one target) or Disciplined Body (HP +10%).

- **Striker.** "Flurries, leaps and stunning blows." Medium HP, physical damage -4%. Level 10: **Rushing Fists**, three quick blows of 4 damage each on one target. Level 14: **Flying Heel**, a leap at an enemy up to 4 hexes away and a kick on arrival for 8 damage, which slows the target for 2 turns. Level 20: **Quiet Thunder**, which deals 7 damage to every enemy within 1 hex and stuns each for 1 turn. Talents: Hard Knuckles (physical damage +8%) or Fast Fists (Rushing Fists are ready again after 2 turns), Blur of Motion (a burst of speed that hastens you for 2 turns) or Feather Tread (initiative +2), Rising Tempo (physical damage +10%) or Long Stride (move one hex further).
- **Stone Body.** "Bare skin that turns blades." High HP, damage -10%. It takes the blows, goads the enemy into aiming at it and cannot be shoved. Level 10: **Mountain Stance**, which cuts damage taken by 40% for 2 turns. Level 14: **Fixed Stare**, which deals 2 damage to an enemy within 3 hexes and makes it attack you for 2 turns if it can reach. Level 20: **Heart of Stone**, a shield of 20 for 3 turns and 30% less damage taken for 2 turns. Talents: Rooted Stance (Mountain Stance lasts 3 turns) or Granite Skin (armour +6%), Heel of the Hand (a shove that deals 4 damage and knocks an enemy back a hex) or Bulwark Flesh (HP +12%), Shoulder to Shoulder (a stance that cuts damage taken by 25% for 2 turns for you and every ally within 1 hex) or Endless Breath (regain 2 HP at the end of every turn).
- **Serene.** "Heals, cleanses and hastens the line from arm's reach." Medium HP, healing +6%, damage -20%. Calm enough to take the fight out of the enemy. It heals a little more with no armour at all. Level 10: **Shared Breath**, which heals an ally within 2 hexes for 11 and lifts 1 poison, burn or curse. Level 14: **Gift of Pace**, which heals an ally within 3 hexes for 5 and makes them act sooner for 2 turns. Level 20: **Perfect Calm**, which heals you and every ally within 2 hexes for 8, lifts 1 affliction from each and takes 2 morale from every enemy within 2 hexes. Talents: Long Breath (Shared Breath heals 16) or Open Hand (HP +10%), Quiet Ward (a calm that makes one ally within 3 hexes take 30% less damage for 2 turns) or Long Pace (Gift of Pace hastens for 3 turns), Soft Hands (healing and shields +10%) or Cold Eye (a stare that takes 4 morale from one enemy within 3 hexes).

### How the roles lean on each other
The brief names three roles for a sound party: tank, healer and damage.

- The tank draws threat with taunts and absorbs blows. Bones, Groundbreaker, the Tank and the Defender all serve this. So do the Paladin's Protector and the Monk's Stone Body.
- The healer keeps the tank alive. The Angelic Priest and the Cleric's Mender heal most. The other Cleric callings, the Druid's Grovekeeper, the Paladin's Lightbringer and the Monk's Serene also heal. Kenny in the first mission is a simple version. The Defender's swap exists to pull an ally out of danger so that healers stay effective. Bones needs a healer to survive its own defensive window.
- Damage dealers kill. Burst classes (Marksman, Desolation, Unholy) end fights fast and die fast. Pressure classes (Hexer, Malice, the Rogue's Poisoner) wear targets down.
- Cleanse removes part of the damage over time from the user or allies. Healers and some tanks hold it. Every cleanse has a cooldown.
- Crowd control classes (Controller, Groundbreaker, Spellbreaker) stop what the enemy plans. A faster stun cancels a slower spell.

Minions, beasts, demons and summons all fight as separate units. They vanish when their summoner falls or surrenders. They have no morale, never surrender and do not count as losses.

### Wards and their substances
**In the game now.** The Aegis casts them. Each ward is made of one substance. A strong match blunts most of the hit and wears slowly. A weak match breaks fast.

- **Stone.** Strong against physical and wind. Weak to water and frost.
- **Tide.** Strong against fire and earth. Weak to wind.
- **Radiant.** Strong against shadow and arcane. Weak to physical.
- **Gale.** Strong against water and frost, and against holy. Weak to fire.

### The eight damage types
Every attack carries one: physical, fire, water and frost, wind, earth, shadow, holy and arcane. The game stores "water and frost" as frost. The Wizard's Frost Bind is an example. The Rogue's poison is stored as physical damage and ignores armour.

### Berserker
**In the game now.** Added on the evening of 6 December 2026 at Matt's word, made for Becks. "Fury behind a shield. Goes at the thickest part of their line and breaks it." A damage class in leather or mail, with an axe, sword, mace, greataxe or hammer, and a shield where the weapon leaves a hand free. Starting abilities: **Hew** (a hard cut from behind the shield), **Shield Shove** (throws an enemy back 1 hex) and **Reckless Blow** (a huge blow that costs the Berserker a quarter of the damage it deals).

Class talents: at level 3, Whetted Edge or Thick Skin. At level 6, Staggering Shove (Shield Shove also slows) or Bite Down (a breath that recovers HP). At level 9, War Howl (shakes the morale of every enemy within 2 hexes) or Scarred.

- **Shieldbreaker.** "One weapon, one shield and no patience." Level 10: **Shield Bash**, a stun. Level 14: **Hewing Arc**, a swing through every enemy alongside. Level 20: **Break the Line**, a run at an enemy up to 4 hexes away with a strike and a throw back.
- **Red Mist.** "The fury takes over." Level 10: **Blood Rush**, acting sooner for 2 turns. Level 14: **Feeding Blow**, which returns four tenths of its damage as HP. Level 20: **Red Harvest**, the weapon spun through every enemy alongside.
- **Iron Fury.** "The fury turned outward as a wall." A tank. Plate from level 15. Level 10: **Come On Then**, a taunt on every enemy within 3 hexes. Level 14: **Shield High**, 40% less damage for 2 turns. Level 20: **Never Down**, which recovers HP and dulls blows for 2 turns.

Becks is not a Berserker until the player picks it for Becks. The class is open to anyone.

## 8. Mounts, gear and objects

### Armour
**In the game now.** Five levels. Heavier armour raises protection and lowers initiative.

| Armour | Protection | Initiative |
|---|---|---|
| No armour | 0% | +1 |
| Cloth | 5% | 0 |
| Leather | 12% | -1 |
| Mail | 22% | -2 |
| Plate | 32% | -3 |

### Weapons
**In the game now.** One-handed: Sword, Mace, Axe, Dagger and Wand. Two-handed: Two-handed sword, Two-handed axe, Hammer, Club, Great mace, Staff, Bow and Crossbow. The Staff and Wand favour spellcasters. The Staff also adds a small healing bonus. Axes, hammers and heavy weapons slow the wielder. The Dagger and Wand speed the wielder.

### Off-hand
**In the game now.** Empty hand, Small shield, Shield, Large shield and Tome. Shields add protection and cost initiative. The Tome adds spell and healing power.

### Consumables
**In the game now.** The "Healing potion" restores 14 HP. "Conjured rations" restore 8 HP. The Tinkerer trait starts each battle with a potion. The Arcane Wizard is meant to conjure such items for the party.

### Gear rewards
**In the game now.** Gear comes in three tiers. Each tier has a rating, and a higher tier makes the same piece stronger.

| Tier | Rating | Strength of the piece's percentages |
|---|---|---|
| Common | 10 | as written |
| Fine | 16 | 1.6 times |
| Rare | 24 | 2.4 times |

Whole-number perks, such as one more hex of movement, do not change with the tier. Neither do drawbacks.

A piece fills one of three kit slots on the character sheet: **mount**, **charm** or **relic**. The commander keeps only the best tier found of each piece.

**How gear is found.** Every defeated enemy has a chance to drop a piece from that field's three: one in ten on easy, three in twenty on normal, one in five on hard. A **boss** always drops a piece, and never a Common one. The bosses met so far are the Raider Captain and the Warlord. A win also offers **spoils**: a choice of one piece from the field's three, each at its own tier. A won wager improves the odds of a better tier in the spoils. Harder difficulties roll more often for the tier and keep the best roll. A lost battle yields nothing.

**The 21 pieces, by field.**
- Mission 1, the ford: Quartermaster's Ledger (charm), Fordstone (charm), Raider's Spyglass (relic).
- Mission 2, the beacon: Saltmarsh Pony (mount), Beacon Ember (relic), White Pennant (charm).
- Mission 3, the Long Hedge: Hedger's Billhook (relic), Levy Captain's Whistle (charm), Map of the Thin End (relic).
- Mission 4, the hill: Hill Mule (mount), Shuttered Lantern (charm), Supply Train Seal (relic).
- Mission 5, the pass: Pass Warden's Cloak (charm), Shieldbearer's Boss (relic), Stone of the Pass (relic).
- Mission 6, the Whispering Court: Courier Strider (mount), Whisper Ring (charm), Court Cipher (relic).
- Mission 7, the river mouth: Greywater Pearl (charm), Ashen Standard (relic), Greywater Compass (relic).

Each piece has a line of description in `rewards.json`. The names and numbers are the game's own, not the brief's.

### Mounts
**Common mounts are in the game now.** A mount is a kit slot. A common mount adds movement range and saddlebags. Each saddlebag carries one healing potion into battle.
- **Saltmarsh Pony.** Short, shaggy and sure of foot in the wet. One more hex of movement, one saddlebag, a little more HP.
- **Hill Mule.** Slow to start and impossible to stop. One more hex of movement, two saddlebags, more HP, one less initiative.
- **Courier Strider.** A long-legged running bird bred for the field post. Two more hexes of movement, one saddlebag, a little more damage, and less armour.

**Still planned in the design brief.** A travel map sits between missions, where mounts cut travel time. Four rare combat mounts support and attack at high levels: **Olophant, Momma Bear, Draco and Basilisk.** They are meant to be hard to earn. The brief gives no further description of them.

### Dungeons
**Planned in the design brief.** A dungeon is three linked battles with no healing between them, then a boss with threat mechanics.

## 9. Foes

### Met so far
**In the game now.** Mission 1 shows raiders on the Greywater ford.

- **Brigand.** A crude-bladed fighter. Diamond-shaped. 26 HP, 10% defence, initiative 4. "Hack": a crude blade, 9 physical damage at range 1.
- **Slinger.** A ranged skirmisher. Triangle-shaped. 18 HP, no defence, initiative 6, vision of 4. "Sling": a stone at range, 7 physical damage at range 3.
- **Raider Captain**, title "Captain". Hexagon-shaped. 32 HP, 20% defence, initiative 5. "Cleave": a heavy axe blow, 10 physical damage. "War Shout": taunt nearby foes for a turn, cooldown of 4. The tank of the raider band.

All three belong to the band of raiders who tax barges. Mission 2 reveals that the Ashen Company paid them.

### The Ashen Company
**In the game now.** A hired host that fights for coin. It holds the beacon at Saltmarsh, the Long Hedge, Signal Hill and the road through the Narrows. Its Warlord answers to a paymaster, who is never seen and never named. The paymaster's ledger is taken in mission 6. Nobody in the Company has a personal name.

- **Shieldman.** The Company's line holder. 30% defence, initiative 3. "Shield Bash" and "Hold Fast".
- **Marauder.** A two-handed fighter. 10% defence, initiative 5. "Hew".
- **Crossbowman.** Ranged. No defence, initiative 4. "Bolt".
- **Outrider.** A mounted lancer who moves four hexes. Initiative 7. "Lance".
- **War Shaman.** The Company's healer. "Hex Bolt" and "Blood Mend".
- **Warlord**, title "Captain of the Ashen Company". 25% defence, initiative 5. "Great Cleave" and "War Shout". He leads the host in missions 5, 6 and 7.

### Planned
**Planned in the design brief.** Enemy forces use the same effects and statuses as the player, with simpler kits. The brief gives no enemy factions, bosses or monsters by name. Wild beasts on maps, up to a dragon, are mentioned as tameable. Taming is now built for skirmish fields. See "Beasts, demons and taming" in section 10.

## 10. The campaign

The campaign has seven missions first. Each maps to one chapter of the Lionel Giles 1910 translation of The Art of War. A mission lasts 10 to 20 minutes, with the party of four against forces of four to eight. There are three difficulty levels. Each mission is scored out of 1,000 in three parts: outcome, economy (fewer turns and losses, with surrenders counting in the player's favour) and art (how well the principle was applied). A won wager adds bonus score on top. From mission 2 the Chronicler asks a question before each battle, and four missions carry a twist (section 3).

### Mission 1: Laying Plans
**In the game now.**

- **Chapter:** I, "Laying Plans".
- **Mission title:** "The Ford at Greywater".
- **Honour earned:** "the Prepared".
- **Principle:** "Plan before you fight. Weigh the ground, your forces and the enemy's before you commit a single soldier."
- **Quotation:** "The general who loses a battle makes but few calculations beforehand." (Chapter I, verse 26.)
- **Briefing:** "A band of raiders has camped above the Greywater ford and is taxing every barge that passes." / "Your party is small but well led. Drive them off, and learn how orders work in this war of ours."
- **Place names:** the Greywater ford, the raiders' camp to the north, and the party's own supply point, called "home".
- **The ground:** a small field of open ground, forest, hills, brush, impassable rock and a stretch of water to the east where the ford runs.
- **Your party:** the Wizard (Mark), Jus, Ety and Kenny.
- **The raiders:** two Brigands, two Slingers (one only on normal and hard difficulty) and the Raider Captain.
- **Supply:** the party's home supply point, which cannot be taken. The raider camp, a supply point the party can capture.
- **Turn limit:** 16 turns.
- **Objectives:** "Defeat or force the surrender of every raider." "Keep your hero standing." Optional: "Lose no one." Optional: "Win within 10 turns."
- **Art rating:** planning, measured by the share of ordered attacks that found their target.
- **Question and twist:** none. The Chronicler's questions begin with mission 2. A wager may still be offered on the briefing.
- **Tutorial hints shown during the mission:**
  - "Tap one of your units, then tap a blue hex to plan its move. Tap a red-ringed enemy to plan an attack from where your unit will stand."
  - "Nothing happens yet. You are writing orders. When every unit has one, press Seal orders."
  - "Your enemy sealed its orders at the same moment you did. Neither of you saw the other's."
  - "That is why an attack sometimes finds its target gone. Aim where the enemy will be, not where it was."
  - "Red-shaded hexes show where the enemy could strike next turn. A unit left alone in red will be punished."
  - "A unit that gets no orders braces and takes less damage. A guard that braces in front holds a line well."
  - "Fast units act first. Look at the order list in the turn report. A quick archer can fell a brigand before it swings."
  - "Cut a raider off from its camp to the north and its nerve will fail. Surrender counts as a win, and a merciful one."
- **Debrief, win:** "The ford is open again. You planned, then you fought. Keep that order."
- **Debrief, loss:** "The raiders hold the ford tonight. Study the ground and try again."

### Missions 2 to 7
**In the game now.** The six missions follow one thread. The raiders at the Greywater ford were hired. The coin came from the Ashen Company, a mercenary host. Each mission takes the party one step deeper into the Company's holdings and ends where the campaign began, on the Greywater.

| No. | Chapter | Mission | Place | Level | Honour | Quotation |
|---|---|---|---|---|---|---|
| 2 | III, Attack by Stratagem | The Beacon at Saltmarsh | Saltmarsh | 4 | the Bloodless | "supreme excellence consists in breaking the enemy's resistance without fighting." (III, verse 2) |
| 3 | VI, Weak Points and Strong | The Long Hedge | The Long Hedge | 7 | the Keen-Eyed | "So in war, the way is to avoid what is strong and to strike at what is weak." (VI, verse 30) |
| 4 | VII, Manoeuvring | Signal Hill | Signal Hill | 10 | the Swift | "Let your plans be dark and impenetrable as night, and when you move, fall like a thunderbolt." (VII, verse 19) |
| 5 | X, Terrain | The Narrows | The Narrows | 13 | the Immovable | "The natural formation of the country is the soldier's best ally" (X, verse 21) |
| 6 | XIII, The Use of Spies | The Whispering Court | Whisper Fen | 16 | the Spymaster | "Spies are a most important element in war, because on them depends an army's ability to move." (XIII, verse 27) |
| 7 | XI, The Nine Situations | Desperate Ground | Greywater Mouth | 19 | the Undaunted | "Soldiers when in desperate straits lose the sense of fear." (XI, verse 24) |

**Mission 2, The Beacon at Saltmarsh.** The Company holds an old supply beacon that feeds its garrison. The party wins by ending a turn with one unit on the beacon. The garrison then lays down its arms. Optional: lose no one, and kill no more than two of the garrison. Principle: "The best victory breaks the enemy's will without a battle. Take what feeds them and the fighting ends itself." The garrison: a Shieldman, Brigands, Slingers, a Crossbowman and a Raider Captain. Win line: "The beacon is yours and the garrison has stacked its arms. Nobody will sing about this battle, which is the point." Question: march at dawn, or march at dusk, when the party sees one hex less and the garrison's morale starts 2 lower. Twist: none.

**Mission 3, The Long Hedge.** The Company has drawn a line along a hedge. One end is thin. The party scouts, finds it and strikes there together. Principle: "Find where the enemy is thin and bring everything you have to that one place." The art rating counts attacks that strike a target another ally struck in the same turn. The line: a Shieldman, Marauders, a Crossbowman, two Slingers and a Raider Captain, with a War Shaman on hard. Question: take the rations (party HP +10%) or the guide (party sees one hex further). Twist: a storm on turn 5 shortens every ranged attack by one hex for 2 turns.

**Mission 4, Signal Hill.** A race for a hill that sees the whole valley. The party must take the hill and keep a unit on it for three turns in a row. The Company's Outriders move four hexes a turn. Principle: "Reach the ground that matters first, and hide your true road until you are on it." Win line: "The hill is yours and the valley lies open below it. They were fast. You were first where it counted." Question: raid the supply train (enemy HP -10%, party HP -5%) or save your legs (party HP +5%). Twist: nightfall on turn 6 cuts every unit's sight by one hex.

**Mission 5, The Narrows.** From Signal Hill the party sees the Company's main host on the march. It must pass the Narrows. The party holds the pass until the end of turn 8, when the river levies arrive behind the host. A rout also wins. Principle: "Let the ground do the fighting. A narrow pass makes a large army small." The host is the largest force in the campaign, eight to twelve strong, led by the Warlord. The art rating counts turns spent on hills, in forest or in brush. Question: take a levy Shieldbearer into the party, or send word to the valley (enemy morale starts 2 lower). Twist: none.

**Mission 6, The Whispering Court.** The Warlord meets his paymaster in a ruined court at Whisper Fen. Three of the servants there answer to the Chronicler. The player holds three spy tokens. Each one reads a single visible enemy's order for the turn before the player seals. The report is always true. The win puts the paymaster's ledger in the Chronicler's hands. Principle: "Knowing the enemy's next move is worth more than a hundred soldiers. Pay for knowledge and spend it well." Question: put out the lamps (party sees one hex less, enemy morale starts 2 lower) or water the wine (enemy HP -8%). Twist: supply wagons reach both sides on turn 6, and every unit still standing recovers up to a quarter of its HP.

**Mission 7, Desperate Ground.** The ledger named every garrison the Company had left, and all of them come. The party is pinned against the river where the Greywater meets the sea. No road leads back. The Company's baggage train can be captured to cut the host from supply. Principle: "On ground with no way out, fight at once and with everything. An army with nowhere to run does not break." The art rating averages the ratings of the six earlier lessons. Question: dig in overnight (party HP +10%) or send word upriver (an Archer joins the party). Twist: reinforcements reach both camps on turn 6, a Shieldbearer for the party and a Marauder for the Company. Win line: "The Ashen Company is finished, on the same water where you first met its hirelings. You began at this river as a pupil." The Chronicler's finale and the letter follow.

**The campaign map.** A screen shows the seven places along the Greywater and its valley, joined by a dotted road. A mission opens when the one before it is won. Finished missions show a tick and the best score. Once the seven are won, a second sheet of the map appears below the first. It shows the upper valley and the six places of Book Two.

### Book Two: The Reckoning

**In the game now.** Six more missions hold the six remaining chapters. They open after mission 7 and the letter, and they are fought at level 20. The letter stays at the end of the first book. The campaign screen lists the second book under its own heading. Its six places lie in the upper valley, on a map sheet of their own that appears once the first book is won.

**The thread.** The Ashen Company is gone and its debts are not. The **Counting House**, which paid the Company's wages, sends collectors called **Tallymen** up the valley to take what it is owed from every village the party freed. The Tallymen hire the same kinds of soldier the Company did. Their leader is the **Tallymaster**. The Counting House itself is a timber hall in a dry wood, with every debt in the valley written down inside it. The Counting House, the Tallymen and the Tallymaster are original to this game.

| No. | Chapter | Mission title | Place | Title earned | Quote shown |
| --- | --- | --- | --- | --- | --- |
| 8 | II, Waging War | The Long Bill | Tithe Road | the Decisive | "In war, then, let your great object be victory, not lengthy campaigns." (II, verse 19) |
| 9 | IV, Tactical Dispositions | The Wall That Waits | Stonewatch | the Unassailable | "The good fighters of old first put themselves beyond the possibility of defeat, and then waited for an opportunity of defeating the enemy." (IV, verse 1) |
| 10 | V, Energy | Water Let Go | The Mill Race | the Relentless | "In all fighting, the direct method may be used for joining battle, but indirect methods will be needed in order to secure victory." (V, verse 5) |
| 11 | VIII, Variation of Tactics | The Fort That Need Not Fall | Five Roads | the Adaptable | "The art of war teaches us to rely not on the likelihood of the enemy's not coming, but on our own readiness to receive him" (VIII, verse 11) |
| 12 | IX, The Army on the March | Birds Over Reedmere | Reedmere | the Pathfinder | "The rising of birds in their flight is the sign of an ambuscade." (IX, verse 22) |
| 13 | XII, The Attack by Fire | Fire in the Ledgers | The Counting House | the Firebrand | "those who use fire as an aid to the attack show intelligence" (XII, verse 13) |

**Mission 8, The Long Bill.** Tallymen camp on the Tithe Road to eat the valley bare. Their leader is the Collector. Rout them. Optional: take their pay-wagons, and win within 9 turns. Supply wagons reach both sides on turn 7, so a slow fight gets harder. Principle: "A long war ruins whoever pays for it. Win quickly, and feed your army from the enemy's stores." The art rating rewards speed and the captured wagons. Question: take the village carts (party HP +8%) or travel light (the party sees 1 hex further).

**Mission 9, The Wall That Waits.** Stonewatch is an old customs fort with one good wall and a gate three hexes wide. Hold it until the end of turn 8, or rout the Tallymen. Principle: "First make sure you cannot be beaten. Then wait for the enemy to hand you the victory." The art rating rewards losing no one and taking little damage. Question: shore up the wall (party HP +10%) or post a lookout (the party sees 1 hex further).

**Mission 10, Water Let Go.** The Tallymen have dammed the mill race. A shield line under the Dam Warden holds the far bank, and the race can be crossed at two fords. Principle: "Hold the enemy with a direct attack and beat them with an indirect one. Strike all at once, like water let go from a dam." The art rating rewards blows that land together and a quick finish. Twist: a storm on turn 5. Question: open the sluice (enemy HP -8%) or send a runner to the lower valley (an Archer joins).

**Mission 11, The Fort That Need Not Fall.** Five roads meet below a toll fort held by the Toll Captain. The ledgers leave by a courier post on the far side. The mission is won by ending a turn on the courier post, and the fort need not fall. Optional: kill no more than three of the garrison. Twist: reinforcements reach both sides on turn 5, an Archer for the party and an Outrider at the fort. Principle: "No plan suits every field. Leave the fort that need not fall, and change your road when the ground changes." Question: march by night (the party sees 1 hex less, enemy morale -2) or wait for the levy scouts (the party sees 1 hex further).

**Mission 12, Birds Over Reedmere.** The road after the Tallymaster runs through reed beds, and an ambush under the Reeve of the Reeds waits in them. A wild Great Elk grazes between the lines, and a Naturalist of level 12 may tame it. Principle: "Read the ground as you march. Keep to high, dry ground, and treat every quiet thicket as an ambush." The art rating rewards time spent on ground that protects. Question: send the reed-cutters ahead (the party sees 1 hex further) or have them beat the reeds (enemy morale -2).

**Mission 13, Fire in the Ledgers.** The Tallymaster's last host camps under the trees around the Counting House. At the end of turn 3 every forest and brush hex on the field burns. A unit standing in one burns for 3 turns and loses 8% of its full HP each turn. The cover is gone for the rest of the battle, and hills do not burn. Principle: "Fire is only an opening. Light it at the right hour, keep your own people clear of it, and attack while the enemy is still looking at the flames." Question: wet the cloaks (party HP +10%) or lay dry tinder (enemy HP -10%, party HP -5%). Win line: "The Counting House is ash, and every debt in the valley went up with it. They were still looking at the flames when you arrived." The Chronicler closes the second book with one line.

**Gear of the second book.** Eighteen pieces, three to a field, all charms and relics. Tithe Road: Tithe Road Ration Tin, Collector's Scales, Map of the Short Road. Stonewatch: Key of Stonewatch, Customs Seal, Watchman's Horn. The Mill Race: Miller's Knot, Sluice Wheel Spoke, Torrent Stone. Five Roads: Five Roads Toll Token, Courier's Satchel, The Unsent Ledger. Reedmere: Reed Whistle, Heron Feather, Marsh Lantern. The Counting House: Cinder Seal, Ledger of Ash, Tallymaster's Quill.

### Beyond the main campaign
**Planned in the design brief.** The level 10 specialisation choice arrives during mission 3 or 4. The campaign closes with a finale and a private letter from Matt. Other modes include skirmish battles on generated maps, a weekly seeded battle called the Weekly Dispatch, a duel and co-op play by post, and dungeons.

### Command or simulate
**In the game now.** Before each battle the commander chooses to take command in person or to have the battle simulated. In a simulated battle the party's captains fight it. The Chronicler prints every turn report, one after another, and the commander reads how it went. A simulated battle scores half. It still earns experience, gear and the mission's title on a win.

### Pass and play
**In the game now.** Two commanders share one device and meet on the Duelling Green. Each brings a commander and three companions. Each seals orders in turn behind a hand-over screen, and both sets of orders meet on the field at once. The commander who falls loses. A duel is for honour only: it gives no experience, score or gear.

### Play by post
**In the game now.** Orders travel as links or codes, with no server between the players, as Mark once posted his orders. A score code lets another device fight the same battle again and confirm the score for the family board. A duel by post is party against party, one sealed turn per message. In co-op by post two commanders share one command against a mission, each with one companion.

### The Weekly Dispatch
**In the game now.** One battle each week, the same field and the same luck for every commander. The best score of the week wins, and the Chronicler names the leader. It is fought for the board alone.

### Skirmish
**In the game now.** A battle on ground no one has drawn before, at the commander's own level. Each skirmish names its place from the old words of the marches, such as Crowbarrow or Thornwick. The band is a raiding party of the Company. The commander either routs it or takes its camp.

### The travel map

The campaign map is also the travel map. The company's banner stands at the place where it last fought. A mission at another place is a march away, and the march is counted in days.

| Travelling | Leagues a day | Greywater Ford to Saltmarsh (26 leagues) |
| --- | --- | --- |
| On foot | 8 | 4 days |
| Saltmarsh Pony or Hill Mule | 12 | 3 days |
| Courier Strider | 16 | 2 days |

A mount also brings its saddlebags, and each saddlebag carries a healing potion into the battle. An Arcane wizard can open a portal to any place the company has stood at before. A portal costs no days. Days on the road are kept as a record beside the commander. They do not change a battle or a score.

### Rare combat mounts

Four mounts fight beside their rider. No enemy drops one. Each is earned by a feat on hard, and each needs a rider of level 15.

| Mount | Strikes with | Guards with | Saddlebags | How it is earned |
| --- | --- | --- | --- | --- |
| Olophant | Trample: heavy physical damage and a one-hex knockback | Tusk Wall: an adjacent ally takes 30% less damage for 2 turns | 3 | Win Desperate Ground on hard |
| Momma Bear | Maul: physical damage and a 2-turn bleed | Stand Over: a shield of 9 and one affliction lifted | 2 | Win four different campaign missions on hard with no one lost |
| Draco | Fire Breath: fire damage at range 3 and a 2-turn burn | Wing Cover: haste for 2 turns and a shield of 5 | 1 | Finish the campaign, then win a hard skirmish at level 18 or above with no one lost |
| Basilisk | Stone Gaze: earth damage and a 1-turn stun | Stone Skin: a stone ward of 8 for 2 turns | 2 | Win the Chronicler's wager on hard in three different campaign missions |

The Olophant is the slow wall, Momma Bear keeps the company alive, Draco is fast and thin-skinned, and the Basilisk controls the field. A simulated battle earns none of them. The character sheet lists all four in "The rare stable" with the progress of each feat.

### Dungeons

A dungeon is three linked battles and then a boss. Nothing heals between rooms: wounds, fallen companions and spent potions are carried to the next door. The player takes the usual party of four and commands all of it.

| Dungeon | Level | Who holds it | Boss | Title for a clear |
| --- | --- | --- | --- | --- |
| The Drowned Cellars | 5 | Smugglers under the Saltmarsh quay: brigands, shieldmen, slingers, crossbowmen | The Cellar King | the Cellar-Breaker |
| The Ashen Vault | 10 | The Ashen Company's pay garrison behind Signal Hill: marauders, shieldmen, crossbowmen, a war-shaman, cinder imps | The Vault Warden | the Vault-Breaker |
| The Hollow Crown | 15 | A buried king's guard at Greywater Mouth: risen soldiers, hollow wardens, hounds and wraiths | The Hollow King | the Crown-Breaker |

Boss rules. A boss strikes whoever holds the most threat within its reach. Damage builds threat, and a taunt builds more. Each boss also wipes all threat on a cooldown, so the tank must take its eye back before the wizard does.

| Boss | Main attack | Second attack | Threat wipe |
| --- | --- | --- | --- |
| The Cellar King | Slab Fist | Sunder: a heavy single blow | Bellow |
| The Vault Warden | Hammer Arm | Seismic Slam: earth damage and a slow to the target and all beside it | Reset: also a shield of 12 |
| The Hollow King | Reaping Stroke: heals him for part of the damage | Dread Command: shadow damage and a silence at range 3 | Forget the Living: also haste for 2 turns |

A lost room ends the delve. A clear pays the boss's gear, the title and a best score for the four rooms.

### Beasts, demons and taming

**In the game now.** A Naturalist and a Warlock each keep one permanent companion. The commander's sheet lists the choices and which one stands at their side. The choice is free and can change between battles.

**The kennel (Naturalist).**

- **Grey Wolf.** The first companion. "Hunts in packs."
- **The beast of the race**, from level 10. Human: **Warhound**, "loyal past sense", whose Harry slows. Elf: **Sky Hawk**, "eyes from above". Dwarf: **Tusked Boar**, "charges anything". Starborn: **Star Lynx**, "quiet as the dark between stars", whose Dazzle stuns. Forgeborn: **Clockwork Hound**, "wound tight and never tired", whose Brace makes foes beside it face it.
- **Wild beasts**, once tamed. Each asks a tamer of a certain level:
  - **Forest Bear**, level 10. "Slow, huge and angry."
  - **Dire Wolf**, level 12. "A wolf the size of a pony." Its Howl shakes the nerve of every enemy within 2 hexes.
  - **Great Elk**, level 12. "Antlers like a hedge of spears." Its Charge throws the target back a hex.
  - **Sabre Cat**, level 14. "Patient, then very fast." Its Hamstring bleeds and slows.
  - **Storm Eagle**, level 16. "Rides the front edge of the weather." Its Thunderclap stuns.
  - **Young Drake**, level 20, and only for a Naturalist with the Dragon-Speaker talent. "Not yet grown, and already a problem." Its Flame Gout burns at range.

**Taming.** Wild beasts stand on some skirmish fields, about one field in two, on open ground between the two lines. The board marks one with a paw print in a ring. A wild beast harms no one and does not block the way. A Naturalist of level 10 or more uses **Tame** on it from up to 2 hexes away. "Offer your hand to a wild beast within 2 hexes." If the Naturalist's level is high enough, the beast fights for them for the rest of the battle. If the battle is won, the beast waits in the kennel afterwards. A beast above the tamer's level refuses, and the turn report says what level it wants.

**Bound demons (Warlock).** Each school keeps its first demon and binds stronger ones with levels.

- Desolation: the Ember Imp, then the **Ash Fiend** at level 14. "What a fire leaves behind." Its Smother silences.
- Suffering: the Leech Wraith, then the **Whisper Shade** at level 14. "It knows what you regret." Its Unravel deals damage over 3 turns.
- Malice: the Spite Hound, then the **Brand Hound** at level 14. "Its bite leaves a mark that glows." Its Run Down charges up to 3 hexes.
- Every school: the **Pit Warden** at level 18. "A gaoler from somewhere worse." Its Drag to the Pit makes foes beside it face it for 2 turns.

**Not yet built.** Wild beasts on campaign missions. Racial affinities beyond the starting beast.

## 11. How things interact

These are the rules of the world, told as world logic.

### Supply lines and being cut off
A unit is supplied when it has a clear path to a friendly supply source. That path must avoid enemy units and hexes next to two or more enemies. A cut-off unit loses morale each turn. A supply source can be captured when an enemy unit ends a turn on it. This lets the player win without destroying the enemy.

### Morale and surrender
Morale runs from 0 to 10. A unit out of supply loses 2 each turn. A surrounded unit loses 2. A nearby ally falling costs 1. Otherwise it recovers 1. At 0 the unit surrenders. The hero never surrenders. Summoned units have no morale. Surrender counts as a win and a merciful one, and counts in the player's favour in scoring. The Human trait Resolve halves morale loss. The Silver Tongue trait and the Envoy background make enemies start with less morale.

### Surrounded
A unit is surrounded when three enemies stand next to it, or two do and it has no free hex to fall back to.

### Flanking
An attack gains 25% damage when another unit of the attacker's side stands next to the target.

### Initiative
Each unit acts once a turn in initiative order. It walks its path, then uses its ability from where it stands. Faster units act first. Agility sets initiative. Heavy armour and heavy weapons slow a unit. Ties are broken by chance. A faster stun cancels a slower spell. A status that lands on a unit that has already acted lasts one extra turn, so a stun always costs the victim an action.

### Bracing
A unit with no move and no ability braces and takes 20% less. The Stubborn trait raises that to 30%.

### Zone of control
Entering a hex next to an enemy ends movement. An occupied hex stops a unit one hex short, and the report says so.

### Terrain
Terrain types: plain, forest, hill, brush, water and rock. Forest gives 20% defence and slows movement. Hill gives 10% defence and slows movement. Water and rock cannot be crossed. Gliding, a Wind talent, crosses water but cannot stop on it. The Earthshaper reshapes terrain with walls, hills and flooded hexes.

### Fog and scouting
Every unit has a vision range. Forest and brush conceal. A unit there is seen only from an adjacent hex. The Elf's Keen Sight, the Night Owl and Wanderer perks, and a Scout's reach all help in the fog. The enemy computer sees through fog. It never reads the player's orders.

### Stealth
A stealthed unit can be targeted only from an adjacent hex. Attacking reveals it. Stealthed enemies are hidden from the player's map unless a party member is adjacent. The Scout and the Ranger's Slip Away use stealth.

### Threat and protecting the frail
Damage dealt adds threat. Healing adds half as much. Taunts add 30. Threat fades by 20% a turn. Each enemy attacks the unit with the most threat within reach. Taunt forces the victim's attack onto the taunter if in range. This is how a tank protects a wizard, a priest or an archer.

### Defence
Defence is armour plus terrain plus bracing, capped at 60%. Damage rounds to the nearest whole point, with a minimum of 1.

### Summons and illusions
A decoy copies its maker's look and name, has 1 HP and cannot use abilities. The enemy computer treats it as real. A transformed unit keeps the same share of HP in the new form and reverts when its turns run out. A resurrection costs the caster a share of current HP and lowers its maximum HP for the rest of the battle. A portal links the caster's hex to a hex the party has visited. A rewind restores position and HP from the start of the turn and can bring back a unit that fell in that turn.

## 12. Glossary

- **Aegis.** Warden tree of bubbles and wards.
- **Banner.** The colour and crest shown on every unit in the party.
- **Brace.** To stand without orders and take less damage.
- **Choice.** The question the Chronicler asks before missions 2 to 7. Each of its two answers changes the battle.
- **Chronicler, the.** The story guide.
- **Companion.** One of three party members besides the hero.
- **Dedication.** A short line that greets Mark on first launch.
- **Dispatch.** A mission briefing, delivered with an envelope and postmark.
- **Forgeborn.** A race of living constructs.
- **Gambit.** An optional wager offered before a battle. It pays bonus score on a win that meets its terms.
- **Giles.** Lionel Giles, whose 1910 translation supplies every quotation.
- **Honour.** A title earned in a mission, such as "the Prepared".
- **Mumma Bear.** Jus's title and trait.
- **Sealed orders.** Orders written in secret and resolved together.
- **Starborn.** A star-faring race.
- **Supply source.** A friendly or enemy base that feeds units.
- **Tabletop General.** Ety's title and trait.
- **Threat.** The measure that decides whom an enemy attacks.
- **Turn report.** The printed-style account of what happened in a turn.
- **Twist.** An event that affects both sides in a battle. The Chronicler warns of it one turn ahead.
- **Ward.** A protective bubble made of one substance.
- **Weekly Dispatch.** A shared weekly battle.

## 12a. How the cast looks: the painted art of 6 December 2026

**In the game now.** Matt brought a pack of painted character art on 6 December 2026. It is the current art. Matt has not signed off each sheet, and every face is invented. None is a likeness of a real person. The full descriptions are in `docs/ART-BRIEF.md`. This section records what the author can rely on and what is still open.

A character's look changes with level: one look below level 10, a second from level 10 to 19, a third at level 20. The Chronicler presents the new look when it is earned.

Where the art pack and this document disagree on a character's race, class or specialisation, this document wins on the rules and the game shows the painting as a sketch from the Chronicler's ledger until Matt decides.

**Changed on 6 December 2026.** The paintings of Mark, Jus, Ety, Kenny, Becks, Izzee and the Ally are no longer tied to those names. Each is now a figure any player may pick, for the commander or for any of the five family companions: a Human Wizard, an Elf Ranger, a Human Warrior with sword and shield, a Forgeborn Titan, a Human Warrior with axe and shield, a Dwarf Priest and a Starborn Warden. The bullets below record who each sheet was painted for. They no longer say who wears it. The one exception is Basher: her painting, with the two dogs, shows for Basher alone. A plain Human Cleric was painted on 6 December so that the Cleric class has a figure anyone may pick: a bearded field chaplain in white and cobalt with a silver eight-pointed star.

- **Mark.** Painted as a Human Wizard of the Arcane school. A man in his early sixties with short silver-grey hair and a trimmed grey beard. A plain navy robe and a wooden staff at first. Navy and teal robes with a brass armillary staff and a hexagonal ward over his palm at level 10. Star-chart regalia with rings orbiting the staff at level 20. Agrees with the game.
- **Jus.** Painted as an Elf Ranger, a Scout, with grey-green eyes and dark hair streaked with silver in a long braid, a green cloak, a bow and, later, a hawk. Answered on 7 December 2026: the painted starters stand, and Jus starts the campaign as an Elf Ranger, a Scout.
- **Ety.** Painted as a Human Warrior, a Soldier: broad-shouldered, late twenties, short brown hair, light stubble and an easy grin, with sword and shield under a teal tabard that carries the party crest, a brass hexagon and star. **This differs from the game**, where Ety is a Ranger and a Marksman. Answered on 7 December 2026: the painted starters stand, and Ety starts the campaign as a Human Warrior, a Soldier.
- **Kenny.** Painted as a Forgeborn Titan with a lantern for a head, a small door hanging open and nothing inside but warm light. He carries a club and always a wildflower. He grows larger and better made with each look. The game calls him a healer and names no race or class, so the painting adds to the game and contradicts nothing. Whether he is a Forgeborn in the story is open for Matt.
- **Becks.** Painted as a Human shieldmaiden in a berserker's look: honey-blonde braids, a stripe of teal war paint across the eyes, an axe and a round shield at every tier. Agrees with the game.
- **Izzee.** Painted as a Dwarf Priest of the Angelic school: short, stout and cheerful, with thick ginger braids, cloth only and a staff only. Agrees with the game, which says dwarf and healer.
- **Basher.** Repainted on 7 December 2026 as a Gnome Cleric: a tiny, wiry old woman with a wild cloud of white hair and a huge grin, a blunt weapon far too big for her, a round shield at every tier, and her two Shih Tzus at her heels. Sapphire is black and white with a dark mask of fur across the eyes. Bandit is gold and white with a sapphire-blue bow in the topknot. Matt swapped the two names on 8 December 2026, so this is the reverse of what the art chat first wrote.
- **The Ally.** Painted as a Starborn Warden of the Aegis school whose visor never opens. The art brief says he carries no name by Matt's choice, that he is Mark's closest ally, and that Becks is paired with him. **He is not in the game yet.** Who he is, and what the game calls him, is open for Matt.
- **The Chronicler.** Now painted, which settles his look: a lean man in his seventies with a bald crown, wild white hair at the sides, a large white moustache and round brass spectacles. A long oxblood travelling coat over a navy waistcoat, a teal scarf, a quill behind his ear, a satchel of sealed dispatches and a campaign ledger under one arm. Section 3 calls the Chronicler "they". The painting shows a man.

The other roster companions (Maren, Osric, Brannoc, Sable, Tamsin, Garrow and Nettle) have no painting of their own. The eight peoples each have one painted figure in plain traveller's clothes, and each of the fourteen classes has one painted progression.

## 13. Open threads for the author

### Gaps the game has not filled
- What is the world called, and what are its nations, borders and history?
- Who is the enemy behind the raiders? No villain is named.
- Where is the Greywater ford, and who owns the river and the barges?
- How do starships and old magic sit together? The brief says they share a map but gives no account.
- What is the "war of ours" mentioned in mission 1's briefing?
- What is the Chronicler's own history, and which campaigns did they lose?
- Whom does the Chronicler serve, and why do they carry Matt's letter?
- What is the "war nobody remembers" for which the Forgeborn were built, and who built them?
- Where do the Starborn come from, and what is the void?
- What are the Human, Elf and Dwarf homelands?
- Where does Kenny come from, and how did he join the party?
- What did Sable's bargain cost, and who holds the other end of it?
- Where do Brannoc, Tamsin, Garrow and Nettle come from, and how did each join the party?
- What do Olophant, Momma Bear, Draco and Basilisk look like?
- What do the fifteen classes call their orders, schools or guilds?
- What are the enemy factions, if any?
- Answered on 6 December 2026: the Ally is Matt, Mark's son. What Matt's own trait and line say is his to write.
- The family's callings are the player's to choose, so the story must not fix them. Does Matt want the book to name a calling for any of them, or to leave each one open?
- Do the trait titles "Shieldmaiden" and "Dwarf Healer" stay when Becks or Izzee is picked as something else?
- Answered on 6 December 2026: Basher's dogs are Bandit and Sapphire, both Shih Tzus. Which dog is which was settled by Matt on 8 December: Sapphire is the black and white one with the dark mask, and Bandit is the gold and white one with the blue bow. The art chat had them the other way round.

### Optional ideas (suggestions, not canon)
- The Chronicler could be a figure whose own lost campaigns appear as short interludes between chapters.
- Each mission chapter could open with a dispatch as the opening page of a book chapter.
- The raiders of Greywater could be the first sign of a larger blockade.
- The Forgeborn could be the last machines of an earlier war, and the Starborn could arrive by ship.

## Source note

Compiled from the game's design brief, assumptions notes and content data (races, classes, traits, backgrounds, gear, items, units, companions, Chronicler lines, personal content, quotations and the missions, including their choices and twists) and the wager rules.
