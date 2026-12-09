// Colour + seeded-random helpers for the procedural creature renderer.
export type RGB = [number, number, number];

export function hexToRgb(c: string): RGB {
  let h = (c || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n) || h.length < 6) return [200, 180, 220];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (c: RGB) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** Linear mix a→b by t (0..1). */
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}
export const luma = (c: string) => { const [r, g, b] = hexToRgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
export const lighten = (c: string, t: number) => mix(c, '#fffaf2', t);
export const darken = (c: string, t: number) => mix(c, '#2a1d3a', t);

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** Small deterministic PRNG (LCG) returning 0..1. */
export function rng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export interface Palette {
  P: string; Pl: string; Pd: string; Pr: string;   // primary: base, light, shadow, rim
  S: string; Sd: string;                            // secondary + its shadow
  A: string; Al: string; Ad: string;                // accent
  line: string; eye: string; eyeLow: string; blush: string; inner: string; horn: string; hornD: string; beak: string; antler: string;
  dark: boolean;
}

export function makePalette(primary: string, secondary: string, accent: string): Palette {
  const dark = luma(primary) < 0.38;
  const P = primary, S = secondary, A = accent;
  const line = dark ? '#1c1530' : mix('#3a2d40', mix(P, '#2a1d3a', 0.78), 0.32);
  return {
    P, S, A, dark,
    Pl: mix(P, '#fff8ec', dark ? 0.22 : 0.4),
    Pd: mix(mix(P, '#4a3a8f', 0.3), '#2a2140', dark ? 0.18 : 0.1),
    Pr: mix(mix(P, A, 0.35), '#fff4e6', 0.28),
    Sd: mix(mix(S, '#7a6ab8', 0.22), '#2a2140', 0.04),
    Al: mix(A, '#fffbe8', 0.45),
    Ad: mix(mix(A, '#4a3a8f', 0.25), '#2a2140', 0.12),
    line,
    eye: mix('#22183a', A, 0.08),
    eyeLow: mix(mix(A, P, 0.35), '#ffffff', 0.15),
    blush: '#ff8fb0',
    inner: mix(S, '#ffb0c8', 0.45),
    horn: mix(A, '#fff1d0', 0.3),
    hornD: mix(mix(A, '#4a3a8f', 0.25), '#2a2140', 0.15),
    beak: mix(A, '#ffb43c', 0.55),
    antler: mix(A, '#8b6a52', 0.5),
  };
}
