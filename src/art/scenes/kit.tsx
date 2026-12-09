// Shared drawing helpers for the procedural painted scenes (pure SVG, deterministic, no loops).
import type { CSSProperties, ReactNode } from 'react';

/** Deterministic PRNG so scenes look identical on every render. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth closed path through points (Catmull-Rom → cubic Bézier). */
export function smooth(pts: [number, number][], close = false) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return close ? d + 'Z' : d;
}

/** A rolling ridge filled down to the bottom of the layer. */
export function ridge(seed: number, o: { w?: number; h: number; y: number; amp: number; n?: number; sharp?: boolean }) {
  const r = rng(seed), w = o.w ?? 1600, n = o.n ?? 9;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) pts.push([(i / n) * (w + 200) - 100, o.y + (r() - 0.5) * 2 * o.amp]);
  if (o.sharp) return `M-100,${o.h} ` + pts.map((p) => `L${p[0].toFixed(0)},${p[1].toFixed(0)}`).join(' ') + ` L${w + 100},${o.h} Z`;
  return smooth(pts).replace(/^M/, `M-100,${o.h} L`) + ` L${w + 100},${o.h} Z`;
}

/** Points along a ridge (for planting trees/crystals on it). */
export function scatter(seed: number, count: number, x0: number, x1: number, y0: number, y1: number) {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => ({ x: x0 + ((i + 0.15 + r() * 0.7) / count) * (x1 - x0), y: y0 + r() * (y1 - y0), r: r(), i }));
}

/** A cloud puff made of overlapping circles. */
export function Cloud({ x, y, s = 1, fill = '#fff', shade, opacity = 1 }: { x: number; y: number; s?: number; fill?: string; shade?: string; opacity?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {shade && <ellipse cx="0" cy="22" rx="118" ry="20" fill={shade} />}
      <circle cx="-62" cy="6" r="34" fill={fill} />
      <circle cx="-18" cy="-16" r="46" fill={fill} />
      <circle cx="36" cy="-6" r="40" fill={fill} />
      <circle cx="78" cy="10" r="28" fill={fill} />
      <rect x="-96" y="6" width="196" height="30" rx="15" fill={fill} />
    </g>
  );
}

/** Pine tree silhouette. */
export function Pine({ x, y, h, fill, shade }: { x: number; y: number; h: number; fill: string; shade?: string }) {
  const w = h * 0.42;
  const tiers = [0, 0.3, 0.56];
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-h * 0.03} y={-h * 0.16} width={h * 0.06} height={h * 0.18} fill={shade ?? fill} />
      {tiers.map((t, i) => {
        const top = -h * (0.52 + t * 0.85), bw = w * (1 - t * 0.55), by = -h * (0.12 + t * 0.85);
        return <path key={i} d={`M${-bw},${by} Q0,${by + 10} ${bw},${by} L${bw * 0.15},${top + 6} Q0,${top - 4} ${-bw * 0.15},${top + 6} Z`} fill={fill} />;
      })}
      {shade && tiers.map((t, i) => {
        const top = -h * (0.52 + t * 0.85), bw = w * (1 - t * 0.55), by = -h * (0.12 + t * 0.85);
        return <path key={`s${i}`} d={`M0,${by + 4} L${bw},${by} L${bw * 0.15},${top + 6} Q0,${top} 0,${top + 10} Z`} fill={shade} opacity=".45" />;
      })}
    </g>
  );
}

/** Round storybook tree. */
export function RoundTree({ x, y, h, fill, trunk, light }: { x: number; y: number; h: number; fill: string; trunk: string; light?: string }) {
  const r = h * 0.3;
  return (
    <g transform={`translate(${x},${y})`}>
      <path d={`M${-h * 0.04},0 Q${-h * 0.02},${-h * 0.4} ${-h * 0.05},${-h * 0.55} L${h * 0.05},${-h * 0.55} Q${h * 0.02},${-h * 0.4} ${h * 0.05},0 Z`} fill={trunk} />
      <circle cx={-r * 0.6} cy={-h * 0.6} r={r * 0.8} fill={fill} />
      <circle cx={r * 0.65} cy={-h * 0.62} r={r * 0.75} fill={fill} />
      <circle cx="0" cy={-h * 0.78} r={r} fill={fill} />
      {light && <circle cx={-r * 0.3} cy={-h * 0.86} r={r * 0.5} fill={light} opacity=".55" />}
    </g>
  );
}

/** Faceted crystal spire (left face light, right face shaded). */
export function Crystal({ x, y, h, w, tilt = 0, light, mid, dark }: { x: number; y: number; h: number; w: number; tilt?: number; light: string; mid: string; dark: string }) {
  const hw = w / 2;
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt})`}>
      <path d={`M${-hw},0 L${-hw},${-h * 0.72} L0,${-h} L0,${-h * 0.1} Z`} fill={light} />
      <path d={`M0,${-h * 0.1} L0,${-h} L${hw},${-h * 0.72} L${hw},0 Z`} fill={mid} />
      <path d={`M${hw * 0.35},${-h * 0.05} L${hw * 0.35},${-h * 0.8} L${hw},${-h * 0.72} L${hw},0 Z`} fill={dark} opacity=".55" />
      <path d={`M${-hw * 0.7},${-h * 0.2} L${-hw * 0.7},${-h * 0.66}`} stroke="#fff" strokeWidth={Math.max(2, w * 0.06)} strokeLinecap="round" opacity=".7" />
    </g>
  );
}

/** Soft radial glow blob. */
export function GlowDot({ x, y, r, color, id }: { x: number; y: number; r: number; color: string; id: string }) {
  return <circle cx={x} cy={y} r={r} fill={`url(#${id})`} style={{ color }} />;
}

/** One absolutely-positioned SVG layer, anchored to the bottom, with pointer parallax depth. */
export function Layer({ depth = 0, height = '60%', vh = 600, vw = 1600, children, className, style, align = 'xMidYMax slice', top }:
  { depth?: number; height?: string; vh?: number; vw?: number; children: ReactNode; className?: string; style?: CSSProperties; align?: string; top?: boolean }) {
  return (
    <svg aria-hidden className={`cv-layer absolute left-[-3%] w-[106%] ${top ? 'top-0' : 'bottom-0'} ${className ?? ''}`}
      style={{ height, ['--d' as string]: depth, ...style }} viewBox={`0 0 ${vw} ${vh}`} preserveAspectRatio={align}>
      {children}
    </svg>
  );
}

/** Full-cover sky made of CSS gradients (fills any aspect ratio). */
export function Sky({ stops, glow }: { stops: string; glow?: string }) {
  return (
    <div className="absolute inset-0" style={{ background: glow ? `${glow}, linear-gradient(180deg, ${stops})` : `linear-gradient(180deg, ${stops})` }} />
  );
}

/** Painterly finishing: warm light wash, vignette and paper grain. */
export function Finish({ vignette = 0.28, warm = 'rgba(255,214,150,.0)', grain = 0.1 }: { vignette?: number; warm?: string; grain?: number }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(130% 95% at 50% 40%, transparent 55%, rgba(20,16,40,${vignette}) 100%)` }} />
      <div className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ background: warm }} />
      <div className="cv-scene-grain pointer-events-none absolute inset-0" style={{ opacity: grain }} />
    </>
  );
}

/** Radial gradient defs: transparent fade of currentColor-free explicit colour. */
export function RadialDef({ id, color, inner = 0.9 }: { id: string; color: string; inner?: number }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor={color} stopOpacity={inner} />
      <stop offset=".45" stopColor={color} stopOpacity={inner * 0.35} />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient>
  );
}
export function LinearDef({ id, stops, x2 = 0, y2 = 1 }: { id: string; stops: [number, string, number?][]; x2?: number; y2?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      {stops.map(([o, c, op], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={op ?? 1} />)}
    </linearGradient>
  );
}

/** One full-cover portrait SVG (600×1000) anchored to the bottom; the central ~490 units are always visible on phones. */
export function Room({ children, depth = 0, className }: { children: ReactNode; depth?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 600 1000" preserveAspectRatio="xMidYMax slice" className={`cv-layer absolute inset-0 h-full w-full ${className ?? ''}`} style={{ ['--d' as string]: depth }}>
      {children}
    </svg>
  );
}
