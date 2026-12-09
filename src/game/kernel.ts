// Draft-mutating helpers used inside commit(). Never call these outside commit().
import type { SaveState, Creature, PetStats, CounterKey, Reward, Species, Element, Rarity, Mood, RegionId } from './types';
import { DECAY_PER_HOUR, FRIENDSHIP_NEGLECT_PER_HOUR, MAX_OFFLINE_HOURS, DECAY_FLOOR, xpToNext, keeperXpToNext, MAX_LEVEL, MAX_LOG, EGG_NEED, EGG_PASSIVE_MS, NAP_ENERGY } from './constants';
import { SPECIES_BY_ID, SPECIES } from './data/species';
import { ACHIEVEMENTS, MISSION_POOL, ITEM_BY_ID } from './data/world';
import { emit, toast, today } from './store';

export const uid = (p = 'c') => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

export function speciesOf(c: Creature): Species {
  return c.custom ?? SPECIES_BY_ID[c.speciesId] ?? SPECIES[0];
}

export function keeperLevel(xp: number) {
  let L = 1, rest = xp;
  while (rest >= keeperXpToNext(L)) { rest -= keeperXpToNext(L); L++; }
  return { level: L, into: rest, need: keeperXpToNext(L) };
}

export function log(s: SaveState, text: string) {
  s.log.unshift({ at: Date.now(), text });
  if (s.log.length > MAX_LOG) s.log.length = MAX_LOG;
}

/** Derive a display mood from stats when nothing more specific happened. */
export function moodFromStats(c: Creature): Mood {
  const { hunger, happiness, energy, friendship } = c.stats;
  if (c.asleepUntil && c.asleepUntil > Date.now()) return 'sleepy';
  if (hunger < 25) return 'hungry';
  if (energy < 20) return 'sleepy';
  if (happiness < 30) return 'sad';
  if (friendship > 80 && happiness > 70) return 'affectionate';
  if (happiness > 75) return 'happy';
  return 'neutral';
}

export function changeStats(c: Creature, d: Partial<PetStats>) {
  for (const k of Object.keys(d) as (keyof PetStats)[]) c.stats[k] = clamp(Math.round((c.stats[k] + (d[k] ?? 0)) * 10) / 10);
}

/** Creature XP; returns number of levels gained. Also gives keeper XP (half). */
export function grantXp(s: SaveState, c: Creature, xp: number): number {
  let gained = 0;
  c.xp += xp;
  while (c.level < MAX_LEVEL && c.xp >= xpToNext(c.level)) { c.xp -= xpToNext(c.level); c.level++; gained++; }
  if (c.level >= MAX_LEVEL) c.xp = Math.min(c.xp, xpToNext(c.level));
  if (gained) { emit({ type: 'levelup', uid: c.uid, level: c.level }); log(s, `${c.nickname} reached level ${c.level}!`); }
  grantKeeperXp(s, Math.ceil(xp / 2));
  return gained;
}
export function grantKeeperXp(s: SaveState, xp: number) {
  const before = keeperLevel(s.playerXp).level;
  s.playerXp += xp;
  const after = keeperLevel(s.playerXp).level;
  if (after > before) emit({ type: 'keeperLevel', level: after });
}

export function addCoins(s: SaveState, n: number) { s.coins += Math.round(n); }
export function spendCoins(s: SaveState, n: number): boolean { if (s.coins < n) return false; s.coins -= n; return true; }
export function addItem(s: SaveState, id: string, n = 1) {
  s.inventory[id] = (s.inventory[id] ?? 0) + n;
  const it = ITEM_BY_ID[id];
  if (it?.kind === 'accessory' && !s.unlocked.accessories.includes(id)) s.unlocked.accessories.push(id);
}
export function removeItem(s: SaveState, id: string, n = 1): boolean { if ((s.inventory[id] ?? 0) < n) return false; s.inventory[id] -= n; return true; }

export function grantReward(s: SaveState, r: Reward, title = 'Reward') {
  if (r.coins) addCoins(s, r.coins);
  if (r.gems) s.gems += r.gems;
  if (r.items) for (const [id, n] of Object.entries(r.items)) addItem(s, id, n);
  if (r.xp) { const c = activeOf(s); if (c) grantXp(s, c, r.xp); else grantKeeperXp(s, r.xp); }
  emit({ type: 'reward', title, ...r });
}

export function activeOf(s: SaveState): Creature | undefined { return s.creatures.find((c) => c.uid === s.activeUid); }

export function newCreature(speciesId: string, origin: Creature['origin'], nickname?: string, custom?: Creature['custom']): Creature {
  const sp = custom ?? SPECIES_BY_ID[speciesId];
  const now = Date.now();
  return {
    uid: uid(), origin, speciesId: custom ? `custom:${custom.id}` : speciesId, nickname: nickname || sp?.name || 'Friend',
    level: 1, xp: 0, stats: { happiness: 70, hunger: 70, energy: 80, friendship: 10 }, mood: 'happy',
    trainingCount: 0, exploreCount: 0, adoptedAt: now, lastCaredAt: now, equipped: [], memories: [], chat: [],
    evolutionHistory: [], notes: '', custom,
  };
}

export function addCreature(s: SaveState, c: Creature, makeActive = false) {
  s.creatures.push(c);
  if (makeActive || !s.activeUid) s.activeUid = c.uid;
  if (!c.custom) markOwned(s, c.speciesId);
}

export function markSeen(s: SaveState, speciesId: string, region?: RegionId) {
  const d = s.discoveries[speciesId];
  if (d) { d.seen++; return false; }
  s.discoveries[speciesId] = { speciesId, at: Date.now(), region, seen: 1, caught: false };
  track(s, 'discovered');
  log(s, `Discovered ${SPECIES_BY_ID[speciesId]?.name ?? 'a new species'}!`);
  return true;
}
export function markOwned(s: SaveState, speciesId: string) {
  markSeen(s, speciesId);
  s.discoveries[speciesId].caught = true;
}

export function addEgg(s: SaveState, element: Element, rarity: Rarity = 'common') {
  const pool = SPECIES.filter((x) => x.element === element && !x.legendary && (x.stage ?? 1) === 1);
  const sp = pool[Math.floor(Math.random() * pool.length)] ?? SPECIES[0];
  const egg = { id: uid('e'), element, rarity, speciesId: sp.id, warmth: 0, need: EGG_NEED[rarity], foundAt: Date.now() };
  s.eggs.push(egg);
  return egg;
}
export function warmEggs(s: SaveState, n = 1) { for (const e of s.eggs) e.warmth = Math.min(e.need, e.warmth + n); }

/** Count an event: drives counters, daily mission progress and achievements; warms eggs a little. */
export function track(s: SaveState, key: CounterKey, n = 1) {
  s.counters[key] = (s.counters[key] ?? 0) + n;
  ensureDaily(s);
  for (const id of s.daily.missions) {
    const m = MISSION_POOL.find((x) => x.id === id);
    if (m && m.stat === key) {
      const before = s.daily.progress[id] ?? 0;
      s.daily.progress[id] = Math.min(m.target, before + n);
      if (before < m.target && s.daily.progress[id] >= m.target) toast('Mission complete!', m.title, 'magic', 'Target');
    }
  }
  for (const a of ACHIEVEMENTS) {
    if (a.stat === key && !s.achievements[a.id] && s.counters[key] >= a.target && !pendingAch.has(a.id)) {
      pendingAch.add(a.id);
      toast('Achievement unlocked', a.title, 'magic', a.icon);
    }
  }
  if (['fed', 'petted', 'played', 'trained', 'explored', 'minigames'].includes(key)) warmEggs(s, key === 'explored' || key === 'minigames' ? 1 : 0.34);
}
const pendingAch = new Set<string>();

/** Daily missions rollover: 3 per day, seeded by date. */
export function ensureDaily(s: SaveState) {
  const d = today();
  if (s.daily.day === d) return;
  let seed = [...d].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7);
  const pool = [...MISSION_POOL];
  const picks: string[] = [];
  while (picks.length < 3 && pool.length) { seed = (seed * 9301 + 49297) % 233280; picks.push(pool.splice(seed % pool.length, 1)[0].id); }
  s.daily = { day: d, missions: picks, progress: {}, claimed: [] };
}

/** Real-time stat decay, nap wake-ups and passive egg warmth. Safe to call often. */
export function applyDecay(s: SaveState, now = Date.now()) {
  const dtMs = Math.max(0, now - s.lastTick);
  const hours = Math.min(MAX_OFFLINE_HOURS, dtMs / 3600_000);
  s.lastTick = now;
  if (hours <= 0) return;
  for (const c of s.creatures) {
    const asleep = c.asleepUntil && c.asleepUntil > now;
    const floor = (v: number, d: number) => (v <= DECAY_FLOOR ? v : Math.max(DECAY_FLOOR, v - d));
    // only the active pet + up to everyone decays (others at 1/3 speed: they live in the sanctuary)
    const f = c.uid === s.activeUid ? 1 : 1 / 3;
    c.stats.hunger = floor(c.stats.hunger, DECAY_PER_HOUR.hunger * hours * f);
    c.stats.happiness = floor(c.stats.happiness, DECAY_PER_HOUR.happiness * hours * f);
    if (!asleep) c.stats.energy = floor(c.stats.energy, DECAY_PER_HOUR.energy * hours * f);
    if (c.stats.hunger < 20 || c.stats.happiness < 20) c.stats.friendship = clamp(c.stats.friendship - FRIENDSHIP_NEGLECT_PER_HOUR * hours * f);
    if (c.asleepUntil && c.asleepUntil <= now) { changeStats(c, { energy: NAP_ENERGY }); c.asleepUntil = undefined; c.mood = 'happy'; }
    for (const k of ['hunger', 'happiness', 'energy', 'friendship'] as const) c.stats[k] = Math.round(c.stats[k] * 10) / 10;
  }
  if (s.eggs.length) warmEggs(s, dtMs / EGG_PASSIVE_MS);
}
