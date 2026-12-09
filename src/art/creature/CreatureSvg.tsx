// The procedural storybook creature: composes anatomy + parts into a layered, outlined, cel-shaded SVG.
import { useId, useMemo, type ReactNode } from 'react';
import type { Look, Mood, Element } from '../../game/types';
import { ELEMENT_INFO } from '../../game/data/species';
import { makePalette, hashStr, rng, mix } from './color';
import { sparkle, softStar, drop, r1, smooth, type Pt } from './geom';
import { anatomyOf, traitsOf } from './anatomy';
import { ears, horns, tails, wings, feet, backExtras, frontExtras, crestGem, shP, gid, type Ctx } from './parts';
import { Face, FacePatches } from './face';
import { Accessory } from './accessories';
import { MoodFxLayer, type FxAnchors } from '../MoodFx';
import { ensureCreatureStyles } from './styles';
import type { Node, Shape } from './types';

export interface CreatureSvgProps {
  look: Look; stage?: 1 | 2 | 3; mood?: Mood; size?: number; animate?: boolean; aura?: Element | false;
  silhouette?: boolean; accessory?: string; facing?: 1 | -1; className?: string; title?: string; onClick?: () => void;
  fx?: boolean; // draw mood effects (default true)
}

const HEAD_KEYS = /^(ear|horn|mane|cap|tuft|headN)/;

interface Scene {
  c: Ctx; order: Node[]; headTf: string; wholeTf: string; fit: string; anchors: FxAnchors; seed: number;
  bodyDetails: ReactNode; headDetails: ReactNode; ground: number; shadowRx: number;
}

function build(L: Look, stage: 1 | 2 | 3, mood: Mood, id: string): Scene {
  const t = traitsOf(L);
  const a = anatomyOf(L, stage, t);
  const seed = hashStr(`${L.primary}${L.secondary}${L.accent}${L.body}${L.eyes}${L.wings}${L.horns}${L.tail}${L.ears}${L.pattern}`);
  const pal = makePalette(L.primary, L.secondary, L.accent);
  const c: Ctx = { L, st: stage, mood, pal, a, t, R: rng(seed), id, bb: { x0: 100, y0: 200, x1: 100, y1: 0 } };
  const b = a.body;
  c.bb.x0 = Math.min(c.bb.x0, b.cx - b.rx); c.bb.x1 = Math.max(c.bb.x1, b.cx + b.rx); c.bb.y0 = Math.min(c.bb.y0, b.cy - b.ry);
  if (a.headD) { const h = a.head; c.bb.x0 = Math.min(c.bb.x0, h.cx - h.rx); c.bb.x1 = Math.max(c.bb.x1, h.cx + h.rx); c.bb.y0 = Math.min(c.bb.y0, h.cy - h.ry); }

  const back = backExtras(c);
  const order: Node[] = [
    ...wings(c, false),
    ...tails(c),
    ...feet(c, 'far'),
    ...back.filter((n) => n.key !== 'mane'),
    ...back.filter((n) => n.key === 'mane'),
    ...horns(c),
    ...ears(c),
    { key: 'body', shapes: [shP(c, a.bodyD, a.kind === 'blob' ? 1.25 : 1, t.jelly ? { fill: `url(#${id}-J)` } : {})] },
    ...feet(c, 'near'),
    ...(a.headD ? [{ key: 'headN', shapes: [shP(c, a.headD, 1)] } as Node] : []),
    ...feet(c, 'arms'),
    ...frontExtras(c),
    ...wings(c, true),
  ];
  // bbox of everything → fit inside the frame
  const ground = a.ground;
  const top = c.bb.y0, left = c.bb.x0, right = c.bb.x1;
  const s = Math.min(1, (ground - 7) / Math.max(1, ground - top), 93 / Math.max(1, 100 - left), 93 / Math.max(1, right - 100));
  const fit = s < 0.999 ? `translate(100 ${ground}) scale(${r1(s * 1000) / 1000}) translate(-100 -${ground})` : '';

  const tilt = mood === 'curious' ? 8 : mood === 'proud' ? -5 : 0;
  const headTf = a.kind !== 'blob' && (tilt || mood === 'sad')
    ? `${mood === 'sad' ? 'translate(0 3) ' : ''}${tilt ? `rotate(${tilt} ${r1(a.neck.x)} ${r1(a.neck.y)})` : ''}` : '';
  const wholeTf = a.kind === 'blob' && tilt ? `rotate(${tilt * 0.7} 100 ${ground})` : '';

  // anchors for fx in final (fitted, unflipped) space; flip handled by caller
  const S = (p: Pt): Pt => [100 + (p[0] - 100) * s, ground + (p[1] - ground) * s];
  const anchors: FxAnchors = {
    top: S([a.headTop[0], a.headTop[1] - (L.ears === 'bunny' ? 34 : L.ears === 'cat' ? 18 : 6)]),
    eyeL: S([a.fx - a.sp, a.fy]), eyeR: S([a.fx + a.sp, a.fy]), mouth: S([a.fx, a.mouthY]), belly: S([b.cx, b.cy + b.ry * 0.4]), side: 1,
  };

  // ---- body details: belly, pattern, highlight (clipped to body)
  const bodyClip = `${id}-bclip`, headClip = `${id}-hclip`;
  const R = rng(seed ^ 0x9e3779b9);
  const belly: ReactNode = t.jelly || t.lava || t.sheep ? null
    : a.kind === 'blob' ? <ellipse cx={r1(b.cx + 2)} cy={r1(b.cy + b.ry * 0.5)} rx={r1(b.rx * 0.58)} ry={r1(b.ry * 0.46)} fill={gid(c, 'S')} />
      : a.kind === 'tall' ? <ellipse cx={r1(b.cx + 2)} cy={r1(b.cy + b.ry * 0.16)} rx={r1(b.rx * 0.62)} ry={r1(b.ry * 0.74)} fill={gid(c, 'S')} />
        : <ellipse cx={r1(b.cx + b.rx * 0.14)} cy={r1(b.cy + b.ry * 0.66)} rx={r1(b.rx * 0.66)} ry={r1(b.ry * 0.5)} fill={gid(c, 'S')} />;
  const pattern = (region: 'body' | 'head'): ReactNode => {
    const p = L.pattern ?? 'none';
    if (p === 'none' || t.sheep) return null;
    const E = region === 'head' ? a.head : b;
    const nBase = stage === 1 ? 5 : stage === 2 ? 8 : 11;
    const items: ReactNode[] = [];
    if (t.lava && p === 'stripes') {
      const glow = mix(pal.S, '#ffe066', 0.35);
      for (let i = 0; i < 4 + stage; i++) {
        const x0 = E.cx - E.rx * 0.8 + R() * E.rx * 1.6, y0 = E.cy - E.ry * 0.4 + R() * E.ry * 0.9;
        const pts: Pt[] = [[x0, y0]]; let x = x0, y = y0;
        for (let j = 0; j < 3; j++) { x += (R() - 0.5) * 16; y += 5 + R() * 6; pts.push([x, y]); }
        const d = `M${pts.map((q) => `${r1(q[0])},${r1(q[1])}`).join(' L')}`;
        items.push(<g key={i}><path d={d} stroke={glow} strokeWidth={5} opacity={0.35} fill="none" strokeLinecap="round" /><path d={d} stroke={glow} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>);
      }
      return items;
    }
    if (p === 'stripes') {
      const col = mix(mix(pal.P, pal.A, 0.35), pal.Pd, 0.45);
      const n = region === 'head' ? 3 : 2 + stage;
      if (region === 'head' || (a.kind === 'blob')) {
        // forehead stripes from the top edge
        const cx = region === 'head' ? a.fx : a.fx, ty = E.cy - E.ry;
        for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * 9; const len = i === 1 ? 15 : 10; items.push(<path key={`f${i}`} d={`M${r1(x - 3.5)},${r1(ty - 2)} Q${r1(x)},${r1(ty + len)} ${r1(x + 3.5)},${r1(ty - 2)}Z`} fill={col} />); }
      }
      if (region === 'body') for (let i = 0; i < n; i++) {
        const y = E.cy - E.ry * 0.35 + (i / Math.max(1, n - 1)) * E.ry * 0.8;
        for (const sd of [-1, 1]) {
          const ex = E.cx + sd * E.rx * 1.02, len = E.rx * (0.26 + (i % 2) * 0.06);
          items.push(<path key={`s${i}${sd}`} d={`M${r1(ex)},${r1(y - 5)} Q${r1(ex - sd * len * 0.6)},${r1(y - 1)} ${r1(ex - sd * len)},${r1(y + 1.5)} Q${r1(ex - sd * len * 0.5)},${r1(y + 3)} ${r1(ex)},${r1(y + 5)}Z`} fill={col} />);
        }
      }
      return items;
    }
    const n = region === 'head' ? Math.ceil(nBase / 3) : nBase;
    let placed = 0, tries = 0;
    while (placed < n && tries < 80) {
      tries++;
      const ang = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.88;
      const x = E.cx + Math.cos(ang) * E.rx * rr, y = E.cy + Math.sin(ang) * E.ry * rr * (a.kind === 'blob' ? 1 : 0.9);
      const dFace = Math.hypot(x - a.fx, (y - (a.fy + 8)) * 1.1);
      if ((region === 'head' || a.kind === 'blob') && dFace < a.sp * 2.1) continue;
      if (a.kind === 'blob' && y > b.cy + b.ry * 0.15 && Math.abs(x - b.cx) < b.rx * 0.55) continue; // belly
      if (a.kind === 'tall' && region === 'body' && Math.abs(x - b.cx) < b.rx * 0.6) continue;
      if (a.kind === 'long' && region === 'body' && y > b.cy + b.ry * 0.2) continue;
      placed++;
      if (p === 'spots') { const rad = (region === 'head' ? 3.5 : 4.2) + R() * 3.2; items.push(<ellipse key={placed} cx={r1(x)} cy={r1(y)} rx={r1(rad)} ry={r1(rad * 0.86)} fill={mix(pal.S, '#ffffff', 0.15)} opacity={0.92} />); }
      else items.push(<path key={placed} className="cvc-twinkle" style={{ animationDelay: `${(placed * 0.37) % 2}s` }} d={softStar(x, y, 4 + R() * 3, R() > 0.5 ? 4 : 5, 0.45)} fill={mix(pal.A, '#ffffff', 0.3)} />);
    }
    if (p === 'stars' && (region === 'head' || a.kind === 'blob')) {
      items.push(<path key="mark" d={softStar(a.fx, a.fy - a.ery - (a.kind === 'blob' ? 13 : 11), 6, 5, 0.5)} fill={mix(pal.A, '#ffffff', 0.2)} stroke={pal.line} strokeOpacity={0.35} strokeWidth={0.8} />);
    }
    return items;
  };
  const hl = (E: { cx: number; cy: number; rx: number; ry: number }) => <ellipse cx={r1(E.cx - E.rx * 0.38)} cy={r1(E.cy - E.ry * 0.5)} rx={r1(E.rx * 0.32)} ry={r1(E.ry * 0.2)} fill={`url(#${id}-hl)`} transform={`rotate(-28 ${r1(E.cx - E.rx * 0.38)} ${r1(E.cy - E.ry * 0.5)})`} />;
  const jellyBits = t.jelly ? <g>
    <path d={smooth([[b.cx - b.rx * 0.7, b.cy + 2], [b.cx - b.rx * 0.55, b.cy - b.ry * 0.62], [b.cx, b.cy - b.ry * 0.82], [b.cx + b.rx * 0.55, b.cy - b.ry * 0.62], [b.cx + b.rx * 0.7, b.cy + 2]], false)} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
    {[[-0.45, -0.1, 5], [0.5, 0.05, 3.5], [0.2, -0.5, 2.5]].map(([dx, dy, r], i) => <circle key={i} cx={r1(b.cx + dx * b.rx)} cy={r1(b.cy + dy * b.ry)} r={r} fill="#ffffff" opacity={0.55} />)}
  </g> : null;
  const bodyDetails = <g>
    <clipPath id={bodyClip}><path d={a.bodyD} /></clipPath>
    <g clipPath={`url(#${bodyClip})`}>{belly}{pattern('body')}{hl(b)}{jellyBits}</g>
  </g>;
  const headDetails = <g>
    <clipPath id={headClip}><path d={a.headD ?? a.bodyD} /></clipPath>
    <g clipPath={`url(#${headClip})`}>{a.headD && pattern('head')}{a.headD && hl(a.head)}<FacePatches c={c} /></g>
  </g>;
  const shadowRx = Math.max(30, Math.min(78, (Math.min(right, 190) - Math.max(left, 10)) * 0.36)) * s;
  return { c, order, headTf, wholeTf, fit, anchors, seed, bodyDetails, headDetails, ground, shadowRx };
}

// ------------------------------------------------------------------ rendering
const OW = 5.6;

function Wrap({ n, animate, children }: { n: Node; animate: boolean; children: ReactNode }) {
  let g = children;
  if (n.anim && animate) g = <g className={n.anim.cls} style={{ transformOrigin: `${r1(n.anim.o[0])}px ${r1(n.anim.o[1])}px`, animationDelay: n.anim.delay ? `${n.anim.delay}s` : undefined }}>{g}</g>;
  if (n.tf) g = <g transform={n.tf}>{g}</g>;
  return <>{g}</>;
}

function OutlinePass({ sc, animate, color, width = OW }: { sc: Scene; animate: boolean; color: string; width?: number }) {
  const head = (n: Node) => HEAD_KEYS.test(n.key) && sc.headTf;
  return <g fill={color} stroke={color} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round">
    {sc.order.map((n) => {
      const inner = <Wrap n={n} animate={animate}>{n.shapes.filter((s) => s.sil !== false).map((s, i) => s.stroke
        ? <path key={i} d={s.d} fill="none" strokeWidth={s.stroke + width} />
        : <path key={i} d={s.d} />)}</Wrap>;
      return <g key={n.key} transform={head(n) || undefined}>{inner}</g>;
    })}
  </g>;
}

function paint(s: Shape, key: string, cid: string, line: string) {
  if (s.stroke) return <path key={key} d={s.d} fill="none" stroke={s.fill} strokeWidth={s.stroke} strokeLinecap="round" strokeLinejoin="round" />;
  const lw = s.line ?? 1.5;
  if (s.shade && s.dark) {
    const k = s.shade;
    return <g key={key} opacity={s.op}>
      <clipPath id={cid}><path d={s.d} /></clipPath>
      <g clipPath={`url(#${cid})`}>
        <path d={s.d} fill={s.rim ?? s.dark} />
        <path d={s.d} fill={s.dark} transform={`translate(${r1(-2.6 * k)} ${r1(-3.2 * k)})`} />
        <path d={s.d} fill={s.fill} transform={`translate(${r1(-6.5 * k)} ${r1(-8.2 * k)})`} />
      </g>
      {lw > 0 && <path d={s.d} fill="none" stroke={line} strokeWidth={lw} strokeOpacity={0.8} strokeLinejoin="round" />}
    </g>;
  }
  return <path key={key} d={s.d} fill={s.fill} opacity={s.op} stroke={lw > 0 ? line : 'none'} strokeWidth={lw} strokeOpacity={0.8} />;
}

function FillPass({ sc, animate, id, extraAfter }: { sc: Scene; animate: boolean; id: string; extraAfter: Record<string, ReactNode> }) {
  const line = sc.c.pal.line;
  return <>{sc.order.map((n) => {
    const inner = <Wrap n={n} animate={animate}>
      {n.shapes.map((s, i) => paint(s, String(i), `${id}-${n.key}-${i}`, line))}
      {n.extra}
    </Wrap>;
    const isHead = HEAD_KEYS.test(n.key);
    return <g key={n.key} transform={isHead && sc.headTf ? sc.headTf : undefined}>{inner}{extraAfter[n.key]}</g>;
  })}</>;
}

function Defs({ sc, id, aura }: { sc: Scene; id: string; aura?: Element | false }) {
  const p = sc.c.pal;
  const shellCol = mix(p.S, p.A, 0.45);
  const ae = aura ? ELEMENT_INFO[aura] : null;
  return <defs>
    <radialGradient id={`${id}-P`} cx=".42" cy=".36" r=".78" fx=".36" fy=".28"><stop offset="0" stopColor={p.Pl} /><stop offset=".55" stopColor={p.P} /><stop offset="1" stopColor={mix(p.P, p.Pd, 0.35)} /></radialGradient>
    <radialGradient id={`${id}-S`} cx=".42" cy=".36" r=".8"><stop offset="0" stopColor={mix(p.S, '#ffffff', 0.45)} /><stop offset=".7" stopColor={p.S} /><stop offset="1" stopColor={mix(p.S, p.Sd, 0.35)} /></radialGradient>
    <radialGradient id={`${id}-A`} cx=".4" cy=".34" r=".8"><stop offset="0" stopColor={p.Al} /><stop offset=".6" stopColor={p.A} /><stop offset="1" stopColor={mix(p.A, p.Ad, 0.4)} /></radialGradient>
    <linearGradient id={`${id}-F`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={mix(p.A, '#ffcf4a', 0.45)} /><stop offset="1" stopColor={p.A} /></linearGradient>
    <radialGradient id={`${id}-W`} cx=".2" cy=".7" r="1"><stop offset="0" stopColor={mix(p.A, '#ffffff', 0.55)} /><stop offset=".55" stopColor={p.A} /><stop offset="1" stopColor={mix(p.A, p.P, 0.5)} /></radialGradient>
    <radialGradient id={`${id}-Sh`} cx=".4" cy=".3" r=".8"><stop offset="0" stopColor={mix(shellCol, '#ffffff', 0.45)} /><stop offset=".6" stopColor={shellCol} /><stop offset="1" stopColor={mix(shellCol, p.A, 0.35)} /></radialGradient>
    <radialGradient id={`${id}-J`} cx=".45" cy=".35" r=".8"><stop offset="0" stopColor={mix(p.P, '#ffffff', 0.6)} /><stop offset=".6" stopColor={p.P} /><stop offset="1" stopColor={mix(p.P, p.A, 0.45)} /></radialGradient>
    <radialGradient id={`${id}-glow`}><stop offset="0" stopColor={p.Al} stopOpacity=".95" /><stop offset=".45" stopColor={p.A} stopOpacity=".45" /><stop offset="1" stopColor={p.A} stopOpacity="0" /></radialGradient>
    <linearGradient id={`${id}-eye`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#140d26" /><stop offset=".55" stopColor={p.eye} /><stop offset="1" stopColor={mix(p.eye, mix(p.A, p.P, 0.4), 0.55)} /></linearGradient>
    <radialGradient id={`${id}-blush`}><stop offset="0" stopColor="#ff6f9c" stopOpacity=".85" /><stop offset="1" stopColor="#ff9fbf" stopOpacity="0" /></radialGradient>
    <radialGradient id={`${id}-hl`}><stop offset="0" stopColor="#ffffff" stopOpacity=".6" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
    <radialGradient id={`${id}-shadow`}><stop offset="0" stopColor="#2a2140" stopOpacity=".28" /><stop offset="1" stopColor="#2a2140" stopOpacity="0" /></radialGradient>
    <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0a0" /><stop offset=".5" stopColor="#ffd03d" /><stop offset="1" stopColor="#e8a400" /></linearGradient>
    {ae && <radialGradient id={`${id}-aura`}><stop offset="0" stopColor={mix(ae.color, '#ffffff', 0.55)} stopOpacity=".85" /><stop offset=".55" stopColor={ae.color} stopOpacity=".32" /><stop offset="1" stopColor={ae.color} stopOpacity="0" /></radialGradient>}
    <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6" /></filter>
  </defs>;
}

function AuraBack({ id, cy }: { id: string; cy: number }) {
  return <ellipse className="cvc-pulse" cx={100} cy={cy} rx={92} ry={86} fill={`url(#${id}-aura)`} />;
}
function AuraParticles({ el, seed, animate }: { el: Element; seed: number; animate: boolean }) {
  const R = rng(seed ^ 0x5bd1e995);
  const col = ELEMENT_INFO[el].color;
  const light = mix(col, '#ffffff', 0.55);
  const items: ReactNode[] = [];
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const x = 100 + side * (40 + R() * 48), y = 60 + R() * 110;
    const d = (i * 0.47 + R()) % 3.4;
    const cls = el === 'leaf' ? 'cvc-drift' : el === 'crystal' || el === 'moon' ? 'cvc-twinkle' : 'cvc-rise';
    let g: ReactNode;
    if (el === 'flame') g = <path d={drop(x, y, 3 + R() * 2)} fill={i % 2 ? '#ffcf4a' : col} />;
    else if (el === 'tide') g = <circle cx={r1(x)} cy={r1(y)} r={r1(2.5 + R() * 3)} fill={light} fillOpacity={0.35} stroke={light} strokeWidth={1.4} />;
    else if (el === 'leaf') g = <path d={smooth([[x, y], [x + 4, y - 5], [x + 9, y - 2], [x + 4, y + 3]], true, 0.8)} fill={i % 2 ? col : mix(col, '#d9f59a', 0.4)} />;
    else if (el === 'crystal') g = <path d={`M${r1(x)},${r1(y - 5)} L${r1(x + 3.4)},${r1(y)} L${r1(x)},${r1(y + 5)} L${r1(x - 3.4)},${r1(y)}Z`} fill={light} stroke={col} strokeWidth={0.8} />;
    else if (el === 'cloud') g = <g fill="#ffffff" opacity={0.9}><circle cx={r1(x)} cy={r1(y)} r={4} /><circle cx={r1(x + 4)} cy={r1(y - 1.5)} r={3.4} /><circle cx={r1(x - 4)} cy={r1(y + 0.5)} r={2.8} /></g>;
    else g = <path d={softStar(x, y, 3.4 + R() * 2.4, 4, 0.42)} fill={i % 2 ? '#fff3b0' : light} />;
    items.push(<g key={i} className={animate ? cls : undefined} style={{ animationDelay: `${d}s` }}>{g}</g>);
  }
  return <g>{items}</g>;
}

export function CreatureSvg({ look, stage = 1, mood = 'neutral', size = 160, animate = false, aura, silhouette, accessory, facing = 1, className, title, onClick, fx = true }: CreatureSvgProps) {
  ensureCreatureStyles();
  const rid = 'cv' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const key = `${look.body}|${look.eyes}|${look.wings}|${look.horns}|${look.tail}|${look.ears}|${look.primary}|${look.secondary}|${look.accent}|${look.pattern}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sc = useMemo(() => build(look, stage, silhouette ? 'neutral' : mood, rid), [key, stage, mood, silhouette, rid]);
  const anim = animate && !silhouette;
  const flip = facing === -1 ? 'translate(200 0) scale(-1 1)' : '';
  const blinkDelay = (sc.seed % 37) / 10;
  const bodyCls = !anim ? undefined : mood === 'excited' ? 'cvc-bounce' : sc.c.t.floaty ? 'cvc-float' : mood === 'sleepy' ? 'cvc-breathe-slow' : 'cvc-breathe';
  const anchors: FxAnchors = facing === -1
    ? { top: [200 - sc.anchors.top[0], sc.anchors.top[1]], eyeL: [200 - sc.anchors.eyeR[0], sc.anchors.eyeR[1]], eyeR: [200 - sc.anchors.eyeL[0], sc.anchors.eyeL[1]], mouth: [200 - sc.anchors.mouth[0], sc.anchors.mouth[1]], belly: [200 - sc.anchors.belly[0], sc.anchors.belly[1]], side: -1 }
    : sc.anchors;
  const floatLift = sc.c.a.lift;
  const shadow = <ellipse cx={100} cy={sc.ground + 1} rx={r1(sc.shadowRx * (floatLift ? 0.75 : 1))} ry={floatLift ? 5 : 7} fill={`url(#${rid}-shadow)`} opacity={floatLift ? 0.7 : 1} />;

  if (silhouette) {
    return (
      <svg viewBox="0 0 200 200" width={size} height={size} className={className} onClick={onClick} role="img" aria-label={title ?? 'Unknown creature'} style={{ overflow: 'visible' }}>
        <Defs sc={sc} id={rid} />
        {shadow}
        <g transform={flip || undefined}><g transform={sc.fit || undefined}><g filter={`url(#${rid}-soft)`} opacity={0.92}>
          <OutlinePass sc={sc} animate={false} color="#3b3358" width={2} />
        </g></g></g>
      </svg>
    );
  }

  const st3 = stage === 3;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} onClick={onClick} role="img" aria-label={title ?? 'Creature'} style={{ overflow: 'visible' }}>
      <Defs sc={sc} id={rid} aura={aura} />
      {aura && <AuraBack id={rid} cy={sc.c.a.body.cy - 10} />}
      {st3 && <circle className={anim ? 'cvc-pulse' : undefined} cx={100} cy={r1(sc.c.a.head.cy)} r={70} fill={`url(#${rid}-glow)`} opacity={0.55} />}
      {shadow}
      <g transform={flip || undefined}>
        <g transform={sc.fit || undefined}>
          <g className={bodyCls} style={anim ? { transformOrigin: `100px ${sc.ground}px` } : undefined}>
            <g transform={sc.wholeTf || undefined}>
              <g transform="translate(1.3 1.7)"><OutlinePass sc={sc} animate={anim} color={sc.c.pal.line} /></g>
              <OutlinePass sc={sc} animate={anim} color={sc.c.pal.line} />
              <FillPass sc={sc} animate={anim} id={rid} extraAfter={{
                body: <>{sc.bodyDetails}{sc.c.a.kind === 'blob' && sc.headDetails}</>,
                headN: sc.headDetails,
              }} />
              <g transform={sc.headTf || undefined}>
                <Face c={sc.c} blinkDelay={blinkDelay} animate={anim} />
                {st3 && crestGem(sc.c)}
                <Accessory c={sc.c} item={accessory} />
              </g>
            </g>
          </g>
        </g>
      </g>
      {aura && <AuraParticles el={aura} seed={sc.seed} animate={anim} />}
      {st3 && [[30, 52, 7], [172, 70, 6], [160, 26, 5], [40, 140, 5]].map(([x, y, r], i) => <path key={i} className={anim ? 'cvc-twinkle' : undefined} style={{ animationDelay: `${i * 0.55}s` }} d={sparkle(x, y, r)} fill={i % 2 ? '#ffffff' : sc.c.pal.Al} />)}
      {fx && <MoodFxLayer mood={mood} anchors={anchors} animate={anim} />}
    </svg>
  );
}

