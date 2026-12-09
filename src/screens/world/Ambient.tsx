// Ambient scene life (CSS animations only): drifting clouds, twinkling sparkles, fireflies, swaying grass,
// a glowing pet platform and a night overlay. Disabled automatically by html.cv-reduce.
import { useMemo, useEffect, useState } from 'react';

const CSS = `
@keyframes cvw-sway { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(4deg) } }
@keyframes cvw-fly { 0% { transform: translate(0,0) } 25% { transform: translate(18px,-22px) } 50% { transform: translate(-8px,-40px) } 75% { transform: translate(-22px,-14px) } 100% { transform: translate(0,0) } }
@keyframes cvw-glow { 0%,100% { opacity: .15 } 50% { opacity: 1 } }
@keyframes cvw-cloud { from { transform: translateX(-30vw) } to { transform: translateX(130vw) } }
@keyframes cvw-zzz { 0% { transform: translate(0,0) scale(.6); opacity: 0 } 20% { opacity: 1 } 100% { transform: translate(34px,-90px) scale(1.25); opacity: 0 } }
@keyframes cvw-pulse { 0%,100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,200,61,.65) } 50% { transform: scale(1.06); box-shadow: 0 0 0 10px rgba(255,200,61,0) } }
@keyframes cvw-ring { 0%,100% { transform: scale(1); opacity: .55 } 50% { transform: scale(1.08); opacity: .9 } }
@keyframes cvw-petal { 0% { transform: translate(0,0) rotate(0) } 100% { transform: translate(-60vw, 70vh) rotate(540deg) } }
.cvw-sway { animation: cvw-sway 4.5s ease-in-out infinite; transform-origin: 50% 100%; }
.cvw-fly { animation: cvw-fly 9s ease-in-out infinite; }
.cvw-glow { animation: cvw-glow 2.6s ease-in-out infinite; }
.cvw-cloud { animation: cvw-cloud linear infinite; }
.cvw-zzz { animation: cvw-zzz 2.6s ease-out infinite; }
.cvw-pulse { animation: cvw-pulse 1.8s ease-in-out infinite; }
.cvw-ring { animation: cvw-ring 3.4s ease-in-out infinite; }
.cvw-petal { animation: cvw-petal linear infinite; }
`;
export function AmbientStyles() { return <style>{CSS}</style>; }

/** Deterministic pseudo-random so layouts are stable between renders. */
function rng(seed: number) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

function CloudShape({ w, opacity }: { w: number; opacity: number }) {
  return (
    <svg width={w} height={w * 0.42} viewBox="0 0 200 84" style={{ opacity }} aria-hidden>
      <defs><linearGradient id="cvw-cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity=".72" /></linearGradient></defs>
      <path d="M22 70c-14 0-20-10-18-19 3-12 16-15 25-11 2-17 17-28 34-24 8-14 30-18 44-6 9-8 28-7 35 7 16-2 30 9 30 25 12 2 20 11 18 20-1 6-6 8-12 8z" fill="url(#cvw-cl)" />
    </svg>
  );
}

export function Clouds({ count = 4, top = 4, spread = 36 }: { count?: number; top?: number; spread?: number }) {
  const clouds = useMemo(() => { const r = rng(11); return Array.from({ length: count }, (_, i) => ({ top: top + r() * spread, w: 110 + r() * 140, dur: 70 + r() * 60, delay: -(i / count) * 120 - r() * 20, op: 0.55 + r() * 0.35 })); }, [count, top, spread]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {clouds.map((c, i) => (
        <div key={i} className="cvw-cloud absolute left-0" style={{ top: `${c.top}%`, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
          <CloudShape w={c.w} opacity={c.op} />
        </div>
      ))}
    </div>
  );
}

export function Sparkles({ count = 18, color = '#fff6c9', area = [0, 0, 100, 70] as [number, number, number, number], seed = 3 }: { count?: number; color?: string; area?: [number, number, number, number]; seed?: number }) {
  const pts = useMemo(() => { const r = rng(seed); return Array.from({ length: count }, () => ({ x: area[0] + r() * (area[2] - area[0]), y: area[1] + r() * (area[3] - area[1]), s: 6 + r() * 12, d: r() * 3, dur: 1.8 + r() * 2.4 })); }, [count, area, seed]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {pts.map((p, i) => (
        <svg key={i} className="cv-twinkle absolute" width={p.s} height={p.s} viewBox="0 0 20 20" style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.d}s`, animationDuration: `${p.dur}s`, filter: `drop-shadow(0 0 4px ${color})` }}>
          <path d="M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z" fill={color} />
        </svg>
      ))}
    </div>
  );
}

export function Fireflies({ count = 10, color = '#fff59a', area = [5, 40, 95, 92] as [number, number, number, number] }: { count?: number; color?: string; area?: [number, number, number, number] }) {
  const pts = useMemo(() => { const r = rng(29); return Array.from({ length: count }, () => ({ x: area[0] + r() * (area[2] - area[0]), y: area[1] + r() * (area[3] - area[1]), d: -r() * 9, g: -r() * 3, s: 4 + r() * 4, dur: 7 + r() * 6 })); }, [count, area]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {pts.map((p, i) => (
        <span key={i} className="cvw-fly absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.d}s`, animationDuration: `${p.dur}s` }}>
          <span className="cvw-glow block rounded-full" style={{ width: p.s, height: p.s, background: color, boxShadow: `0 0 10px 3px ${color}`, animationDelay: `${p.g}s` }} />
        </span>
      ))}
    </div>
  );
}

/** Foreground grass tufts + flowers along the bottom edge, swaying. */
export function Meadow({ ground = '#3b7341', flowers = ['#ff8fb8', '#ffd84a', '#ffffff', '#b9a6ff'], density = 1 }: { ground?: string; flowers?: string[]; density?: number }) {
  const items = useMemo(() => {
    const r = rng(7); const n = Math.round(16 * density);
    return Array.from({ length: n }, (_, i) => ({ x: (i / n) * 100 + r() * 4, h: 26 + r() * 34, flower: r() < 0.45, c: flowers[Math.floor(r() * flowers.length)], d: -r() * 4, dur: 3.6 + r() * 2.5, far: r() < 0.35 }));
  }, [density, flowers]);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24" aria-hidden>
      {items.map((g, i) => (
        <div key={i} className="cvw-sway absolute bottom-0" style={{ left: `${g.x}%`, animationDelay: `${g.d}s`, animationDuration: `${g.dur}s`, opacity: g.far ? 0.7 : 1, zIndex: g.far ? 0 : 2 }}>
          <svg width="34" height={g.h + 14} viewBox={`0 0 34 ${g.h + 14}`}>
            <path d={`M17 ${g.h + 14} C 14 ${g.h * 0.6}, 6 ${g.h * 0.4}, 3 14`} stroke={ground} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d={`M17 ${g.h + 14} C 18 ${g.h * 0.5}, 20 ${g.h * 0.3}, 17 6`} stroke={ground} strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d={`M17 ${g.h + 14} C 20 ${g.h * 0.6}, 28 ${g.h * 0.45}, 31 16`} stroke={ground} strokeWidth="4" fill="none" strokeLinecap="round" />
            {g.flower && (<g transform="translate(17 8)">
              {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5.4" fill={g.c} transform={`rotate(${a})`} />)}
              <circle r="3" fill="#ffcf4a" />
            </g>)}
          </svg>
        </div>
      ))}
    </div>
  );
}

/** Soft glowing disc the pet stands on. */
export function PetPlatform({ color = '#ffffff', width = 300 }: { color?: string; width?: number }) {
  return (
    <div className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ width, height: width * 0.26, bottom: -width * 0.07 }} aria-hidden>
      <div className="cvw-ring absolute inset-0 rounded-[50%]" style={{ background: `radial-gradient(closest-side, ${color}cc, ${color}55 60%, transparent)` }} />
      <div className="absolute inset-x-[18%] inset-y-[30%] rounded-[50%] bg-black/18 blur-[6px]" />
    </div>
  );
}

/** Night overlay with stars + moon, shown while the pet naps. */
export function NightTint({ on }: { on: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 transition-opacity duration-1000" style={{ opacity: on ? 1 : 0 }} aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(23,20,66,.82)_0%,rgba(43,38,96,.62)_55%,rgba(43,38,96,.35)_100%)]" />
      <div className="absolute right-[12%] top-[14%] size-16 rounded-full bg-[#fff4c9] shadow-[0_0_60px_18px_rgba(255,240,190,.45)]">
        <div className="absolute -right-1 -top-2 size-14 rounded-full bg-[#2a2563]" />
      </div>
      {on && <Sparkles count={26} color="#ffffff" area={[2, 2, 98, 60]} seed={51} />}
    </div>
  );
}

export function Zzz() {
  return (
    <div className="pointer-events-none absolute -top-4 right-[18%]" aria-hidden>
      {[0, 0.85, 1.7].map((d, i) => (
        <span key={i} className="cvw-zzz absolute font-display text-white" style={{ animationDelay: `${d}s`, fontSize: 22 + i * 6, textShadow: '0 2px 0 #3b3480, 0 0 12px rgba(160,150,255,.8)' }}>Z</span>
      ))}
    </div>
  );
}

/** Re-render every `ms` (for countdowns / derived time). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function timeAgo(t: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
