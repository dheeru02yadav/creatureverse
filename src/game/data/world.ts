import type { Region, RegionId, Item, Mission, Achievement, Element, Reward } from '../types';

export const REGIONS: Region[] = [
  { id: 'forest', name: 'Whispering Forest', element: 'leaf', blurb: 'Mossy giants, glowing mushrooms and fireflies that hum secrets.',
    palette: ['#cfeccf', '#6fb36a', '#2f5d34'], art: '/assets/habitats/forest.webp', unlockLevel: 1, energyCost: 12,
    species: ['acornet', 'shroomp', 'mossling'], loot: ['berry', 'mushroom', 'shard-leaf', 'feather'] },
  { id: 'crystal', name: 'Crystal Valley', element: 'crystal', blurb: 'Pastel crystals sing when the wind passes through them.',
    palette: ['#efe6ff', '#b9a6ff', '#6a58c9'], art: '/assets/habitats/crystal.webp', unlockLevel: 1, energyCost: 12,
    species: ['gemmouse', 'quartzowl', 'shardle'], loot: ['crystalcandy', 'shard-crystal', 'ball', 'fusion-core'] },
  { id: 'ocean', name: 'Ocean Realm', element: 'tide', blurb: 'Coral arches and pearl gardens under sunlit turquoise water.',
    palette: ['#c7f3f6', '#3bbfd1', '#1b6f86'], art: '/assets/habitats/ocean.webp', unlockLevel: 1, energyCost: 12,
    species: ['bubblot', 'shellby', 'puddlefin', 'leviathorn'], loot: ['fish', 'shard-tide', 'yarn', 'starlight-dew'] },
  { id: 'cloud', name: 'Cloud Kingdom', element: 'cloud', blurb: 'Fluffy towers, rainbow bridges and kites that never land.',
    palette: ['#e6f3ff', '#9ccaff', '#4d86d6'], art: '/assets/habitats/cloud.webp', unlockLevel: 1, energyCost: 12,
    species: ['nimbusheep', 'zephyray', 'puffwing'], loot: ['starfruit', 'kite', 'shard-cloud', 'feather'] },
  { id: 'volcano', name: 'Volcanic Lands', element: 'flame', blurb: 'Warm rivers of glowing lava and ember flowers under a sunset sky.',
    palette: ['#ffe0c7', '#ff8a4c', '#6e2f2a'], art: '/assets/habitats/volcano.webp', unlockLevel: 1, energyCost: 12,
    species: ['cinderhog', 'lavalump', 'emberkit', 'phoenyx'], loot: ['honeycake', 'shard-flame', 'ball', 'crest'] },
  { id: 'moon', name: 'Moonlight Garden', element: 'moon', blurb: 'Silver trees and lantern-lit flowers beneath a giant crescent moon.',
    palette: ['#2b2660', '#6b5bd6', '#c9b6ff'], art: '/assets/habitats/moon.webp', unlockLevel: 1, energyCost: 12,
    species: ['mothlume', 'starwhisker', 'lunabun', 'aurorion'], loot: ['crystalcandy', 'shard-moon', 'starlight-dew', 'crest'] },
];
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<RegionId, Region>;

/** Unlock rules (see selectors.regionStatus). Forest is open from the start. */
export const REGION_UNLOCK: Record<RegionId, { label: string; expeditions?: number; seen?: number; level?: number; item?: string }> = {
  forest: { label: 'Open from the start' },
  crystal: { label: 'Go on 3 expeditions', expeditions: 3 },
  ocean: { label: 'See 5 species', seen: 5 },
  cloud: { label: 'Reach keeper level 4', level: 4 },
  volcano: { label: 'See 10 species + Ember Map', seen: 10, item: 'ember-map' },
  moon: { label: 'See 15 species + Moon Key', seen: 15, item: 'moon-key' },
};

const shard = (e: Element, name: string): Item => ({ id: `shard-${e}`, name: `${name} Shard`, kind: 'evolution', element: e, emoji: '◆', price: 250,
  description: `A glowing ${name.toLowerCase()} shard. Needed to evolve a ${name} creature to stage 2.` });

export const ITEMS: Item[] = [
  // food
  { id: 'berry', name: 'Moonberries', kind: 'food', emoji: '🫐', price: 15, art: '/assets/food/berry.webp', description: 'Juicy glowing berries. A light snack.', effect: { hunger: 18, happiness: 4 } },
  { id: 'fish', name: 'Grilled Fish', kind: 'food', emoji: '🐟', price: 25, art: '/assets/food/fish.webp', description: 'A hearty fish skewer.', effect: { hunger: 30, energy: 6 } },
  { id: 'honeycake', name: 'Honey Cake', kind: 'food', emoji: '🍰', price: 30, art: '/assets/food/honeycake.webp', description: 'Fluffy cake with golden honey.', effect: { hunger: 26, happiness: 10 } },
  { id: 'starfruit', name: 'Starfruit', kind: 'food', emoji: '⭐', price: 40, art: '/assets/food/starfruit.webp', description: 'Sweet and sparkly. Gives a burst of energy.', effect: { hunger: 20, energy: 16, happiness: 6 } },
  { id: 'mushroom', name: 'Toasty Mushroom', kind: 'food', emoji: '🍄', price: 18, art: '/assets/food/mushroom.webp', description: 'Warm, earthy and filling.', effect: { hunger: 24, energy: 4 } },
  { id: 'crystalcandy', name: 'Crystal Candy', kind: 'food', emoji: '🍬', price: 35, art: '/assets/food/crystalcandy.webp', description: 'A fizzy treat that makes creatures giggle.', effect: { hunger: 12, happiness: 16 } },
  // toys
  { id: 'ball', name: 'Star Ball', kind: 'toy', emoji: '⚽', price: 60, art: '/assets/toys/ball.webp', description: 'A bouncy ball. Great for fetch.', effect: { happiness: 14, energy: -6 } },
  { id: 'feather', name: 'Feather Wand', kind: 'toy', emoji: '🪶', price: 50, art: '/assets/toys/feather.webp', description: 'A glowing feather on a stick.', effect: { happiness: 12, energy: -4 } },
  { id: 'yarn', name: 'Rainbow Yarn', kind: 'toy', emoji: '🧶', price: 45, art: '/assets/toys/yarn.webp', description: 'Endless fun to unravel.', effect: { happiness: 10, energy: -3 } },
  { id: 'kite', name: 'Cloud Kite', kind: 'toy', emoji: '🪁', price: 80, art: '/assets/toys/kite.webp', description: 'Flies even without wind.', effect: { happiness: 18, energy: -8 } },
  // accessories (equip cosmetics)
  { id: 'bow', name: 'Ribbon Bow', kind: 'accessory', emoji: '🎀', price: 120, art: '/assets/accessories/bow.webp', description: 'A cute pink bow.' },
  { id: 'crown', name: 'Tiny Crown', kind: 'accessory', emoji: '👑', price: 400, art: '/assets/accessories/crown.webp', description: 'For true royalty.' },
  { id: 'scarf', name: 'Cozy Scarf', kind: 'accessory', emoji: '🧣', price: 150, art: '/assets/accessories/scarf.webp', description: 'Warm stripes for chilly nights.' },
  { id: 'glasses', name: 'Star Shades', kind: 'accessory', emoji: '🕶️', price: 180, art: '/assets/accessories/glasses.webp', description: 'Very cool. Very star.' },
  { id: 'flower', name: 'Flower Crown', kind: 'accessory', emoji: '🌸', price: 140, art: '/assets/accessories/flower.webp', description: 'Fresh from the forest.' },
  { id: 'wizardhat', name: 'Wizard Hat', kind: 'accessory', emoji: '🎩', price: 260, art: '/assets/accessories/wizardhat.webp', description: 'Makes any creature look wise.' },
  // evolution
  shard('flame', 'Flame'), shard('tide', 'Tide'), shard('leaf', 'Leaf'), shard('crystal', 'Crystal'), shard('cloud', 'Cloud'), shard('moon', 'Moon'),
  { id: 'crest', name: 'Evolution Crest', kind: 'evolution', emoji: '✦', price: 600, art: '/assets/rewards/trophy.webp', description: 'A radiant crest. Needed for a stage 3 evolution.' },
  { id: 'starlight-dew', name: 'Starlight Dew', kind: 'evolution', emoji: '💧', price: 300, art: '/assets/rewards/potion.webp', description: 'Dew collected under the full moon. Needed for a stage 3 evolution.' },
  // fusion + keys
  { id: 'fusion-core', name: 'Fusion Core', kind: 'fusion', emoji: '◎', price: 200, art: '/assets/rewards/gem.webp', description: 'Binds two creatures’ traits into a brand-new hybrid.' },
  { id: 'ember-map', name: 'Ember Map', kind: 'key', emoji: '🗺️', price: 500, art: '/assets/rewards/scroll.webp', description: 'Shows the safe path into the Volcanic Lands.' },
  { id: 'moon-key', name: 'Moon Key', kind: 'key', emoji: '🗝️', price: 700, art: '/assets/rewards/chest.webp', description: 'Opens the silver gate of the Moonlight Garden.' },
];
export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const MISSION_POOL: Mission[] = [
  { id: 'm-feed3', title: 'Feed your companion 3 times', stat: 'fed', target: 3, reward: { coins: 60, xp: 30 } },
  { id: 'm-pet5', title: 'Give 5 head pats', stat: 'petted', target: 5, reward: { coins: 60, xp: 30 } },
  { id: 'm-play2', title: 'Play together twice', stat: 'played', target: 2, reward: { coins: 80, xp: 30 } },
  { id: 'm-train2', title: 'Finish 2 training sessions', stat: 'trained', target: 2, reward: { coins: 100, xp: 30 } },
  { id: 'm-explore2', title: 'Go on 2 expeditions', stat: 'explored', target: 2, reward: { coins: 120, xp: 30 } },
  { id: 'm-chat3', title: 'Chat 3 times', stat: 'chatted', target: 3, reward: { coins: 60, xp: 30 } },
  { id: 'm-game2', title: 'Play 2 mini-games', stat: 'minigames', target: 2, reward: { coins: 100, xp: 30 } },
  { id: 'm-toy1', title: 'Give a toy', stat: 'toysGiven', target: 1, reward: { coins: 60, xp: 30 } },
  { id: 'm-discover1', title: 'Discover a new species', stat: 'discovered', target: 1, reward: { coins: 120, xp: 30 } },
];

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'a-first-friend', title: 'First Friend', description: 'Adopt your first companion.', stat: 'adopted', target: 1, reward: { coins: 100 }, icon: 'Heart' },
  { id: 'a-chef', title: 'Little Chef', description: 'Feed creatures 25 times.', stat: 'fed', target: 25, reward: { coins: 200, items: { honeycake: 3 } }, icon: 'Cookie' },
  { id: 'a-explorer', title: 'Explorer', description: 'Complete 10 expeditions.', stat: 'explored', target: 10, reward: { coins: 300, items: { 'fusion-core': 1 } }, icon: 'Compass' },
  { id: 'a-collector', title: 'Collector', description: 'Discover 12 species.', stat: 'discovered', target: 12, reward: { gems: 5, items: { crest: 1 } }, icon: 'BookOpen' },
  { id: 'a-master', title: 'Master Keeper', description: 'Discover all 33 species.', stat: 'discovered', target: 33, reward: { gems: 30, items: { crown: 1 } }, icon: 'Crown' },
  { id: 'a-trainer', title: 'Coach', description: 'Train 20 times.', stat: 'trained', target: 20, reward: { coins: 250, items: { 'starlight-dew': 1 } }, icon: 'Dumbbell' },
  { id: 'a-evolve', title: 'Metamorphosis', description: 'Evolve a creature.', stat: 'evolved', target: 1, reward: { gems: 5 }, icon: 'Sparkles' },
  { id: 'a-fusion', title: 'Mad Scientist', description: 'Fuse two creatures.', stat: 'fused', target: 1, reward: { coins: 200 }, icon: 'FlaskConical' },
  { id: 'a-creator', title: 'Dreamer', description: 'Create an original creature.', stat: 'created', target: 1, reward: { coins: 150, items: { 'fusion-core': 1 } }, icon: 'Wand2' },
  { id: 'a-hatch', title: 'Hatchling', description: 'Hatch 3 eggs.', stat: 'eggsHatched', target: 3, reward: { coins: 200 }, icon: 'Egg' },
  { id: 'a-gamer', title: 'Game Night', description: 'Play 15 mini-games.', stat: 'minigames', target: 15, reward: { coins: 250, items: { kite: 1 } }, icon: 'Gamepad2' },
  { id: 'a-chatter', title: 'Best Friends', description: 'Chat 30 times.', stat: 'chatted', target: 30, reward: { coins: 200, items: { bow: 1 } }, icon: 'MessageCircleHeart' },
  { id: 'a-streak', title: 'Faithful Keeper', description: 'Log in on 7 days.', stat: 'loginDays', target: 7, reward: { gems: 10 }, icon: 'CalendarHeart' },
];

/** 7-day login cycle (index = streak day 1..7). */
export const LOGIN_REWARDS: Reward[] = [
  { coins: 50 }, { coins: 75 }, { coins: 100 }, { items: { berry: 3, fish: 2, honeycake: 1 } }, { coins: 150 },
  { items: { 'fusion-core': 1 } }, { coins: 300, gems: 5 },
];

/** Home backdrops (unlockable environments). */
export const ENVIRONMENTS = [
  { id: 'world', name: 'Floating Isle', art: '/assets/backgrounds/world.webp', palette: ['#ffe6b8', '#9ed59a', '#3b7341'], unlock: { level: 1 } },
  { id: 'bedroom', name: 'Cozy Bedroom', art: '/assets/environments/bedroom.webp', palette: ['#3a3170', '#7d6fd0', '#f7d38a'], unlock: { level: 2 } },
  { id: 'nursery', name: 'Creature Nursery', art: '/assets/environments/nursery.webp', palette: ['#ffe9d6', '#f7c3a4', '#9b6b4e'], unlock: { level: 3 } },
  { id: 'forest', name: 'Whispering Forest', art: '/assets/habitats/forest.webp', palette: ['#cfeccf', '#6fb36a', '#2f5d34'], unlock: { level: 4 } },
  { id: 'crystal', name: 'Crystal Valley', art: '/assets/habitats/crystal.webp', palette: ['#efe6ff', '#b9a6ff', '#6a58c9'], unlock: { level: 5 } },
  { id: 'moon', name: 'Moonlight Garden', art: '/assets/habitats/moon.webp', palette: ['#2b2660', '#6b5bd6', '#c9b6ff'], unlock: { level: 7 } },
] as const;
