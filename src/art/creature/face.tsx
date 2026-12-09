// Face: cheek/muzzle patches, big glossy eyes, brows, nose, mouth, blush, whiskers — all mood-aware.
import type { ReactNode } from 'react';
import { mix } from './color';
import { heart, sparkle, smooth, r1, type Pt } from './geom';
import type { Ctx } from './parts';

type EyeMode = 'open' | 'arc' | 'closed' | 'heart' | 'sparkle' | 'teary';
const MODE: Record<string, EyeMode> = { happy: 'arc', proud: 'arc', sleepy: 'closed', affectionate: 'heart', excited: 'sparkle', sad: 'teary', hungry: 'sparkle', curious: 'open', neutral: 'open' };
const MOUTH_DARK = '#6b2440', TONGUE = '#ff7d9c';

export function FacePatches({ c }: { c: Ctx }): ReactNode {
  const { a, t, pal, L } = c;
  const { fx, fy, sp, mouthY, ery } = a;
  if (t.sheep) return <ellipse cx={r1(fx)} cy={r1(fy + 6)} rx={r1(sp * 1.78)} ry={r1(sp * 1.55)} fill={`url(#${c.id}-S)`} stroke={pal.line} strokeWidth={1.6} />;
  if (t.owl) return <g fill={`url(#${c.id}-S)`} stroke={pal.line} strokeWidth={1.4}>
    <path d={smooth([[fx, fy - ery * 1.7], [fx + sp + ery * 1.45, fy - ery * 1.15], [fx + sp + ery * 1.5, fy + ery * 0.9], [fx + sp * 0.5, fy + ery * 1.7], [fx, fy + ery * 1.25], [fx - sp * 0.5, fy + ery * 1.7], [fx - sp - ery * 1.5, fy + ery * 0.9], [fx - sp - ery * 1.45, fy - ery * 1.15]], true, 0.9)} />
  </g>;
  if (L.ears === 'cat' && t.mammal) {
    return <g fill={pal.S}>
      <ellipse cx={r1(fx - sp * 0.6)} cy={r1(mouthY - 1)} rx={r1(sp * 0.88)} ry={r1(sp * 0.62)} />
      <ellipse cx={r1(fx + sp * 0.6)} cy={r1(mouthY - 1)} rx={r1(sp * 0.88)} ry={r1(sp * 0.62)} />
    </g>;
  }
  if ((L.ears === 'bunny' || L.ears === 'round') && t.mammal) return <ellipse cx={r1(fx)} cy={r1(mouthY - 2)} rx={r1(sp * 0.74)} ry={r1(sp * 0.52)} fill={pal.S} />;
  return null;
}

export function Face({ c, blinkDelay, animate }: { c: Ctx; blinkDelay: number; animate: boolean }): ReactNode {
  const { a, t, pal, mood, L, id } = c;
  const { fx, fy, sp, erx, ery, mouthY } = a;
  const mk = sp / 20;
  const skin = t.sheep || t.owl ? mix(pal.S, '#ffffff', 0.1) : mix(pal.P, pal.Pl, 0.35);
  const mode = MODE[mood] ?? 'open';
  const style = mode === 'sparkle' ? 'sparkle' : mode === 'teary' ? 'round' : L.eyes;
  const line = pal.line;
  const eyes: [number, number, number, number][] = [[fx - sp, fy, 0.96, -1], [fx + sp, fy, 1.04, 1]];

  const eye = ([cx, cy, s, side]: [number, number, number, number], i: number) => {
    const rx = erx * s, ry = ery * s * (style === 'sparkle' ? 1.06 : 1);
    if (mode === 'arc') return <path key={i} d={`M${r1(cx - rx)},${r1(cy + ry * 0.3)} Q${r1(cx)},${r1(cy - ry * 1.05)} ${r1(cx + rx)},${r1(cy + ry * 0.3)}`} fill="none" stroke={line} strokeWidth={r1(Math.max(2.6, rx * 0.36))} strokeLinecap="round" />;
    if (mode === 'closed') return <g key={i} fill="none" stroke={line} strokeWidth={r1(Math.max(2.4, rx * 0.32))} strokeLinecap="round">
      <path d={`M${r1(cx - rx)},${r1(cy)} Q${r1(cx)},${r1(cy + ry * 0.65)} ${r1(cx + rx)},${r1(cy)}`} />
      <path d={`M${r1(cx + side * rx * 0.95)},${r1(cy + ry * 0.1)} l${r1(side * 3)},${r1(2.5)}`} strokeWidth={1.8} />
    </g>;
    if (mode === 'heart') return <g key={i} className={animate ? 'cvc-pulse' : undefined}>
      <path d={heart(cx, cy + 1, rx * 1.2)} fill="#ff4f8b" stroke={line} strokeWidth={1.6} strokeLinejoin="round" />
      <ellipse cx={r1(cx - rx * 0.45)} cy={r1(cy - ry * 0.2)} rx={r1(rx * 0.28)} ry={r1(rx * 0.2)} fill="#ffffff" opacity={0.9} transform={`rotate(-30 ${r1(cx - rx * 0.45)} ${r1(cy - ry * 0.2)})`} />
    </g>;
    const out: ReactNode[] = [
      <ellipse key="b" cx={r1(cx)} cy={r1(cy)} rx={r1(rx)} ry={r1(ry)} fill={`url(#${id}-eye)`} />,
      <ellipse key="l" cx={r1(cx)} cy={r1(cy + ry * 0.44)} rx={r1(rx * 0.62)} ry={r1(ry * 0.3)} fill={mode === 'teary' ? '#bfe8ff' : pal.eyeLow} opacity={mode === 'teary' ? 0.95 : 0.7} />,
    ];
    if (style === 'sparkle') {
      out.push(<path key="h" d={sparkle(cx + rx * 0.22, cy - ry * 0.3, rx * 0.68)} fill="#ffffff" />);
      out.push(<circle key="h2" cx={r1(cx + rx * 0.52)} cy={r1(cy + ry * 0.12)} r={r1(rx * 0.12)} fill="#ffffff" />);
    } else {
      out.push(<ellipse key="h" cx={r1(cx + rx * 0.28)} cy={r1(cy - ry * 0.36)} rx={r1(rx * (mode === 'teary' ? 0.48 : 0.4))} ry={r1(ry * (mode === 'teary' ? 0.4 : 0.33))} fill="#ffffff" />);
    }
    out.push(<circle key="h3" cx={r1(cx - rx * 0.36)} cy={r1(cy + ry * 0.3)} r={r1(rx * (mode === 'teary' ? 0.24 : 0.17))} fill="#ffffff" opacity={0.92} />);
    if (mode === 'open' && style === 'sleepy') {
      out.push(<path key="lid" d={`M${r1(cx - rx - 1.5)},${r1(cy - ry * 0.02)} Q${r1(cx)},${r1(cy - ry * 0.42)} ${r1(cx + rx + 1.5)},${r1(cy - ry * 0.02)} L${r1(cx + rx + 1.5)},${r1(cy - ry - 2)} L${r1(cx - rx - 1.5)},${r1(cy - ry - 2)}Z`} fill={skin} />);
      out.push(<path key="lidl" d={`M${r1(cx - rx - 0.5)},${r1(cy - ry * 0.02)} Q${r1(cx)},${r1(cy - ry * 0.42)} ${r1(cx + rx + 0.5)},${r1(cy - ry * 0.02)}`} fill="none" stroke={line} strokeWidth={2.2} strokeLinecap="round" />);
    }
    if (mode === 'open' && style === 'happy') {
      out.push(<ellipse key="lo" cx={r1(cx)} cy={r1(cy + ry * 1.12)} rx={r1(rx * 1.35)} ry={r1(ry * 0.62)} fill={skin} />);
      out.push(<path key="lol" d={`M${r1(cx - rx * 0.95)},${r1(cy + ry * 0.66)} Q${r1(cx)},${r1(cy + ry * 0.36)} ${r1(cx + rx * 0.95)},${r1(cy + ry * 0.66)}`} fill="none" stroke={line} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />);
    }
    if (mode === 'open' && style === 'fierce') {
      const inner = -side; // inner corner direction
      const yIn = cy - ry * 0.2, yOut = cy - ry * 0.82;
      const xIn = cx + inner * (rx + 1.5), xOut = cx - inner * (rx + 1.5);
      out.push(<path key="lid" d={`M${r1(xOut)},${r1(yOut)} L${r1(xIn)},${r1(yIn)} L${r1(xIn)},${r1(cy - ry - 3)} L${r1(xOut)},${r1(cy - ry - 3)}Z`} fill={skin} />);
      out.push(<path key="lidl" d={`M${r1(xOut)},${r1(yOut)} L${r1(xIn)},${r1(yIn)}`} stroke={line} strokeWidth={2.4} strokeLinecap="round" />);
    }
    if (style === 'sparkle' || style === 'happy' || style === 'sleepy') {
      out.push(<path key="lash" d={`M${r1(cx + side * rx * 0.78)},${r1(cy - ry * 0.62)} q${r1(side * 3)},${r1(-1.5)} ${r1(side * 5)},${r1(-4.5)}`} fill="none" stroke={line} strokeWidth={2} strokeLinecap="round" />);
    }
    return <g key={i} className={animate && (mode === 'open' || mode === 'sparkle') ? 'cvc-blink' : undefined} style={{ animationDelay: `${blinkDelay}s` }}>{out}</g>;
  };

  // brows
  const brows: ReactNode[] = [];
  const bw = 2.4;
  for (const [cx, cy, s, side] of eyes) {
    const rx = erx * s, ry = ery * s, inner = -side, top = cy - ry;
    if (mood === 'sad') brows.push(<path key={side} d={`M${r1(cx - inner * rx * 0.9)},${r1(top - 3)} Q${r1(cx)},${r1(top - 5)} ${r1(cx + inner * rx * 0.8)},${r1(top - 10)}`} fill="none" stroke={line} strokeWidth={bw} strokeLinecap="round" />);
    else if (mood === 'curious') brows.push(side > 0
      ? <path key={side} d={`M${r1(cx - rx * 0.8)},${r1(top - 8)} Q${r1(cx)},${r1(top - 15)} ${r1(cx + rx * 0.85)},${r1(top - 9)}`} fill="none" stroke={line} strokeWidth={bw} strokeLinecap="round" />
      : <path key={side} d={`M${r1(cx - rx * 0.7)},${r1(top - 4)} L${r1(cx + rx * 0.7)},${r1(top - 5)}`} fill="none" stroke={line} strokeWidth={bw} strokeLinecap="round" />);
    else if (mood === 'proud') brows.push(<path key={side} d={`M${r1(cx - rx * 0.8)},${r1(top - 4)} Q${r1(cx)},${r1(top - 9)} ${r1(cx + rx * 0.8)},${r1(top - 4)}`} fill="none" stroke={line} strokeWidth={2} strokeLinecap="round" />);
    else if (mood === 'neutral' && L.eyes === 'fierce') brows.push(<path key={side} d={`M${r1(cx - inner * rx * 0.95)},${r1(top - 9)} L${r1(cx + inner * rx * 0.75)},${r1(top - 3)}`} fill="none" stroke={line} strokeWidth={bw} strokeLinecap="round" />);
  }

  // blush
  const blushOp = mood === 'affectionate' ? 1 : mood === 'happy' || mood === 'excited' ? 0.9 : mood === 'sad' ? 0.45 : 0.7;
  const blush = eyes.map(([cx, cy, s, side]) => {
    const x = cx + side * erx * 0.55, y = cy + ery * s + 4 * mk;
    return <g key={side}>
      <ellipse cx={r1(x)} cy={r1(y)} rx={r1(8 * mk)} ry={r1(4.8 * mk)} fill={`url(#${id}-blush)`} opacity={blushOp} />
      {mood === 'affectionate' && <path d={`M${r1(x - 4)},${r1(y + 1.5)} l2,-3 M${r1(x)},${r1(y + 1.5)} l2,-3 M${r1(x + 4)},${r1(y + 1.5)} l2,-3`} stroke="#e8517f" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />}
    </g>;
  });

  // whiskers
  const whiskers = t.whiskers ? <g stroke={line} strokeWidth={1.3} strokeLinecap="round" opacity={0.45} fill="none">
    {[-1, 1].map((sd) => <g key={sd}>
      <path d={`M${r1(fx + sd * sp * 1.0)},${r1(mouthY - 4)} q${r1(sd * 6)},${-2} ${r1(sd * 13)},${-1}`} />
      <path d={`M${r1(fx + sd * sp * 1.0)},${r1(mouthY)} q${r1(sd * 6)},${1} ${r1(sd * 12)},${4}`} />
    </g>)}
  </g> : null;

  // nose
  const ny = (fy + ery * 0.55 + mouthY) / 2;
  const nose = t.mammal && !t.bird ? <g>
    <path d={`M${r1(fx - 3.6 * mk)},${r1(ny - 1.8)} Q${r1(fx)},${r1(ny - 3)} ${r1(fx + 3.6 * mk)},${r1(ny - 1.8)} Q${r1(fx + 2 * mk)},${r1(ny + 2.6 * mk)} ${r1(fx)},${r1(ny + 2.8 * mk)} Q${r1(fx - 2 * mk)},${r1(ny + 2.6 * mk)} ${r1(fx - 3.6 * mk)},${r1(ny - 1.8)}Z`} fill={line} />
    <ellipse cx={r1(fx - 1)} cy={r1(ny - 1.2)} rx={1.3} ry={0.8} fill="#ffffff" opacity={0.7} />
  </g> : null;

  return <g>
    {brows}
    {blush}
    {whiskers}
    {eyes.map(eye)}
    {nose}
    <Mouth c={c} mk={mk} />
  </g>;
}

function Mouth({ c, mk }: { c: Ctx; mk: number }): ReactNode {
  const { a, t, pal, mood, L } = c;
  const line = pal.line;
  const x = a.fx;
  let y = a.mouthY;
  const st = { fill: 'none', stroke: line, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (t.bird || t.owl) {
    y = t.owl ? a.fy + a.ery * 0.95 : a.mouthY - 5;
    const open = mood === 'excited' || mood === 'hungry' || mood === 'happy';
    const w = 6.5 * mk, hgt = 8 * mk;
    const upper: Pt[] = [[x - w, y - 2], [x, y - 4.5], [x + w, y - 2], [x + 1, y + hgt * (open ? 0.45 : 0.75)], [x - 1, y + hgt * (open ? 0.45 : 0.75)]];
    return <g>
      {open && <path d={smooth([[x - w * 0.8, y + 2], [x + w * 0.8, y + 2], [x, y + hgt * 1.15]], true, 0.5)} fill={mix(pal.beak, '#c0602a', 0.25)} stroke={line} strokeWidth={1.5} strokeLinejoin="round" />}
      <path d={smooth(upper, true, 0.55)} fill={pal.beak} stroke={line} strokeWidth={1.6} strokeLinejoin="round" />
      <ellipse cx={r1(x - 1.5)} cy={r1(y - 1.5)} rx={2} ry={1} fill="#ffffff" opacity={0.7} />
    </g>;
  }
  if (t.shroom || t.lava) {
    const w = 13 * mk;
    if (mood === 'sad') return <path d={`M${r1(x - w * 0.6)},${r1(y + 4)} Q${r1(x)},${r1(y - 3)} ${r1(x + w * 0.6)},${r1(y + 4)}`} {...st} />;
    if (mood === 'excited' || mood === 'happy' || mood === 'hungry') return <g><path d={`M${r1(x - w)},${r1(y - 2)} Q${r1(x)},${r1(y + 2)} ${r1(x + w)},${r1(y - 2)} Q${r1(x)},${r1(y + 14 * mk)} ${r1(x - w)},${r1(y - 2)}Z`} fill={MOUTH_DARK} stroke={line} strokeWidth={1.8} strokeLinejoin="round" /><ellipse cx={r1(x)} cy={r1(y + 6.5 * mk)} rx={r1(5 * mk)} ry={r1(2.6 * mk)} fill={TONGUE} /></g>;
    return <path d={`M${r1(x - w)},${r1(y - 2)} Q${r1(x)},${r1(y + 8)} ${r1(x + w)},${r1(y - 2)}`} {...st} />;
  }
  const s = mk;
  const openMouth = (k: number, tongueOut = false) => {
    const w = 7 * s * k, h = 9.5 * s * k;
    return <g>
      <path d={`M${r1(x - w)},${r1(y - 2)} Q${r1(x)},${r1(y - 0.5)} ${r1(x + w)},${r1(y - 2)} Q${r1(x + w * 0.85)},${r1(y + h)} ${r1(x)},${r1(y + h)} Q${r1(x - w * 0.85)},${r1(y + h)} ${r1(x - w)},${r1(y - 2)}Z`} fill={MOUTH_DARK} stroke={line} strokeWidth={1.8} strokeLinejoin="round" />
      <ellipse cx={r1(x + 0.5)} cy={r1(y + h * (tongueOut ? 0.95 : 0.7))} rx={r1(w * 0.58)} ry={r1(h * (tongueOut ? 0.42 : 0.28))} fill={TONGUE} stroke={tongueOut ? line : 'none'} strokeWidth={1.2} />
    </g>;
  };
  const wMouth = <path d={`M${r1(x - 6 * s)},${r1(y - 1)} Q${r1(x - 3 * s)},${r1(y + 3.5 * s)} ${r1(x)},${r1(y)} Q${r1(x + 3 * s)},${r1(y + 3.5 * s)} ${r1(x + 6 * s)},${r1(y - 1)}`} {...st} />;
  const smile = <path d={`M${r1(x - 5 * s)},${r1(y - 0.5)} Q${r1(x)},${r1(y + 5 * s)} ${r1(x + 5 * s)},${r1(y - 0.5)}`} {...st} />;
  switch (mood) {
    case 'happy': return openMouth(1);
    case 'excited': return openMouth(1.35);
    case 'hungry': return <g>{openMouth(1.15, true)}<path d={`M${r1(x + 6 * s)},${r1(y + 3)} q2,5 0,9 a2.2,2.2 0 1 0 3,0 q-1,-4 -3,-9`} fill="#bfe8ff" stroke={line} strokeWidth={1} opacity={0.95} /></g>;
    case 'sleepy': return <ellipse cx={r1(x)} cy={r1(y + 1)} rx={r1(2.6 * s)} ry={r1(3.2 * s)} fill={MOUTH_DARK} stroke={line} strokeWidth={1.4} />;
    case 'sad': return <path d={`M${r1(x - 6 * s)},${r1(y + 4)} Q${r1(x - 2 * s)},${r1(y - 1)} ${r1(x)},${r1(y + 0.5)} Q${r1(x + 2 * s)},${r1(y - 1)} ${r1(x + 6 * s)},${r1(y + 4)}`} {...st} />;
    case 'curious': return <ellipse cx={r1(x + 1)} cy={r1(y + 1.5)} rx={r1(3.4 * s)} ry={r1(4.2 * s)} fill={MOUTH_DARK} stroke={line} strokeWidth={1.5} />;
    case 'proud': return <path d={`M${r1(x - 6 * s)},${r1(y)} Q${r1(x + 1)},${r1(y + 6 * s)} ${r1(x + 8 * s)},${r1(y - 3)}`} {...st} />;
    case 'affectionate': return wMouth;
    default: {
      const fang = L.eyes === 'fierce' || (L.eyes === 'sparkle' && L.ears === 'cat');
      const base = t.mammal && (L.ears === 'cat' || L.ears === 'round') ? wMouth : smile;
      return <g>{base}{fang && <path d={`M${r1(x + 2.2 * s)},${r1(y + 1.2)} l${r1(1.6 * s)},${r1(4 * s)} l${r1(1.8 * s)},${r1(-3.6 * s)}Z`} fill="#ffffff" stroke={line} strokeWidth={1} strokeLinejoin="round" />}</g>;
    }
  }
}
