// Local creature designer: prompt → CreatureSpec via a keyword lexicon. Used whenever live AI is not connected.
import type { Look, Element, Rarity, BodyShape, EarStyle, TailStyle, WingStyle, HornStyle, EyeStyle, RegionId } from '../game/types';
import type { CreatureSpec, SpecResult } from './contract';
import { REGIONS } from '../game/data/world';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = <T,>(a: readonly T[], seed: number, o = 0): T => a[((seed + o) >>> 0) % a.length];
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ------------------------------------------------------------------ animals
interface AnimalPreset { title: string; look: Partial<Look>; element?: Element; syll: string[] }
const ANIMALS: [RegExp, AnimalPreset][] = [
  [/\b(fox|foxes|kitsune|vixen)\b/, { title: 'Fox', look: { body: 'round', ears: 'cat', tail: 'fluffy', eyes: 'sparkle' }, element: 'flame', syll: ['fen', 'kit', 'vix', 'tail'] }],
  [/\b(cat|kitten|kitty|cats)\b/, { title: 'Cat', look: { body: 'round', ears: 'cat', tail: 'fluffy', eyes: 'sparkle' }, syll: ['mew', 'purr', 'whisk', 'paw'] }],
  [/\b(dog|puppy|pup|doggo|corgi|shiba)\b/, { title: 'Pup', look: { body: 'round', ears: 'round', tail: 'fluffy', eyes: 'happy' }, syll: ['pup', 'woof', 'bark', 'paws'] }],
  [/\b(wolf|wolves)\b/, { title: 'Wolf', look: { body: 'tall', ears: 'cat', tail: 'fluffy', eyes: 'fierce' }, element: 'moon', syll: ['howl', 'fang', 'lupe', 'fur'] }],
  [/\b(bunny|bunnies|rabbit|hare)\b/, { title: 'Bunny', look: { body: 'round', ears: 'bunny', tail: 'fluffy', eyes: 'round' }, element: 'moon', syll: ['bun', 'hop', 'nib', 'lop'] }],
  [/\b(bear|teddy|cub)\b/, { title: 'Bear', look: { body: 'chunky', ears: 'round', tail: 'none', eyes: 'round' }, element: 'leaf', syll: ['bru', 'cub', 'honey', 'mo'] }],
  [/\b(panda)\b/, { title: 'Panda', look: { body: 'chunky', ears: 'round', tail: 'none', eyes: 'round', pattern: 'spots' }, element: 'leaf', syll: ['pan', 'bam', 'boo', 'mo'] }],
  [/\b(owl|owlet)\b/, { title: 'Owl', look: { body: 'round', ears: 'cat', wings: 'feather', tail: 'none', eyes: 'sparkle' }, element: 'moon', syll: ['hoot', 'owl', 'ru', 'plume'] }],
  [/\b(bird|birdie|chick|sparrow|parrot|songbird)\b/, { title: 'Bird', look: { body: 'round', ears: 'none', wings: 'feather', tail: 'fluffy', eyes: 'happy' }, element: 'cloud', syll: ['chirp', 'tweet', 'pip', 'wing'] }],
  [/\b(phoenix)\b/, { title: 'Phoenix', look: { body: 'tall', ears: 'none', wings: 'feather', tail: 'flame', eyes: 'fierce' }, element: 'flame', syll: ['phee', 'blaze', 'nyx', 'ash'] }],
  [/\b(dragon|drake|wyrm|wyvern|dragons)\b/, { title: 'Dragon', look: { body: 'long', ears: 'fin', wings: 'bat', horns: 'curl', tail: 'star', eyes: 'fierce' }, element: 'flame', syll: ['drak', 'wyrm', 'scal', 'zor'] }],
  [/\b(turtle|tortoise)\b/, { title: 'Turtle', look: { body: 'chunky', ears: 'none', tail: 'none', eyes: 'round' }, element: 'tide', syll: ['shel', 'tort', 'mos', 'pebb'] }],
  [/\b(frog|toad|tadpole)\b/, { title: 'Frog', look: { body: 'chunky', ears: 'none', tail: 'none', eyes: 'round' }, element: 'leaf', syll: ['rib', 'bit', 'hop', 'lily'] }],
  [/\b(axolotl|salamander|newt)\b/, { title: 'Axolotl', look: { body: 'round', ears: 'fin', tail: 'fin', eyes: 'happy' }, element: 'tide', syll: ['axo', 'lotl', 'gill', 'puddle'] }],
  [/\b(fish|goldfish|koi)\b/, { title: 'Fish', look: { body: 'round', ears: 'fin', tail: 'fin', eyes: 'round' }, element: 'tide', syll: ['fin', 'koi', 'gup', 'splash'] }],
  [/\b(whale|dolphin|orca)\b/, { title: 'Whale', look: { body: 'long', ears: 'fin', tail: 'fin', eyes: 'happy' }, element: 'tide', syll: ['wale', 'dol', 'tidal', 'blue'] }],
  [/\b(seal|otter|walrus)\b/, { title: 'Otter', look: { body: 'long', ears: 'round', tail: 'fin', eyes: 'happy' }, element: 'tide', syll: ['ott', 'slip', 'whisk', 'kelp'] }],
  [/\b(jellyfish|jelly)\b/, { title: 'Jelly', look: { body: 'tiny', ears: 'none', tail: 'fin', eyes: 'happy' }, element: 'tide', syll: ['jel', 'bloop', 'wob', 'glub'] }],
  [/\b(deer|fawn|stag|elk|reindeer)\b/, { title: 'Fawn', look: { body: 'tall', ears: 'cat', horns: 'antler', tail: 'leaf', eyes: 'round' }, element: 'leaf', syll: ['faun', 'dew', 'stag', 'fern'] }],
  [/\b(mouse|mice|hamster|gerbil)\b/, { title: 'Mouse', look: { body: 'tiny', ears: 'round', tail: 'none', eyes: 'sparkle' }, syll: ['squee', 'nib', 'mou', 'pip'] }],
  [/\b(squirrel|chipmunk)\b/, { title: 'Squirrel', look: { body: 'round', ears: 'cat', tail: 'fluffy', eyes: 'sparkle' }, element: 'leaf', syll: ['nut', 'acor', 'skit', 'chip'] }],
  [/\b(sheep|lamb|ram)\b/, { title: 'Lamb', look: { body: 'chunky', ears: 'round', horns: 'curl', tail: 'none', eyes: 'sleepy' }, element: 'cloud', syll: ['baa', 'fluff', 'wool', 'lam'] }],
  [/\b(moth)\b/, { title: 'Moth', look: { body: 'round', ears: 'none', horns: 'antler', wings: 'butterfly', tail: 'none', eyes: 'round' }, element: 'moon', syll: ['moth', 'lume', 'dust', 'flit'] }],
  [/\b(butterfly|fairy|pixie)\b/, { title: 'Sprite', look: { body: 'tiny', ears: 'none', wings: 'butterfly', tail: 'none', eyes: 'sparkle' }, element: 'leaf', syll: ['flit', 'pix', 'fae', 'lune'] }],
  [/\b(bee|bumblebee)\b/, { title: 'Bee', look: { body: 'round', ears: 'none', wings: 'butterfly', tail: 'none', eyes: 'happy', pattern: 'stripes' }, element: 'leaf', syll: ['buzz', 'bum', 'honey', 'bee'] }],
  [/\b(penguin)\b/, { title: 'Penguin', look: { body: 'round', ears: 'none', tail: 'none', eyes: 'round' }, element: 'tide', syll: ['pen', 'waddle', 'flip', 'gwin'] }],
  [/\b(unicorn|pegasus|pony|horse)\b/, { title: 'Unicorn', look: { body: 'tall', ears: 'cat', horns: 'nub', tail: 'fluffy', eyes: 'sparkle' }, element: 'crystal', syll: ['uni', 'peg', 'mane', 'glim'] }],
  [/\b(hedgehog|porcupine)\b/, { title: 'Hedgehog', look: { body: 'chunky', ears: 'round', tail: 'none', eyes: 'sleepy', pattern: 'spots' }, syll: ['hedg', 'spik', 'prick', 'bris'] }],
  [/\b(lion|tiger|leopard|lynx|cheetah)\b/, { title: 'Cub', look: { body: 'tall', ears: 'round', tail: 'fluffy', eyes: 'fierce', pattern: 'stripes' }, element: 'flame', syll: ['leo', 'roar', 'mane', 'tig'] }],
  [/\b(monkey|lemur)\b/, { title: 'Lemur', look: { body: 'round', ears: 'round', tail: 'star', eyes: 'sparkle', pattern: 'stripes' }, element: 'leaf', syll: ['lem', 'chee', 'mon', 'swing'] }],
  [/\b(raccoon|red panda)\b/, { title: 'Raccoon', look: { body: 'round', ears: 'cat', tail: 'fluffy', eyes: 'sparkle', pattern: 'stripes' }, syll: ['rac', 'coon', 'mask', 'bandit'] }],
  [/\b(koala|sloth)\b/, { title: 'Koala', look: { body: 'chunky', ears: 'round', tail: 'none', eyes: 'sleepy' }, element: 'leaf', syll: ['koa', 'snooz', 'eucy', 'lo'] }],
  [/\b(crab|lobster|shrimp)\b/, { title: 'Crab', look: { body: 'chunky', ears: 'none', horns: 'nub', tail: 'none', eyes: 'round' }, element: 'tide', syll: ['crab', 'pinch', 'shel', 'clack'] }],
  [/\b(octopus|squid)\b/, { title: 'Octopus', look: { body: 'round', ears: 'none', tail: 'fin', eyes: 'happy', pattern: 'spots' }, element: 'tide', syll: ['octo', 'ink', 'squi', 'tento'] }],
  [/\b(bat|bats)\b/, { title: 'Bat', look: { body: 'tiny', ears: 'cat', wings: 'bat', tail: 'none', eyes: 'sparkle' }, element: 'moon', syll: ['bat', 'flap', 'nox', 'echo'] }],
  [/\b(slime|blob|jelly bean|mochi)\b/, { title: 'Blob', look: { body: 'round', ears: 'none', tail: 'none', eyes: 'happy' }, syll: ['blob', 'mochi', 'goo', 'wob'] }],
  [/\b(snake|serpent|eel)\b/, { title: 'Serpent', look: { body: 'long', ears: 'none', tail: 'fin', eyes: 'sparkle' }, syll: ['ser', 'sli', 'coil', 'hiss'] }],
  [/\b(griffin|gryphon)\b/, { title: 'Griffin', look: { body: 'tall', ears: 'cat', wings: 'feather', tail: 'fluffy', eyes: 'fierce' }, element: 'cloud', syll: ['gryf', 'talon', 'aer', 'pluma'] }],
];

// ------------------------------------------------------------------ colours
const COLOURS: [RegExp, string, string][] = [ // [regex, main, light]
  [/\b(rainbow|prismatic|iridescent)\b/, '#b49cff', '#fff0fb'],
  [/\b(red|crimson|scarlet|ruby|cherry)\b/, '#ff6b6b', '#ffe4e1'],
  [/\b(orange|tangerine|amber|ginger|copper)\b/, '#ff9a4d', '#fff0dc'],
  [/\b(gold|golden|yellow|sunny|lemon|honey)\b/, '#ffd04a', '#fff8d6'],
  [/\b(mint|minty)\b/, '#8fe6c0', '#effff6'],
  [/\b(green|emerald|lime|jade|mossy)\b/, '#7ccf6b', '#effbe6'],
  [/\b(teal|turquoise|aqua|cyan)\b/, '#3fcfd6', '#e2fdff'],
  [/\b(sky ?blue|light blue|baby blue|icy|ice)\b/, '#9fd3ff', '#f0f8ff'],
  [/\b(navy|midnight|indigo|dark blue)\b/, '#4b4fa8', '#d9dcff'],
  [/\b(blue|azure|sapphire|cobalt)\b/, '#5aa7f5', '#e3f1ff'],
  [/\b(lavender|lilac|periwinkle)\b/, '#c3b2ff', '#f6f1ff'],
  [/\b(purple|violet|amethyst|plum)\b/, '#9b7bff', '#f0eaff'],
  [/\b(pink|rose|rosy|blush|bubblegum|magenta)\b/, '#ff9fc6', '#fff0f6'],
  [/\b(white|snowy|snow|pearl|ivory|cream)\b/, '#f6f4ff', '#ffffff'],
  [/\b(black|shadow|shadowy|ebony|dark)\b/, '#3f3b5a', '#8a86b0'],
  [/\b(silver|grey|gray|ashen|smoky)\b/, '#c4c9d8', '#f3f5fb'],
  [/\b(brown|chocolate|caramel|cocoa|tan|sandy)\b/, '#c99268', '#fff0e0'],
];
const ELEMENT_PALETTE: Record<Element, [string, string, string]> = {
  flame: ['#ffa25e', '#fff1dc', '#ff5d3b'],
  tide: ['#7fe0e3', '#e9fffb', '#ff9fc0'],
  leaf: ['#a7d98b', '#fff6e1', '#ffb3c7'],
  crystal: ['#b9a6ff', '#e8fff5', '#8ff0d8'],
  cloud: ['#a9d5ff', '#ffffff', '#ffe07a'],
  moon: ['#c9b6ff', '#fff7ff', '#ffe39a'],
};
const ELEMENT_ACCENT: Record<Element, string> = { flame: '#ff6a3d', tide: '#56d9e6', leaf: '#ff9fbf', crystal: '#8ff0e8', cloud: '#ffe07a', moon: '#ffe39a' };

const BODY_PART = /(fur|body|skin|scales|feathers|coat|wool|fluff|shell|hide|belly)/;
const ACCENT_PART = /(horns?|antlers?|tail|wings?|ears?|mane|spots|stripes|eyes|paws|crest|tips?)/;

// ------------------------------------------------------------------ elements
const ELEMENT_WORDS: Record<Element, RegExp> = {
  flame: /\b(fire|flame|flaming|fiery|ember|lava|magma|volcan\w*|sun|solar|blaze|burning|heat|warm|phoenix|spark)\b/g,
  tide: /\b(water|ocean|sea|tide|river|lake|wave|bubble|bubbles|rain|aqua|coral|pearl|splash|marine|lagoon)\b/g,
  leaf: /\b(leaf|leaves|forest|plant|flower|flowers|blossom|moss|mossy|vine|tree|garden|bloom|petal|petals|nature|herb|mushroom|sprout|woodland|jungle)\b/g,
  crystal: /\b(crystal|crystals|crystalline|gem|gems|gemstone|diamond|quartz|prism|jewel|jewels|amethyst|sapphire|ruby|emerald|glass|shimmer\w*)\b/g,
  cloud: /\b(cloud|clouds|cloudy|sky|wind|windy|storm|thunder|lightning|air|breeze|rainbow|fluffy|feather|feathered|weather)\b/g,
  moon: /\b(moon|lunar|night|star|stars|starry|dream|dreamy|cosmic|galaxy|celestial|midnight|shadow|twilight|dusk|magical|magic|mystic\w*|ghost|spirit)\b/g,
};
const ELEMENT_ROOT: Record<Element, string[]> = {
  flame: ['Ember', 'Cinder', 'Blaze', 'Sol'], tide: ['Ripple', 'Coral', 'Brook', 'Pearl'], leaf: ['Moss', 'Fern', 'Bloom', 'Thistle'],
  crystal: ['Prism', 'Gleam', 'Quartz', 'Glimmer'], cloud: ['Breeze', 'Nimbus', 'Zephyr', 'Puff'], moon: ['Luna', 'Dusk', 'Star', 'Noct'],
};
const NAME_START: Record<Element, string[]> = {
  flame: ['Pyr', 'Emb', 'Sol', 'Cind', 'Bla'], tide: ['Rip', 'Mar', 'Nai', 'Cor', 'Bub'], leaf: ['Fern', 'Mos', 'Bri', 'Sylv', 'Pet'],
  crystal: ['Gli', 'Pri', 'Quar', 'Lumi', 'Opa'], cloud: ['Zep', 'Nim', 'Aer', 'Pu', 'Cir'], moon: ['Lun', 'Nox', 'Sel', 'Ast', 'Dus'],
};
const NAME_MID = ['a', 'i', 'o', 'e', 'mi', 'ri', 'la', 'ny', 'lo', 'vi'];
const ABILITY_POOL: Record<Element, string[]> = {
  flame: ['Ember Pounce', 'Warm Glow', 'Spark Trail', 'Cozy Flame', 'Sunbeam Dash'],
  tide: ['Bubble Shield', 'Splash Dance', 'Healing Mist', 'Wave Ride', 'Pearl Light'],
  leaf: ['Sprout Burst', 'Petal Storm', 'Vine Swing', 'Forest Whisper', 'Bloom Heal'],
  crystal: ['Crystal Chime', 'Prism Beam', 'Gem Guard', 'Shimmer Veil', 'Resonance'],
  cloud: ['Gust Hop', 'Fluff Cushion', 'Rainbow Glide', 'Drizzle', 'Sky Dance'],
  moon: ['Moonbeam', 'Dream Veil', 'Star Hop', 'Lullaby', 'Night Glow'],
};
const FOOD_BY_ELEMENT: Record<Element, string> = { flame: 'honeycake', tide: 'fish', leaf: 'berry', crystal: 'crystalcandy', cloud: 'starfruit', moon: 'crystalcandy' };
const HABITAT_BY_ELEMENT: Record<Element, RegionId> = { flame: 'volcano', tide: 'ocean', leaf: 'forest', crystal: 'crystal', cloud: 'cloud', moon: 'moon' };

// ------------------------------------------------------------------ personality
const PERSONALITY: [RegExp, string, string, string][] = [ // regex, display, behaviour sentence, activity
  [/\b(shy|timid|bashful|quiet)\b/, 'Shy and gentle', 'Shy at first, it peeks out from behind its wings before it decides you are a friend.', 'chat'],
  [/\b(brave|bold|fearless|heroic|courageous)\b/, 'Brave and loyal', 'Brave to the tip of its tail, it always walks in front to keep friends safe.', 'train'],
  [/\b(sleepy|lazy|drowsy|dozy)\b/, 'Sleepy and cuddly', 'It naps in sunny spots and snores in the cutest little whistles.', 'nap'],
  [/\b(curious|inquisitive|nosy|adventurous)\b/, 'Curious explorer', 'Curious about everything, it sniffs every flower and peeks under every leaf.', 'explore'],
  [/\b(playful|bouncy|energetic|hyper|silly|goofy)\b/, 'Playful and bouncy', 'It never stops bouncing and turns every walk into a game.', 'play'],
  [/\b(grumpy|sassy|stubborn|grouchy)\b/, 'Grumpy but sweet', 'It pretends to be grumpy, but it secretly loves cuddles.', 'nap'],
  [/\b(wise|smart|clever|thoughtful|calm)\b/, 'Wise and calm', 'Calm and clever, it seems to know the answer before you ask.', 'chat'],
  [/\b(cheeky|mischievous|naughty|prankster|sneaky)\b/, 'Cheeky trickster', 'It loves harmless pranks and giggles whenever it hides your snacks.', 'play'],
  [/\b(kind|gentle|caring|sweet|friendly|loving|affectionate)\b/, 'Kind and caring', 'It looks after smaller creatures and shares its snacks with everyone.', 'chat'],
  [/\b(proud|noble|regal|royal|majestic)\b/, 'Noble and proud', 'It walks with its head held high, but it is gentle with those it trusts.', 'train'],
  [/\b(dreamy|whimsical)\b/, 'Dreamy and whimsical', 'It daydreams about faraway skies and hums little songs.', 'nap'],
  [/\b(cheerful|happy|joyful|bubbly|sunny)\b/, 'Cheerful and bubbly', 'Its happy chirps can cheer up a whole forest.', 'play'],
];
const DEFAULT_PERSONALITY: [string, string, string] = ['Friendly and curious', 'It loves meeting new friends and learning their names.', 'explore'];

export interface Detected { animal?: string; colours: string[]; glowing: boolean; magical: boolean; size?: BodyShape; personality: string; element: Element; rarity: Rarity; wings: WingStyle; horns: HornStyle }

function detectFeature<T extends string>(p: string, table: [RegExp, T][], fallback: T): T {
  for (const [rx, v] of table) if (rx.test(p)) return v;
  return fallback;
}

/** Design a creature from free text. Deterministic for the same prompt. */
export function designCreature(prompt: string): CreatureSpec {
  const raw = prompt.trim().slice(0, 600);
  const p = ` ${raw.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ')} `;
  const seed = hash(p);

  // animal
  let animal: AnimalPreset | undefined;
  let animalIdx = Infinity;
  for (const [rx, preset] of ANIMALS) { const m = p.match(rx); if (m && m.index! < animalIdx) { animal = preset; animalIdx = m.index!; } }
  if (!animal) animal = { title: pick(['Sprite', 'Critter', 'Puff', 'Wisp'], seed), look: { body: 'round', ears: pick<EarStyle>(['cat', 'bunny', 'round'], seed), tail: pick<TailStyle>(['fluffy', 'star', 'leaf'], seed), eyes: 'sparkle' }, syll: ['wisp', 'puff', 'bit', 'loo'] };

  // element (explicit words weigh 2, animal default 1)
  const score: Record<Element, number> = { flame: 0, tide: 0, leaf: 0, crystal: 0, cloud: 0, moon: 0 };
  (Object.keys(ELEMENT_WORDS) as Element[]).forEach((e) => { score[e] += (p.match(ELEMENT_WORDS[e])?.length ?? 0) * 2; });
  if (/\bmagical|magic\b/.test(p)) score.moon -= 1; // "magical" alone is a weak moon hint
  if (animal.element) score[animal.element] += 1;
  let element: Element = (Object.keys(score) as Element[]).sort((a, b) => score[b] - score[a])[0];
  if (score[element] <= 0) element = animal.element ?? pick<Element>(['leaf', 'cloud', 'moon', 'crystal', 'tide', 'flame'], seed);

  // parts
  const wings = detectFeature<WingStyle>(p, [
    [/\b(butterfly|fairy|pixie|moth)[- ]?wing/, 'butterfly'], [/\b(bat|dragon|demon|leathery)[- ]?wing/, 'bat'],
    [/\b(crystal|gem|glass|diamond|ice)[- ]?wing/, 'crystal'], [/\b(feather\w*|bird|angel|fluffy)[- ]?wing/, 'feather'], [/\bwing(s|ed)?\b/, (animal.look.wings && animal.look.wings !== 'none') ? animal.look.wings : 'feather'],
    [/\b(fly|flying|flies)\b/, 'feather'],
  ], (animal.look.wings ?? 'none'));
  const horns = detectFeature<HornStyle>(p, [
    [/\b(crystal|gem|diamond|quartz|ice|glass)[- ]?(horn|horns|antlers?)\b/, 'crystal'], [/\bantlers?\b/, 'antler'], [/\b(curly|curled|ram|spiral)[- ]?horns?\b/, 'curl'],
    [/\b(tiny|little|small|baby|nub|stubby)[- ]?horns?\b/, 'nub'], [/\bunicorn\b|\bhorn\b/, 'nub'], [/\bhorns\b/, 'curl'],
  ], animal.look.horns ?? 'none');
  const tail = detectFeature<TailStyle>(p, [
    [/\b(fire|flame|flaming|ember|fiery)[- ]?tail/, 'flame'], [/\b(fish|fin|mermaid|finned)[- ]?tail/, 'fin'], [/\b(leaf|leafy|flower|vine)[- ]?tail/, 'leaf'],
    [/\b(star|starry|comet)[- ]?tail/, 'star'], [/\b(fluffy|bushy|puffy|fuzzy)[- ]?tail/, 'fluffy'], [/\bno tail\b/, 'none'],
  ], animal.look.tail ?? 'none');
  const ears = detectFeature<EarStyle>(p, [
    [/\b(bunny|rabbit|long|floppy)[- ]?ears?/, 'bunny'], [/\b(cat|pointy|fox)[- ]?ears?/, 'cat'], [/\b(fin|fishy)[- ]?ears?/, 'fin'], [/\b(round|mouse|teddy)[- ]?ears?/, 'round'],
  ], animal.look.ears ?? 'round');
  const size = detectFeature<BodyShape | ''>(p, [
    [/\b(tiny|teeny|small|little|mini|pocket|baby|itty|wee|smol)\b/, 'tiny'], [/\b(huge|giant|big|chunky|chubby|fat|massive|round and big|plump)\b/, 'chunky'],
    [/\b(tall|slender|lanky|elegant|graceful)\b/, 'tall'], [/\b(long|serpentine|noodle|slinky)\b/, 'long'], [/\b(round|ball|roly)\b/, 'round'],
  ], '');
  const body: BodyShape = size || (animal.look.body ?? 'round');
  const glowing = /\b(glow\w*|luminous|shiny|shining|sparkl\w*|radiant|bright|twinkl\w*|neon)\b/.test(p);
  const magical = /\b(magic\w*|enchanted|mystic\w*|celestial|cosmic|legendary|mythical)\b/.test(p);

  // personality + eyes
  let pers = DEFAULT_PERSONALITY;
  let persIdx = Infinity;
  for (const [rx, d, s, a] of PERSONALITY) { const m = p.match(rx); if (m && m.index! < persIdx) { pers = [d, s, a]; persIdx = m.index!; } }
  const eyes = detectFeature<EyeStyle>(p, [
    [/\b(sleepy|lazy|drowsy|dozy)\b/, 'sleepy'], [/\b(fierce|brave|bold|fearless|angry|grumpy)\b/, 'fierce'], [/\b(happy|cheerful|joyful|smiling|bubbly)\b/, 'happy'],
    [/\b(sparkl\w*|magic\w*|starry|glow\w*|shiny)\b/, 'sparkle'], [/\b(shy|timid|cute|curious)\b/, 'round'],
  ], (animal.look.eyes ?? 'round'));
  const pattern: NonNullable<Look['pattern']> = /\b(spots|spotted|dotted|dots|freckle\w*)\b/.test(p) ? 'spots' : /\b(stripes|striped|stripy|tiger)\b/.test(p) ? 'stripes'
    : /\b(stars|starry|constellation\w*|galaxy|cosmic)\b/.test(p) || (glowing && magical) ? 'stars' : (animal.look.pattern ?? 'none');

  // colours: "<colour> <bodypart>" → primary, "<colour> <accentpart>" → accent, leftovers in order
  const colourHits: { hex: string; light: string; idx: number; role: 'primary' | 'accent' | 'free'; word: string }[] = [];
  for (const [rx, hex, light] of COLOURS) {
    const g = new RegExp(rx.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = g.exec(p))) {
      if (colourHits.some((c) => Math.abs(c.idx - m!.index) < 2)) continue;
      const after = p.slice(m.index + m[0].length, m.index + m[0].length + 22);
      const role = new RegExp(`^\\s*(\\w+\\s)?${BODY_PART.source}`).test(after) ? 'primary' : new RegExp(`^\\s*(\\w+\\s)?${ACCENT_PART.source}`).test(after) ? 'accent' : 'free';
      colourHits.push({ hex, light, idx: m.index, role, word: m[0] });
    }
  }
  colourHits.sort((a, b) => a.idx - b.idx);
  const base = ELEMENT_PALETTE[element];
  let primary = base[0], secondary = base[1], accent = horns === 'crystal' || wings === 'crystal' ? ELEMENT_ACCENT.crystal : base[2];
  const prim = colourHits.find((c) => c.role === 'primary') ?? colourHits.find((c) => c.role === 'free');
  if (prim) { primary = prim.hex; secondary = prim.light; }
  const acc = colourHits.find((c) => c.role === 'accent') ?? colourHits.find((c) => c.role === 'free' && c !== prim);
  if (acc) accent = acc.hex;
  else if (prim && glowing) accent = ELEMENT_ACCENT[element] === primary ? '#fff3a8' : ELEMENT_ACCENT[element];

  // rarity
  let rarity: Rarity = /\b(legendary|mythic\w*|ancient|godly|divine)\b/.test(p) ? 'legendary' : /\b(epic|majestic|royal|king|queen)\b/.test(p) ? 'epic'
    : /\b(rare|special|unique|one of a kind)\b/.test(p) ? 'rare' : /\buncommon\b/.test(p) ? 'uncommon' : /\bcommon|ordinary|simple\b/.test(p) ? 'common' : '' as Rarity;
  if (!rarity) {
    const fancy = (wings !== 'none' ? 1 : 0) + (horns !== 'none' ? 1 : 0) + (glowing ? 1 : 0) + (magical ? 1 : 0);
    rarity = fancy >= 3 ? 'rare' : fancy >= 1 ? 'uncommon' : 'common';
  }

  // name: "named X" wins, else syllables
  const named = raw.match(/\b(?:named|called)\s+([A-Za-z][A-Za-z'-]{1,15})/);
  const name = named ? cap(named[1]) : (() => {
    const start = pick(NAME_START[element], seed);
    const mid = pick(NAME_MID, seed >>> 4);
    const end = pick(animal.syll, seed >>> 8);
    let n = `${start}${mid}${end}`.replace(/(.)\1\1/g, '$1$1');
    if (n.length > 11) n = `${start}${end}`;
    return cap(n.toLowerCase());
  })();

  const root = pick(ELEMENT_ROOT[element], seed >>> 3);
  const species = wings !== 'none' ? `${root}wing ${animal.title}` : horns !== 'none' ? `${root}horn ${animal.title}` : `${root} ${animal.title}`;
  const region = HABITAT_BY_ELEMENT[element];
  const habitat = REGIONS.find((r) => r.id === region)!.name;

  // traits (human-readable, used by the Creator UI)
  const colourWord = prim?.word;
  const traits: string[] = [];
  if (body === 'tiny') traits.push('Tiny'); else if (body === 'chunky') traits.push('Chunky'); else if (size) traits.push(cap(size));
  if (wings !== 'none') traits.push(`${cap(wings)} wings`);
  if (horns !== 'none') traits.push(horns === 'antler' ? 'Antlers' : horns === 'curl' ? 'Curly horns' : horns === 'nub' ? 'Tiny horns' : `${cap(horns)} horns`);
  if (tail !== 'none' && /tail/.test(p)) traits.push(`${cap(tail)} tail`);
  if (glowing) traits.push(colourWord ? `Glowing ${colourWord} ${/fur/.test(p) ? 'fur' : 'body'}` : 'Soft glow');
  else if (colourWord) traits.push(`${cap(colourWord)} ${/fur/.test(p) ? 'fur' : /scales/.test(p) ? 'scales' : 'colouring'}`);
  if (magical) traits.push('Magical');
  if (pattern !== 'none') traits.push(cap(pattern));
  traits.push(pers[0].split(' ')[0]);

  // abilities: features first, then element pool
  const abilities: string[] = [];
  if (horns === 'crystal') abilities.push('Prism Horn');
  else if (horns === 'antler') abilities.push('Antler Bloom');
  else if (horns !== 'none') abilities.push('Horn Spark');
  if (wings === 'butterfly') abilities.push('Shimmer Flutter'); else if (wings !== 'none') abilities.push('Sky Glide');
  if (glowing) abilities.push('Glow Pulse');
  if (/\bshy\b/.test(p)) abilities.push('Hide & Peek');
  const pool = ABILITY_POOL[element];
  for (let i = 0; abilities.length < 3 && i < pool.length; i++) { const a = pool[(seed + i) % pool.length]; if (!abilities.includes(a)) abilities.push(a); }

  // description
  const parts: string[] = [];
  if (wings !== 'none') parts.push(`${wings === 'butterfly' ? 'shimmering butterfly' : wings === 'bat' ? 'leathery little' : wings === 'crystal' ? 'chiming crystal' : 'soft feathered'} wings`);
  if (horns !== 'none') parts.push(horns === 'antler' ? 'blooming antlers' : horns === 'crystal' ? 'crystal horns' : horns === 'curl' ? 'curly horns' : 'tiny horns');
  const sizeWord = body === 'tiny' ? 'tiny' : body === 'chunky' ? 'chunky' : body === 'tall' ? 'graceful' : body === 'long' ? 'long' : 'round';
  const s1 = `A ${sizeWord}${magical ? ' magical' : ''} ${animal.title.toLowerCase()}${parts.length ? ` with ${parts.join(' and ')}` : ''}.`;
  const s2 = glowing ? `Its ${colourWord ?? ''} ${/fur/.test(p) ? 'fur' : 'body'} glows softly in the dark, lighting the way for lost friends.`.replace(/\s+/g, ' ') : `It lives happily in ${habitat}.`;
  const description = `${s1} ${s2} ${pers[1]}`;

  // favourite food: explicit food words → item, else by element
  const food = /\b(cake|honey|sweet)\b/.test(p) ? 'honeycake' : /\b(fish|seafood)\b/.test(p) ? 'fish' : /\b(berr\w*|fruit)\b/.test(p) ? 'berry'
    : /\b(candy|sugar)\b/.test(p) ? 'crystalcandy' : /\bmushroom\b/.test(p) ? 'mushroom' : /\bstarfruit\b/.test(p) ? 'starfruit' : FOOD_BY_ELEMENT[element];

  return {
    name, species, personality: pers[0], habitat, element, rarity, description, abilities: abilities.slice(0, 4), traits: [...new Set(traits)].slice(0, 7),
    favoriteFood: food, favoriteActivity: pers[2],
    look: { body, eyes, wings, horns, tail, ears, primary, secondary, accent, pattern },
  };
}

export function localCreatureSpec(prompt: string): SpecResult {
  return { source: 'local', spec: designCreature(prompt), note: 'Live AI not connected — generated by the local creature designer' };
}

/** Map a free-text habitat (e.g. from live AI) to a game region. */
export function habitatToRegion(text: string, element?: Element): RegionId {
  const t = text.toLowerCase();
  const byName = REGIONS.find((r) => t.includes(r.name.toLowerCase()) || t.includes(r.id));
  if (byName) return byName.id;
  for (const e of Object.keys(ELEMENT_WORDS) as Element[]) if (new RegExp(ELEMENT_WORDS[e].source).test(t)) return HABITAT_BY_ELEMENT[e];
  return element ? HABITAT_BY_ELEMENT[element] : 'forest';
}

/** Map a free-text favourite food to an item id (falls back by element). */
export function foodToItem(text: string, element: Element): string {
  const t = text.toLowerCase();
  if (/honey|cake|sweet|bun|bread/.test(t)) return 'honeycake';
  if (/fish|shrimp|sea/.test(t)) return 'fish';
  if (/berr|fruit|apple|grape/.test(t)) return /star/.test(t) ? 'starfruit' : 'berry';
  if (/star/.test(t)) return 'starfruit';
  if (/mushroom|fungi|truffle/.test(t)) return 'mushroom';
  if (/candy|crystal|sugar|gem/.test(t)) return 'crystalcandy';
  return FOOD_BY_ELEMENT[element];
}
