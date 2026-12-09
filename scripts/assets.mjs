// CREATUREVERSE art manifest for Antigravity image generation.
// kind: char = one subject on white; row = several subjects in ONE horizontal row on white (sliced later);
// bg = full painted scene.  Ids map to public/assets/<id>.webp (rows: <id-prefix>/<name>.webp per slot).
export const STYLE =
  'Premium 2D fantasy illustration for a cozy creature-collection game: hand-painted storybook digital art, ' +
  'soft painterly texture, rounded organic shapes, clean soft dark outlines, vibrant pastel colours with warm ' +
  'magical lighting and gentle glow, soft cel shading. Adorable ORIGINAL fantasy creatures with big expressive ' +
  'shiny eyes, chubby proportions, tiny rosy cheeks. NOT 3D, NOT a render, NOT photorealistic, no clay, no plastic ' +
  'sheen. Absolutely NO text, letters, numbers, logos, signatures or watermarks.';
export const CHAR =
  'ONE single creature, centered, full body fully visible with generous margin, three-quarter front view, on a plain ' +
  'flat pure white (#FFFFFF) background, no ground, no shadow, no scenery, no sparkles floating away from the body, square 1:1.';
export const ROW = (n) =>
  `Exactly ${n} separate subjects arranged in ONE single horizontal row, evenly spaced, each fully visible with wide ` +
  `empty white gaps between them (they must not touch or overlap), all the same scale, on a plain flat pure white (#FFFFFF) ` +
  `background, no ground, no shadows, no scenery, no floating sparkles, wide 16:9 image.`;
export const BG =
  'Wide 16:9 painted landscape scene with layered depth (foreground framing at the edges, midground, soft distant ' +
  'background), keep the centre and lower-middle calm and open (a creature and UI will sit there), no creatures, no people.';

const c = (id, desc) => ({ id, kind: 'char', desc });
const r = (id, names, desc) => ({ id, kind: 'row', names, desc });
const b = (id, desc) => ({ id, kind: 'bg', desc });

export const ASSETS = [
  // --- starter evolution lines: 3 stages in one row for consistency ---
  r('evolution/ember', ['ember-1', 'ember-2', 'ember-3'], 'The evolution line of ONE original fire fox creature, small to large, left to right: (1) Emberkit, a tiny round chubby fox kit with cream-orange fur, a little flickering flame tip on its tail and ember freckles; (2) Blazefox, a bigger confident fox with a flowing flame-tipped tail and glowing amber markings; (3) Solarion, a majestic radiant fox with a sun-ray mane of soft fire, three flame tails and golden crest. Same colour palette (tangerine, cream, gold, warm red) and face across all three.'),
  r('evolution/tide', ['tide-1', 'tide-2', 'tide-3'], 'The evolution line of ONE original water axolotl-like creature, small to large, left to right: (1) Puddlefin, a tiny round aqua axolotl with frilly pink gill fronds and bubble cheeks; (2) Rippletail, a longer sleek axolotl-otter with wave-shaped fins and a curly tail; (3) Abyssyl, a graceful sea-serpent axolotl with luminous frills, pearl crest and glowing teal spots. Same palette (aqua, teal, coral pink, pearl) and face across all three.'),
  r('evolution/leaf', ['leaf-1', 'leaf-2', 'leaf-3'], 'The evolution line of ONE original forest fawn creature, small to large, left to right: (1) Mossling, a tiny fawn with a soft moss-covered back, two sprout leaves as antlers and leaf-shaped ears; (2) Fernhart, a young deer with fern antlers, flower patches and vine tail; (3) Elderbloom, a majestic forest stag with blossoming branch antlers full of pink flowers and glowing fireflies resting on it. Same palette (moss green, cream, blossom pink, bark brown) and face across all three.'),
  r('evolution/crystal', ['crystal-1', 'crystal-2', 'crystal-3'], 'The evolution line of ONE original crystal turtle creature, small to large, left to right: (1) Shardle, a tiny round turtle with a shell made of a few pastel lavender crystals; (2) Prismshell, a sturdier turtle with a prism crystal shell refracting rainbow light; (3) Geodrake, a big gentle dragon-turtle with a crystal-cluster shell like a geode, small crystal horns. Same palette (lavender, mint, ice blue, cream) and face across all three.'),
  r('evolution/cloud', ['cloud-1', 'cloud-2', 'cloud-3'], 'The evolution line of ONE original cloud bird creature, small to large, left to right: (1) Puffwing, a tiny round fluffy sky-blue bird whose body is like a little cloud, tiny wings; (2) Galeplume, a bigger bird with swirling wind-shaped tail feathers; (3) Stormcrest, a majestic sky bird with large cloud wings and a crest with a tiny lightning spark. Same palette (sky blue, white, soft yellow) and face across all three.'),
  r('evolution/moon', ['moon-1', 'moon-2', 'moon-3'], 'The evolution line of ONE original moon bunny creature, small to large, left to right: (1) Lunabun, a tiny round lilac bunny with long ears tipped with little stars and a crescent moon mark on its forehead; (2) Duskhop, a taller bunny with a starry night-sky cape-like fur pattern; (3) Eclipsara, an elegant celestial rabbit with flowing star-dusted ears, a glowing crescent halo and constellation patterns. Same palette (lilac, midnight indigo, silver, pale gold) and face across all three.'),
  // --- wild species, 4 per row ---
  r('creatures/wild-a', ['cinderhog', 'lavalump', 'bubblot', 'shellby'], 'Four different original creatures, left to right: (1) Cinderhog, a round hedgehog whose spines are glowing ember coals; (2) Lavalump, a cute blob of cooled lava rock with glowing orange cracks and a happy face; (3) Bubblot, a tiny jellyfish-like creature made of soap bubbles with dangling ribbon tentacles; (4) Shellby, a small hermit crab living in a coral-and-pearl spiral shell.'),
  r('creatures/wild-b', ['acornet', 'shroomp', 'gemmouse', 'quartzowl'], 'Four different original creatures, left to right: (1) Acornet, a squirrel with an acorn cap hat and a fluffy leaf-shaped tail; (2) Shroomp, a chubby frog with a red-spotted mushroom cap on its head; (3) Gemmouse, a tiny mouse with big ears that are translucent pink gemstones; (4) Quartzowl, a round owl with crystal feather tips and big gem eyes.'),
  r('creatures/wild-c', ['nimbusheep', 'zephyray', 'mothlume', 'starwhisker'], 'Four different original creatures, left to right: (1) Nimbusheep, a sheep whose wool is a soft cloud, small rainbow horns; (2) Zephyray, a small flying manta ray with sky-blue wings and wind swirls; (3) Mothlume, a fluffy moth with glowing pale moon-patterned wings; (4) Starwhisker, a dark indigo cat whose fur is speckled with tiny constellations.'),
  // --- legendaries ---
  c('creatures/aurorion', 'Aurorion, a legendary celestial dragon, long and elegant, body shimmering with aurora colours (teal, violet, pink), feathered cloud wings, a starry mane, gentle wise eyes.'),
  c('creatures/phoenyx', 'Phoenyx, a legendary phoenix of soft golden and crimson fire, huge graceful wings spread, long flame tail plumes, kind glowing eyes.'),
  c('creatures/leviathorn', 'Leviathorn, a legendary gentle sea leviathan, deep blue with pearl-white belly, coral horns, glowing aqua fins, coiled pose.'),
  // --- backgrounds / environments ---
  b('backgrounds/world', 'A magical floating island world at golden hour: a cozy grassy island with a round whimsical tree, tiny mushroom houses, glowing crystals, floating plants and lanterns, other small floating islands and waterfalls in the distance, pastel sky with soft clouds.'),
  b('habitats/forest', 'Whispering Forest: an enchanted forest glade with huge mossy trees, glowing mushrooms, fireflies, ferns, soft green light rays.'),
  b('habitats/crystal', 'Crystal Valley: a valley of giant pastel lavender and mint crystals growing from rocks, sparkling light, a calm stream.'),
  b('habitats/cloud', 'Cloud Kingdom: a kingdom built on fluffy clouds, soft pastel towers, rainbow bridges, hot-air balloons, bright blue sky.'),
  b('habitats/volcano', 'Volcanic Lands: warm friendly volcanic land, glowing orange lava rivers, dark basalt rocks, ember flowers, a smoking volcano in the distance under a sunset sky.'),
  b('habitats/ocean', 'Ocean Realm: an underwater coral reef kingdom in turquoise water, coral arches, sea plants, light rays from the surface, bubbles.'),
  b('habitats/moon', 'Moonlight Garden: a night garden under a giant crescent moon, glowing blue flowers, silver trees, floating lanterns, starry indigo sky.'),
  b('environments/lab', 'A whimsical creature laboratory in a wizard tower: bubbling potion flasks, glowing crystal machines, floating spell books, a round pedestal in the centre, warm and purple magical light.'),
  b('environments/nursery', 'A cozy creature nursery: soft nest beds of straw and blankets, warm lamps, glowing eggs resting on cushions, pastel wallpaper, plants.'),
  b('environments/bedroom', 'A cozy pet bedroom at night: a round soft pet bed, star nightlight, toys on a rug, a round window showing the moon, warm lamp glow.'),
  b('environments/map', 'A top-down illustrated fantasy world map seen from above like a storybook map: six distinct regions around a central floating island — an enchanted green forest top-left, pastel crystal valley top-right, fluffy cloud kingdom top-centre, volcanic lands with lava bottom-left, a turquoise ocean with coral bottom-right, a moonlit night garden bottom-centre, connected by winding paths. No labels, no text.'),
  // --- items (rows) ---
  r('creature-eggs/eggs', ['egg-flame', 'egg-tide', 'egg-leaf', 'egg-crystal', 'egg-cloud', 'egg-moon'], 'Six magical creature eggs, left to right: a warm orange egg with ember swirls; an aqua egg with wave patterns; a green egg with leaf vines; a lavender crystal-faceted egg; a white-and-sky-blue fluffy cloud egg; a midnight-indigo egg with silver stars and a crescent. Each egg softly glowing.'),
  r('food/foods', ['berry', 'fish', 'honeycake', 'starfruit', 'mushroom', 'crystalcandy'], 'Six fantasy pet foods, left to right: a cluster of glowing blue moonberries; a cute grilled fish skewer; a fluffy honey cake with drizzle; a golden star-shaped fruit; a toasted spotted mushroom; a wrapped sparkling crystal candy.'),
  r('toys/toys', ['ball', 'feather', 'yarn', 'kite'], 'Four fantasy pet toys, left to right: a bouncy striped ball with a star; a feather wand toy with a glowing feather; a ball of rainbow yarn; a small cloud-shaped kite.'),
  r('accessories/accessories', ['bow', 'crown', 'scarf', 'glasses', 'flower', 'wizardhat'], 'Six cute pet accessories, left to right: a pink ribbon bow; a tiny golden crown with gems; a cozy striped scarf; round star-shaped sunglasses; a flower crown; a small purple wizard hat with stars.'),
  r('rewards/rewards', ['chest', 'coins', 'trophy', 'gem', 'potion', 'scroll'], 'Six game reward icons, left to right: an open treasure chest with gold glow; a stack of gold coins with a star emblem; a golden trophy cup; a large faceted pink gem; a round potion bottle with glowing liquid; a rolled magic scroll with a ribbon.'),
  c('logo/emblem', 'A game logo emblem without any text: a glowing magical egg cracking open with a tiny cute creature peeking out, surrounded by a circular wreath of leaves, crystals and stars, a small floating island underneath, gold and teal and pink palette.'),
];
