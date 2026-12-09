// Path helpers: everything is emitted as SVG path data so shapes can be outlined, clipped and shaded uniformly.
export type Pt = [number, number];
export const r1 = (n: number) => Math.round(n * 10) / 10;
const P = (p: Pt) => `${r1(p[0])},${r1(p[1])}`;

/** Catmull-Rom spline through points → cubic Bézier path. */
export function smooth(pts: Pt[], closed = true, t = 1): string {
  const n = pts.length;
  if (n < 2) return '';
  let d = `M${P(pts[0])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = closed ? pts[(i + 2) % n] : pts[Math.min(n - 1, i + 2)];
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * t, p1[1] + ((p2[1] - p0[1]) / 6) * t];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * t, p2[1] - ((p3[1] - p1[1]) / 6) * t];
    d += ` C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return closed ? d + 'Z' : d;
}
export const poly = (pts: Pt[]) => `M${pts.map(P).join(' L')}Z`;
export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${r1(cx - rx)},${r1(cy)} A${r1(rx)},${r1(ry)} 0 1 0 ${r1(cx + rx)},${r1(cy)} A${r1(rx)},${r1(ry)} 0 1 0 ${r1(cx - rx)},${r1(cy)}Z`;
}
export const circle = (cx: number, cy: number, r: number) => ellipse(cx, cy, r, r);

/** Mochi blob: narrower top, widest a little below centre, soft flat-ish bottom. */
export function blob(cx: number, cy: number, rx: number, ry: number, squash = 0): string {
  const top = cy - ry, bot = cy + ry, mid = cy + ry * 0.14;
  const k = 0.6 + squash;
  return `M${r1(cx)},${r1(top)} C${r1(cx + rx * k)},${r1(top)} ${r1(cx + rx)},${r1(cy - ry * 0.48)} ${r1(cx + rx)},${r1(mid)}`
    + ` C${r1(cx + rx)},${r1(cy + ry * 0.74)} ${r1(cx + rx * 0.7)},${r1(bot)} ${r1(cx)},${r1(bot)}`
    + ` C${r1(cx - rx * 0.7)},${r1(bot)} ${r1(cx - rx)},${r1(cy + ry * 0.74)} ${r1(cx - rx)},${r1(mid)}`
    + ` C${r1(cx - rx)},${r1(cy - ry * 0.48)} ${r1(cx - rx * k)},${r1(top)} ${r1(cx)},${r1(top)}Z`;
}

/** n-pointed star (inner ratio ir), rounded slightly by smoothing is NOT applied (crisp). */
export function star(cx: number, cy: number, r: number, n = 5, ir = 0.48, rot = -90): string {
  const pts: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rr = i % 2 ? r * ir : r;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return poly(pts);
}
/** Soft rounded star via smoothing alternate points. */
export function softStar(cx: number, cy: number, r: number, n = 5, ir = 0.5, rot = -90): string {
  const pts: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rr = i % 2 ? r * ir : r;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return smooth(pts, true, 0.35);
}
/** 4-point sparkle. */
export function sparkle(cx: number, cy: number, r: number): string {
  const q = r * 0.22;
  return `M${r1(cx)},${r1(cy - r)} Q${r1(cx + q)},${r1(cy - q)} ${r1(cx + r)},${r1(cy)} Q${r1(cx + q)},${r1(cy + q)} ${r1(cx)},${r1(cy + r)} Q${r1(cx - q)},${r1(cy + q)} ${r1(cx - r)},${r1(cy)} Q${r1(cx - q)},${r1(cy - q)} ${r1(cx)},${r1(cy - r)}Z`;
}
export function heart(cx: number, cy: number, s: number): string {
  // s ≈ half width
  return `M${r1(cx)},${r1(cy + s * 0.9)} C${r1(cx - s * 1.5)},${r1(cy - s * 0.1)} ${r1(cx - s * 0.75)},${r1(cy - s * 1.15)} ${r1(cx)},${r1(cy - s * 0.45)}`
    + ` C${r1(cx + s * 0.75)},${r1(cy - s * 1.15)} ${r1(cx + s * 1.5)},${r1(cy - s * 0.1)} ${r1(cx)},${r1(cy + s * 0.9)}Z`;
}
export function drop(cx: number, cy: number, s: number): string {
  return `M${r1(cx)},${r1(cy - s * 1.4)} C${r1(cx + s * 0.4)},${r1(cy - s * 0.6)} ${r1(cx + s)},${r1(cy - s * 0.1)} ${r1(cx + s)},${r1(cy + s * 0.35)}`
    + ` A${r1(s)},${r1(s)} 0 0 1 ${r1(cx - s)},${r1(cy + s * 0.35)} C${r1(cx - s)},${r1(cy - s * 0.1)} ${r1(cx - s * 0.4)},${r1(cy - s * 0.6)} ${r1(cx)},${r1(cy - s * 1.4)}Z`;
}

export function rot(p: Pt, deg: number, o: Pt = [0, 0]): Pt {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const x = p[0] - o[0], y = p[1] - o[1];
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
}
/** Map local points: scale, rotate (deg), translate. */
export function place(pts: Pt[], at: Pt, deg = 0, k = 1, mirror = 1): Pt[] {
  return pts.map((p) => { const q = rot([p[0] * k * mirror, p[1] * k], deg * mirror); return [q[0] + at[0], q[1] + at[1]]; });
}
/** Point on an ellipse by angle measured clockwise from the top (deg). */
export function onEllipse(cx: number, cy: number, rx: number, ry: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  return [cx + rx * Math.sin(a), cy - ry * Math.cos(a)];
}
