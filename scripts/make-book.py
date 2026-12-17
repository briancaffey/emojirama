#!/usr/bin/env python3
"""Writes client/src/data/book.ts: every emoji, its name, and the shelf it lives on.

Needs nothing from the internet: names come from Python's own copy of the Unicode
character database, and the list of what counts as an emoji from Node's regex engine.

    python3 scripts/make-book.py
"""
import os, re, subprocess, unicodedata as ud

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
JS = r'''
const re=/^\p{RGI_Emoji}$/v,a=[];
for(let c=0x200;c<0x1fb00;c++){const s=String.fromCodePoint(c);if(/\p{Emoji_Modifier}/u.test(s))continue;if(re.test(s))a.push(s);else if(re.test(s+'️'))a.push(s+'️')}
const j=[];for(const x of a)for(const y of a)if(re.test(x+'‍'+y))j.push(x+'‍'+y);
console.log(JSON.stringify([a,j]))'''
import json
singles, joined = json.loads(subprocess.check_output(['node', '-e', JS]))

SHELVES = [('faces', 'Faces', '🙂'), ('people', 'People', '🧑'), ('body', 'Hands and bodies', '👋'), ('animals', 'Animals', '🦊'), ('plants', 'Plants', '🌿'), ('sky', 'Sky and weather', '🌙'),
           ('food', 'Food and drink', '🍎'), ('places', 'Places', '🏰'), ('travel', 'Getting about', '⛵'), ('play', 'Play and art', '🎨'), ('wear', 'Things to wear', '🎩'), ('home', 'Around the house', '🪑'),
           ('tools', 'Tools and machines', '🔧'), ('paper', 'Paper and ink', '📜'), ('hearts', 'Hearts and feelings', '💛'), ('signs', 'Signs and shapes', '🔶'), ('time', 'Time', '⏳')]
WORDS = [
    ('time', r'clock|hourglass|watch|stopwatch|calendar'),
    ('hearts', r'heart|love letter|kiss mark|anger symbol|zzz|sparkles?$|collision|splashing|dash symbol|dizzy symbol|thought balloon|speech balloon|hole$|bomb$'),
    ('faces', r'\bface\b|\bfaces\b|monkey$|no-evil|japanese (ogre|goblin)|skull|alien|ghost|pile of poo|robot|jack-o'),
    ('animals', r'\b(cat|dog|horse|unicorn|cow|ox|pig|boar|ram|sheep|goat|camel|llama|giraffe|elephant|mammoth|rhinoceros|hippopotamus|mouse|rat|hamster|rabbit|chipmunk|beaver|hedgehog|bat|bear|koala|panda|sloth|otter|skunk|kangaroo|badger|turkey|chicken|rooster|chick|bird|penguin|dove|eagle|duck|swan|owl|dodo|feather|flamingo|peacock|parrot|frog|crocodile|turtle|lizard|snake|dragon|sauropod|t-rex|whale|dolphin|seal|fish|blowfish|shark|octopus|shell|coral|jellyfish|crab|lobster|shrimp|squid|oyster|snail|butterfly|bug|ant|honeybee|beetle|cricket|cockroach|spider|web|scorpion|mosquito|fly|worm|microbe|tiger|leopard|zebra|deer|bison|buffalo|monkey|gorilla|orangutan|poodle|raccoon|wolf|fox|lion|moose|donkey|goose|wing|paw|nest|raccoon)\b'),
    ('plants', r'\b(tree|seedling|cactus|rice$|herb|shamrock|clover|leaf|leaves|blossom|flower|rose|hibiscus|sunflower|tulip|hyacinth|lotus|mushroom|bouquet|rosette|potted|log|bamboo|chestnut|wood)\b'),
    ('food', r'\b(grapes|melon|watermelon|tangerine|lemon|banana|pineapple|mango|apple|pear|peach|cherries|strawberry|blueberries|kiwifruit|tomato|olive|coconut|avocado|aubergine|potato|carrot|maize|pepper|cucumber|garlic|onion|peanuts|beans|bread|croissant|baguette|flatbread|pretzel|bagel|pancakes|waffle|cheese|meat|poultry|bacon|hamburger|fries|pizza|sandwich|taco|burrito|tamale|falafel|egg|cooking|stew|fondue|bowl|salad|popcorn|butter|shaker|canned|bento|rice|curry|ramen|spaghetti|noodles|oden|sushi|cake|dango|dumpling|cookie|box$|ice|cream|doughnut|birthday|shortcake|cupcake|pie|chocolate|candy|lollipop|custard|honey|milk|beverage|tea|sake|bottle|wine|cocktail|drink|beer|mugs|glasses|tumbler|cup|juice|mate|chopsticks|knife|spoon|jar|ginger|pod|root|vegetable|pancake|pot of food)\b'),
    ('sky', r'\b(moon|sun|star|cloud|rainbow|umbrella|snowflake|snowman|comet|fire|droplet|wave|cyclone|foggy|tornado|lightning|thermometer|wind|milky|voltage|planet|meteor|fog|snow|rain|bubbles)\b'),
    ('people', r'\b(man|woman|boy|girl|baby|adult|child|person|people|family|couple|princess|prince|king|queen|superhero|supervillain|mage|fairy|vampire|merperson|elf|genie|zombie|troll|police|guardsman|worker|bride|dancer|dancers|detective|ninja|angel|christmas|father|mother|surfer|swimmer|runner|rower|bicyclist|lifter|golfer|silhouette|silhouettes|bust|pedestrian|cartwheel|wrestlers|juggling|lotus position|climbing|haircut|massage|snowboarder|skier|fencer|bather|bath)\b'),
    ('body', r'\b(hand|hands|finger|fist|thumbs?|arm|leg|foot|ear|nose|eye|eyes|mouth|tongue|lips|tooth|bone|brain|lung|lungs|anatomical|biceps|footprints|palm|fingers|nail|selfie|horns|fingerprint)\b'),
    ('wear', r'\b(hat|cap|crown|dress|shirt|t-shirt|jeans|kimono|bikini|clothes|purse|handbag|pouch|shoe|shoes|boot|boots|sandal|glasses|eyeglasses|goggles|scarf|gloves|coat|socks|shorts|sari|lipstick|ring|gem|ribbon|necktie|backpack|helmet|swimsuit|briefs|bag|fan$|satchel|beads|thong|sneaker|vest|hiking|luggage|amulet)\b'),
    ('places', r'\b(house|building|castle|church|mosque|temple|synagogue|kaaba|hotel|hospital|bank|school|store|factory|tower|statue|stadium|bridge|mountain|volcano|camping|beach|desert|island|park|fuji|japan|city|cityscape|sunrise|sunset|globe|map|silhouette of japan|moyai|shrine|fountain|tent|ferris|roller|carousel|circus|post office|convenience|buildings|construction|office|night with stars|hut|onsen|springs)\b'),
    ('travel', r'\b(rocket|helicopter|train|railway|metro|tram|bus|trolleybus|ambulance|engine|car|taxi|automobile|truck|lorry|tractor|bicycle|scooter|skateboard|ship|boat|ferry|sailboat|speedboat|canoe|airplane|seat|anchor|wheel|motorcycle|monorail|station|stop|traffic|fuel|horizontal|parachute|saucer|satellite|cableway|tramway|motor|rickshaw|sled|wheelchair|compass|passport|customs|baggage|road|motorway|track|skate|buoy|pole)\b'),
    ('play', r'\b(game|joystick|dart|bowling|soccer|basketball|football|baseball|softball|tennis|volleyball|rugby|disc|cricket|hockey|lacrosse|ping|badminton|boxing|martial|goal|golf|fishing|diving|running|ski|medal|trophy|ticket|art|palette|performing|musical|guitar|violin|trumpet|saxophone|accordion|keyboard|drum|banjo|maracas|flute|harp|trombone|microphone|headphone|radio|score|clapper|camera|film|projector|movie|balloon|party|confetti|firecracker|fireworks|sparkler|present|doll|dolls|kite|yo-yo|teddy|puzzle|jigsaw|joker|mahjong|playing|die|dice|spade|club|diamond suit|pinata|piñata|slot|billiards|crystal ball|wand|mirror ball|nesting|chess|thread|yarn|knots|frame|tanabata|dolls|streamer|chime|lantern|moon viewing|pine decoration|jack)\b'),
    ('paper', r'\b(book|books|notebook|ledger|page|scroll|newspaper|bookmark|label|envelope|e-mail|mailbox|postbox|postal|package|tray|ballot|pencil|pen|nib|paintbrush|crayon|memo|briefcase|folder|index|card|chart|clipboard|pushpin|paperclip|paperclips|ruler|triangular|scissors|cabinet|wastebasket|receipt|banknote|money|credit|yen|newspaper|dividers|document|notepad|abacus|coin)\b'),
    ('home', r'\b(bed|couch|chair|door|window|mirror|toilet|shower|bathtub|plunger|soap|toothbrush|sponge|razor|lotion|broom|basket|roll|bucket|candle|lamp|bulb|torch|key|lock|television|telephone|mobile|pager|fax|battery|plug|extinguisher|trolley|urn|coffin|headstone|placard|squeeze|bubbles|jar|vase|amphora|teapot|elevator|fan)\b'),
    ('tools', r'\b(hammer|axe|pick|saw|wrench|screwdriver|nut|gear|clamp|scale|balance|link|chains|hook|toolbox|magnet|ladder|alembic|tube|petri|dna|microscope|telescope|antenna|syringe|pill|bandage|stethoscope|crutch|x-ray|shovel|sword|swords|dagger|bow|shield|boomerang|trap|computer|laptop|printer|mouse|trackball|minidisc|floppy|disc|optical|videocassette|barrel|knot|wand|hut|probing|white cane|brick|rock|nazar|hamsa|crystal|geiger|radio|bell|loudspeaker|megaphone|horn|oil)\b'),
]
RANGES = [(0x1f600, 0x1f644, 'faces'), (0x1f910, 0x1f92f, 'faces'), (0x1f970, 0x1f97a, 'faces'), (0x1fae0, 0x1faea, 'faces'), (0x1f440, 0x1f450, 'body'), (0x1faf0, 0x1faf8, 'body'), (0x1f645, 0x1f64f, 'people'), (0x1f680, 0x1f6ff, 'travel'), (0x1f400, 0x1f43f, 'animals')]
OVER = {'🧿': 'tools', '🎃': 'play', '💀': 'faces', '🌍': 'sky', '🌎': 'sky', '🌏': 'sky', '🗿': 'places', '🦴': 'body', '🔥': 'sky', '💧': 'sky', '🌊': 'sky', '🎋': 'plants', '🎍': 'plants', '🎄': 'plants', '🪐': 'sky', '🕳️': 'signs', '🕯️': 'home', '🏮': 'home', '🪔': 'home', '🔦': 'home', '🗡️': 'tools', '🫖': 'food', '🏺': 'home', '⚱️': 'home', '👑': 'wear', '💍': 'wear', '🪞': 'home', '🪶': 'animals', '🪺': 'animals', '🪹': 'animals', '🛏️': 'home', '🛋️': 'home', '🚪': 'home', '🛗': 'home', '🚿': 'home', '🛁': 'home', '🚽': 'home', '🛒': 'home', '🪑': 'home', '🔮': 'play', '🧨': 'play', '🎆': 'play', '🎇': 'play', '🎈': 'play', '💣': 'tools', '🛡️': 'tools', '🎐': 'play', '🕷️': 'animals', '🕸️': 'animals', '🐾': 'animals'}
# Where the names mislead, a person has had a look.
MOVES = {
    'people': '🤱🤲🤷🤽🤾💏🤏'.replace('🤏', '').replace('🤲', '') + '🧘🏇👬👭🕵️🚣🚴🚵🚶',
    'body': '🤲👊👋👌👍👎👏👐🤘🤙🤚🤛🤜🤝🤞🤟🙌🙏🫦🩸',
    'sky': '🌑🌒🌓🌔🌕🌖🌗🌘⚡🌚🌛🌜🌝🌞🌬️', 'food': '🌭🍤🍥🦐🍵🥘🥦🥬🫗🌰🍚🍛🍼🔪'.replace('🔪', ''), 'animals': '🦁🦄🦊🦒🦓🙈🙉🙊', 'places': '🗻🗾⛳🛕🛖',
    'play': '🎠🎣🏏🀄🧸🎴🎑🏒🌂'.replace('🌂', '') + '🎌🎚️🎛️🎟️🎯🥌🏹⛸️⛷️🏂🪄🛝', 'wear': '🪮🕶️💈🧷🌂☂️⛱️'.replace('⛱️', ''), 'home': '🧯🧴🗃️🪤🪯🪡🚬🔪🛌🛎️🗑️🧹', 'tools': '📡⌨️🛠️🛢️⚖️⚗️🗜️🖱️🔍🔎🔗🔫🔱🦠🩹🧷🧨'.replace('🧷', '').replace('🧨', ''),
    'paper': '🖋️💵💶💷💹💴📧📩📲🗒️💰🛍️', 'signs': '☪️✡️✴️🔯🔉☸️♠️♣️♦️☑️🚥🚦🛐🛂🛃🛄🛅🚻🚾🚸🚼🛜🕴️'.replace('🕴️', '') + '🌐', 'hearts': '💯💤💥💌', 'travel': '🧳⛽🗺️🛝'.replace('🛝', ''), 'plants': '🥀💐',
}
for k, es in MOVES.items():
    for e in singles:
        if e in es and (len(e) > 1 or e in es): OVER[e] = k
NICE = {'🧑': 'person', '🗻': 'Mount Fuji', '🗿': 'moai', '🐦': 'bird', '☃️': 'snowman with snow', '⛩️': 'shrine gate', '🌃': 'night with stars', '♨️': 'hot springs', '🍆': 'aubergine', '🪽': 'wing', '📀': 'golden disc'}

def name(e):
    if e in NICE: return NICE[e]
    n = ' '.join(ud.name(c, '').lower() for c in e if c != '️')
    return re.sub(r'^(black|white|heavy|emoji component) (?=\w)', lambda m: m.group(0) if m.group(1) != 'heavy' else '', n)

shelf = {k: [] for k, _, _ in SHELVES}
for e in singles:
    n, cp = name(e), ord(e[0])
    k = OVER.get(e)
    if not k:
        k = next((r for a, b, r in RANGES if a <= cp <= b and not (r == 'travel' and re.search(WORDS[-2][1] + '|sign|symbol|prohibited', n))), None)
    if not k: k = next((s for s, rx in WORDS if re.search(rx, n)), 'signs')
    if e not in OVER and re.search(r'\b(sign|symbol|button|square|circle|arrow|arrows|triangle|squared|input|keycap|mark)\b', n) and k not in ('hearts', 'faces', 'people'): k = 'signs'
    shelf[k].append((e, n))

SIGNS = [('Hieroglyphs', [('𓀀', 'a seated man'), ('𓁐', 'a seated woman'), ('𓁹', 'an eye'), ('𓂀', 'the eye of Horus'), ('𓂋', 'a mouth'), ('𓂝', 'a forearm'), ('𓂧', 'a hand'), ('𓂻', 'walking legs'), ('𓃀', 'a leg'), ('𓃒', 'a bull'), ('𓃗', 'a horse'), ('𓃠', 'a cat'), ('𓃡', 'a dog'), ('𓃥', 'a jackal'), ('𓃭', 'a lion lying down'), ('𓃰', 'an elephant'), ('𓃱', 'a giraffe'), ('𓄿', 'a vulture'), ('𓅃', 'a falcon'), ('𓅓', 'an owl'), ('𓅞', 'an ibis'), ('𓅱', 'a quail chick'), ('𓆈', 'a lizard'), ('𓆉', 'a turtle'), ('𓆊', 'a crocodile'), ('𓆏', 'a frog'), ('𓆑', 'a horned viper'), ('𓆓', 'a cobra'), ('𓆛', 'a fish'), ('𓆣', 'a scarab'), ('𓆤', 'a bee'), ('𓆭', 'a tree'), ('𓆸', 'a lotus'), ('𓇋', 'a reed'), ('𓇯', 'the sky'), ('𓇳', 'the sun'), ('𓇹', 'the moon'), ('𓇼', 'a star'), ('𓈉', 'hills'), ('𓈖', 'water'), ('𓉐', 'a house'), ('𓉴', 'a pyramid'), ('𓊝', 'a ship under sail'), ('𓊽', 'a pillar'), ('𓋴', 'folded cloth'), ('𓋹', 'life'), ('𓌳', 'a sickle'), ('𓍝', 'scales'), ('𓍯', 'a lasso'), ('𓎛', 'a twisted wick'), ('𓎡', 'a basket'), ('𓏏', 'a loaf'), ('𓏛', 'a scroll'), ('𓏞', 'a scribe’s kit')])]
def rng(title, a, b, fix):
    SIGNS.append((title, [(chr(c), fix(ud.name(chr(c)).lower())) for c in range(a, b + 1) if ud.name(chr(c), '')]))
rng('Runes', 0x16a0, 0x16df, lambda n: re.sub(r'runic letter ', '', n))
rng('Planets and stars', 0x263d, 0x2653, lambda n: n)
rng('Alchemy', 0x1f700, 0x1f73f, lambda n: n.replace('alchemical symbol for ', ''))
rng('Hexagrams', 0x4dc0, 0x4dff, lambda n: n.replace('hexagram for ', ''))
rng('Chess', 0x2654, 0x265f, lambda n: n.replace(' chess', ''))
rng('Cuneiform', 0x12000, 0x1202f, lambda n: n.replace('cuneiform sign ', ''))
rng('Linear B', 0x10000, 0x1002f, lambda n: re.sub(r'linear b syllable b\d+ ', '', n))
rng('Phoenician', 0x10900, 0x10915, lambda n: n.replace('phoenician letter ', ''))
rng('Braille', 0x2801, 0x2830, lambda n: n.replace('braille pattern ', ''))

esc = lambda s: s.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')
out = ['// Written by scripts/make-book.py. Edit that, not this.', '// One shelf per line group: "id|title|icon", then "emoji name" lines.', 'export const SHELVES = `' + esc('\n\n'.join('\n'.join([f'{k}|{t}|{i}'] + [f'{e} {n}' for e, n in shelf[k]]) for k, t, i in SHELVES)) + '`;', '',
       '/** Emoji that are really two or more, held together by an invisible joiner. */', "export const JOINED = '" + ' '.join(joined) + "';", '',
       '/** Writing that isn’t emoji at all. */', 'export const SIGNS = `' + esc('\n\n'.join('\n'.join([t] + [f'{e} {n}' for e, n in l]) for t, l in SIGNS)) + '`;', '']
open(os.path.join(ROOT, 'client/src/data/book.ts'), 'w').write('\n'.join(out))
for k, t, _ in SHELVES: print(t, len(shelf[k]), ''.join(e for e, _ in shelf[k]))
