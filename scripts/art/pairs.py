"""Builds the prompt for every people-and-class pairing that has no painting, in an order that spreads coverage evenly."""
import json, sys
root = sys.argv[1]
m = json.load(open(root + '/src/game/config/art-manifest.json'))
have = {(s['race'], s['class']) for s in m['subjects'].values() if not s.get('reserved')}
RACES = {
 'human': ('Human', 'A human of average height and build.'),
 'elf': ('Elf', 'An elf: tall and slender, with long pointed ears, sharp features and pale-gold hair.'),
 'dwarf': ('Dwarf', 'A dwarf: about two thirds of human height, broad and stocky, with thick braids and heavy boots.'),
 'starborn': ('Starborn', 'A tall person with deep indigo skin, small glowing freckles like constellations, silver-white hair and softly glowing pale eyes.'),
 'forgeborn': ('Forgeborn', 'A living construct of human height: a body of brass and copper plates with visible joints and rivets, a glowing teal core in the chest, and a sculpted metal face with round lens eyes. Clothing and gear are worn over the metal body.'),
 'dragonblood': ('Dragonblood', 'A dragon-headed humanoid, a head taller than a human and heavily built: a long snout, swept-back horns, bronze-gold scales over the whole body, clawed hands and feet and a long heavy tail. Proud and noble.'),
 'dark-elf': ('Dark Elf', 'A tall, slender elf with very long pointed ears, smooth ash-grey skin, long straight white hair, pale silver eyes and fine silver markings on the cheekbones. Poised and watchful.'),
 'orc': ('Orc', 'An orc: taller than a human and far wider, heavily muscled, with grey-green skin, two short tusks rising from the lower jaw, a heavy brow and black hair in a topknot. Calm, proud and steady, never savage.'),
}
CLASSES = {
 'wizard': ('Wizard', ['Apprentice', 'Wizard', 'Archmage'], 'Cloth robes only, never armour. Navy, teal and brass.', [
   'A plain navy cloth robe with a rope belt, a satchel of scrolls and a plain wooden staff with a small brass ring at its head.',
   'Navy and teal robes with brass clasps, a tall staff topped with a brass armillary sphere that holds a teal star, and a hexagonal ward sigil of teal light at one hand.',
   'Layered navy, teal and brass vestments with a high collar, the armillary staff blazing with a teal star, hexagonal wards of light and a small star chart of light turning around the figure.']),
 'spellcaster': ('Spellcaster', ['Novice spellcaster', 'Spellcaster', 'Master of hours'], 'Cloth robes only, never armour. Plum, silver and sand gold.', [
   'A plain violet cloth robe, a slender wand and a small brass hourglass on a belt chain.',
   'Plum and silver robes embroidered with clock-face rings, a wand trailing glowing sand, a floating brass hourglass and clockwork rings of light around one hand.',
   'Plum, silver and sand-gold vestments, great clock rings of light turning close behind the figure, streams of sand rising, and a staff with an hourglass at its head.']),
 'warrior': ('Warrior', ['Recruit', 'Warrior', 'Champion'], 'A one-handed weapon and a shield at every tier. Steel with a teal tabard. No holy light and no magic.', [
   'A padded jack, a leather cap, a plain short sword and a small round wooden shield.',
   'A mail shirt under a teal tabard, a steel helm, a one-handed sword and a steel-rimmed shield.',
   'Mail with plate shoulders and greaves, a rich teal and brass tabard, a crested helm held under one arm, a fine sword and a large emblazoned shield.']),
 'priest': ('Priest', ['Acolyte', 'Priest', 'High priest'], 'Cloth vestments only, never armour. Ivory and gold.', [
   'A plain ivory cloth robe with a cord belt and a plain wooden staff topped with a small brass sun disc.',
   'Ivory and gold vestments with a stole, a prayer book at the belt and a staff topped with a glowing sun disc.',
   'Ornate ivory and gold vestments with a tall collar, a staff whose sun disc blazes with warm light, and a soft halo behind the head.']),
 'witch-doctor': ('Witch Doctor', ['Novice hexer', 'Hexer', 'Grand hexer'], 'Leather and cloth only. Bog green, bone and dark leather, with sickly green witchfire.', [
   'A patched leather coat, a string of knucklebone charms, a gnarled root staff and a clay curse-jar leaking green smoke.',
   'A long coat stitched with hex sigils, a carved bogwood mask pushed up on the forehead, sealed jars and knotted cords at the belt, and a staff hung with green lanterns.',
   'A mantle of dark leather and raven feathers, a full carved mask with glowing green eyes, curse sigils circling close to the figure and a staff crowned with a cage of witchfire.']),
 'warlock': ('Warlock', ['Novice warlock', 'Warlock', 'Lord of embers'], 'Cloth robes only, never armour. Black veined with ember orange. One small ember fiend, a creature of dark rock and glowing cracks, stays at the figure\'s side and grows with the tier.', [
   'A plain black robe, a charred wand and a small worn tome. The fiend is cat size and sits at the heel.',
   'Black and ember robes with scorched hems and brass clasps, a ritual dagger and an open tome. The fiend is hound size and stands close beside the leg.',
   'Black robes veined with molten light, a crown of floating embers and an obsidian staff with a burning core. The fiend is as tall as the figure and stands close behind one shoulder.']),
 'titan': ('Titan', ['Young titan', 'Titan', 'Mountain-breaker'], 'Giant scale: a giant of this people, far taller and twice as broad as normal, with an enormous blunt two-handed weapon at every tier. Stone grey, iron and worn leather.', [
   'A rough hide harness with rope bindings and a huge wooden club with iron bands.',
   'An iron-banded leather harness with mail at the hips, heavy bracers and an enormous stone-headed maul.',
   'Heavy plate pauldrons and greaves of iron and stone, a colossal maul with a glowing teal core, and small cracks in the ground at the feet.']),
 'warden': ('Warden', ['Watchman', 'Warden', 'High warden'], 'Indigo armour with seams of teal light, and a hexagonal ward of teal light cast from a bracer. Never plate.', [
   'A quilted indigo coat with a leather cuirass, a plain bracer with one faint teal seam and a short mace.',
   'Indigo leather and mail with glowing teal seams, a bracer casting a hexagonal ward of light the size of a shield, and a one-handed mace.',
   'Fine indigo mail with bright teal seams and a mantle, a bracer casting a tall hexagonal ward of light, smaller hexagons close around the figure and a sceptre-like mace.']),
 'ranger': ('Ranger', ['Tracker', 'Ranger', 'Master ranger'], 'Leather only, never metal armour. Forest green and leather brown. A longbow at every tier.', [
   'A plain green hooded cloak over a leather jerkin, a simple longbow, a small quiver and a hunting knife.',
   'A forest-green hooded cloak over fitted leather armour, a recurved longbow, a full quiver and a hawk perched on the bracer.',
   'A long cloak of green and brown with leaf-shaped scales of leather, a great carved longbow with faint teal light on the string, a full quiver and the hawk with wings half spread on the raised arm.']),
 'druid': ('Druid', ['Novice druid', 'Druid', 'Archdruid'], 'Hide, bark and living plants, never metal. Russet, leaf gold and moss green with warm amber light.', [
   'A rough wool tunic and a hide vest, a belt of woven reeds with seed pouches, a crooked wooden staff with one green leaf and a sparrow on the shoulder.',
   'A mantle of russet autumn leaves and moss, a crown of small antlers, a necklace of acorns and river stones, a living staff in leaf and blossom and a fox sitting close at the feet.',
   'Great stag antlers hung with blossom, a long cloak of living leaves that turns from green through gold to red, bark over the shoulders, a staff that is a young tree with glowing sap and fireflies, and the fox close at the side.']),
 'rogue': ('Rogue', ['Novice rogue', 'Rogue', 'Master rogue'], 'Fitted leather only. Charcoal, wine red and cold silver. Daggers, never a bow.', [
   'A patched grey hooded jerkin, a dark scarf, a single plain dagger, a coil of rope and a pouch of lockpicks.',
   'Fitted charcoal leather with many buckles and pouches, a wine-red scarf and hood, a half-mask at the neck, two curved daggers and a bandolier of throwing knives.',
   'Midnight-black leather with silver filigree, a silver half-mask over the lower face, two daggers that gleam with cold light, and a hood and short cloak whose edges dissolve into shadow smoke.']),
 'cleric': ('Cleric', ['Novice cleric', 'Cleric', 'High cleric'], 'A blunt mace and a small shield. White, cobalt blue and silver, with an eight-pointed star. Never plate.', [
   'A plain white habit with a cobalt cord, a leather apron, a wooden cudgel and a small plain round shield.',
   'A leather coat under a white and cobalt tabard with an eight-pointed silver star, a flanged mace, a small star shield and a brass censer on a chain.',
   'Mail under a rich white and cobalt tabard, a mace whose star-shaped head glows with white light held upright, a small star shield and a ring of small star-lights close around the head.']),
 'paladin': ('Paladin', ['Squire', 'Paladin', 'Grand paladin'], 'A two-handed sword at every tier, held point down. No shield. Polished steel, white, crimson and gold, with a flame inside a hexagon.', [
   'A quilted arming doublet, a plain steel breastplate, a plain white tabard and a long sword.',
   'Full polished steel plate with gold trim, a white surcoat with a crimson flame inside a hexagon, a crimson cape, a greatsword with a golden glow, and written oaths fixed to one pauldron with red wax seals.',
   'Gilded plate engraved with fine script, a white and crimson cape, a greatsword blazing with white-gold fire, a soft crown of light above the head and golden light at the feet.']),
 'monk': ('Monk', ['Novice monk', 'Monk', 'Grandmaster'], 'No armour and no blade. A balanced fighting stance. Sand, charcoal and ochre.', [
   'A plain undyed linen tunic and trousers, a rope belt, cloth hand and foot wraps and a wooden quarterstaff.',
   'Layered sand and charcoal robes with a wide ochre sash, bound forearms and shins, brass rings on both wrists, a brass-capped staff and a swirl of pale wind around the leading hand.',
   'Flowing robes with the sash ends streaming, brass rings around the forearms, ribbons of wind around the fists and feet, softly glowing eyes and small stones lifting close around the figure.']),
 'berserker': ('Berserker', ['Raider', 'Berserker', 'Warlord'], 'A one-handed axe and a round shield at every tier. Leather, fur and mail, never plate. Rust red, iron and fur brown. Fierce but in control.', [
   'Leather and fur with a wool tunic, a hand axe and a plain round wooden shield.',
   'A mail shirt under a fur mantle, rust-red war paint across the eyes, a bearded axe and an iron-rimmed round shield painted rust red.',
   'Mail and heavy furs with bronze arm rings, a great round shield with a bronze boss and rust-red spirals, and a rune-etched axe with a faint ember glow.']),
}
OPEN = 'Professional fantasy RPG character concept art sheet for an original science-fantasy world where starships and old magic share the same map. Painterly digital illustration with crisp detail, realistic proportions, rich materials and dramatic rim lighting, the quality of top-tier game concept art.'
FRAME = 'Three full-body figures of the same character, side by side, evenly spaced, head to toe with margin, on a plain warm parchment background with soft ground shadows, showing progression from left to right. Wide clear parchment separates the figures. No figure, weapon, cloak, tail, companion animal or effect touches or overlaps another figure.'
CLOSE = 'Practical, fully covering clothing and armour. Original design. No text, no labels, no numbers, no watermark, no logos, no border.'
WHO = ['woman in her thirties', 'man in his fifties', 'woman in her fifties', 'man in his thirties', 'woman in her forties', 'man in his forties', 'older woman with grey in her hair', 'young man']
classes = [c for c in CLASSES]
races = list(RACES)
out = []
for k in range(8):
    for i, c in enumerate(classes):
        r = races[(i + k) % 8]
        if (r, c) in have: continue
        rn, rd = RACES[r]; cn, labels, rule, tiers = CLASSES[c]
        who = 'The same figure in all three, with the same sculpted face and build.' if r == 'forgeborn' else f'The same {WHO[(i * 3 + k) % 8]} in all three, with the same face and build.'
        an = 'an' if rn[0] in 'AEIOU' else 'a'
        prompt = f"{OPEN} {FRAME} The character is {an} {rn} {cn}. {rd} {who} {rule} Left, the beginner: {tiers[0]} Centre, the seasoned {cn.lower()}: {tiers[1]} Right, the master: {tiers[2]} {CLOSE}"
        out.append({'key': f'{r}-{c}', 'race': r, 'class': c, 'character': f'{rn} {cn}', 'labels': labels,
                    'alts': [f'{an.capitalize()} {rn} {labels[j].lower()}: {tiers[j][0].lower()}{tiers[j][1:]}'.rstrip('.')[:236] for j in range(3)], 'prompt': prompt})
json.dump(out, open(sys.argv[2], 'w'), indent=1)
print(len(out), 'pairs to paint;', len(have), 'painted')
print([p['key'] for p in out[:16]])
print(max(len(p['prompt']) for p in out), max(len(a) for p in out for a in p['alts']))
