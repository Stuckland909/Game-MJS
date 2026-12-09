<ui_brief>

<handover>
UI brief of 7 December 2026. I am Matt. This note comes from my art chat with Claude. I asked Claude to design the home screen, the character select screen and the other main screens. This pack holds those designs.

Claude read this repository at commit 0f80cc9 and played the built game in a browser at 390 by 844 before designing. The view names, action names and game text below come from that reading.

Save this note as docs/UI-BRIEF.md. Unzip the pack to docs/ui/ so the reference pages open from there. Leave docs/ui/art out of the commit. It mirrors src/game/art so the pages open on their own. One file differs: basher-t1.webp is the repaint from the 7 December update.

This brief assumes docs/UPDATE-2026-12-07.md is in force: Dragonblood, the campaign starters, and the cast selectable in shared play.

Status. Claude designed these screens at my request. I have looked at the screens and not at every line. A game rule or a MASTER-BRIEF rule beats a design. Where one gives way, tell me in docs/assumptions.md.

The working rules in MASTER-BRIEF apply. No approval gates. Keep main playable. Never block on a question to me.
</handover>

<the_point>
What Claude found on the built game at 390 by 844.
- The title is one painting and then eleven full-width buttons in one stack. Mark reads all eleven to find the one he wants.
- The pick screen is between 3,593 and 4,370 px tall. The company screen is 5,226 px tall.
- In battle, Seal orders sits far below the map. Mark scrolls past every unit card to reach the one button that ends his turn.

What the designs aim for.
- Every main screen shows its main action without scrolling at 390 by 844.
- One primary button on each screen, always in the same place: a dock fixed to the foot.
- The paintings do the work. A face sits on every choice of person or class.
- Nothing in the rules changes. These are layout, type and wording.
</the_point>

<pack>
- UI-BRIEF.md: this note.
- ui-kit.css: the stylesheet. Every class starts with mg- so it sits beside styles.css without a clash.
- fonts.css and fonts/: Cinzel 600 and 700 at 15 KB each, Special Elite 400 at 53 KB, as woff2, with both licence texts.
- screens/: 16 reference pages in plain HTML. They use ui-kit.css and hold no script. Copy markup from here.
- shots/: a PNG of each page. Phone pages are 390 wide. The two wide pages are 1280 by 800.
- art/: the 22 pictures the pages show, at the same paths as src/game/art.
- portrait-focus.json: the head position of each painted figure, for cropping.
</pack>

<order_of_work>
The tag goes out on the evening of 9 December. Work in this order and stop where time runs out. Each step leaves main playable.
1. Add ui-kit.css, fonts.css and the font files. Load the kit after styles.css. Nothing changes on screen yet.
2. Home. Rebuild `viewTitle`.
3. Character select. Rebuild the pick screen.
   Update of 9 December 2026: the pick screen and the company editor now share one creator board. See `docs/CREATOR-PLAN.md` and the section "One creator board" in `docs/assumptions.md`.
4. The battle dock. Fix Seal orders and Undo to the foot of the battle screen. This is the smallest change with the largest gain. If one thing ships after Home and select, ship this.
5. Your company, as a grid with an editor sheet.
6. Shared play: the hub and "Who are you".
7. Briefing, turn report, debrief and the level 10 look.
8. Wide screens.

Steps 1 to 4 are the release if time is short. Steps 5 to 8 follow in a point release.
</order_of_work>

<foundations>
Colour.
- The kit keeps every token in styles.css under the same name and value.
- Seven tokens are new: `--navy-0` #08121d for the dock and the deepest ground, `--teal-deep` #14474a for a selected fill, `--brass-bright` #ecd08a for titles over art, `--parchment-3` #cdb98c for parchment borders, `--ink-2` #5c4a2e for second-rank text on parchment, `--rose` #f29a8b for the damage role on dark ground, and `--display` for the title face.
- Claude measured the text pairs in the kit. The lowest is 5.9 to 1. Body text on navy is 15.6 to 1.

Type.
- Display: Cinzel 600 and 700, for screen titles, names and the game title. Georgia stands in until it loads.
- Body: system-ui at 18 px. Unchanged.
- Typewriter: Special Elite for dispatch headers and report lines. Courier New stands in.
- Labels and sub-lines are 16 px. Nothing is smaller. If you read the 18 px rule in MASTER-BRIEF as covering those too, raise `.mg-small`, `.mg-label`, `.mg-tile-sub` and `.mg-row-sub` to 18 px. Every screen has the room except the battle tray.
- The fonts are files inside the repo. No CDN. MASTER-BRIEF allows that. To ship no font files, delete fonts.css. Every stack falls back to the fonts the game uses today and the layouts hold.

Shape and touch.
- Side margin 16 px. Corner radius 12 to 14 px.
- Main buttons are 56 px tall or more. Every other target is 44 px or more in both directions.

Selected state.
- A selected chip, option or seat takes the `--teal-deep` fill, a 2 px `--teal-bright` border and bold text. Set `aria-pressed` on every one.

Role.
- Role shows three ways at once: a shape, a colour and the word. Tank is a brass square. Healer is a teal cross. Damage is a rose diamond.
</foundations>

<components>
Shell: `.mg-screen`, `.mg-bar`, `.mg-bar-title`, `.mg-body`, `.mg-dock`.
Type: `.mg-label`, `.mg-h1`, `.mg-h2`, `.mg-h3`, `.mg-p`, `.mg-muted`, `.mg-small`, `.mg-tagline`.
Buttons: `.mg-btn` with `--primary`, `--ghost` and `--fit`. `.mg-btn-sub` is the second line inside a button. `.mg-link`. `.mg-icon-btn`.
Cards: `.mg-card`, `.mg-tiles` and `.mg-tile`, `.mg-row`.
Parchment: `.mg-paper` with its label, title, paragraph and quote classes. `.mg-type` for typewriter lines. `.mg-chron` for the Chronicler speaking.
People: `.mg-portrait` with `--round` and `--sketch`. `.mg-tag`. `.mg-role`. `.mg-stage` for one large figure.
Choosing: `.mg-rail`, `.mg-pick`, `.mg-chips` and `.mg-chip`, `.mg-seg`, `.mg-option` with `.mg-radio`, `.mg-seat`, `.mg-field` and `.mg-input`.
Sheets: `.mg-scrim`, `.mg-sheet`, `.mg-grabber`.
Battle: `.mg-map`, `.mg-unit`, `.mg-hp`, `.mg-ability`.
Scores: `.mg-score`, `.mg-meter`, `.mg-split`.
States: `.is-on` for selected, `.is-off` for closed. Focus, hover, disabled and reduced motion sit at the foot of the kit.
Wide screens: the block under `@media (min-width: 900px)`.

The dock. On a phone the dock is `position: sticky` at `bottom: 0` inside the screen, with a bottom padding of 16 px plus `env(safe-area-inset-bottom)`. The reference pages show it at the foot of a fixed frame.
</components>

<portraits>
One painting serves every size. Compute the crop. Never cut a second file by hand.
- Each figure has a head point: x and y as a share of the tile's width and height. portrait-focus.json holds 23 of them. For a figure with no entry start at x 0.5 and y 0.14, then check by eye.
- To fill a frame of w by h at zoom z with the head at share a of the frame's height:
  - scale is the larger of w over tile width and h over tile height, times z.
  - drawn width is tile width times scale. Drawn height is tile height times scale.
  - left is w over 2, less head x times drawn width. Hold it between w less drawn width and 0.
  - top is a times h, less head y times drawn height. Hold it between h less drawn height and 0.
- Place the image with `position: absolute` inside `.mg-portrait`, which clips it.
- Values in the designs: class chips 76 by 96 at zoom 1.75 with the head at 0.38. Company cards 155 by 132 at zoom 1.25 with the head at 0.34. Round battle portraits 44 by 44 at zoom 1.9 with the head at 0.46. Basher takes zoom 1.9 everywhere, because she is small in her tile.
- Store each head point in art-manifest.json beside its subject as `focus: [x, y]`, so the crop lives with the art.
- The stage shows a whole figure at a set height, centred on head x. The mask on `.mg-stage img` fades both edges so the tile's own parchment meets the stage.
- Tier names and alt text come from art-manifest.json. Use its `label` and `alt`.
- A pairing with no painting shows the drawn portrait the game uses today, on the same stage, with the tag Sketch in place of Painted. A pencil on the people chip says the same before the tap. The art folder holds 33 painted pairings today.
</portraits>

<home>
Pages: Home-First, Home-Returning, Wide-Home. View: `viewTitle`.

First visit.
- title.webp fills the top 404 px. Over its foot: the crest, the title on two lines, the tagline and the link "For Mark, from Matt & Becky".
- The link opens the dedication (`show-dedication`). Keep the dedication card on first run as it is. It is the gift.
- One primary button: Begin, over "Choose who you will be". It opens character select (`title-pick`).
- Four tiles: Play together, The drill yard (`tutorial`), Weekly Dispatch (`dispatch`), Hall of Commanders (`hall`).
- Foot links: Save slots and codes (`slots`), Settings (`settings`).

Returning.
- The painting shrinks to 214 px. The title sits on one line. The tagline goes.
- A strip shows only when a shared game waits on this player: "The warband waits on you", with the mission and turn (`band-resume`).
- A commander card: portrait, styled name, calling and level, path. Its primary button names the next mission, "Mission 2" over "The Beacon at Saltmarsh" (`continue`).
- Six tiles: Campaign map (`campaign`), Your company, Your sheet (`sheet`), Play together, More battles, Hall of Commanders.
- Foot links: Drill yard, Save slots, Settings.

What moved.
- Difficulty leaves the title. It sits on the briefing, where the choice counts, and in Settings.
- "Build a commander step by step" moves into character select as a link.
- Skirmish and Dungeons sit behind More battles. Pass and play, play by post and the warband sit behind Play together.
- The tile reads "Your sheet" to fit. The screen keeps the name Commander's sheet.
- A mode that is closed, such as Skirmish during a battle, keeps its tile and takes `disabled`.

Wide. Two columns at 900 px and up. The painting fills the left. The commander card, six tiles with sub-lines and the foot links sit on the right.
</home>

<character_select>
Pages: Select-View, Select-Full, Select-Level-20, Wide-Select. View: the pick screen that `title-pick` opens. Actions today: `pick-look`, `pick-race`, `pick-spec`, `pick-go`.

Order down the page: stage, name and blurb, class, people, path, your name, the muster link. The dock stays fixed.
- Stage. One figure, large, on parchment. The role tag sits top left. Painted or Sketch sits top right. A three-part switch previews Level 1, Level 10 and Level 20, with the tier's name above it. The switch changes the picture only. It sets nothing.
- Class. 15 portrait chips in one row that scrolls sideways, in the order of classes.json. Each chip shows that class's own painted figure at level 1.
- People. 8 chips that wrap. Under them: the trait in bold and its effect in one line.
- Path. Three options as radio buttons, each with its blurb. Above them: "You declare it now and take it up at level 10." A closed path shows greyed with the pill "Coming in the next expansion".
- Your name. A text field, filled from personal.json.
- Link: "Build a commander step by step" opens the muster.
- Dock: "Begin as Mark" over "Human Wizard, Arcane path". The sub-line follows every choice (`pick-go`).

Opening state. Human Wizard, Arcane, named Mark. One tap on the dock starts the game as the painted Mark.

Rules.
- Choosing a class keeps the people when that pairing is painted or drawn. The stage and the dock update at once.
- The whole page is 1,713 px tall, against 3,593 or more today.

Wide. Three columns. A grid of the 15 classes on the left. In the middle: all three tiers side by side, then the name, the blurb and the people chips. On the right: path, name and the Begin button. Nothing scrolls at 1280 by 800.
</character_select>

<company>
Pages: Company, Company-Editor. View: `viewCompanions`. The lock in `yetToChoose` goes, as the 7 December update says.

- A line from the Chronicler on parchment.
- Six cards, two across. Each card: a portrait with the role tag, the name, the calling, the path. The whole card is one button.
- Basher sits under the grid as a fixed row: "Gnome Cleric. Bandit and Sapphire come too."
- Dock: March, over the next mission. It opens the briefing.
- The page is 1,216 px tall, against 5,226 today.

The editor. A tap on a card slides a sheet up from the foot.
- Head: name, title and calling, with a close button.
- A small stage with the same level switch as character select.
- Class as a portrait rail. People and path as chip rails that scroll sideways.
- One line names the gift the person keeps: "Whatever Becks becomes, Becks keeps Shield Charge."
- Dock: Back to starter, and Done.
- With reduced motion on, the sheet appears without the slide.
</company>

<shared_play>
Pages: Together, Who-Are-You. Views: `viewPost`, `viewDuelSetup`, `viewBandScreen`.

The hub.
- Start a game: Warband (`band-new`), Duel by post (`post-new`), Pass and play (`duel-setup`), The Weekly Dispatch (`dispatch`). Each is one row with an icon, a name and a line.
- Join a game: one field, "Paste a link or a code", and Open (`post-open`).
- Live rooms shows as a closed row with a lock and the game's own line, "Coming in the next expansion".

Who are you. This is the picker the 7 December update asks for.
- The invite on parchment: who calls, the mission, the difficulty, the seats.
- Eight seats in a grid, four across: Mark, Jus, Ety, Matt, Becks, Izzee, Kenny, Basher. A taken seat turns grey, carries the tag Taken and takes `disabled`.
- The chosen seat opens a card under the grid: name, role, calling and path, with the link "Change her calling". That link opens the company editor sheet for that one person.
- Links: Bring a saved commander, and Build one.
- Dock: "Take the seat as Becks" over her calling (`band-go`).
</shared_play>

<briefing>
Page: Briefing. Views: `viewBriefing`, `viewWager`, `viewParty`.

Order: field painting with chapter and title, the briefing on parchment with the principle and the quote, Your orders, Your party, the wager, difficulty. Then the dock.
- Required orders carry a tick. Optional ones sit under "For a higher score" with a star.
- Your party shows four people, two across, each with a portrait, a name and a role. Change opens the party picker (`party-open`).
- The wager is one card with its name, its terms and one button (`wager-toggle`).
- Difficulty is a three-part switch (`difficulty`), with one line on what it does to the score.
- Dock: Simulate (`simulate`) and Take command (`begin`).
</briefing>

<battle>
Page: Battle. View: `viewBattle`.

- Bar: Menu (`menu`), "Turn 3 of 16", and the Enemy reach switch (`toggle-threat`).
- Map. The map stays as built: the same hexes, tokens, letters and coordinates. Only its frame changes. It runs edge to edge with no side margin and no rounded corners. That gives hexes 49 px wide at 390 and 45 px at 360. Claude measured about 44 px at 390 on the built game, which falls under the 44 px rule at 360.
- Unit tray. One button for each of your units: round portrait, name, health bar and one word. The word is Writing for the picked unit, Ordered with a tick, or No order.
- Abilities. One row for the picked unit. Each button shows the name and its damage in this battle. An ability on cooldown takes `disabled` and reads "In 2 turns" (`select-ability`).
- One or two lines say what the order will do: the move, the target and the condition.
- Dock: Undo (`undo`) and Seal orders (`seal`), with the count "3 of 4 have orders". The dock never leaves the screen.
- The long unit card stays as built, below the fold, for anyone who scrolls.
- Hints from the Chronicler open as a sheet over the tray, with Understood to close. They never push the dock off the screen.
- The map in the mock is a drawing. Do not copy its terrain or its colours.
</battle>

<report_debrief_level>
Turn report. Page: Report. View: `viewReport`. The text and its order stay as today. The sheet fills the screen and uses the typewriter face. Dock: See the map (`close-report-top`) and "Orders for turn 4" (`close-report`). The eight lines in the mock are samples in the game's own sentence shapes.

Debrief. Page: Debrief. Views: `viewDebrief`, `viewSpoils`.
- The score, large, under the word Victory.
- The Chronicler's line from `styleTitle`.
- A card with three meters: Outcome of 400, Economy of 300, Art of war of 300. Under them: the difficulty line and the wager line.
- The debrief text on parchment.
- "Choose one to keep": the three spoils as radio options (`spoils-take`).
- Dock: Share (`score-share`) and Continue (`continue`).
- The numbers are samples that follow score.ts: 846 times 1.5, plus 100, is 1,369.

Level 10 and level 20. Page: Level-Ten. It shows when a tier changes (`tier-seen`).
- The new figure fills a stage. The old one sits in a small frame marked Before.
- Name and calling, one line on the change, and a card for the new ability.
- Dock: Wear it.
</report_debrief_level>

<accessibility>
- Every control is a real `button`, `a` or `input`. Every input has a label. Icon-only buttons carry `aria-label`.
- The focus ring is a 3 px `--teal-bright` outline, set in the kit.
- Role, selection, a taken seat and a closed mode never rest on colour alone.
- Kit transitions sit inside `prefers-reduced-motion: no-preference`. Honour the game's own reduced-motion setting the same way.
- Decorative pictures take an empty alt. A portrait that is the only name for a person takes the manifest's alt.
</accessibility>

<performance>
- The three font files total 83 KB. Preload Cinzel 700 only. All three use `font-display: swap`.
- The class rail shows 15 full tiles at once, about 1 MB on the first open of character select. Make a thumbnail of each level 1 tile at build time, 256 px tall, in cast/thumbs/. Use it for any frame under 140 px tall.
- Set `width`, `height` and `loading="lazy"` on every image below the fold.
</performance>

<checks>
Add Playwright checks at 390 by 844 and at 360 by 740.
- Home: the primary button sits inside the viewport on first visit and on return.
- Select: the stage, the class rail and the dock sit inside the viewport. Choosing a class changes the stage picture and the dock's sub-line.
- Battle: Seal orders sits inside the viewport with a unit picked and with none. A hex is 44 px wide or more at 360.
- Company: the page is under 1,400 px tall with six cards.
- No text on these screens computes under 16 px. No control is under 44 px in either direction.
- The page body has no sideways scroll at 360.
At 1280 by 800: Home and character select fit with no scroll.
</checks>

<draft_lines>
Claude wrote these lines. They are not in the game today. Rewrite any of them. Keep the Chronicler's voice for a line he speaks.
- Home: "Choose who you will be". "The warband waits on you". The sub-lines on the tiles.
- Company: "Your company stands ready, Mark. Change anyone you like, or march." "Tap a card to change a look, a people, a class or a path. Each one keeps their own title and gift." "Whatever Becks becomes, Becks keeps Shield Charge."
- Shared play: "No account and no server. A link or a code carries the battle from one device to the next." The row lines on the hub. "Matt calls you to the warband". "Take a seat". "Take the seat as Becks". "Change her calling".
- Briefing: "For a higher score". "Win within 10 turns. It adds 100 points." "Normal multiplies your score by 1.5."
- Battle: Writing, Ordered, No order. "3 of 4 have orders". The lines that say what an order will do.
- Debrief: "A new best on this device". "Choose one to keep".
- Level 10: "A new look". "You took the Arcane path. Your robe and staff change to match." "Wear it".
Every other line on the screens is the game's own text.
</draft_lines>

<questions_for_matt>
Do not wait on these. Take the default and carry on.
1. Fonts. Default: ship Cinzel and Special Elite as files in the repo.
2. Difficulty. Default: move it from the title to the briefing and Settings.
3. The dedication. Default: it opens once on first run, as today, and the link on the title opens it again.
4. Basher's path, still open from the 7 December update. Default: War Chaplain.
5. The starters in the 7 December update. Default: the painted pairings listed there.
</questions_for_matt>

</ui_brief>
