// Expeditions (spots, pity, encounters, befriending) + egg warming/hatching.
import { commit, toast } from '../store';
import type { RegionId, SaveState, SpotResult, Creature, Species, Element, Rarity } from '../types';
import { EXPEDITION, ACTION_XP } from '../constants';
import { REGION_BY_ID, ITEM_BY_ID } from '../data/world';
import { SPECIES_BY_ID, RARITY_INFO } from '../data/species';
import { activeOf, changeStats, grantXp, track, addItem, addCoins, addEgg, addCreature, newCreature, markSeen, removeItem, log, speciesOf, uid, keeperLevel, grantKeeperXp } from '../kernel';

export type Why = { ok: true } | { ok: false; why: string };

/** Can the active pet set off? (UI uses this to disable the button with a reason.) */
export function canExplore(s: SaveState, region: RegionId): Why {
  const c = activeOf(s);
  if (!c) return { ok: false, why: 'Adopt a companion first' };
  if (!s.regions[region]?.unlocked) return { ok: false, why: 'This region is still locked' };
  if (c.asleepUntil && c.asleepUntil > Date.now()) return { ok: false, why: `${c.nickname} is napping` };
  if (c.stats.energy < EXPEDITION.energyCost) return { ok: false, why: `${c.nickname} needs ${EXPEDITION.energyCost} energy (has ${Math.floor(c.stats.energy)})` };
  if (s.expedition && s.expedition.region !== region) return { ok: false, why: `Finish your ${REGION_BY_ID[s.expedition.region].name} trip first` };
  return { ok: true };
}

/** Spot layouts inside the play area (percent of the scene frame), shuffled per trip. */
const LAYOUTS: [number, number][][] = [
  [[22, 62], [70, 58], [48, 78]],
  [[26, 76], [74, 72], [50, 60]],
  [[18, 68], [50, 80], [80, 64]],
  [[30, 58], [72, 80], [24, 82]],
];

export function startExpedition(region: RegionId): Why {
  return commit((s) => {
    if (s.expedition?.region === region) return { ok: true } as Why; // resume
    const can = canExplore(s, region);
    if (!can.ok) return can;
    const c = activeOf(s)!;
    changeStats(c, { energy: -EXPEDITION.energyCost, hunger: -EXPEDITION.hungerCost });
    const lay = LAYOUTS[Math.floor(Math.random() * LAYOUTS.length)];
    s.expedition = {
      id: uid('x'), region, startedAt: Date.now(),
      spots: lay.slice(0, EXPEDITION.spots).map(([x, y], i) => ({ id: i, x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 4, opened: false })),
    };
    return { ok: true } as Why;
  });
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function weighted<T>(entries: [T, number][]): T {
  const tot = entries.reduce((a, [, w]) => a + w, 0);
  let r = Math.random() * tot;
  for (const [v, w] of entries) { r -= w; if (r <= 0) return v; }
  return entries[entries.length - 1][0];
}

/** Non-legendary wild species of a region (the ones that gate its legendary). */
export const regionWilds = (region: RegionId) => REGION_BY_ID[region].species.map((id) => SPECIES_BY_ID[id]).filter((sp): sp is Species => !!sp && !!sp.wild && !sp.legendary);
export const regionLegendary = (region: RegionId) => REGION_BY_ID[region].species.map((id) => SPECIES_BY_ID[id]).find((sp) => sp?.legendary);

export function legendaryReady(s: SaveState, region: RegionId) {
  const leg = regionLegendary(region);
  if (!leg) return false;
  const owned = (id: string) => !!s.discoveries[id]?.caught;
  return s.regions[region].expeditions >= EXPEDITION.legendaryGate && regionWilds(region).every((sp) => owned(sp.id)) && !owned(leg.id);
}

function rollCreature(region: RegionId): string {
  const pool = REGION_BY_ID[region].species.map((id) => SPECIES_BY_ID[id]).filter((sp) => sp && !sp.legendary);
  return weighted(pool.map((sp) => [sp.id, RARITY_INFO[sp.rarity].weight] as [string, number]));
}

/** "Rare" finds: rare species of the region, progression keys and evolution treasures (sensibly gated). */
function rollRare(s: SaveState, region: RegionId): SpotResult {
  const opts: [SpotResult, number][] = [];
  const has = (id: string) => (s.inventory[id] ?? 0) > 0;
  const rareSp = REGION_BY_ID[region].species.map((id) => SPECIES_BY_ID[id]).filter((sp) => sp && !sp.legendary && (sp.rarity === 'rare' || sp.rarity === 'uncommon'));
  for (const sp of rareSp) opts.push([{ kind: 'creature', speciesId: sp.id }, 3]);
  if (!s.regions.volcano.unlocked && !has('ember-map') && region !== 'volcano') opts.push([{ kind: 'item', itemId: 'ember-map', qty: 1 }, 4]);
  if (s.regions.volcano.unlocked && !s.regions.moon.unlocked && !has('moon-key') && region !== 'moon') opts.push([{ kind: 'item', itemId: 'moon-key', qty: 1 }, 4]);
  opts.push([{ kind: 'item', itemId: 'crest', qty: 1 }, 1.5]);
  opts.push([{ kind: 'item', itemId: 'starlight-dew', qty: 1 }, 2]);
  opts.push([{ kind: 'item', itemId: `shard-${REGION_BY_ID[region].element}`, qty: 1 }, 2.5]);
  opts.push([{ kind: 'item', itemId: 'fusion-core', qty: 1 }, 2]);
  return weighted(opts);
}

const NOTHING = [
  'Just a sleepy ladybug. It waves hello.', 'Only a warm breeze and the smell of rain.', 'A soft feather drifts away. Nothing else here.',
  'Something rustled… then giggled and vanished.', 'A cosy hollow, but empty today.',
];

/** Open one hidden spot: rolls the result, applies it, and returns it for the reveal animation. */
export function openSpot(spotId: number): { result: SpotResult; isNew?: boolean } | null {
  return commit((s) => {
    const ex = s.expedition; if (!ex) return null;
    const spot = ex.spots.find((x) => x.id === spotId); if (!spot || spot.opened) return null;
    const region = ex.region, R = REGION_BY_ID[region], reg = s.regions[region];
    const W = EXPEDITION.roll, P = EXPEDITION.pity;

    let kind: 'item' | 'coins' | 'creature' | 'egg' | 'rare' | 'legendary';
    if (reg.sinceCreature >= P.creature) kind = 'creature';
    else if (s.pity.sinceEgg >= P.egg) kind = 'egg';
    else if (s.pity.sinceKey >= P.key) kind = 'rare';
    else kind = weighted([['item', W.item], ['coins', W.coins], ['creature', W.creature], ['egg', W.egg], ['rare', W.rare], ['legendary', W.legendary]]);
    if (kind === 'legendary' && !legendaryReady(s, region)) kind = 'creature';

    let result: SpotResult;
    if (kind === 'legendary') result = { kind: 'creature', speciesId: regionLegendary(region)!.id };
    else if (kind === 'creature') result = { kind: 'creature', speciesId: rollCreature(region) };
    else if (kind === 'egg') {
      const rarity: Rarity = Math.random() < 0.18 ? 'rare' : Math.random() < 0.3 ? 'uncommon' : 'common';
      const egg = addEgg(s, R.element as Element, rarity);
      result = { kind: 'egg', eggId: egg.id, element: egg.element };
    } else if (kind === 'rare') result = rollRare(s, region);
    else if (kind === 'coins') result = { kind: 'coins', amount: Math.round(EXPEDITION.coins[0] + Math.random() * (EXPEDITION.coins[1] - EXPEDITION.coins[0])) };
    else {
      const id = pick(R.loot.filter((x) => x !== 'fusion-core' && ITEM_BY_ID[x]?.kind !== 'evolution') .concat(Math.random() < 0.25 ? R.loot : []));
      result = id ? { kind: 'item', itemId: id, qty: ITEM_BY_ID[id]?.kind === 'food' ? 1 + Math.floor(Math.random() * 2) : 1 } : { kind: 'nothing', line: pick(NOTHING) };
    }

    // apply
    let isNew: boolean | undefined;
    if (result.kind === 'item') { addItem(s, result.itemId, result.qty); if (ITEM_BY_ID[result.itemId]?.kind === 'key') toast(`Found the ${ITEM_BY_ID[result.itemId].name}!`, 'A new path can open on the map.', 'magic', 'KeyRound'); }
    else if (result.kind === 'coins') addCoins(s, result.amount);
    else if (result.kind === 'creature') isNew = markSeen(s, result.speciesId, region);

    // pity counters
    reg.sinceCreature = result.kind === 'creature' ? 0 : reg.sinceCreature + 1;
    s.pity.sinceEgg = result.kind === 'egg' ? 0 : s.pity.sinceEgg + 1;
    const keyish = kind === 'rare';
    s.pity.sinceKey = keyish ? 0 : s.pity.sinceKey + 1;

    spot.opened = true; spot.result = result;
    return { result, isNew };
  });
}

/** Chance (0..1) that a wild creature accepts your friendship with this food. */
export function befriendChance(s: SaveState, speciesId: string, foodId?: string) {
  const sp = SPECIES_BY_ID[speciesId]; if (!sp) return 0;
  const B = EXPEDITION.befriend;
  const pet = activeOf(s);
  let p = B.base;
  if (foodId && foodId === sp.favoriteFood) p += B.favoriteFood;
  const food = foodId ? ITEM_BY_ID[foodId] : undefined;
  if ((pet && speciesOf(pet).element === sp.element) || food?.element === sp.element) p += B.sameElement;
  if (foodId && foodId !== sp.favoriteFood) p += 0.05; // any treat helps a little
  if (sp.legendary) p -= 0.15;
  return Math.max(0.05, Math.min(0.95, p));
}

function pendingSpot(s: SaveState, speciesId: string) {
  return s.expedition?.spots.find((x) => x.result?.kind === 'creature' && x.result.speciesId === speciesId && !x.result.befriended && !x.result.fled);
}

/** Offer friendship (optionally with a food). Success adds the creature to your sanctuary; else it runs off (still seen). */
export function befriend(speciesId: string, foodId?: string): { ok: boolean; uid?: string; chance: number } {
  return commit((s) => {
    const spot = pendingSpot(s, speciesId);
    const chance = befriendChance(s, speciesId, foodId);
    if (!spot || spot.result?.kind !== 'creature') return { ok: false, chance };
    if (foodId && !removeItem(s, foodId)) foodId = undefined;
    const sp = SPECIES_BY_ID[speciesId];
    const ok = Math.random() < chance;
    if (ok) {
      const c: Creature = newCreature(speciesId, sp.legendary ? 'legendary' : 'wild');
      if (foodId === sp.favoriteFood) c.stats.friendship = 25;
      addCreature(s, c);
      spot.result.befriended = true;
      log(s, `${sp.name} joined your sanctuary!`);
      if (sp.legendary) toast('A legend befriended!', `${sp.name} trusts you.`, 'magic', 'Crown');
      return { ok: true, uid: c.uid, chance };
    }
    spot.result.fled = true;
    markSeen(s, speciesId, s.expedition!.region);
    return { ok: false, chance };
  });
}

/** Wave goodbye to a wild creature. */
export function letGo(speciesId: string) {
  commit((s) => { const spot = pendingSpot(s, speciesId); if (spot?.result?.kind === 'creature') spot.result.fled = true; });
}

export interface ExpeditionSummary { region: RegionId; results: SpotResult[]; xp: number; levelUp: number; petName: string; petUid?: string }

/** Finish the trip: XP for the active pet, counters, mission progress, clears the expedition. */
export function endExpedition(): ExpeditionSummary | null {
  return commit((s) => {
    const ex = s.expedition; if (!ex) return null;
    for (const sp of ex.spots) if (sp.result?.kind === 'creature' && !sp.result.befriended && !sp.result.fled) sp.result.fled = true;
    const c = activeOf(s);
    let levelUp = 0;
    if (c) { levelUp = grantXp(s, c, ACTION_XP.expedition); c.exploreCount++; changeStats(c, { happiness: 6, friendship: 1 }); }
    else grantKeeperXp(s, ACTION_XP.expedition);
    s.regions[ex.region].expeditions++;
    track(s, 'explored');
    log(s, `${c?.nickname ?? 'You'} explored ${REGION_BY_ID[ex.region].name}`);
    const summary: ExpeditionSummary = { region: ex.region, results: ex.spots.map((x) => x.result).filter((x): x is SpotResult => !!x), xp: ACTION_XP.expedition, levelUp, petName: c?.nickname ?? 'You', petUid: c?.uid };
    s.expedition = null;
    return summary;
  });
}

// ------------------------------------------------------------------ eggs / hatchery
export const WARM_TAP = 0.5;
export const WARM_COOLDOWN_MS = 900;
const lastWarm = new Map<string, number>();

/** Tap-warm an egg (+0.5 warmth, short per-egg cooldown). Returns false while cooling down or already ready. */
export function warmEgg(eggId: string): boolean {
  const now = Date.now();
  if ((lastWarm.get(eggId) ?? 0) + WARM_COOLDOWN_MS > now) return false;
  return commit((s) => {
    const e = s.eggs.find((x) => x.id === eggId);
    if (!e || e.warmth >= e.need) return false;
    e.warmth = Math.min(e.need, Math.round((e.warmth + WARM_TAP) * 100) / 100);
    lastWarm.set(eggId, now);
    return true;
  });
}

/** Hatch a ready egg into a new creature (origin 'egg'). Returns the new creature uid. */
export function hatchEgg(eggId: string): { uid: string; speciesId: string } | null {
  return commit((s) => {
    const i = s.eggs.findIndex((x) => x.id === eggId);
    const e = s.eggs[i];
    if (!e || e.warmth < e.need) return null;
    s.eggs.splice(i, 1);
    const c = newCreature(e.speciesId, 'egg');
    c.stats.friendship = 30; // imprinted on you
    addCreature(s, c);
    track(s, 'eggsHatched');
    grantKeeperXp(s, 15);
    log(s, `A ${SPECIES_BY_ID[e.speciesId]?.name ?? 'baby creature'} hatched!`);
    return { uid: c.uid, speciesId: e.speciesId };
  });
}

export const keeperLevelOf = (s: SaveState) => keeperLevel(s.playerXp).level;
