// CREATUREVERSE core data model. Everything persistent lives in SaveState (see store.tsx).

export type Element = 'flame' | 'tide' | 'leaf' | 'crystal' | 'cloud' | 'moon';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type BodyShape = 'round' | 'tall' | 'long' | 'tiny' | 'chunky';
export type EyeStyle = 'round' | 'sleepy' | 'sparkle' | 'fierce' | 'happy';
export type WingStyle = 'none' | 'feather' | 'butterfly' | 'bat' | 'crystal';
export type HornStyle = 'none' | 'nub' | 'antler' | 'crystal' | 'curl';
export type TailStyle = 'none' | 'fluffy' | 'flame' | 'fin' | 'leaf' | 'star';
export type EarStyle = 'cat' | 'bunny' | 'round' | 'fin' | 'none';
export type Mood = 'happy' | 'excited' | 'sleepy' | 'sad' | 'curious' | 'proud' | 'affectionate' | 'neutral' | 'hungry';
export type RegionId = 'forest' | 'crystal' | 'cloud' | 'volcano' | 'ocean' | 'moon';

/** Visual recipe used by the procedural SVG renderer (CreatureArt). */
export interface Look {
  body: BodyShape;
  eyes: EyeStyle;
  wings: WingStyle;
  horns: HornStyle;
  tail: TailStyle;
  ears: EarStyle;
  primary: string;   // hex
  secondary: string; // hex (belly, inner ears, patches)
  accent: string;    // hex (horns, tail tip, glow)
  pattern?: 'none' | 'spots' | 'stripes' | 'stars';
}

/** A species: catalogue entry (encyclopedia). Starter lines have 3 stages linked by evolvesTo. */
export interface Species {
  id: string;
  name: string;
  element: Element;
  rarity: Rarity;
  habitat: RegionId;
  description: string;
  personality: string;
  abilities: string[];
  favoriteFood: string;     // item id
  favoriteActivity: string; // 'play' | 'train' | 'explore' | 'nap' | 'chat' ...
  look: Look;
  art?: string;            // /assets/... webp (used only if present in manifest)
  line?: string;           // evolution line id
  stage?: 1 | 2 | 3;
  evolvesTo?: string;      // species id of next stage
  starter?: boolean;
  wild?: boolean;          // can be found while exploring
  legendary?: boolean;
  baseStats: { power: number; spirit: number; speed: number; charm: number };
}

export interface PetStats {
  happiness: number; // 0-100
  hunger: number;    // 0-100 (100 = full)
  energy: number;    // 0-100
  friendship: number;// 0-100
}

export interface MemoryNote {
  id: string;
  text: string;
  createdAt: number;
  source: 'chat' | 'event';
  approved: boolean; // only approved notes are used in chat
}

export interface ChatMessage { id: string; from: 'user' | 'pet'; text: string; at: number; live?: boolean }

export interface EvolutionRecord { from: string; to: string; at: number; level: number }

/** An owned creature (pet or collected). */
export interface Creature {
  uid: string;
  origin: 'starter' | 'wild' | 'egg' | 'created' | 'fusion' | 'legendary';
  speciesId: string;        // for custom/fused creatures this is 'custom:<uid>'
  nickname: string;
  level: number;
  xp: number;               // xp into current level
  stats: PetStats;
  mood: Mood;
  trainingCount: number;
  exploreCount: number;
  adoptedAt: number;
  lastCaredAt: number;
  equipped: string[];       // accessory item ids
  memories: MemoryNote[];
  chat: ChatMessage[];
  evolutionHistory: EvolutionRecord[];
  notes: string;
  asleepUntil?: number;     // napping: energy refills, actions blocked
  fuseCooldownUntil?: number;
  lastPetAt?: number;       // pet cooldown (20 s)
  /** Custom / fused creatures carry their own species definition */
  custom?: Species & { origin: 'creator' | 'fusion'; parents?: [string, string]; aiArt?: string; aiText?: boolean };
}

export type ItemKind = 'food' | 'toy' | 'accessory' | 'evolution' | 'fusion' | 'key';
export interface Item {
  id: string;
  name: string;
  kind: ItemKind;
  description: string;
  art?: string;
  emoji: string;      // last-resort glyph inside SVG fallback badges
  price?: number;     // coins in the shop
  effect?: Partial<PetStats> & { xp?: number };
  element?: Element;  // eggs: element they hatch into; foods: element that loves it
}

export interface Mission {
  id: string;
  title: string;
  stat: CounterKey;
  target: number;
  reward: Reward;
}
export interface Achievement {
  id: string;
  title: string;
  description: string;
  stat: CounterKey;
  target: number;
  reward: Reward;
  icon: string; // lucide icon name
}
export interface Reward { coins?: number; gems?: number; xp?: number; items?: Record<string, number> }

export type CounterKey =
  | 'fed' | 'petted' | 'played' | 'trained' | 'slept' | 'chatted' | 'explored' | 'discovered'
  | 'eggsHatched' | 'fused' | 'created' | 'evolved' | 'minigames' | 'toysGiven' | 'adopted' | 'loginDays';

export interface Discovery { speciesId: string; at: number; region?: RegionId; seen: number; caught: boolean; note?: string }

export interface Region {
  id: RegionId;
  name: string;
  element: Element;
  blurb: string;
  palette: [string, string, string]; // sky, mid, ground
  art: string;
  unlockLevel: number;   // player level needed
  energyCost: number;
  species: string[];     // wild species found here
  loot: string[];        // item ids that can drop
}

export interface Settings {
  sound: boolean;
  music: boolean;
  reducedMotion: boolean;
  notifications: boolean;
}

export interface Toast { id: string; title: string; body?: string; icon?: string; tone?: 'good' | 'info' | 'warn' | 'magic' }

export interface SaveState {
  version: number;
  playerName: string;
  createdAt: number;
  playerXp: number;           // account level progression
  coins: number;
  gems: number;
  activeUid: string | null;
  creatures: Creature[];
  inventory: Record<string, number>; // item id -> count
  eggs: Egg[];
  discoveries: Record<string, Discovery>;
  counters: Record<CounterKey, number>;
  daily: { day: string; missions: string[]; progress: Record<string, number>; claimed: string[] };
  login: { lastDay: string; streak: number; claimedToday: boolean };
  achievements: Record<string, number>; // id -> claimed timestamp
  regions: Record<RegionId, { unlocked: boolean; expeditions: number; sinceCreature: number }>;
  pity: { sinceEgg: number; sinceKey: number };
  expedition: Expedition | null;
  minigames: Record<GameId, { best: number; plays: number; date: string; rewardedToday: number }>;
  unlocked: { environments: string[]; accessories: string[] };
  environment: string;       // home backdrop id
  onboarded: boolean;
  log: { at: number; text: string }[]; // max 50
  settings: Settings;
  lastTick: number;
}

export type GameId = 'memory' | 'snack' | 'spark';

export interface Egg { id: string; element: Element; rarity: Rarity; speciesId: string; warmth: number; need: number; foundAt: number }

export type SpotResult =
  | { kind: 'item'; itemId: string; qty: number }
  | { kind: 'coins'; amount: number }
  | { kind: 'creature'; speciesId: string; befriended?: boolean; fled?: boolean }
  | { kind: 'egg'; eggId: string; element: Element }
  | { kind: 'nothing'; line: string };

export interface Expedition {
  id: string;
  region: RegionId;
  startedAt: number;
  spots: { id: number; x: number; y: number; opened: boolean; result?: SpotResult }[];
}

/** Returned by every care action so the UI can animate a reaction. */
export interface Reaction { ok: boolean; mood: Mood; line: string; deltas: Partial<PetStats>; xp: number; levelUp?: number }
