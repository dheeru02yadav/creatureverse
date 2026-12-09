// Equipped accessories drawn on the head / neck (bow, crown, scarf, glasses, flower crown, wizard hat).
import type { ReactNode } from 'react';
import { onEllipse, smooth, star, softStar, poly, r1, type Pt } from './geom';
import type { Ctx } from './parts';

export const ACCESSORY_IDS = ['bow', 'crown', 'scarf', 'glasses', 'flower', 'wizardhat'] as const;

export function Accessory({ c, item }: { c: Ctx; item?: string }): ReactNode {
  if (!item) return null;
  const { a, pal } = c;
  const h = a.head;
  const k = h.rx / 48;
  const line = pal.line;
  const L = { stroke: line, strokeWidth: 1.8, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const top = onEllipse(h.cx + (a.fx - h.cx) * 0.4, h.cy, h.rx, h.ry, 0);
  switch (item) {
    case 'bow': {
      const [x, y] = onEllipse(h.cx, h.cy, h.rx * 0.92, h.ry * 0.92, 38);
      const s = 1.05 * k;
      const loop = (dir: number) => smooth([[x, y], [x + dir * 6 * s, y - 10 * s], [x + dir * 17 * s, y - 9 * s], [x + dir * 18 * s, y + 2 * s], [x + dir * 7 * s, y + 4 * s]], true, 0.8);
      return <g transform={`rotate(18 ${r1(x)} ${r1(y)})`}>
        <path d={smooth([[x - 3 * s, y + 2], [x - 9 * s, y + 14 * s], [x - 4 * s, y + 13 * s], [x, y + 4]], true, 0.6)} fill="#e8467f" {...L} />
        <path d={smooth([[x + 3 * s, y + 2], [x + 10 * s, y + 13 * s], [x + 5 * s, y + 14 * s], [x, y + 4]], true, 0.6)} fill="#e8467f" {...L} />
        <path d={loop(-1)} fill="#ff6fa5" {...L} />
        <path d={loop(1)} fill="#ff6fa5" {...L} />
        <ellipse cx={r1(x)} cy={r1(y)} rx={r1(5 * s)} ry={r1(5.5 * s)} fill="#ff8fbb" {...L} />
        <ellipse cx={r1(x - 9 * s)} cy={r1(y - 4 * s)} rx={r1(3.5 * s)} ry={r1(2 * s)} fill="#ffffff" opacity={0.6} />
      </g>;
    }
    case 'crown': {
      const [x, y0] = top; const y = y0 + 4 * k; const w = 17 * k, hgt = 18 * k;
      const pts: Pt[] = [[x - w, y], [x - w - 2 * k, y - hgt], [x - w * 0.5, y - hgt * 0.5], [x, y - hgt * 1.25], [x + w * 0.5, y - hgt * 0.5], [x + w + 2 * k, y - hgt], [x + w, y]];
      return <g>
        <path d={poly(pts)} fill={`url(#${c.id}-gold)`} {...L} />
        <path d={`M${r1(x - w)},${r1(y - 4 * k)} L${r1(x + w)},${r1(y - 4 * k)}`} stroke="#c48a00" strokeWidth={1.4} opacity={0.7} />
        {[[x - w - 2 * k, y - hgt], [x, y - hgt * 1.25], [x + w + 2 * k, y - hgt]].map(([px, py], i) => <circle key={i} cx={r1(px)} cy={r1(py)} r={2.6 * k} fill={i === 1 ? '#ff5d8f' : '#6fd6ff'} {...L} strokeWidth={1.2} />)}
        <path d={poly([[x - 3 * k, y - 8 * k], [x, y - 12 * k], [x + 3 * k, y - 8 * k], [x, y - 4 * k]])} fill="#ff5d8f" stroke={line} strokeWidth={1} />
      </g>;
    }
    case 'scarf': {
      const n = a.neck; const x0 = n.x - n.w * 0.98, x1 = n.x + n.w * 0.98, y = n.y - 3;
      const band = `M${r1(x0)},${r1(y)} Q${r1(n.x)},${r1(y + 9)} ${r1(x1)},${r1(y)} L${r1(x1)},${r1(y + 10)} Q${r1(n.x)},${r1(y + 19)} ${r1(x0)},${r1(y + 10)}Z`;
      const tx = n.x + n.w * 0.45;
      return <g>
        <path d={smooth([[tx - 6, y + 10], [tx - 8, y + 30], [tx + 3, y + 31], [tx + 6, y + 12]], true, 0.5)} fill="#ff6b6b" {...L} />
        <path d={`M${r1(tx - 7.5)},${r1(y + 21)} L${r1(tx + 4.5)},${r1(y + 22)}`} stroke="#fff3df" strokeWidth={3} />
        <path d={`M${r1(tx - 7)},${r1(y + 31)} l1,3 M${r1(tx - 3)},${r1(y + 31.5)} l0.5,3 M${r1(tx + 1)},${r1(y + 31.5)} l0,3`} stroke={line} strokeWidth={1.3} strokeLinecap="round" />
        <path d={band} fill="#ff6b6b" {...L} />
        <clipPath id={`${c.id}-scarf`}><path d={band} /></clipPath>
        <g clipPath={`url(#${c.id}-scarf)`} stroke="#fff3df" strokeWidth={3.2}>
          {[-0.6, -0.2, 0.2, 0.6].map((f) => <path key={f} d={`M${r1(n.x + f * n.w)},${r1(y - 4)} l-4,26`} />)}
        </g>
      </g>;
    }
    case 'glasses': {
      const r = a.ery * 1.25;
      return <g>
        <path d={`M${r1(a.fx - a.sp + r * 0.8)},${r1(a.fy - 2)} Q${r1(a.fx)},${r1(a.fy - 6)} ${r1(a.fx + a.sp - r * 0.8)},${r1(a.fy - 2)}`} fill="none" stroke="#ff5d8f" strokeWidth={2.4} />
        {[-1, 1].map((sd) => { const cx = a.fx + sd * a.sp; return <g key={sd}>
          <path d={softStar(cx, a.fy + 1, r * 1.15, 5, 0.62)} fill="#3a2d58" fillOpacity={0.82} stroke="#ff5d8f" strokeWidth={2.6} strokeLinejoin="round" />
          <path d={`M${r1(cx - r * 0.45)},${r1(a.fy - r * 0.2)} l${r1(r * 0.35)},${r1(-r * 0.35)}`} stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
        </g>; })}
      </g>;
    }
    case 'flower': {
      const cols = ['#ff8fbb', '#ffd45a', '#a98bff', '#7fd6ff', '#ff9f6b'];
      return <g>
        <path d={smooth([-58, -30, 0, 30, 58].map((d) => onEllipse(h.cx, h.cy, h.rx * 0.9, h.ry * 0.9, d)), false)} fill="none" stroke="#5fae4f" strokeWidth={2.6} />
        {[-56, -28, 0, 28, 56].map((d, i) => { const [x, y] = onEllipse(h.cx, h.cy, h.rx * 0.9, h.ry * 0.9, d); const s = (i === 2 ? 7.5 : 6) * k; return <g key={d}>
          {i % 2 === 1 && <path d={smooth([[x + 4, y + 1], [x + 12 * k, y - 2], [x + 6, y + 6]], true, 0.6)} fill="#6cc15a" stroke={line} strokeWidth={1} />}
          <path d={softStar(x, y, s, 5, 0.62)} fill={cols[i]} stroke={line} strokeWidth={1.3} strokeLinejoin="round" />
          <circle cx={r1(x)} cy={r1(y)} r={r1(s * 0.32)} fill="#fff3b0" />
        </g>; })}
      </g>;
    }
    case 'wizardhat': {
      const [x, y0] = top; const y = y0 + 8 * k; const w = 26 * k, hgt = 46 * k;
      const cone: Pt[] = [[x - w * 0.62, y - 2], [x - w * 0.3, y - hgt * 0.5], [x + w * 0.05, y - hgt * 0.92], [x + w * 0.62, y - hgt * 1.02], [x + w * 0.4, y - hgt * 0.8], [x + w * 0.35, y - hgt * 0.45], [x + w * 0.62, y - 2]];
      return <g>
        <path d={smooth(cone, true, 0.6)} fill="#6b4fd6" {...L} />
        <path d={`M${r1(x - w * 0.5)},${r1(y - 9 * k)} Q${r1(x)},${r1(y - 13 * k)} ${r1(x + w * 0.52)},${r1(y - 9 * k)}`} stroke="#ffd45a" strokeWidth={4 * k} fill="none" />
        <ellipse cx={r1(x)} cy={r1(y)} rx={r1(w)} ry={r1(7 * k)} fill="#5a3fc4" {...L} />
        <path d={star(x - w * 0.12, y - hgt * 0.42, 5 * k)} fill="#ffd45a" />
        <path d={star(x + w * 0.2, y - hgt * 0.68, 3.4 * k)} fill="#ffe9a0" />
        <circle cx={r1(x + w * 0.62)} cy={r1(y - hgt * 1.02)} r={3.2 * k} fill="#ffd45a" {...L} strokeWidth={1.2} />
      </g>;
    }
    default: return null;
  }
}
