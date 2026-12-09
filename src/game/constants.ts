// Game balance. Keep all tunable numbers here.
export const SAVE_KEY = 'creatureverse.save.v1';
export const SAVE_VERSION = 1;

export const DECAY_PER_HOUR = { hunger: 6, happiness: 4, energy: 3 };
export const FRIENDSHIP_NEGLECT_PER_HOUR = 0.5; // only while hunger or happiness < 20
export const MAX_OFFLINE_HOURS = 12;
export const DECAY_FLOOR = 15;

export const NAP_MS = 45_000;
export const NAP_ENERGY = 50;
export const PET_COOLDOWN_MS = 20_000;

export const MAX_LEVEL = 30;
/** XP needed to go from level L to L+1 (creature). */
export const xpToNext = (L: number) => 30 + 15 * L + 3 * L * L;
/** Keeper (account) XP needed from level L to L+1. */
export const keeperXpToNext = (L: number) => 100 * L;

export const ACTION_XP = { pet: 3, talk: 4, feed: 5, play: 12, toy: 10, train: 18, expedition: 20 };
export const FRIENDSHIP_GAIN = { pet: 1, feed: 2, favoriteFood: 4, play: 2, toy: 3, talk: 1, train: 1 };
export const ACTION_COST = { play: { energy: 10, hunger: 4 }, train: { energy: 15, hunger: 6 } };

export const EVOLVE_REQ = {
  2: { level: 8, friendship: 40, training: 5, explores: 3, items: (el: string) => ({ [`shard-${el}`]: 1 }) },
  3: { level: 18, friendship: 75, training: 15, explores: 12, items: () => ({ crest: 1, 'starlight-dew': 1 }) },
} as const;

export const EXPEDITION = {
  energyCost: 12, hungerCost: 5, spots: 3,
  // spot roll weights
  roll: { item: 45, coins: 20, creature: 22, egg: 8, rare: 4, legendary: 1 },
  coins: [15, 40] as [number, number],
  pity: { creature: 4, egg: 10, key: 5 },
  legendaryGate: 10, // expeditions in region (and both wild commons owned)
  befriend: { base: 0.6, favoriteFood: 0.15, sameElement: 0.1 },
};

export const EGG_NEED = { common: 5, uncommon: 5, rare: 10, epic: 15, legendary: 15 } as const;
export const EGG_PASSIVE_MS = 10 * 60_000; // +1 warmth per 10 minutes

export const MINIGAME = { coinsPerScore: 0.1, coinCap: 100, fullRewardPlays: 3, reducedFactor: 0.25, xp: [20, 60] as [number, number] };

export const FUSION = { minLevel: 5, minFriendship: 40, coins: 150, core: 'fusion-core', cooldownMs: 6 * 3600_000 };

export const MAX_CHAT = 40;
export const MAX_LOG = 50;
