// Mood effects (hearts, zzz, sparkles, tears, "?", stars, hunger bubble). Used inside the procedural SVG and as an
// overlay on painted art (which cannot change its expression).
import type { ReactNode } from 'react';
import type { Mood } from '../game/types';
import { heart, sparkle, drop, softStar, r1, type Pt } from './creature/geom';
import { ensureCreatureStyles } from './creature/styles';

export interface FxAnchors { top: Pt; eyeL: Pt; eyeR: Pt; mouth: Pt; belly: Pt; side: number }
const LINE = '#3a2d40';
export const DEFAULT_ANCHORS: FxAnchors = { top: [100, 34], eyeL: [80, 88], eyeR: [118, 88], mouth: [100, 108], belly: [100, 140], side: 1 };

/** SVG <g> of mood effects in a 200×200 coordinate space. */
export function MoodFxLayer({ mood, anchors = DEFAULT_ANCHORS, animate = true }: { mood?: Mood; anchors?: FxAnchors; animate?: boolean }): ReactNode {
  if (!mood || mood === 'neutral') return null;
  const { top, eyeL, eyeR, belly } = anchors;
  const side = anchors.side || 1;
  const tx = Math.max(24, Math.min(176, top[0] + side * 40)), ty = Math.max(26, top[1] + 4);
  const A = (cls: string, delay = 0, o?: Pt) => (animate ? { className: cls, style: { animationDelay: `${delay}s`, ...(o ? { transformOrigin: `${r1(o[0])}px ${r1(o[1])}px` } : {}) } } : {});
  switch (mood) {
    case 'happy':
    case 'excited': {
      const pts: [number, number, number][] = mood === 'excited'
        ? [[tx, ty + 4, 8], [top[0] - side * 44, ty + 14, 6.5], [tx + side * 8, ty + 36, 5], [top[0] - side * 30, ty - 6, 5]]
        : [[tx, ty + 8, 7], [top[0] - side * 42, ty + 22, 5.5], [tx + side * 4, ty + 34, 4.5]];
      return <g>
        {pts.map(([x, y, r], i) => <path key={i} {...A('cvc-twinkle', i * 0.5)} d={sparkle(x, y, r)} fill={i % 2 ? '#ffffff' : '#ffd84a'} stroke={LINE} strokeWidth={1} strokeOpacity={0.5} />)}
        {mood === 'excited' && <g stroke={LINE} strokeWidth={2.4} strokeLinecap="round" opacity={0.75}>
          <path d={`M${r1(top[0] + side * 24)},${r1(top[1] + 2)} l${side * 5},-8`} /><path d={`M${r1(top[0] + side * 32)},${r1(top[1] + 10)} l${side * 8},-5`} />
          <path d={`M${r1(top[0] - side * 24)},${r1(top[1] + 2)} l${-side * 5},-8`} />
        </g>}
      </g>;
    }
    case 'sleepy':
      return <g fontFamily="'Lilita One', 'Fredoka', sans-serif" fill="#9fb4ff" stroke={LINE} strokeWidth={1.6} paintOrder="stroke" strokeLinejoin="round">
        {[[0, 13], [1.1, 17], [2.2, 21]].map(([d, fs], i) => <g key={i} {...A('cvc-zzz', d as number)}><text x={r1(tx - side * 6 + i * side * 7)} y={r1(ty + 18 - i * 9)} fontSize={fs} textAnchor="middle">{i === 1 ? 'Z' : 'z'}</text></g>)}
      </g>;
    case 'sad':
      return <g>
        {[eyeL, eyeR].map((e, i) => <g key={i} {...A('cvc-tear', i * 1.1)}><path d={drop(e[0] + (i ? 4 : -4), e[1] + 14, 3.6)} fill="#8fd3ff" stroke={LINE} strokeWidth={1.1} /><circle cx={r1(e[0] + (i ? 3 : -5))} cy={r1(e[1] + 13)} r={1} fill="#fff" /></g>)}
        <g stroke="#7f8fd0" strokeWidth={2.2} strokeLinecap="round" opacity={0.7}>
          {[-14, 0, 14].map((d) => <path key={d} d={`M${r1(top[0] + d)},${r1(top[1] - 4)} l0,-9`} />)}
        </g>
      </g>;
    case 'curious':
      return <g {...A('cvc-hop', 0, [tx, ty + 10])}>
        <text x={r1(tx)} y={r1(ty + 18)} fontSize={30} textAnchor="middle" fontFamily="'Lilita One', 'Fredoka', sans-serif" fill="#ffd84a" stroke={LINE} strokeWidth={2.2} paintOrder="stroke">?</text>
      </g>;
    case 'proud':
      return <g>
        <g {...A('cvc-twinkle', 0)}><path d={softStar(tx, ty + 6, 11, 5, 0.5)} fill="#ffd84a" stroke={LINE} strokeWidth={1.4} strokeLinejoin="round" /></g>
        <path {...A('cvc-twinkle', 0.8)} d={sparkle(tx + side * 14, ty + 22, 5)} fill="#ffffff" stroke={LINE} strokeWidth={0.8} />
        <path {...A('cvc-twinkle', 1.4)} d={sparkle(top[0] - side * 38, ty + 14, 5)} fill="#ffe98a" />
      </g>;
    case 'affectionate':
      return <g>
        {[[tx, ty + 18, 7, 0], [tx + side * 12, ty + 4, 5, 0.8], [top[0] - side * 38, ty + 16, 5.5, 1.5]].map(([x, y, s, d], i) => (
          <g key={i} {...A('cvc-heart', d)}><path d={heart(x, y, s)} fill={i === 1 ? '#ffb3cf' : '#ff5d95'} stroke={LINE} strokeWidth={1.2} strokeLinejoin="round" /></g>
        ))}
      </g>;
    case 'hungry': {
      const bx = tx + side * 2, by = ty + 8;
      return <g>
        <g {...A('cvc-hop', 0, [bx, by])}>
          <circle cx={r1(bx - side * 16)} cy={r1(by + 22)} r={2.6} fill="#fff" stroke={LINE} strokeWidth={1} />
          <circle cx={r1(bx - side * 10)} cy={r1(by + 15)} r={3.8} fill="#fff" stroke={LINE} strokeWidth={1} />
          <ellipse cx={r1(bx)} cy={r1(by)} rx={15} ry={12} fill="#fff" stroke={LINE} strokeWidth={1.4} />
          <circle cx={r1(bx - 3)} cy={r1(by + 1)} r={4.6} fill="#7b6cff" stroke={LINE} strokeWidth={1} />
          <circle cx={r1(bx + 4)} cy={r1(by + 2)} r={4.2} fill="#9b8bff" stroke={LINE} strokeWidth={1} />
          <circle cx={r1(bx + 0.5)} cy={r1(by - 4)} r={4} fill="#6b5be6" stroke={LINE} strokeWidth={1} />
          <path d={`M${r1(bx + 1)},${r1(by - 8)} q2,-4 6,-4`} stroke="#5fae4f" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </g>
        <g {...A('cvc-shake')} stroke={LINE} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.55}>
          <path d={`M${r1(belly[0] - 30)},${r1(belly[1])} q3,-3 6,0 t6,0`} /><path d={`M${r1(belly[0] + 20)},${r1(belly[1] + 4)} q3,-3 6,0 t6,0`} />
        </g>
      </g>;
    }
    default: return null;
  }
}

/** Absolute overlay for painted art: place inside a relative container of the art's size. */
export function MoodFx({ mood, size, animate = true, anchors, className }: { mood?: Mood; size: number; animate?: boolean; anchors?: FxAnchors; className?: string }) {
  ensureCreatureStyles();
  if (!mood || mood === 'neutral') return null;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }} aria-hidden>
      <MoodFxLayer mood={mood} anchors={anchors} animate={animate} />
    </svg>
  );
}
