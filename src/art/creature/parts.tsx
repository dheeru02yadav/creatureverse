// Body parts for the procedural creature: ears, horns, tails, wings, feet and species-flavoured extras.
// Every part is emitted as Nodes of path Shapes in global (200×200) coordinates.
import type { ReactNode } from 'react';
import type { Look, Mood } from '../../game/types';
import type { Palette } from './color';
import { mix } from './color';
import { smooth, circle, ellipse, place, onEllipse, poly, star, softStar, blob, r1, type Pt } from './geom';
import type { Anatomy, Traits } from './anatomy';
import type { Shape, Node } from './types';

export interface Ctx {
  L: Look; st: 1 | 2 | 3; mood: Mood; pal: Palette; a: Anatomy; t: Traits; R: () => number; id: string;
  bb: { x0: number; y0: number; x1: number; y1: number };
}
export const gid = (c: Ctx, k: string) => `url(#${c.id}-${k})`;
export function track(c: Ctx, pts: Pt[]) {
  for (const [x, y] of pts) { if (x < c.bb.x0) c.bb.x0 = x; if (x > c.bb.x1) c.bb.x1 = x; if (y < c.bb.y0) c.bb.y0 = y; if (y > c.bb.y1) c.bb.y1 = y; }
  return pts;
}
const T = (c: Ctx, pts: Pt[]) => track(c, pts);
export const shP = (c: Ctx, d: string, shade = 1, extra: Partial<Shape> = {}): Shape => ({ d, fill: gid(c, 'P'), dark: c.pal.Pd, rim: c.pal.Pr, shade, ...extra });
export const shS = (c: Ctx, d: string, shade = 0.6, extra: Partial<Shape> = {}): Shape => ({ d, fill: gid(c, 'S'), dark: c.pal.Sd, rim: mix(c.pal.S, '#ffffff', 0.4), shade, ...extra });
export const shA = (c: Ctx, d: string, shade = 0.5, extra: Partial<Shape> = {}): Shape => ({ d, fill: gid(c, 'A'), dark: c.pal.Ad, rim: c.pal.Al, shade, ...extra });
const flat = (d: string, fill: string, extra: Partial<Shape> = {}): Shape => ({ d, fill, sil: false, line: 0, ...extra });

const circPts = (cx: number, cy: number, r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as Pt; });

// ------------------------------------------------------------------ ears
const CAT: Pt[] = [[-15, 8], [-14, -6], [-9, -21], [-3, -33], [1, -35], [6, -28], [12, -15], [16, -2], [15, 8]];
const CAT_IN: Pt[] = [[-8, 4], [-8, -7], [-4, -19], [-1, -26], [2, -24], [6, -13], [8, 0]];
const BUN: Pt[] = [[-10, 8], [-13, -14], [-12, -38], [-6, -55], [0, -59], [6, -55], [12, -38], [13, -14], [10, 8]];
const BUN_IN: Pt[] = [[-4, 2], [-6, -16], [-5, -38], [0, -49], [5, -38], [6, -16], [4, 2]];
const LEAFEAR: Pt[] = [[-9, 6], [-11, -8], [-6, -24], [0, -31], [6, -24], [11, -8], [9, 6]];
const FROND: Pt[] = [[-4, 2], [-6, -7], [-6.5, -15], [-4.5, -22], [0, -26], [4.5, -22], [6.5, -15], [6, -7], [4, 2]];
const WEB: Pt[] = [[-3, 6], [-7, -6], [-5, -19], [2, -31], [11, -33], [19, -25], [22, -11], [15, 3]];

export function ears(c: Ctx): Node[] {
  const { L, a, t, pal, mood } = c;
  if (L.ears === 'none') return [];
  const h = a.head;
  const k = (h.rx / 48) * (L.body === 'tiny' ? 1.05 : 1);
  const sad = mood === 'sad', perk = mood === 'excited' || mood === 'curious';
  const out: Node[] = [];
  const jit = (c.R() - 0.5) * 6;
  const sh = (a.fx - h.cx) * 0.35;
  for (const side of [-1, 1] as const) {
    const shapes: Shape[] = [];
    let at: Pt, extra: ReactNode = null;
    if (L.ears === 'cat' && t.fawn) {
      at = onEllipse(h.cx + sh, h.cy, h.rx * 0.82, h.ry * 0.82, 56 * side);
      const tilt = 72 + (sad ? 22 : perk ? -10 : 0) + jit;
      shapes.push(shP(c, smooth(T(c, place(LEAFEAR, at, tilt, k * 1.05, side))), 0.45));
      shapes.push(flat(smooth(place(LEAFEAR.map(([x, y]) => [x * 0.55, y * 0.7 - 2] as Pt), at, tilt, k * 1.05, side)), pal.inner));
    } else if (L.ears === 'cat') {
      at = onEllipse(h.cx + sh, h.cy, h.rx * 0.84, h.ry * 0.84, (t.owl ? 30 : 36) * side);
      const tilt = (t.owl ? 12 : 18) + (sad ? 30 : perk ? -6 : 0) + jit;
      const kk = t.owl ? k * 0.72 : k;
      shapes.push(shP(c, smooth(T(c, place(CAT, at, tilt, kk, side)), true, 0.8), 0.45));
      if (!t.owl) shapes.push(flat(smooth(place(CAT_IN, at, tilt, kk, side), true, 0.8), pal.inner));
    } else if (L.ears === 'bunny') {
      at = onEllipse(h.cx + sh, h.cy, h.rx * 0.8, h.ry * 0.8, 20 * side);
      const tilt = (sad ? 78 : perk ? 6 : 14) + jit;
      const kk = k * (L.body === 'tall' ? 0.88 : 0.95);
      shapes.push(shP(c, smooth(T(c, place(BUN, at, tilt, kk, side))), 0.45));
      shapes.push(flat(smooth(place(BUN_IN, at, tilt, kk, side)), pal.inner));
      if (L.pattern === 'stars') extra = <path d={softStar(...place([[0, -50]], at, tilt, kk, side)[0], 4.2 * kk, 4, 0.45)} fill={pal.Al} />;
    } else if (L.ears === 'round') {
      if (t.sheep) {
        at = onEllipse(h.cx + sh, h.cy, h.rx * 0.86, h.ry * 0.86, 74 * side);
        const tilt = 108 + (sad ? 14 : 0);
        const E: Pt[] = [[-7, 2], [-8, -12], [-3, -22], [3, -22], [8, -12], [7, 2]];
        shapes.push(shS(c, smooth(T(c, place(E, at, tilt, k * 1.1, side))), 0.4));
        shapes.push(flat(smooth(place(E.map(([x, y]) => [x * 0.5, y * 0.65 - 3] as Pt), at, tilt, k * 1.1, side)), pal.inner));
      } else {
        const big = L.body === 'tiny' ? 1.3 : 1;
        at = onEllipse(h.cx + sh, h.cy, h.rx * 0.86, h.ry * 0.86, (L.body === 'tiny' ? 44 : 40) * side);
        const tilt = 24 + (sad ? 30 : 0);
        shapes.push(shP(c, smooth(T(c, place(circPts(0, -12, 15), at, tilt, k * big, side))), 0.45));
        shapes.push(flat(smooth(place(circPts(0.5, -11, 9.5), at, tilt, k * big, side)), L.body === 'tiny' ? mix(pal.A, '#ffffff', 0.25) : pal.inner));
        if (L.body === 'tiny') extra = <path d={sparkleAt(place([[3, -15]], at, tilt, k * big, side)[0], 3.6)} fill="#ffffff" opacity={0.9} />;
      }
    } else if (L.ears === 'fin') {
      if (t.gills) {
        at = onEllipse(h.cx + sh, h.cy, h.rx * 0.9, h.ry * 0.9, 74 * side);
        const base = sad ? 70 : 34;
        for (const [i, d] of [[0, 0], [1, 30], [2, 60]] as const) {
          const kk = k * (i === 1 ? 1.05 : 0.88);
          shapes.push(shA(c, smooth(T(c, place(FROND, at, base + d, kk, side))), 0.3));
        }
        extra = <g fill={pal.Al} opacity={0.9}>{[0, 30, 60].map((d) => { const p = place([[0, -18]], at, base + d, k, side)[0]; return <circle key={d} cx={r1(p[0])} cy={r1(p[1])} r={2.1} />; })}</g>;
      } else {
        at = onEllipse(h.cx + sh, h.cy, h.rx * 0.84, h.ry * 0.84, 62 * side);
        const tilt = 26 + (sad ? 40 : 0);
        const fin = mix(pal.A, pal.P, 0.3);
        shapes.push({ d: smooth(T(c, place(WEB, at, tilt, k, side))), fill: fin, dark: mix(fin, '#4a3a8f', 0.3), rim: pal.Al, shade: 0.35 });
        extra = <g stroke={pal.line} strokeWidth={1.2} strokeLinecap="round" opacity={0.45} fill="none">
          {[[2, -28], [11, -30], [18, -20]].map(([x, y], i) => { const p0 = place([[0, 2]], at, tilt, k, side)[0], p1 = place([[x, y]], at, tilt, k, side)[0]; return <path key={i} d={`M${r1(p0[0])},${r1(p0[1])} L${r1(p1[0])},${r1(p1[1])}`} />; })}
        </g>;
      }
    } else continue;
    out.push({ key: `ear${side}`, shapes, extra, anim: { cls: 'cvc-ear', o: at, delay: side > 0 ? 0 : 1.7 } });
  }
  return out;
}
export const sparkleAt = (p: Pt, r: number) => { const [x, y] = p, q = r * 0.22; return `M${r1(x)},${r1(y - r)} Q${r1(x + q)},${r1(y - q)} ${r1(x + r)},${r1(y)} Q${r1(x + q)},${r1(y + q)} ${r1(x)},${r1(y + r)} Q${r1(x - q)},${r1(y + q)} ${r1(x - r)},${r1(y)} Q${r1(x - q)},${r1(y - q)} ${r1(x)},${r1(y - r)}Z`; };

// ------------------------------------------------------------------ horns
const crystalPts = (w: number, h: number): Pt[] => [[-w, 2], [-w, -h * 0.62], [0, -h], [w, -h * 0.62], [w, 2]];
const crystalFacet = (w: number, h: number): Pt[] => [[0, 2], [0, -h], [w, -h * 0.62], [w, 2]];

function crystal(c: Ctx, at: Pt, deg: number, w: number, h: number): Shape[] {
  const base = place(crystalPts(w, h), at, deg);
  T(c, base);
  return [
    { d: poly(base), fill: gid(c, 'A'), dark: c.pal.Ad, rim: c.pal.Al, shade: 0.25, line: 1.3 },
    flat(poly(place(crystalFacet(w, h), at, deg)), c.pal.Al, { op: 0.75 }),
    flat(poly(place([[-w * 0.55, -h * 0.5], [-w * 0.2, -h * 0.78], [-w * 0.2, -h * 0.4]], at, deg)), '#ffffff', { op: 0.7 }),
  ];
}

export function horns(c: Ctx): Node[] {
  const { L, a, t, pal } = c;
  if (L.horns === 'none' || t.shroom || t.hog || t.crab) return [];
  const h = a.head, k = h.rx / 48, sh = (a.fx - h.cx) * 0.35;
  const out: Node[] = [];
  if (L.horns === 'crystal') {
    if (t.turtle) return []; // crystals live on the shell
    const top = onEllipse(h.cx + sh, h.cy, h.rx * 0.84, h.ry * 0.84, 0);
    const s = [...crystal(c, onEllipse(h.cx + sh, h.cy, h.rx * 0.84, h.ry * 0.84, -16), -26, 6 * k, 22 * k), ...crystal(c, onEllipse(h.cx + sh, h.cy, h.rx * 0.84, h.ry * 0.84, 16), 26, 6 * k, 22 * k), ...crystal(c, top, 0, 8 * k, 34 * k)];
    out.push({ key: 'horns', shapes: s });
    return out;
  }
  for (const side of [-1, 1] as const) {
    const shapes: Shape[] = [];
    let extra: ReactNode = null;
    if (L.horns === 'nub') {
      const at = onEllipse(h.cx + sh, h.cy, h.rx * 0.86, h.ry * 0.86, 24 * side);
      const N: Pt[] = [[-6.5, 4], [-6, -5], [-2.5, -12], [2.5, -12], [6, -5], [6.5, 4]];
      shapes.push({ d: smooth(T(c, place(N, at, 14, k, side))), fill: pal.horn, dark: pal.hornD, rim: '#ffffff', shade: 0.25 });
    } else if (L.horns === 'antler') {
      const at = onEllipse(h.cx + sh, h.cy, h.rx * 0.82, h.ry * 0.82, (t.moth ? 14 : 22) * side);
      if (t.moth) {
        const p = place([[0, 4], [2, -12], [10, -26], [20, -32]], at, 8, k, side);
        T(c, p);
        shapes.push({ d: smooth(p, false), fill: pal.line, stroke: 2.6, line: 0 });
        const tip = p[3];
        const leaf = place([[-5, 0], [-3, -9], [3, -16], [8, -10], [6, 0]], tip, 30, k * 1.1, side);
        shapes.push({ d: smooth(T(c, leaf)), fill: pal.S, dark: pal.Sd, rim: '#ffffff', shade: 0.2 });
        extra = <path d={smooth(leaf.map(([x, y]) => [x * 0.6 + tip[0] * 0.4, y * 0.6 + tip[1] * 0.4] as Pt))} fill={pal.Al} opacity={0.8} />;
      } else {
        const main = place([[0, 6], [-1, -8], [3, -22], [12, -36]], at, 10, k, side);
        const t1 = place([[2, -12], [9, -15], [17, -24]], at, 10, k, side);
        const t2 = place([[6, -27], [4, -35], [4, -44]], at, 10, k, side);
        T(c, main); T(c, t1); T(c, t2);
        for (const p of [main, t1, t2]) shapes.push({ d: smooth(p, false), fill: pal.antler, stroke: 5 * k, line: 0 });
        extra = <g>{[main[3], t1[2], t2[2]].map((p, i) => <g key={i}>
          <path d={softStar(p[0], p[1], 4.8 * k, 5, 0.55)} fill={pal.A} stroke={pal.line} strokeWidth={1} />
          <circle cx={r1(p[0])} cy={r1(p[1])} r={1.8 * k} fill={pal.S} />
        </g>)}
          <path d={smooth(main.map(([x, y]) => [x - 1.2, y] as Pt), false)} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.4 * k} fill="none" strokeLinecap="round" />
        </g>;
      }
    } else if (L.horns === 'curl') {
      const at = onEllipse(h.cx + sh, h.cy, h.rx * 0.84, h.ry * 0.84, (t.sheep ? 50 : 30) * side);
      const C = t.sheep ? [[0, 2], [6, -10], [20, -14], [28, -4], [26, 10], [16, 14], [12, 6], [18, 2]] as Pt[]
        : [[0, 4], [2, -10], [10, -22], [22, -26], [28, -18], [24, -10], [17, -12]] as Pt[];
      const p = place(C, at, t.sheep ? 0 : 6, k, side);
      T(c, p);
      shapes.push({ d: smooth(p, false), fill: pal.horn, stroke: (t.sheep ? 7 : 6) * k, line: 0 });
      extra = <path d={smooth(p.map(([x, y]) => [x - 0.8, y - 1.2] as Pt), false)} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.6 * k} fill="none" strokeLinecap="round" />;
    }
    out.push({ key: `horn${side}`, shapes, extra });
  }
  return out;
}

// ------------------------------------------------------------------ tail
function chain(c: Ctx, spine: Pt[], radii: number[], at: Pt, deg: number, k: number, tipFrom: number): Shape[] {
  const pts = place(spine, at, deg, k, -1);
  return pts.map((p, i) => {
    const r = radii[i] * k;
    T(c, [[p[0] - r, p[1] - r], [p[0] + r, p[1] + r]]);
    return i >= tipFrom ? shS(c, circle(p[0], p[1], r), 0.35, { line: 0 }) : shP(c, circle(p[0], p[1], r), 0.4, { line: 0 });
  });
}

function oneTail(c: Ctx, deg: number, kMul = 1): { shapes: Shape[]; extra: ReactNode; flame?: { at: Pt } } {
  const { L, a, t, pal } = c;
  const at = a.tailAt, k = a.tailK * kMul;
  const shapes: Shape[] = [];
  let extra: ReactNode = null;
  if (L.tail === 'fluffy') {
    if (t.plume) {
      shapes.push(...chain(c, [[0, 0], [12, -5], [22, -16], [27, -31], [25, -46], [16, -56], [5, -57]], [9, 11.5, 13, 14, 13, 11, 8.5], at, deg, k, 5));
    } else {
      const fill = L.ears === 'bunny' ? 'S' : 'P';
      for (const [x, y, r] of [[4, -6, 11], [15, -12, 8.5], [14, 2, 8], [6, -17, 7], [18, -4, 6.5]] as const) {
        const p = place([[x, y]], at, deg, k, -1)[0];
        T(c, [[p[0] - r * k, p[1] - r * k], [p[0] + r * k, p[1] + r * k]]);
        shapes.push(fill === 'S' ? shS(c, circle(p[0], p[1], r * k), 0.35, { line: 0 }) : shP(c, circle(p[0], p[1], r * k), 0.35, { line: 0 }));
      }
    }
  } else if (L.tail === 'flame') {
    const stub = place([[0, 0], [10, -4], [18, -14], [21, -27]], at, deg, k, -1);
    T(c, stub);
    shapes.push({ d: smooth(stub, false), fill: pal.P, stroke: 12 * k, line: 0 });
    const tip = stub[3];
    const F: Pt[] = [[-10, 4], [-12, -7], [-7, -18], [-2, -28], [1, -40], [5, -28], [11, -21], [13, -8], [10, 4], [0, 8]];
    const flamePts = place(F, [tip[0], tip[1] - 4 * k], deg * 0.5, k * 1.05, -1);
    T(c, flamePts);
    shapes.push({ d: smooth(flamePts), fill: gid(c, 'F'), dark: mix(pal.A, '#7a2a40', 0.35), rim: '#ffe28a', shade: 0.3 });
    extra = <g>
      <path d={smooth(place(F.map(([x, y]) => [x * 0.62, y * 0.62 + 2] as Pt), [tip[0], tip[1] - 4 * k], deg * 0.5, k * 1.05, -1))} fill="#ffd45a" />
      <path d={smooth(place(F.map(([x, y]) => [x * 0.3, y * 0.32 + 3] as Pt), [tip[0], tip[1] - 4 * k], deg * 0.5, k * 1.05, -1))} fill="#fff6d0" />
    </g>;
    return { shapes, extra, flame: { at: [tip[0], tip[1]] } };
  } else if (L.tail === 'fin') {
    if (a.kind === 'long') {
      const body: Pt[] = [[2, -14], [16, -11], [30, -5], [40, 0], [30, 5], [14, 10], [2, 13]];
      const lobes: Pt[] = [[36, 0], [46, -14], [58, -22], [58, -10], [52, 0], [58, 10], [58, 22], [46, 14]];
      const fin = mix(pal.A, pal.P, 0.35);
      const lp = place(lobes, at, deg - 50, k, -1), bp = place(body, at, deg - 50, k, -1);
      T(c, lp); T(c, bp);
      shapes.push({ d: smooth(lp, true, 0.8), fill: fin, dark: mix(fin, '#4a3a8f', 0.3), rim: pal.Al, shade: 0.3 });
      shapes.push(shP(c, smooth(bp), 0.4));
      extra = <g stroke={pal.line} strokeOpacity={0.35} strokeWidth={1.1} fill="none">{[[56, -18], [56, -6], [56, 6], [56, 18]].map(([x, y], i) => { const p0 = place([[42, 0]], at, deg - 50, k, -1)[0], p1 = place([[x, y]], at, deg - 50, k, -1)[0]; return <path key={i} d={`M${r1(p0[0])},${r1(p0[1])} L${r1(p1[0])},${r1(p1[1])}`} />; })}</g>;
    } else if (t.manta) {
      const p = place([[0, 0], [8, 10], [12, 24], [10, 38], [4, 48]], at, 0, k, -1);
      T(c, p);
      shapes.push({ d: smooth(p, false), fill: pal.P, stroke: 4.5, line: 0 });
      const tp = p[4];
      shapes.push(shA(c, softStar(tp[0], tp[1] + 3, 7, 4, 0.45), 0.2));
    } else {
      const P: Pt[] = [[0, 9], [8, -1], [20, -10], [34, -17], [48, -19], [54, -12], [46, 0], [30, 10], [14, 15]];
      const M: Pt[] = [[6, 4], [14, -10], [28, -22], [44, -28], [56, -24], [58, -12], [50, 4], [36, 16], [18, 18]];
      const fin = mix(pal.A, '#ffffff', 0.25);
      const mp = place(M, at, deg + 8, k, -1), pp = place(P, at, deg + 8, k, -1);
      T(c, mp);
      shapes.push({ d: smooth(mp), fill: fin, dark: mix(fin, '#8a6ad0', 0.3), rim: '#ffffff', shade: 0.3 });
      shapes.push(shP(c, smooth(pp), 0.45));
    }
  } else if (L.tail === 'leaf') {
    const stem = place([[0, 0], [9, -4], [15, -12], [17, -20]], at, deg, k, -1);
    T(c, stem);
    shapes.push({ d: smooth(stem, false), fill: pal.P, stroke: 7 * k, line: 0 });
    const leafCol = mix(pal.P, '#5fbf54', 0.45);
    const tip = stem[3];
    const LF: Pt[] = [[0, 2], [-11, -8], [-12, -22], [-4, -36], [2, -42], [9, -30], [12, -16], [9, -4]];
    const lp = place(LF, tip, deg - 18, k * 1.05, -1);
    T(c, lp);
    shapes.push({ d: smooth(lp), fill: leafCol, dark: mix(leafCol, '#2a5a5a', 0.35), rim: mix(leafCol, '#fff7c0', 0.4), shade: 0.4 });
    const v0 = place([[0, 0]], tip, deg - 18, k * 1.05, -1)[0], v1 = place([[1, -36]], tip, deg - 18, k * 1.05, -1)[0];
    extra = <g stroke={mix(leafCol, '#1e4a2a', 0.45)} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.7}>
      <path d={`M${r1(v0[0])},${r1(v0[1])} L${r1(v1[0])},${r1(v1[1])}`} />
      {[[-10, -14], [8, -12], [-9, -26], [8, -24]].map(([x, y], i) => { const q0 = place([[0.3, y + 6]], tip, deg - 18, k * 1.05, -1)[0], q1 = place([[x * 0.7, y]], tip, deg - 18, k * 1.05, -1)[0]; return <path key={i} d={`M${r1(q0[0])},${r1(q0[1])} L${r1(q1[0])},${r1(q1[1])}`} />; })}
    </g>;
  } else if (L.tail === 'star') {
    const p = place([[0, 0], [12, -3], [21, -13], [24, -26]], at, deg, k, -1);
    T(c, p);
    shapes.push({ d: smooth(p, false), fill: pal.P, stroke: 8 * k, line: 0 });
    const tp: Pt = [p[3][0], p[3][1] - 8 * k];
    T(c, [[tp[0] - 14 * k, tp[1] - 14 * k], [tp[0] + 14 * k, tp[1] + 14 * k]]);
    extra = <circle className="cvc-pulse" cx={r1(tp[0])} cy={r1(tp[1])} r={r1(15 * k)} fill={`url(#${c.id}-glow)`} />;
    shapes.push(shA(c, softStar(tp[0], tp[1], 12.5 * k, 5, 0.5), 0.25));
  }
  return { shapes, extra };
}

export function tails(c: Ctx): Node[] {
  const { L, a, t, st } = c;
  if (L.tail === 'none' || t.jelly) return [];
  const multi = st === 3 && !t.manta && L.tail !== 'fin';
  const angles = multi ? [a.tailRot - 26, a.tailRot + 22, a.tailRot] : st === 2 && L.tail === 'flame' ? [a.tailRot - 18, a.tailRot] : [a.tailRot];
  return angles.map((deg, i) => {
    const r = oneTail(c, deg, i < angles.length - 1 ? 0.86 : 1);
    const extra = r.flame ? <g className="cvc-flicker" style={{ transformOrigin: `${r1(r.flame.at[0])}px ${r1(r.flame.at[1])}px` }}>{r.extra}</g> : r.extra;
    return { key: `tail${i}`, shapes: r.shapes, extra, anim: { cls: 'cvc-tail', o: a.tailAt, delay: i * 0.35 } };
  });
}

// ------------------------------------------------------------------ wings
const W_FEATHER: Pt[] = [[0, 8], [-3, -8], [5, -24], [19, -38], [37, -46], [52, -47], [59, -41], [53, -33], [60, -26], [52, -19], [57, -11], [47, -6], [50, 2], [37, 4], [25, 11], [10, 13]];
const W_BUTTER_UP: Pt[] = [[0, 2], [3, -18], [16, -40], [37, -54], [56, -52], [63, -38], [55, -20], [32, -6]];
const W_BUTTER_LO: Pt[] = [[0, 6], [22, 4], [40, 12], [46, 28], [38, 41], [22, 40], [7, 24]];
const W_BAT: Pt[] = [[0, 4], [10, -20], [30, -42], [50, -48], [64, -42], [60, -28], [52, -32], [48, -16], [38, -20], [33, -6], [22, -10], [12, 8]];
const W_SIDE: Pt[] = [[0, -4], [10, -6], [19, 2], [24, 14], [21, 24], [15, 22], [12, 28], [6, 22], [0, 14]];

export function wings(c: Ctx, front: boolean): Node[] {
  const { L, a, t, pal, st } = c;
  if (L.wings === 'none') return [];
  const sideWings = t.bird && (L.body === 'round' || L.body === 'tiny') && st === 1;
  if (front !== sideWings) return [];
  const out: Node[] = [];
  const k = a.wingK;
  for (const side of [-1, 1] as const) {
    const at = a.kind === 'long' && !t.manta ? a.wingAt[side > 0 ? 1 : 0] : a.wingAt[side > 0 ? 1 : 0];
    const far = a.kind === 'long' && !t.manta && side < 0;
    const shapes: Shape[] = [];
    let extra: ReactNode = null;
    const deg = a.kind === 'long' && !t.manta ? (side < 0 ? -28 : 8) : 0;
    const kk = far ? k * 0.88 : k;
    if (t.manta) {
      const M: Pt[] = [[0, -16], [22, -18], [46, -10], [60, -2], [48, 6], [24, 14], [0, 16]];
      const p = place(M, at, -4, k, side);
      T(c, p);
      shapes.push(shP(c, smooth(p, true, 0.9), 0.6));
      extra = <path d={smooth(place([[10, 6], [28, 4], [46, 0], [56, -1], [44, 8], [22, 13], [8, 12]], at, -4, k, side), true, 0.9)} fill={pal.S} opacity={0.85} />;
    } else if (sideWings) {
      const sat: Pt = [a.body.cx + side * a.body.rx * 0.88, a.body.cy + a.body.ry * 0.02];
      const p = place(W_SIDE, sat, -10, k * 0.95, side);
      T(c, p);
      shapes.push(shP(c, smooth(p), 0.5));
      extra = <g stroke={pal.line} strokeOpacity={0.4} strokeWidth={1.3} fill="none" strokeLinecap="round">{[[8, 12, 14, 22], [13, 8, 19, 16]].map(([x0, y0, x1, y1], i) => { const q = place([[x0, y0], [x1, y1]], sat, -10, k * 0.95, side); return <path key={i} d={`M${r1(q[0][0])},${r1(q[0][1])} L${r1(q[1][0])},${r1(q[1][1])}`} />; })}</g>;
      out.push({ key: `wing${side}`, shapes, extra, anim: { cls: side > 0 ? 'cvc-flap' : 'cvc-flapL', o: sat } });
      continue;
    } else if (L.wings === 'feather') {
      const p = place(W_FEATHER, at, deg, kk, side);
      T(c, p);
      const wingCol = mix(pal.P, pal.S, 0.35);
      shapes.push({ d: smooth(p, true, 0.85), fill: far ? mix(wingCol, pal.Pd, 0.35) : wingCol, dark: mix(wingCol, '#4a3a8f', 0.28), rim: pal.Al, shade: 0.6 });
      const inner = place(W_FEATHER.map(([x, y]) => [x * 0.62 + 2, y * 0.62 - 4] as Pt), at, deg, kk, side);
      extra = <g>
        <path d={smooth(inner, true, 0.85)} fill={far ? mix(pal.S, pal.Pd, 0.3) : pal.S} opacity={0.75} />
        <g stroke={pal.line} strokeOpacity={0.35} strokeWidth={1.3} fill="none" strokeLinecap="round">
          {[[[30, -20], [52, -30]], [[28, -12], [50, -16]], [[24, -4], [44, -3]]].map((seg, i) => { const q = place(seg as Pt[], at, deg, kk, side); return <path key={i} d={`M${r1(q[0][0])},${r1(q[0][1])} L${r1(q[1][0])},${r1(q[1][1])}`} />; })}
        </g>
        {st === 3 && <path d={sparkleAt(place([[44, -34]], at, deg, kk, side)[0], 5)} fill={pal.Al} />}
      </g>;
    } else if (L.wings === 'butterfly') {
      const up = place(W_BUTTER_UP, at, deg - 6, kk, side), lo = place(W_BUTTER_LO, at, deg - 6, kk, side);
      T(c, up); T(c, lo);
      const wc = mix(pal.A, pal.P, 0.15);
      shapes.push({ d: smooth(lo), fill: gid(c, 'W'), dark: mix(wc, '#4a3a8f', 0.3), rim: '#ffffff', shade: 0.3 });
      shapes.push({ d: smooth(up), fill: gid(c, 'W'), dark: mix(wc, '#4a3a8f', 0.3), rim: '#ffffff', shade: 0.4 });
      const spot = (x: number, y: number, r: number) => { const q = place([[x, y]], at, deg - 6, kk, side)[0]; return <g key={`${x}${y}`}><circle cx={r1(q[0])} cy={r1(q[1])} r={r * kk} fill={pal.S} stroke={pal.line} strokeOpacity={0.4} strokeWidth={1} /><circle cx={r1(q[0])} cy={r1(q[1])} r={r * 0.45 * kk} fill={pal.P} /></g>; };
      extra = <g>
        <path d={smooth(place(W_BUTTER_UP.map(([x, y]) => [x * 0.55 + 3, y * 0.55 - 2] as Pt), at, deg - 6, kk, side))} fill={mix(wc, '#ffffff', 0.45)} opacity={0.7} />
        {spot(42, -36, 7.5)}{spot(30, 26, 5)}
        {st >= 2 && <path d={sparkleAt(place([[22, -30]], at, deg - 6, kk, side)[0], 4)} fill="#ffffff" />}
      </g>;
    } else if (L.wings === 'bat') {
      const p = place(W_BAT, at, deg, kk, side);
      T(c, p);
      const bc = mix(pal.P, '#3a2d58', 0.35);
      shapes.push({ d: smooth(p, true, 0.6), fill: bc, dark: mix(bc, '#1a1030', 0.3), rim: pal.Al, shade: 0.5 });
      const knuckle = place([[30, -42]], at, deg, kk, side)[0];
      extra = <g stroke={pal.line} strokeOpacity={0.5} strokeWidth={1.4} fill="none" strokeLinecap="round">
        {[[52, -32], [38, -20], [22, -10]].map(([x, y], i) => { const q = place([[x, y]], at, deg, kk, side)[0]; return <path key={i} d={`M${r1(knuckle[0])},${r1(knuckle[1])} L${r1(q[0])},${r1(q[1])}`} />; })}
      </g>;
    } else if (L.wings === 'crystal') {
      for (const [i, [d, len]] of ([[30, 46], [58, 38], [84, 28]] as const).entries()) {
        const s = crystal(c, at, (deg + d) * side, 7.5 * kk, len * kk);
        if (far) s[0] = { ...s[0], fill: mix(pal.A, pal.Pd, 0.35) };
        shapes.push(...s);
        void i;
      }
    }
    out.push({ key: `wing${side}`, shapes, extra, anim: { cls: side > 0 ? 'cvc-flap' : 'cvc-flapL', o: at, delay: far ? 0.2 : 0 } });
  }
  return out;
}

// ------------------------------------------------------------------ feet / legs / arms
export function feet(c: Ctx, layer: 'far' | 'near' | 'arms'): Node[] {
  const { a, t, pal, L, mood } = c;
  if (t.manta) return [];
  const b = a.body;
  if (t.jelly) {
    if (layer !== 'far') return [];
    const shapes: Shape[] = [];
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = b.cx - b.rx * 0.6 + (i / (n - 1)) * b.rx * 1.2;
      const y0 = b.cy + b.ry * 0.5;
      const len = 30 + (i % 2) * 8 + c.R() * 6;
      const p: Pt[] = [[x, y0], [x + 4, y0 + len * 0.35], [x - 4, y0 + len * 0.7], [x + 2, y0 + len]];
      T(c, p);
      shapes.push({ d: smooth(p, false), fill: i % 2 ? pal.A : mix(pal.P, pal.A, 0.4), stroke: 5.5, line: 0 });
    }
    return [{ key: 'tentacles', shapes, anim: { cls: 'cvc-sway', o: [b.cx, b.cy + b.ry * 0.5] } }];
  }
  if (t.lava) {
    if (layer !== 'near') return [];
    const shapes: Shape[] = [];
    for (const [dx, len, w] of [[-0.62, 10, 8], [-0.18, 14, 9], [0.42, 9, 7.5]] as const) {
      const x = b.cx + dx * b.rx, y = b.cy + b.ry * 0.9;
      T(c, [[x, y + len]]);
      shapes.push(shP(c, smooth([[x - w, y - 6], [x - w * 0.8, y + len * 0.6], [x, y + len], [x + w * 0.8, y + len * 0.6], [x + w, y - 6]]), 0.4, { line: 0 }));
    }
    return [{ key: 'drips', shapes }];
  }
  if (a.kind === 'long') {
    if (layer === 'arms') return [];
    const xs = [b.cx - b.rx * 0.5, a.head.cx - 8];
    const shapes: Shape[] = [];
    for (const x0 of xs) {
      const x = layer === 'far' ? x0 + 9 : x0 - 3;
      const top = b.cy + b.ry * 0.2, bot = a.ground - 2;
      T(c, [[x - 10, bot]]);
      const d = smooth([[x - 9, top], [x - 10, bot - 6], [x - 6, bot], [x + 7, bot], [x + 10, bot - 6], [x + 9, top]]);
      shapes.push(layer === 'far' ? { d, fill: pal.Pd, dark: mix(pal.Pd, '#1a1030', 0.2), rim: pal.Pd, shade: 0.3 } : shP(c, d, 0.4));
    }
    const toes = layer === 'near' ? <g stroke={pal.line} strokeWidth={1.3} strokeLinecap="round" opacity={0.55}>{xs.map((x0) => { const x = x0 - 3, y = a.ground - 2; return <path key={x} d={`M${r1(x - 2.5)},${r1(y)} l0,-4 M${r1(x + 2.5)},${r1(y)} l0,-4`} />; })}</g> : null;
    return [{ key: `legs-${layer}`, shapes, extra: toes }];
  }
  if (layer === 'far') return [];
  const bottom = b.cy + b.ry;
  if (layer === 'arms') {
    if (t.bird || t.owl || t.jelly || L.wings !== 'none' && (L.body === 'round' || L.body === 'tiny') && t.bird) return [];
    if (t.crab) {
      const shapes: Shape[] = [];
      for (const side of [-1, 1]) {
        const cx = b.cx + side * b.rx * 0.78, cy = b.cy + b.ry * 0.25;
        const claw: Pt[] = [[-8, 6], [-12, -6], [-8, -16], [0, -20], [4, -14], [-1, -9], [6, -8], [10, -2], [6, 6]];
        const p = place(claw, [cx, cy], side * -14, 1.05, side);
        T(c, p);
        shapes.push({ d: smooth(p, true, 0.8), fill: gid(c, 'A'), dark: pal.Ad, rim: pal.Al, shade: 0.4 });
      }
      return [{ key: 'claws', shapes }];
    }
    const up = mood === 'excited' || mood === 'happy' ? -1 : 0;
    const shapes: Shape[] = [];
    if (a.kind === 'tall') {
      for (const side of [-1, 1]) {
        const cx = b.cx + side * (b.rx * 0.78), cy = b.cy - b.ry * 0.2 + up * 8;
        shapes.push(shP(c, ellipseRot(cx, cy, 8, 12.5, side * (up ? -40 : 22)), 0.35));
      }
    } else {
      for (const side of [-1, 1]) {
        const cx = b.cx + side * b.rx * 0.5, cy = b.cy + b.ry * 0.5 + up * 6;
        shapes.push(shP(c, ellipseRot(cx, cy, L.body === 'tiny' ? 7 : 9, L.body === 'tiny' ? 6 : 7.5, side * -20), 0.3));
      }
    }
    return [{ key: 'arms', shapes }];
  }
  // near: paws
  const shapes: Shape[] = [];
  let toes: ReactNode = null;
  if (t.bird || t.owl) {
    const fc = pal.beak;
    for (const side of [-1, 1]) {
      const x = b.cx + side * b.rx * 0.32, y = a.ground - 3;
      T(c, [[x, y + 2]]);
      shapes.push({ d: `M${r1(x)},${r1(bottom - 4)} L${r1(x)},${r1(y)} M${r1(x)},${r1(y)} l-5,2.5 M${r1(x)},${r1(y)} l5,2.5 M${r1(x)},${r1(y)} l0,3.5`, fill: fc, stroke: 3.4, line: 0 });
    }
  } else {
    const spread = a.kind === 'tall' ? 16 : b.rx * 0.38;
    const rx = a.kind === 'tall' ? 11 : L.body === 'tiny' ? 9 : t.shroom ? 13 : 11.5;
    for (const side of [-1, 1]) {
      const x = b.cx + side * spread + (a.fx - 100) * 0.3, y = a.ground - 6;
      T(c, [[x - rx, y + 6], [x + rx, y + 6]]);
      shapes.push(shP(c, ellipse(x, y, rx, 7), 0.3));
    }
    toes = <g stroke={pal.line} strokeWidth={1.3} strokeLinecap="round" opacity={0.5}>{[-1, 1].map((side) => { const x = b.cx + side * spread + (a.fx - 100) * 0.3, y = a.ground - 1.5; return <path key={side} d={`M${r1(x - 3)},${r1(y)} l0,-3.6 M${r1(x + 3)},${r1(y)} l0,-3.6`} />; })}</g>;
  }
  return [{ key: 'paws', shapes, extra: toes }];
}

export function ellipseRot(cx: number, cy: number, rx: number, ry: number, deg: number): string {
  const pts: Pt[] = Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return [Math.cos(t) * rx, Math.sin(t) * ry] as Pt; });
  return smooth(place(pts, [cx, cy], deg));
}

// ------------------------------------------------------------------ species-flavoured extras
/** Things behind the body: shells, spines, mane, wool. */
export function backExtras(c: Ctx): Node[] {
  const { a, t, pal, st, L } = c;
  const b = a.body;
  const out: Node[] = [];
  if (t.turtle) {
    const sh = { cx: b.cx - 6, cy: b.cy - b.ry * 0.34, rx: b.rx * 1.04, ry: b.ry * 0.86 };
    T(c, [[sh.cx - sh.rx, sh.cy - sh.ry], [sh.cx + sh.rx, sh.cy]]);
    const shellCol = mix(pal.S, pal.A, 0.45);
    const shapes: Shape[] = [{ d: blob(sh.cx, sh.cy, sh.rx, sh.ry), fill: gid(c, 'Sh'), dark: mix(shellCol, '#4a3a8f', 0.3), rim: '#ffffff', shade: 0.8 }];
    const gems: Shape[] = [];
    const n = st === 1 ? 3 : st === 2 ? 5 : 7;
    for (let i = 0; i < n; i++) {
      const ang = -50 + (i / Math.max(1, n - 1)) * 100;
      const p = onEllipse(sh.cx, sh.cy, sh.rx * 0.82, sh.ry * 0.86, ang);
      gems.push(...crystal(c, p, ang * 0.7, (5.5 + (i % 2) * 1.5) * (1 + (st - 1) * 0.1), (16 + (i % 2 ? 0 : 8) + st * 3)));
    }
    const plates = <g fill="none" stroke={pal.line} strokeOpacity={0.3} strokeWidth={1.4}>
      <path d={smooth([[sh.cx - sh.rx * 0.5, sh.cy - sh.ry * 0.2], [sh.cx, sh.cy - sh.ry * 0.5], [sh.cx + sh.rx * 0.5, sh.cy - sh.ry * 0.2]], false)} />
      <path d={smooth([[sh.cx - sh.rx * 0.85, sh.cy + sh.ry * 0.05], [sh.cx - sh.rx * 0.5, sh.cy - sh.ry * 0.2], [sh.cx - sh.rx * 0.35, sh.cy - sh.ry * 0.75]], false)} />
      <path d={smooth([[sh.cx + sh.rx * 0.85, sh.cy + sh.ry * 0.05], [sh.cx + sh.rx * 0.5, sh.cy - sh.ry * 0.2], [sh.cx + sh.rx * 0.35, sh.cy - sh.ry * 0.75]], false)} />
    </g>;
    out.push({ key: 'gems', shapes: gems });
    out.push({ key: 'shell', shapes, extra: plates });
  }
  if (t.crab) {
    const sx = b.cx - b.rx * 0.42, sy = b.cy - b.ry * 0.55, r = b.ry * 0.95;
    T(c, [[sx - r, sy - r], [sx + r, sy + r * 0.5]]);
    const spiral: Pt[] = [];
    for (let i = 0; i < 28; i++) { const tt = i / 27, ang = tt * Math.PI * 3.4, rr = r * 0.85 * (1 - tt * 0.82); spiral.push([sx + Math.cos(ang + 2.2) * rr, sy + Math.sin(ang + 2.2) * rr]); }
    out.push({
      key: 'shell', shapes: [{ d: smooth(place([[0, -r], [r * 0.8, -r * 0.6], [r, 0.1 * r], [r * 0.7, r * 0.8], [0, r], [-r * 0.8, r * 0.6], [-r, -0.1 * r], [-r * 0.6, -r * 0.8]], [sx, sy], 0)), fill: gid(c, 'Sh'), dark: mix(pal.S, pal.Ad, 0.45), rim: '#ffffff', shade: 0.9 }],
      extra: <g>
        <path d={smooth(spiral, false)} fill="none" stroke={pal.A} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
        <path d={smooth(spiral, false)} fill="none" stroke={pal.line} strokeOpacity={0.35} strokeWidth={1.3} strokeLinecap="round" transform="translate(2.5,2.5)" />
      </g>,
    });
  }
  if (t.hog) {
    const shapes: Shape[] = [];
    const tips: Pt[] = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const ang = -115 + (i / (n - 1)) * 230;
      const base = onEllipse(b.cx, b.cy + 4, b.rx * 0.9, b.ry * 0.9, ang);
      const tip = onEllipse(b.cx, b.cy + 4, b.rx * 1.22, b.ry * 1.3, ang);
      const nx = Math.cos((ang * Math.PI) / 180) * 9, ny = Math.sin((ang * Math.PI) / 180) * 9;
      T(c, [tip]);
      tips.push(tip);
      shapes.push({ d: smooth([[base[0] - nx, base[1] - ny], tip, [base[0] + nx, base[1] + ny]], true, 0.4), fill: pal.Pd, dark: mix(pal.Pd, '#1a1030', 0.25), rim: pal.A, shade: 0.35 });
    }
    out.push({ key: 'spines', shapes, extra: <g>{tips.map((p, i) => <circle key={i} className="cvc-pulse" style={{ animationDelay: `${i * 0.21}s` }} cx={r1(p[0])} cy={r1(p[1])} r={3.4} fill={mix(pal.A, '#ffe066', 0.4)} />)}</g> });
  }
  if (st === 3 && a.kind !== 'blob') {
    const h = a.head;
    const pts: Pt[] = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const ang = 40 + (i / (n - 1)) * 280;
      const rr = i % 2 ? 1.08 : 1.3;
      pts.push(onEllipse(h.cx - 2, h.cy + 6, h.rx * rr, h.ry * rr, ang));
    }
    T(c, pts);
    const maneCol = mix(pal.A, pal.P, 0.35);
    out.push({ key: 'mane', shapes: [{ d: smooth(pts, true, 0.7), fill: maneCol, dark: mix(maneCol, '#7a3a6a', 0.3), rim: pal.Al, shade: 0.7 }] });
  }
  if (t.sheep) {
    const shapes: Shape[] = [];
    const n = 15;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 360 + 12;
      const p = onEllipse(b.cx, b.cy, b.rx * 0.86, b.ry * 0.84, ang);
      const r = b.rx * (0.24 + ((i * 7) % 3) * 0.02);
      T(c, [[p[0] - r, p[1] - r], [p[0] + r, p[1] + r]]);
      shapes.push(shP(c, circle(p[0], p[1], r), 0.35, { line: 0 }));
    }
    out.push({ key: 'wool', shapes });
  }
  void L;
  return out;
}

/** Things drawn over the head/body top: mushroom cap, crests, tufts, sheep face, owl disc. */
export function frontExtras(c: Ctx): Node[] {
  const { a, t, pal, st } = c;
  const out: Node[] = [];
  const h = a.head;
  if (t.shroom) {
    const top = a.headTop[1];
    const w = h.rx * 1.08, capY = top + h.ry * 0.36;
    const cap: Pt[] = [[h.cx - w, capY + 4], [h.cx - w * 0.92, capY - h.ry * 0.3], [h.cx - w * 0.5, top - h.ry * 0.22], [h.cx, top - h.ry * 0.3], [h.cx + w * 0.5, top - h.ry * 0.22], [h.cx + w * 0.92, capY - h.ry * 0.3], [h.cx + w, capY + 4], [h.cx + w * 0.5, capY + 9], [h.cx, capY + 10], [h.cx - w * 0.5, capY + 9]];
    T(c, cap);
    const n = st + 3;
    out.push({
      key: 'cap', shapes: [{ d: smooth(cap), fill: gid(c, 'A'), dark: pal.Ad, rim: pal.Al, shade: 0.9 }],
      extra: <g>
        {Array.from({ length: n }, (_, i) => { const x = h.cx - w * 0.6 + (i / (n - 1)) * w * 1.2; const y = capY - h.ry * 0.28 + (i % 2 ? 8 : -4) * (1 - Math.abs(i / (n - 1) - 0.5)); return <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={i % 2 ? 5 : 7} ry={i % 2 ? 4 : 5.5} fill={pal.S} opacity={0.95} />; })}
        <path d={smooth([[h.cx - w * 0.85, capY + 2], [h.cx, capY + 8], [h.cx + w * 0.85, capY + 2]], false)} fill="none" stroke={pal.line} strokeOpacity={0.3} strokeWidth={1.4} />
      </g>,
    });
  }
  if (t.bird) {
    const top = a.headTop;
    const tuft: Pt[] = [[-6, 4], [-8, -8], [-3, -16], [2, -10], [5, -18], [9, -10], [6, 4]];
    const p = place(tuft, [top[0] + 2, top[1] + 6], 8, 1 + (st - 1) * 0.3);
    T(c, p);
    out.push({ key: 'tuft', shapes: [shP(c, smooth(p, true, 0.6), 0.3)] });
  }
  if (st >= 2 && a.kind === 'tall' && !t.bird) {
    const nk = a.neck;
    const pts: Pt[] = [];
    for (let i = 0; i <= 8; i++) { const x = nk.x - nk.w * 0.55 + (i / 8) * nk.w * 1.1; pts.push([x, nk.y + (i % 2 ? 12 : 3)]); }
    pts.push([nk.x + nk.w * 0.4, nk.y - 4], [nk.x - nk.w * 0.4, nk.y - 4]);
    out.push({ key: 'ruff', shapes: [shS(c, smooth(pts, true, 0.5), 0.3)] });
  }
  return out;
}

export function crestGem(c: Ctx): ReactNode {
  const { a, pal } = c;
  const x = a.fx, y = a.fy - a.ery - 12;
  return <g>
    <circle className="cvc-pulse" cx={r1(x)} cy={r1(y)} r={9} fill={`url(#${c.id}-glow)`} />
    <path d={poly([[x, y - 7], [x + 5, y], [x, y + 6], [x - 5, y]])} fill={pal.A} stroke={pal.line} strokeWidth={1.3} strokeLinejoin="round" />
    <path d={poly([[x, y - 7], [x + 5, y], [x, y]])} fill="#ffffff" opacity={0.55} />
  </g>;
}
export { star };
