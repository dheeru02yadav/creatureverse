// Tiny external store: useSyncExternalStore + structuredClone commits + debounced localStorage save.
import { useSyncExternalStore, useRef } from 'react';
import type { SaveState, RegionId, CounterKey, GameId, Toast } from './types';
import { SAVE_KEY, SAVE_VERSION } from './constants';

const COUNTERS: CounterKey[] = ['fed', 'petted', 'played', 'trained', 'slept', 'chatted', 'explored', 'discovered', 'eggsHatched', 'fused', 'created', 'evolved', 'minigames', 'toysGiven', 'adopted', 'loginDays'];
const REGION_IDS: RegionId[] = ['forest', 'crystal', 'ocean', 'cloud', 'volcano', 'moon'];
const GAMES: GameId[] = ['memory', 'snack', 'spark'];

export const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function freshState(): SaveState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    playerName: 'Keeper',
    createdAt: now,
    playerXp: 0,
    coins: 200,
    gems: 0,
    activeUid: null,
    creatures: [],
    inventory: { berry: 3, fish: 2, honeycake: 1, ball: 1, 'fusion-core': 0 },
    eggs: [],
    discoveries: {},
    counters: Object.fromEntries(COUNTERS.map((k) => [k, 0])) as SaveState['counters'],
    daily: { day: '', missions: [], progress: {}, claimed: [] },
    login: { lastDay: '', streak: 0, claimedToday: false },
    achievements: {},
    regions: Object.fromEntries(REGION_IDS.map((r) => [r, { unlocked: r === 'forest', expeditions: 0, sinceCreature: 0 }])) as SaveState['regions'],
    pity: { sinceEgg: 0, sinceKey: 0 },
    expedition: null,
    minigames: Object.fromEntries(GAMES.map((g) => [g, { best: 0, plays: 0, date: '', rewardedToday: 0 }])) as SaveState['minigames'],
    unlocked: { environments: ['world'], accessories: [] },
    environment: 'world',
    onboarded: false,
    log: [],
    settings: { sound: true, music: false, reducedMotion: false, notifications: true },
    lastTick: now,
  };
}

/** Fill any missing fields from a fresh state (forward-compatible loads) + version migrations. */
export function migrate(raw: unknown): SaveState {
  const base = freshState();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw as Partial<SaveState>;
  const merged: SaveState = {
    ...base, ...s,
    counters: { ...base.counters, ...(s.counters || {}) },
    regions: { ...base.regions, ...(s.regions || {}) },
    minigames: { ...base.minigames, ...(s.minigames || {}) },
    settings: { ...base.settings, ...(s.settings || {}) },
    unlocked: { ...base.unlocked, ...(s.unlocked || {}) },
    pity: { ...base.pity, ...(s.pity || {}) },
    daily: { ...base.daily, ...(s.daily || {}) },
    login: { ...base.login, ...(s.login || {}) },
    version: SAVE_VERSION,
  };
  // (future) if ((s.version ?? 1) < 2) { ... }
  return merged;
}

function load(): SaveState {
  try { const txt = localStorage.getItem(SAVE_KEY); return txt ? migrate(JSON.parse(txt)) : freshState(); }
  catch { return freshState(); }
}

let state: SaveState = load();
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); } }, 250);
}
/** Write the save immediately (used before reloads/exports). */
export function flushSave() { if (saveTimer) clearTimeout(saveTimer); saveTimer = null; try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* ignore */ } }
if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => flushSave());
function notify() { listeners.forEach((l) => l()); }

export const getState = () => state;

/** Mutate a deep copy of the state, then save + re-render. Returns whatever the recipe returns. */
export function commit<T = void>(recipe: (draft: SaveState) => T): T {
  const draft = structuredClone(state);
  const out = recipe(draft);
  state = draft;
  persist();
  notify();
  return out;
}

export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }

/** Select a slice. Selector results are compared shallowly (objects/arrays by key) to avoid extra renders. */
export function useGame<T>(selector: (s: SaveState) => T): T {
  const last = useRef<{ s: SaveState; v: T } | null>(null);
  return useSyncExternalStore(subscribe, () => {
    if (last.current && last.current.s === state) return last.current.v;
    const v = selector(state);
    if (last.current && shallowEqual(last.current.v, v)) { last.current = { s: state, v: last.current.v }; return last.current.v; }
    last.current = { s: state, v };
    return v;
  });
}
function shallowEqual(a: unknown, b: unknown) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

export function exportSave(): string { return JSON.stringify(state, null, 1); }
export function importSave(json: string): boolean {
  try { const parsed = JSON.parse(json); if (!parsed || typeof parsed !== 'object' || !('creatures' in parsed)) return false; state = migrate(parsed); persist(); notify(); return true; }
  catch { return false; }
}
export function resetSave() { state = freshState(); try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } persist(); notify(); }

// multi-tab sync
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === SAVE_KEY && e.newValue) { try { state = migrate(JSON.parse(e.newValue)); notify(); } catch { /* ignore */ } } });
}

// ---------------- UI event bus (not persisted): toasts, level-ups, reactions ----------------
export type UiEvent =
  | { type: 'toast'; toast: Toast }
  | { type: 'levelup'; uid: string; level: number }
  | { type: 'keeperLevel'; level: number }
  | { type: 'reward'; title: string; coins?: number; gems?: number; xp?: number; items?: Record<string, number> };
const uiListeners = new Set<(e: UiEvent) => void>();
export function emit(e: UiEvent) { queueMicrotask(() => uiListeners.forEach((l) => l(e))); }
export function onUi(l: (e: UiEvent) => void) { uiListeners.add(l); return () => { uiListeners.delete(l); }; }
let toastN = 0;
export function toast(title: string, body?: string, tone: Toast['tone'] = 'good', icon?: string) {
  emit({ type: 'toast', toast: { id: `t${++toastN}`, title, body, tone, icon } });
}
