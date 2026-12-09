import type { RegionId, SaveState } from '../../game/types';
import { REGION_UNLOCK } from '../../game/data/world';
import { seenCount, keeperLevel } from '../../game/selectors';
import { ITEM_BY_ID } from '../../game/data/world';

export const REGION_ICON: Record<RegionId, string> = { forest: 'TreePine', crystal: 'Gem', cloud: 'Cloud', volcano: 'Flame', ocean: 'Shell', moon: 'Moon' };
/** What the hidden search spots look like in each region. */
export const SPOT_NAME: Record<RegionId, string> = { forest: 'bush', crystal: 'crystal cluster', cloud: 'cloud puff', volcano: 'warm rock', ocean: 'coral', moon: 'moonflower' };

export interface ReqRow { label: string; have: number; need: number; ok: boolean; icon: string }
export function unlockRows(s: SaveState, id: RegionId): ReqRow[] {
  const r = REGION_UNLOCK[id];
  const rows: ReqRow[] = [];
  const totalExp = Object.values(s.regions).reduce((a, x) => a + x.expeditions, 0);
  if (r.expeditions != null) rows.push({ label: 'Expeditions', have: totalExp, need: r.expeditions, ok: totalExp >= r.expeditions, icon: 'Footprints' });
  if (r.seen != null) { const n = seenCount(s); rows.push({ label: 'Species seen', have: n, need: r.seen, ok: n >= r.seen, icon: 'Eye' }); }
  if (r.level != null) { const L = keeperLevel(s.playerXp).level; rows.push({ label: 'Keeper level', have: L, need: r.level, ok: L >= r.level, icon: 'Star' }); }
  if (r.item != null) { const n = s.inventory[r.item] ?? 0; rows.push({ label: ITEM_BY_ID[r.item]?.name ?? r.item, have: n, need: 1, ok: n > 0, icon: 'KeyRound' }); }
  return rows;
}

export const REGION_SHORT: Record<RegionId, string> = { forest: 'Forest', crystal: 'Crystals', cloud: 'Clouds', volcano: 'Volcano', ocean: 'Ocean', moon: 'Moon Garden' };
