<master_brief>

<handover>
Version 3, 4 December 2026. I am Matt. This file comes from my planning chat with Claude between 2 and 4 December. It holds every decision, fact and design from that chat.

It replaces docs/BRIEF.md and docs/BRIEF-2-RPG.md in full. Save it as docs/MASTER-BRIEF.md and treat it as the single source of truth.

My instruction on scope: do not limit the build. Build as much of this file as is physically possible before the birthday, and keep building after it. The build queue near the end is a priority order with no ceiling. Nothing in this file is out of scope. Items differ only in when you reach them.

Start work now. Read the existing code first, keep everything that passes its checks, and continue from there.
</handover>

<decisions_log>
Decisions I made in the planning chat. They are final unless I say otherwise.
- The gift is a browser game for my dad, Mark. Free hosting. Personal, fun, and something he returns to.
- Sealed simultaneous orders with a printed-style turn report is the signature mechanic.
- No family letters. One dedication and one birthday letter, both from me.
- Tutorial mode and saved progress are required.
- Character creation is required: races, classes, stats, traits, armour type, weapon type.
- Classes have skill trees. At level 10 the player picks one of three specialisations.
- Every class and specialisation I described is distinct and specific. None merge.
- My Wizard keeps the name Wizard. The second caster class is called Spellcaster.
- A story guide appears through the game, in the manner of a tabletop Dungeon Master, under a different name, with real influence on the story.
- Abilities come from a real-time frame of reference and play as turn-based abilities.
- I want multiplayer and a scored leaderboard.
- I want mounts, including four rare combat mounts.
- I want the option to play a battle or have it simulated, as Imperial Glory allowed, and a first-person option if it is achievable.
- Build as much as physically possible.
</decisions_log>

<purpose>
Mark's birthday is close. I said on 2 December that it was one week away. Ask me the exact date and keep building while you wait.

Mark loves strategy in every form. He is a devoted fan of Sun Tzu's The Art of War. He loves science fiction and fantasy, and he plays games set in worlds like Star Trek and The Lord of the Rings. A wizard, magician or sorcerer is his favourite role and his first choice every time. Years ago he played turn-based strategy games by post and mailed his turns in. Play-by-mail games of that era sent each player a printed report of the turn's results. He stopped playing them some years ago.

Success means Mark finishes the first mission within fifteen minutes of opening the link, without help, and wants to play the second.
</purpose>

<concept>
Working title: Mark's Gambit. Propose three better titles and carry on with the working title.

A turn-based tactics and role-playing game in an original science-fantasy setting where starships and old magic share the same map. Mark creates a hero, leads a party of four, and fights a campaign in which each mission teaches and rewards one principle from The Art of War. A story guide narrates and shapes the campaign.

Signature mechanic: sealed orders. Each turn the player gives every unit an order, reviews the set, then seals it. The opponent seals its orders at the same moment without seeing the player's. Both sets resolve together in initiative order. The turn ends with a short printed-style turn report, in the manner of the result sheets that play-by-mail companies posted to players. This mechanic is the link to Mark's past. Protect it.

Fallback: if simultaneous resolution stays unstable, switch to alternating turns and keep the turn report.
</concept>

<core_rules>
- Hex grid. Small maps. Every hex is at least 44 px across on a 360 px wide screen.
- Party of four against forces of four to eight. A mission lasts 10 to 20 minutes.
- Low randomness. Show the predicted outcome before the player seals orders. Use a seeded random number generator so every battle replays exactly.
- Depth comes from position, flanking, terrain, supply lines, morale, fog of war, threat and ability timing.
- A unit cut off from supply or surrounded loses morale and surrenders. This lets the player win without destroying the enemy.
- No timers in the main game. Undo before sealing. Three difficulty levels. The opponent never reads the player's orders.
</core_rules>

<campaign>
Seven missions first. Each maps to one chapter of the Lionel Giles 1910 translation.

1. Laying Plans (I). Guided tutorial. Deploy, move, fight.
2. Attack by Stratagem (III). Win by capturing the supply beacon. Fewer losses on both sides earn a higher rating.
3. Weak Points and Strong (VI). Scout the line, find the gap, concentrate force.
4. Manoeuvring (VII). Race for key ground. Feints pay.
5. Terrain (X). Hold a pass against a larger force.
6. The Use of Spies (XIII). Spend spy tokens to read one enemy order before sealing.
7. The Nine Situations (XI). Outnumbered on desperate ground. Every earlier lesson matters.

Store each mission as a data file. The remaining six chapters follow later in the queue: Waging War (II), Tactical Dispositions (IV), Energy (V), Variation in Tactics (VIII), The Army on the March (IX), The Attack by Fire (XII).

Each mission shows the principle in plain modern English, the chapter number and title, and one short attributed line from the translation. After the mission, a debrief rates the player on that principle.
</campaign>

<sun_tzu_source>
Use only the Lionel Giles 1910 translation. Project Gutenberg hosts the plain text without commentary as eBook 17405, at https://www.gutenberg.org/ebooks/17405. Save it to docs/sources/ and quote from that file word for word. Never write a quote from memory. If the download fails, tell me and carry on with the principle text alone.

Project Gutenberg lists the translation as public domain in the USA. Giles died in 1958, and the UK position differs. That call is mine. Keep every quote in one content file so that I edit or remove them in one place. The game must read well with the quotes removed.
</sun_tzu_source>

<setting_and_look>
Original universe only. No names, characters, ships, places, logos, music or quotes from Star Trek, The Lord of the Rings, Dungeons and Dragons, World of Warcraft or any other franchise. Familiar archetypes are welcome.

Look: a starship strategy table laid over an old campaign map. Deep navy, teal and brass. Parchment for dispatches. Typewriter type for turn reports. Draw everything with SVG and CSS. No external images, fonts or CDNs.
</setting_and_look>

<player_and_device>
- Works on phone, tablet and desktop. Touch and mouse. Portrait and wide screens.
- Body text 18 px or larger. High contrast. Units differ by shape as well as colour.
- Reduced-motion setting. Sound stays off until the player turns it on.
- Installable to the home screen and playable offline as a PWA.
</player_and_device>

<translation_rule>
I described many abilities in real-time terms. This game is turn-based. Convert as follows, and apply the same rule to anything I missed.
- About 3 seconds becomes 1 turn. About 5 seconds becomes 2 turns. About 10 seconds becomes 3 turns.
- About 8 yards becomes 1 hex. 35 yards becomes 4 hexes.
- Damage per second becomes damage per turn. Damage over time (DOT) ticks at the start of each turn.
- Cooldowns count in turns. A high energy cost becomes a long cooldown. A rest period means the caster skips its next turn.
- Aggro becomes threat. Each enemy attacks the unit with the highest threat within reach. Tanks hold taunts that raise threat.
- Burst means high damage in one turn on a long cooldown. Pressure means steady damage every turn.
- Raid party and dungeon group both mean the party of four.
- A faster stun cancels a slower spell.
</translation_rule>

<character_creation>
A creator screen runs before mission 1 and from the main menu. Steps:
1. Name. Default: Mark.
2. Race. Five races. Each gives a small stat lean, one racial trait, a starting beast with its own affinities for the Naturalist, and its own set of forms for the Transfiguration wizard.
3. Class. Nine classes.
4. Stats. Six stats on a point-buy system in the spirit of tabletop role-playing: Strength, Agility, Vigour, Intellect, Spirit, Presence. Every stat must change something visible in play. Agility sets initiative. Presence sets companion morale and the strength of summons and minions.
5. Two traits from a list of twelve. Each trait gives one benefit and one cost. Four slots are reserved for traits I supply from Mark's real habits.
6. Background. One small starting perk.
7. Armour type and weapon type, within class limits.
8. Banner. Colour and crest, shown on every unit in his party.

Add a "Quick start" button that builds a ready Wizard named Mark in one tap.
</character_creation>

<gear>
- Armour: cloth, leather, mail, plate. Heavier armour raises protection and lowers initiative.
- One-handed weapons: sword, mace, axe, dagger, wand. Two-handed weapons: sword, axe, hammer, club, great mace, staff, bow, crossbow. Off-hand: small shield, shield, large shield, tome.
- Each class and specialisation limits what it wears and wields. Enforce my limits exactly.
- Damage types: physical, fire, water and frost, wind, earth, shadow, holy, arcane. Every attack carries one.
- Missions award gear. Three tiers. One bonus line per item.
</gear>

<levels_and_skill_trees>
- Level cap 20. About three levels per mission. The hero reaches level 10 during mission 3 or 4.
- Each class has three shared abilities from level 1.
- Class tree: one talent from a pair at levels 3, 6 and 9.
- At level 10 the player picks one of three specialisations.
- Specialisation tree: new abilities at levels 10, 14 and 20. One talent from a pair at levels 12, 15 and 18.
- Free respec of talents and specialisation between missions, so each run plays differently.
</levels_and_skill_trees>

<classes>
Nine classes. Three specialisations each. Twenty-seven in total.

Every class and specialisation here is distinct and specific. Never merge two of them. Never reuse one kit under two names. Where two trees share a theme, give each its own mechanics.

HP and damage use five tiers: lowest, low, medium, high, highest. Where I give no HP, armour or weapon rule, use the starter content below.

Wizard. Mark's favourite. Build this class first and give it the most care. Cloth. Staff, wand or tome.
- Arcane. Magic drawn from another plane. Low HP, medium to high damage. Conjures useful items for the party, such as food and potions. Opens a portal between two hexes the party has already visited, and any party member steps through it. The portal carries the longest cooldown in the game, and the wizard rests for the following turn. On the travel map, a portal returns the party to a place it has visited before.
- Elemental. Magic of Earth, Wind, Water and Fire. Deals damage and slows enemy progress. The tree has four branches, one per element. The talent points cover one or two branches, so the player specialises. Water talents open frost magic at higher levels. Wind talents open gliding at higher levels: movement that ignores terrain and gaps.
- Transfiguration. Changes shape into beasts and other beings, each with its own stats and abilities. More forms open with levels. Each race has its own forms, so the pairing of race and class decides the playstyle. Every race gets one form at level 10, a second at 14 and a third at 20.

Spellcaster. The second caster class. Cloth. Staff, wand or tome. None of its trees repeats a Wizard tree.
- Illusionist. Decoy units, invisibility for allies, false signals that mislead enemy orders. This is Sun Tzu's teaching on deception as a class. Low HP, low damage.
- Spellbreaker. Counterspell, silence, and the stripping of enemy wards and enchantments. Low HP, medium damage. Strongest against other casters.
- Chronomancer. Time magic. Hastens allies and delays enemies. Once per battle it rewinds one friendly unit to its position and HP at the start of the turn. Low HP, low damage.

Warrior.
- Tank. High HP, low damage, taunts, shield.
- Berserker. Two-handed weapons only. Charge ability. Low HP, high damage.
- Soldier. Two one-handed weapons, or a one-handed weapon with a shield or tome. Medium HP, medium damage.

Priest.
- Unholy. Shadow magic. Calls on the undead and the shadow world. Cloth only. Lowest HP, highest damage. Burst, with no DOT focus.
- Angelic. Heals self and allies through holy power. Cloth only, with a small healing bonus when wearing no armour at all. Staff only. Lowest HP, low damage, highest healing.
- Crusader. Mail from level 1, plate from level 15. One-handed sword or mace with a large shield. No two-handed weapons. Medium HP, low to medium damage, with a holy burst on a cooldown. Heals self only, and only a little.

Witch Doctor.
- Necromancer. Sacrifices half of current HP for the rest of the battle to raise a fallen ally at one third of that ally's maximum HP. Medium HP, medium damage. The strongest attacks return part of their damage to the caster. Leather or lighter. One-handed or two-handed weapons, with no shields, no wands, and no two-handed axes or swords.
- Demonbinder. Working name. Lowest attack, low to medium HP. Summons demons that fight as separate units. Enemies target some demons separately from others. More demons open as the hero levels. The player picks four demons before each battle.
- Hexer. Working name. Curses and dark magic. Stacking DOT spread across many targets. Low HP, medium to high damage, no burst, constant pressure.

Warlock. Every specialisation fields one permanent minion of its own kind. The Warlock deals its own damage and fights beside that minion. This sets it apart from the Demonbinder, which fields a chosen squad of summons and barely attacks.
- Desolation. Burst damage.
- Suffering. DOT. It loads its DOT onto one target, and its minion punishes that target. This sets it apart from the Hexer.
- Malice. Working name. Balanced damage every turn, between the other two.

Titan.
- Bones. Highest HP, lowest damage. Built to absorb burst. One ability cuts all damage taken by 75 per cent for 1 turn. Another runs for 2 turns and converts all damage taken into DOT spread over the next 3 turns. Bones depends on a healer to survive that window.
- Groundbreaker. A giant. High HP, low to medium damage. Blunt two-handed weapons only: club, hammer, great mace. Draws threat. Knockback and stuns that interrupt spellcasting.
- Earthshaper. Proposed third tree. Raises walls and high ground and reshapes terrain. High HP, low damage.

Warden.
- Controller. Crowd control comes first: stuns, interrupts, roots and slows, with a few other moves. Medium HP, low damage. It should be frustrating to fight against.
- Defender. Swaps places with a friendly unit within 4 hexes. This pulls the ally out of threat so healers stay effective, and the Defender then takes the hits. High HP, low damage. Mail, never plate. Two one-handed weapons, or a one-handed weapon with a small shield.
- Aegis. Working name for my "Bubble" tree. Medium HP, low damage. Casts bubbles and wards on itself and allies. They strengthen with level, and their performance depends on the armour and weapons the Aegis carries. Each bubble or ward is made of one substance. Each substance has strengths and weaknesses against the damage types, and counters run both ways: some attacks break certain wards fast, and some wards blunt certain attacks almost fully.

Ranger.
- Marksman. Leather. Bow or crossbow. Low HP, high damage, burst at range. Enemies bring it down fast once they reach it.
- Scout. Medium HP, medium damage, extra movement. Holding position for one full turn grants stealth for 3 turns or until the Scout attacks. Entering a brush hex grants stealth at once.
- Naturalist. Medium HP, lowest weapon damage. Commands beasts such as wolves and bears that fight as separate units, deal medium damage and carry their own abilities. More beasts open with levels. The Naturalist tames wild beasts found on maps, limited by level. A dragon needs a high level and the right talents. Each race has its own starting beast and affinities.

Cleanse: healers and some tanks remove part of the DOT from themselves or from allies, depending on the class. Every cleanse sits on a cooldown.
</classes>

<party_and_roles>
The player commands every unit in the party. No bots control allies. The party is the hero plus three companions, chosen before each mission from a roster. The roster holds one ready-made companion per finished class, each with a fixed specialisation. Companions level with the hero. Companions take a first name and one trait each from my answers. Where I give none, write original characters.

A sound party covers three roles: tank, healer, damage. The pre-mission screen warns when a role is missing and still lets the player proceed.

Enemy forces use the same effects and statuses with simpler kits.
</party_and_roles>

<story_guide>
One recurring guide tells the story and shapes it, in the way a Dungeon Master runs a tabletop game. Never use the term Dungeon Master in the game. Working name: the Chronicler.

Character: an old strategist who has read every campaign and lost a few. Wise, dry, a little mischievous. Speaks to the hero by name, race, class and title, and speaks to companions too. Quotes Sun Tzu sparingly, only from the quote file.

Appearances: fixed story beats, plus one or two unannounced moments per mission. Fixed beats are the opening, each mission's start and end, the level 10 specialisation choice and the finale. Each appearance runs to three sentences at most and the player skips it with one tap.

Influence:
- Voice. The Chronicler writes every turn report and every briefing. Briefings arrive as dispatches with an envelope and a postmark.
- Choices. Between missions the Chronicler offers one choice with two options. The choice changes the next mission through a data modifier: weather, time of day, reinforcements, supply level or starting ground.
- Gambits. Before a battle the Chronicler offers one optional wager. Success pays bonus score and better gear.
- Twists. At most one event per battle. The Chronicler warns of it one turn ahead and it treats both sides alike.
- Memory. The game tags how the player wins: by deception, patience, boldness or mercy. The Chronicler remarks on the pattern and awards the titles.
- Letters. The Chronicler hands over my dedication and my birthday letter and makes clear that I wrote them.

All lines are pre-written in content files, with variants picked by class, race and play-style tag. No calls to any AI service at run time.
</story_guide>

<battle_modes>
Before each battle the player chooses one of two modes: command it in person, or have it simulated. Simulation runs the bot engine and prints the turn reports. This mirrors the choice Imperial Glory gave between fighting a battle and resolving it.

First-person clash, late in the queue: the player plays one clash from the hero's eyes as a short exchange of ability choices against the enemy in front, drawn as a pseudo-3D scene. It stays turn-based with no reflex test, and it is always optional.
</battle_modes>

<mounts>
A mount is a gear slot. A common mount adds movement range and carry slots for consumables. Offer three common mounts as mission rewards.

The travel map sits between missions. Mounts cut travel time on it and carry more gear.

Four rare combat mounts support and attack at high levels: Olophant, Momma Bear, Draco and Basilisk. Make them hard to earn.
</mounts>

<rewards_and_personal_layer>
Each victory awards experience, one gear choice from three, and a title earned from how the player won. Tie each title to the mission's Sun Tzu principle. The title joins the hero's name on every turn report.

A dedication screen greets Mark on first launch. A birthday letter closes the campaign. Both come from me alone. Ask me for both texts. Until I send them, show a clear marker and list the gap in every status update.

All personal content lives in one file, src/game/config/personal.json. I edit that file without touching code. Never invent memories, names or messages for my family.
</rewards_and_personal_layer>

<scoring>
Score every mission out of 1,000.
- Outcome, up to 400. Victory, plus each optional objective.
- Economy, up to 300. Fewer turns and fewer losses. Enemy units that surrender count in the player's favour.
- Art, up to 300. How well the player applied the mission's Sun Tzu principle.

Multiply by difficulty: 1.0 on easy, 1.5 on normal, 2.0 on hard. A won gambit adds its stated bonus. A simulated battle scores half.

Record race, class, specialisation and level with every score.

Hall of Commanders: a board on the device that lists best scores per mission and per campaign, filtered by class. No server.

Store with each score the map seed, the rules data version and the full log of sealed orders. The engine is deterministic, so any copy of the game replays the log and confirms the score. This replay check is the anti-cheat for every shared board. When a balance change alters outcomes, raise the rules data version and mark older scores as legacy.
</scoring>

<multiplayer>
Keep the engine deterministic and the game state serialisable so each stage drops in.

Stage 1. Pass and play. Two players on one device. Each seals orders in turn behind a hand-over screen. Party against party.

Stage 2. Play by post. No server. Each sealed turn produces a link or code that carries the compressed game state. The player sends it by WhatsApp or email, as Mark once posted his orders.
- Duel. Party against party with created heroes. Hide the sender's orders from casual view until the receiver seals theirs. Light obfuscation is enough for a family game.
- Co-op. Each player brings a hero and one companion against a computer-led mission.
- Score codes. A player shares a code. The receiver's game replays it, confirms the score and adds it to a family board on that device.
- The Weekly Dispatch. One battle per week, seeded from the ISO year and week number, identical for every player. Best score wins the week. The Chronicler announces it.

Stage 3. Live play and an online leaderboard. This needs a small server and a data store. Design it on Cloudflare and confirm the free-plan limits from current documentation. The server replays every submitted order log before it accepts a score. My full security checklist applies to this stage: authentication, input validation, rate limiting and audit logging. Build it behind a feature flag. Switching it on needs my Cloudflare account and my sign-off.
</multiplayer>

<tutorial_and_saves>
- Tutorial mode sits on the main menu and replays at any time. The Chronicler leads it. It covers sealed orders, abilities, cooldowns, threat and the three party roles in under ten minutes.
- Three save slots, one character each, so Mark tries different builds side by side.
- Save to localStorage after every turn. Version the save format.
- Export and import a save as a text code, so progress moves between phone and computer and survives a cleared browser.
</tutorial_and_saves>

<engine>
Build every ability from one small set of effects, defined once in core/: damage, heal, DOT, shield, ward, damage reduction, damage conversion, taunt, stun, silence, root, slow, haste, knockback, position swap, stealth, summon, minion, transform, resurrect, cleanse, dispel, terrain change, decoy, portal, conjure item, rewind, movement.

Races, classes, specialisations, talents, forms, gear, mounts, guide lines, missions and mission modifiers are data files validated against schemas. Add a new effect to the set when a design needs one, and record it in docs/assumptions.md.

Show statuses and cooldowns on the unit card and in the turn report.
</engine>

<technical_parameters>
- TypeScript in strict mode, Vite, SVG rendering. No game engine. No UI framework unless it saves time overall.
- Static site. No backend, accounts, analytics, adverts or tracking until Stage 3 multiplayer.
- Pure rules engine in core/ with no I/O. Rendering in ui/. Content in config/. Tests mirror src/.
- Vitest for the rules engine. Cover order resolution in depth: no two units end a turn in one hex, and no unit disappears without a cause in the turn report.
- Playwright for one end-to-end test that wins mission 1 through the interface.
- A bot-versus-bot script that plays each mission 200 times per difficulty and reports win rates. Target for a competent bot in the player's seat: 80 per cent or more on easy, 55 to 70 on normal, 35 to 50 on hard.
- On normal difficulty, every specialisation must win between 40 and 60 per cent of mirrored party battles. Flag every outlier and rebalance through data.
- After every interface change, take screenshots at 390 by 844 and 1280 by 800, look at them, and fix what looks wrong.
</technical_parameters>

<standards>
My global CLAUDE.md applies in proportion to a personal gift on a short deadline.

Keep: Conventional Commits, the core and ui split, mirrored tests, no source files at the repo root, no secrets in the repo.

Skip for this repo until Stage 3: compliance documents, ADRs, branch protection, review gates and the CI security workflow.

Security items for authentication, databases, encryption at rest and rate limiting have no target until Stage 3. Two items apply from the start. Escape every string rendered from content files, saved games, codes and links. Validate every saved game, code and link payload against a schema before use.
</standards>

<hosting>
Deploy to Cloudflare Pages on the free plan from a private GitHub repository. Build command: npm run build. Output directory: dist. Write docs/runbooks/deploy.md with the exact steps I follow in the Cloudflare dashboard. Deploy on every push to main.

The published site is open to anyone holding the link. Add a noindex meta tag and a robots.txt that disallows all crawlers. Use first names only. No surnames, addresses or birth years.
</hosting>

<how_to_work>
These rules exist to get the most built.
1. No approval gates. Start now and keep going. Do not wait for me to approve a plan.
2. Read the existing code first. Keep what passes. Change only what this brief demands.
3. Use the starter content below as defaults. Record every assumption in docs/assumptions.md. I will correct what I dislike afterwards.
4. Never block on a question to me. Ask, then move to the next item with a marked default.
5. Keep main playable at all times. Unfinished classes and features stay hidden behind a "Coming in the next expansion" card or a feature flag. Never show a half-working class.
6. Work in parallel. Once the effect engine and the data schemas are stable, author classes side by side. Use one subagent per class, each in its own git worktree where available, each given the schema, that class's section of this brief and the test command. Follow the model routing in my global CLAUDE.md. Merge one class at a time and rerun the bot script after each merge.
7. Each queue item passes the tests, the bot script and a screenshot check before it becomes visible to the player.
8. Commit small and often. Deploy on every push.
9. After each queue item, send me a three-line status and a playtest checklist.
10. The evening before the birthday, tag the best passing build as the birthday release and point the live link at it. Keep building on main afterwards.
</how_to_work>

<build_queue>
Work down this list as far as time allows. There is no ceiling. Skip any item that already exists and passes its checks.

Core
1. Rules engine, sealed orders, turn report, computer opponent, mission 1, tests, live deployment.
2. Effect engine, damage types, statuses, cooldowns, threat, initiative.
3. Character sheet, levels, creator screen, Quick start, three save slots, save code, scoring.
4. Wizard and Warrior with all six specialisations. Transfiguration ships one form per race at this step.
5. Party of four, companion roster, Priest, the Chronicler at fixed beats, titles, Hall of Commanders, tutorial mode.
6. Missions 2 to 7, three difficulty levels, campaign map, dedication and birthday letter.
7. Phone layout, accessibility, PWA, balance pass.

Breadth
8. Ranger, Warden, Warlock, Spellcaster, Titan, Witch Doctor, in that order, in parallel where possible. Then the remaining Transfiguration forms.
9. Chronicler choices, gambits and twists.
10. Gear rewards and common mounts.
11. Battle simulation mode.
12. Pass and play.

Depth
13. Play by post: duel, co-op, score codes, the Weekly Dispatch.
14. Skirmish mode with generated maps.
15. Travel map, portals on the map, mount travel.
16. Rare combat mounts.
17. Dungeons. A dungeon is three linked battles with no healing between them, then a boss with threat mechanics. The player takes the usual party of four and commands all of it.
18. Larger beast and demon rosters. Wild beast taming on maps.
19. The six remaining Sun Tzu missions.
20. Sound, generated with the Web Audio API.
21. First-person clash view.
22. Stage 3 multiplayer and the online leaderboard, behind a feature flag.
</build_queue>

<starter_content>
Defaults from the planning chat. Use them now. I will change what I dislike.

Races
- Human. Lean: one point in any two stats. Trait: Resolve, morale loss halved. Starting beast: warhound. Forms: Warhound at 10, Bear at 14, Griffin at 20.
- Elf. Lean: Agility and Intellect. Trait: Keen Sight, one extra hex of vision in fog. Starting beast: hawk. Forms: Stag at 10, Great Owl at 14, Elder Oak at 20.
- Dwarf. Lean: Vigour and Strength. Trait: Stoneblood, resists knockback. Starting beast: boar. Forms: Boar at 10, Cave Bear at 14, Stone Golem at 20.
- Starborn. A star-faring people. Lean: Intellect and Presence. Trait: Void-touched, the first spell of each battle carries no cooldown. Starting beast: star lynx. Forms: Star Lynx at 10, Void Ray at 14, Nebula Wyrm at 20.
- Forgeborn. Living constructs. Lean: Strength and Vigour, with lower Agility. Trait: Self-repair, regains a little HP each turn. Starting beast: clockwork hound. Forms: Scout Drone at 10, Siege Walker at 14, Titan Frame at 20.

Form roles: the level 10 form is fast or scouts, the level 14 form absorbs or bruises, the level 20 form is the race's signature.

Warlock defaults
- Cloth. Wand, staff, or dagger with tome. Desolation and Suffering have low HP. Malice has medium HP.
- Minions: Ember Fiend for Desolation, striking hard on the Warlock's burst turn. Leech for Suffering, draining the target that carries the DOT and healing the Warlock. Shade Hound for Malice, a steady flanker.

Demonbinder roster, pick four: Imp, ranged and frail. Brute, melee and tough. Shrieker, lowers enemy morale. Lurker, stealth striker. Furnace Giant from level 14. Whisperer from level 18, silences casters.

Naturalist beasts beyond the starting beast: wolf, bear, hawk, boar. Great cat and wyvern at higher levels. Dragon at level 20 with the right talents.

Aegis ward substances
- Stone. Strong against physical and wind. Weak to water and frost.
- Tide. Strong against fire and earth. Weak to wind.
- Radiant. Strong against shadow and arcane. Weak to physical.
- Gale. Strong against water and frost, and against holy. Weak to fire.

Backgrounds: soldier, scholar, wanderer, envoy, smith.

Traits, eight to start, with four more from me: Night Owl, Cautious, Bold, Scholar, Hardy, Silver Tongue, Stubborn, Tinkerer. Give each one benefit and one cost.

Mission titles: the Prepared, the Bloodless, the Keen-Eyed, the Swift, the Immovable, the Spymaster, the Undaunted. Style titles from the Chronicler's memory: the Deceiver, the Patient, the Bold, the Merciful.

Gambits: no losses, fight in fog, one companion fewer, win inside a turn limit, destroy no enemy unit.

Twists: storm that shortens ranged attacks for 2 turns, nightfall that cuts vision, late reinforcements for both sides, a flooded ford, a supply wagon that arrives mid-battle.

Chronicler voice, three sample lines:
- Opening. "Sit down, Mark. Every commander arrives certain of victory. The good ones leave certain of nothing but their supply lines."
- After a win by deception. "You showed them one army and fought with another. I approve, and I will deny saying so."
- After a costly win. "A victory, and an expensive one. Count your losses before you count your honours."

Play by post, technical notes: compress the state with a small library such as lz-string, encode it for a URL fragment, and validate it against the schema on load. Fall back to a copyable text code when a link grows too long for a messaging app.
</starter_content>

<questions_for_matt>
Ask these once, in one message, and keep building.
- The exact birthday date.
- Which device Mark will play on.
- The dedication text and the birthday letter.
- Up to four personal traits drawn from Mark's real habits.
- First names and one trait each for companions, if I want family in the party.
- Any working name I want changed: Mark's Gambit, the Chronicler, Spellcaster, Demonbinder, Hexer, Malice, Earthshaper, Aegis.
</questions_for_matt>

<reference_facts>
Checked on 2 December 2026. Confirm again before relying on any limit.
- Cloudflare Pages free plan: 500 builds per month, up to 20,000 files per site, 25 MiB per file. Source: https://developers.cloudflare.com/pages/platform/limits
- GitHub Pages on a free GitHub account covers public repositories only. Source: https://docs.github.com/en/get-started/learning-about-github/githubs-plans
- The Art of War, Lionel Giles translation, 1910. Text without commentary: Project Gutenberg eBook 17405. Text with commentary: eBook 132. Listed as public domain in the USA.
</reference_facts>

<definition_of_done>
For the birthday release:
- The live link loads in under three seconds on a phone and works offline after the first visit.
- Quick start reaches the first battle in under one minute.
- A new player completes mission 1 without outside help.
- Every visible mission is winnable on every difficulty. The bot script confirms it.
- Every visible specialisation sits inside the balance band, and no two share a kit.
- Every armour and weapon limit in this file holds in play. Tests prove it.
- A save code exported on one device loads on another.
- Every score replays from its order log to the same total.
- My dedication and birthday letter appear in their places, with no missing-content markers.
- Every Sun Tzu quote matches the source file word for word.
- No franchise names or assets anywhere.
- All tests pass. The browser console shows no errors.

After the birthday release, the same checks apply to each new item before it becomes visible.
</definition_of_done>

</master_brief>
