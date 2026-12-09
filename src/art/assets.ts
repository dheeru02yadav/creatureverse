// Painted (Antigravity) art is optional: it is used only when listed in /assets/manifest.json.
// The manifest is re-fetched on focus and every 60 s, so new art appears while the game runs.
import { useSyncExternalStore } from 'react';

let files = new Set<string>();
let version = 0;
const subs = new Set<() => void>();
async function refresh() {
  try {
    const r = await fetch(import.meta.env.BASE_URL + 'assets/manifest.json', { cache: 'no-store' });
    if (!r.ok) return;
    const j = (await r.json()) as { files: string[] };
    const next = new Set(j.files);
    if (next.size !== files.size || [...next].some((f) => !files.has(f))) { files = next; version++; subs.forEach((l) => l()); }
  } catch { /* offline or missing: SVG fallbacks */ }
}
if (typeof window !== 'undefined') {
  refresh();
  setInterval(refresh, 60_000);
  window.addEventListener('focus', refresh);
}
const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };

/** Returns the URL if that asset exists, else null. */
export function hasAsset(path?: string | null): boolean { return !!path && files.has(path); }
export function useAsset(path?: string | null): string | null {
  useSyncExternalStore(subscribe, () => version);
  return path && files.has(path) ? import.meta.env.BASE_URL + path.replace(/^\//, '') : null;
}
export function useAssetVersion() { return useSyncExternalStore(subscribe, () => version); }
