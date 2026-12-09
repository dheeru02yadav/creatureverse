import type { SaveState, Creature, RegionId } from './types';
import { EVOLVE_REQ, FUSION, xpToNext } from './constants';
import { SPECIES_BY_ID } from './data/species';
import { REGION_UNLOCK, ITEM_BY_ID } from './data/world';
import { speciesOf, keeperLevel } from './kernel';

export { speciesOf, keeperLevel, xpToNext };

export const activeCreature = (s: SaveState): Creature | undefined => s.creatures.find((c) => c.uid === s.activeUid);
export const creatureById = (s: SaveState, id: string) => s.creatures.find((c) => c.uid === id);
export const seenCount = (s: SaveState) => Object.keys(s.discoveries).length;
export const ownedCount = (s: SaveState) => Object.values(s.discoveries).filter((d) => d.caught).length;

export interface ReqRow { label: string; have: number; need: number; ok: boolean }
export function evolveStatus(s: SaveState, c: Creature): { canEvolve: boolean; ready: boolean; next?: string; stage: number; reqs: ReqRow[] } {
  const sp = speciesOf(c);
  const stage = sp.stage ?? 1;
  if (!sp.evolvesTo || c.custom) return { canEvolve: false, ready: false, stage, reqs: [] };
  const R = EVOLVE_REQ[(stage + 1) as 2 | 3];
  const items = R.items(sp.element);
  const reqs: ReqRow[] = [
    { label: 'Level', have: c.level, need: R.level, ok: c.level >= R.level },
    { label: 'Friendship', have: Math.floor(c.stats.friendship), need: R.friendship, ok: c.stats.friendship >= R.friendship },
    { label: 'Training sessions', have: c.trainingCount, need: R.training, ok: c.trainingCount >= R.training },
    { label: 'Expeditions', have: c.exploreCount, need: R.explores, ok: c.exploreCount >= R.explores },
    ...Object.entries(items).map(([id, n]) => ({ label: ITEM_BY_ID[id]?.name ?? id, have: s.inventory[id] ?? 0, need: n, ok: (s.inventory[id] ?? 0) >= n })),
  ];
  return { canEvolve: true, ready: reqs.every((r) => r.ok), next: sp.evolvesTo, stage, reqs };
}

export function regionStatus(s: SaveState, id: RegionId): { unlocked: boolean; canUnlock: boolean; label: string } {
  const r = s.regions[id];
  const rule = REGION_UNLOCK[id];
  if (r?.unlocked) return { unlocked: true, canUnlock: false, label: rule.label };
  const totalExp = Object.values(s.regions).reduce((a, x) => a + x.expeditions, 0);
  const ok = (rule.expeditions == null || totalExp >= rule.expeditions) && (rule.seen == null || seenCount(s) >= rule.seen)
    && (rule.level == null || keeperLevel(s.playerXp).level >= rule.level) && (rule.item == null || (s.inventory[rule.item] ?? 0) > 0);
  return { unlocked: false, canUnlock: ok, label: rule.label };
}

export function canFuse(s: SaveState, a?: Creature, b?: Creature): { ok: boolean; why?: string } {
  if (!a || !b) return { ok: false, why: 'Pick two creatures' };
  if (a.uid === b.uid) return { ok: false, why: 'Pick two different creatures' };
  const now = Date.now();
  for (const c of [a, b]) {
    if (c.level < FUSION.minLevel) return { ok: false, why: `${c.nickname} must be level ${FUSION.minLevel}+` };
    if (c.stats.friendship < FUSION.minFriendship) return { ok: false, why: `${c.nickname} needs ${FUSION.minFriendship}+ friendship` };
    if (c.fuseCooldownUntil && c.fuseCooldownUntil > now) return { ok: false, why: `${c.nickname} is resting after a fusion` };
  }
  if ((s.inventory[FUSION.core] ?? 0) < 1) return { ok: false, why: 'Needs a Fusion Core' };
  if (s.coins < FUSION.coins) return { ok: false, why: `Needs ${FUSION.coins} coins` };
  return { ok: true };
}

export const speciesName = (id: string) => SPECIES_BY_ID[id]?.name ?? id;
