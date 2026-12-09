// Ambient particle layer: pure CSS animations on a handful of spans (no JS loop).
import { memo, type CSSProperties } from 'react';
import { rng } from './kit';

export type AmbientKind = 'clouds' | 'twinkle' | 'fireflies' | 'bubbles' | 'embers' | 'petals' | 'leaves' | 'motes' | 'shards' | 'hearts';

const PETAL = 'M0,-7 C5,-7 7,-2 0,7 C-7,-2 -5,-7 0,-7Z';
const LEAF = 'M0,-9 C7,-5 7,5 0,9 C-7,5 -7,-5 0,-9Z M0,-9 L0,9';
const HEART = 'M0,6 C-9,-1 -6,-9 0,-4 C6,-9 9,-1 0,6Z';

function Particle({ kind, i, r, tint }: { kind: AmbientKind; i: number; r: () => number; tint?: string }) {
  const left = `${(r() * 100).toFixed(1)}%`;
  const dur = (a: number, b: number) => a + r() * (b - a);
  const delay = (d: number) => `${(-r() * d).toFixed(2)}s`;
  switch (kind) {
    case 'clouds': {
      const d = dur(70, 130), s = 0.5 + r() * 0.9;
      return (
        <div className="cv-a-track" style={{ animation: `cv-a-drift ${d}s linear ${delay(d)} infinite` }}>
          <svg viewBox="-110 -70 220 120" style={{ position: 'absolute', left: '-12%', top: `${(4 + r() * 34).toFixed(1)}%`, width: 180 * s, opacity: 0.55 + r() * 0.35 }}>
            <g fill={tint ?? '#fff'}><circle cx="-56" cy="6" r="30" /><circle cx="-14" cy="-14" r="42" /><circle cx="34" cy="-4" r="36" /><circle cx="72" cy="10" r="24" /><rect x="-88" y="6" width="182" height="30" rx="15" /></g>
          </svg>
        </div>
      );
    }
    case 'twinkle': {
      const sz = 6 + r() * 12, d = dur(1.8, 4.2);
      return (
        <svg viewBox="-10 -10 20 20" style={{ position: 'absolute', left, top: `${(r() * 70).toFixed(1)}%`, width: sz, height: sz, animation: `cv-a-tw ${d}s ease-in-out ${delay(d)} infinite` }}>
          <path d="M0,-10 C1,-2 2,-1 10,0 C2,1 1,2 0,10 C-1,2 -2,1 -10,0 C-2,-1 -1,-2 0,-10Z" fill={tint ?? '#fff8d6'} />
        </svg>
      );
    }
    case 'fireflies': {
      const sz = 5 + r() * 5, d = dur(5, 10);
      return (
        <span style={{ position: 'absolute', left, top: `${(30 + r() * 62).toFixed(1)}%`, width: sz, height: sz, borderRadius: 99, background: tint ?? '#fff7a8',
          boxShadow: `0 0 ${sz * 2}px ${sz}px ${tint ?? 'rgba(255,240,120,.55)'}`, animation: `cv-a-fly ${d}s ease-in-out ${delay(d)} infinite` }} />
      );
    }
    case 'bubbles': case 'embers': {
      const ember = kind === 'embers';
      const sz = ember ? 3 + r() * 5 : 6 + r() * 16, d = ember ? dur(7, 14) : dur(9, 18);
      const st: CSSProperties = ember
        ? { width: sz, height: sz, borderRadius: 99, background: r() > 0.5 ? '#ffd36b' : '#ff8a4c', boxShadow: `0 0 ${sz * 2.4}px ${sz * 0.8}px rgba(255,140,60,.65)` }
        : { width: sz, height: sz, borderRadius: 99, border: '1.5px solid rgba(255,255,255,.75)', background: 'radial-gradient(circle at 32% 30%, rgba(255,255,255,.95) 0 14%, rgba(255,255,255,.12) 30%, rgba(255,255,255,.05) 70%)' };
      return (
        <div className="cv-a-track" style={{ animation: `cv-a-rise ${d}s linear ${delay(d)} infinite` }}>
          <span style={{ position: 'absolute', left, top: '100%', ...st, animation: `cv-a-wobble ${dur(2.5, 4)}s ease-in-out ${delay(3)} infinite` }} />
        </div>
      );
    }
    case 'petals': case 'leaves': case 'hearts': {
      const sz = 10 + r() * 10, d = dur(14, 26);
      const colors = kind === 'petals' ? ['#ffc6dc', '#ffe0ec', '#f7b2d9', '#ffffff'] : kind === 'leaves' ? ['#9ed36f', '#c7e57a', '#ffcf6b', '#7fbf5f'] : ['#ff8fb8', '#ffb3cf', '#ff6fa5'];
      const c = tint ?? colors[i % colors.length];
      const path = kind === 'petals' ? PETAL : kind === 'leaves' ? LEAF : HEART;
      return (
        <div className="cv-a-track" style={{ animation: `cv-a-fall ${d}s linear ${delay(d)} infinite` }}>
          <svg viewBox="-12 -12 24 24" style={{ position: 'absolute', left, top: 0, width: sz, height: sz, opacity: 0.85, animation: `cv-a-sway ${dur(3, 5)}s ease-in-out ${delay(4)} infinite` }}>
            <path d={path} fill={c} stroke={kind === 'leaves' ? 'rgba(0,0,0,.15)' : 'none'} strokeWidth="1" />
          </svg>
        </div>
      );
    }
    case 'shards': {
      const sz = 8 + r() * 12, d = dur(16, 28);
      return (
        <div className="cv-a-track" style={{ animation: `cv-a-rise ${d}s linear ${delay(d)} infinite` }}>
          <svg viewBox="-10 -14 20 28" style={{ position: 'absolute', left, top: '100%', width: sz, height: sz * 1.4, opacity: 0.8, animation: `cv-a-sway ${dur(4, 7)}s ease-in-out ${delay(5)} infinite`, filter: 'drop-shadow(0 0 6px rgba(200,180,255,.9))' }}>
            <path d="M0,-14 L8,-4 L0,14 L-8,-4Z" fill={tint ?? '#e9defe'} /><path d="M0,-14 L8,-4 L0,14Z" fill="#b9a6ff" opacity=".7" />
          </svg>
        </div>
      );
    }
    case 'motes': default: {
      const sz = 2 + r() * 4, d = dur(10, 20);
      return (
        <div className="cv-a-track" style={{ animation: `cv-a-rise ${d}s linear ${delay(d)} infinite` }}>
          <span style={{ position: 'absolute', left, top: `${(60 + r() * 50).toFixed(0)}%`, width: sz, height: sz, borderRadius: 99, background: tint ?? 'rgba(255,248,214,.95)',
            boxShadow: `0 0 ${sz * 3}px rgba(255,240,190,.8)`, animation: `cv-a-wobble ${dur(3, 6)}s ease-in-out ${delay(4)} infinite` }} />
        </div>
      );
    }
  }
}

/** Renders a few particle groups. `spec` = [[kind, count, tint?], ...] */
export const Ambient = memo(function Ambient({ spec, seed = 7 }: { spec: [AmbientKind, number, string?][]; seed?: number }) {
  const r = rng(seed);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {spec.flatMap(([k, n, tint], g) => Array.from({ length: n }, (_, i) => <Particle key={`${g}-${i}`} kind={k} i={i} r={r} tint={tint} />))}
    </div>
  );
});
