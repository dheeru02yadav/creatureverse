// Foundation actions: daily rewards, missions, achievements, settings, roster management, shop.
import { commit, today, toast } from '../store';
import type { Settings, RegionId } from '../types';
import { ensureDaily, grantReward, applyDecay, track, log, spendCoins, removeItem, keeperLevel } from '../kernel';
import { LOGIN_REWARDS, MISSION_POOL, ACHIEVEMENTS, ITEM_BY_ID, ENVIRONMENTS, REGION_BY_ID } from '../data/world';
import { regionStatus } from '../selectors';

/** Call on app start + every tick. Rolls daily missions and login streak. */
export function ensureDailyRollover() {
  commit((s) => {
    applyDecay(s);
    ensureDaily(s);
    const d = today();
    if (s.login.lastDay !== d) {
      const y = today(Date.now() - 86400_000);
      s.login.streak = s.login.lastDay === y ? s.login.streak + 1 : 1;
      s.login.lastDay = d;
      s.login.claimedToday = false;
      track(s, 'loginDays');
    }
    // auto-unlock environments by keeper level
    const lvl = keeperLevel(s.playerXp).level;
    for (const e of ENVIRONMENTS) if (lvl >= e.unlock.level && !s.unlocked.environments.includes(e.id)) s.unlocked.environments.push(e.id);
  });
}

export const loginRewardFor = (streak: number) => LOGIN_REWARDS[(Math.max(1, streak) - 1) % LOGIN_REWARDS.length];

export function claimDailyReward(): boolean {
  return commit((s) => {
    if (s.login.claimedToday) return false;
    s.login.claimedToday = true;
    grantReward(s, loginRewardFor(s.login.streak), `Day ${s.login.streak} reward`);
    return true;
  });
}

export function claimMission(id: string): boolean {
  return commit((s) => {
    const m = MISSION_POOL.find((x) => x.id === id);
    if (!m || s.daily.claimed.includes(id) || (s.daily.progress[id] ?? 0) < m.target) return false;
    s.daily.claimed.push(id);
    grantReward(s, m.reward, m.title);
    if (s.daily.claimed.length === 3) grantReward(s, { items: { 'fusion-core': 1 } }, 'All daily missions!');
    return true;
  });
}

export function claimAchievement(id: string): boolean {
  return commit((s) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || s.achievements[id] || (s.counters[a.stat] ?? 0) < a.target) return false;
    s.achievements[id] = Date.now();
    grantReward(s, a.reward, a.title);
    return true;
  });
}

export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) { commit((s) => { s.settings[k] = v; }); }
export function setProfileName(name: string) { commit((s) => { s.playerName = name.trim().slice(0, 24) || 'Keeper'; }); }
export function setActive(uid: string) { commit((s) => { if (s.creatures.some((c) => c.uid === uid)) s.activeUid = uid; }); }
export function renameCreature(uid: string, name: string) { commit((s) => { const c = s.creatures.find((x) => x.uid === uid); if (c) c.nickname = name.trim().slice(0, 20) || c.nickname; }); }
export function releaseCreature(uid: string): boolean {
  return commit((s) => {
    if (s.creatures.length <= 1) return false;
    const c = s.creatures.find((x) => x.uid === uid); if (!c) return false;
    s.creatures = s.creatures.filter((x) => x.uid !== uid);
    if (s.activeUid === uid) s.activeUid = s.creatures[0]?.uid ?? null;
    log(s, `${c.nickname} went back to the wild. Goodbye, friend!`);
    return true;
  });
}
export function setEnvironment(id: string) { commit((s) => { if (s.unlocked.environments.includes(id)) s.environment = id; }); }
export function equipAccessory(uid: string, itemId: string) {
  commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid); if (!c) return;
    if (c.equipped.includes(itemId)) c.equipped = c.equipped.filter((x) => x !== itemId);
    else if ((s.inventory[itemId] ?? 0) > 0) c.equipped = [itemId]; // one accessory at a time
  });
}
export function buyItem(id: string, qty = 1): boolean {
  return commit((s) => {
    const it = ITEM_BY_ID[id]; if (!it?.price) return false;
    if (!spendCoins(s, it.price * qty)) { toast('Not enough coins', `${it.name} costs ${it.price * qty}`, 'warn', 'Coins'); return false; }
    s.inventory[id] = (s.inventory[id] ?? 0) + qty;
    if (it.kind === 'accessory' && !s.unlocked.accessories.includes(id)) s.unlocked.accessories.push(id);
    toast(`Bought ${it.name}`, qty > 1 ? `x${qty}` : undefined, 'good', 'ShoppingBag');
    return true;
  });
}
export function setDexNote(speciesId: string, note: string) {
  commit((s) => { const d = s.discoveries[speciesId]; if (d) d.note = note.slice(0, 400); });
}
export function setCreatureNotes(uid: string, notes: string) { commit((s) => { const c = s.creatures.find((x) => x.uid === uid); if (c) c.notes = notes.slice(0, 600); }); }

/** Unlock a region if its rule is met (consumes the key item when it needs one). */
export function unlockRegion(id: RegionId): boolean {
  return commit((s) => {
    const st = regionStatus(s, id);
    if (st.unlocked || !st.canUnlock) return false;
    s.regions[id].unlocked = true;
    const need = ({ volcano: 'ember-map', moon: 'moon-key' } as Partial<Record<RegionId, string>>)[id];
    if (need) removeItem(s, need);
    toast('New region unlocked!', REGION_BY_ID[id].name, 'magic', 'Map');
    log(s, `Unlocked ${REGION_BY_ID[id].name}`);
    return true;
  });
}

export function finishOnboarding() { commit((s) => { s.onboarded = true; }); }
