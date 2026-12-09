// Element egg: painted art when available, else a speckled SVG egg tinted per element (with crack stages).
import { useId } from 'react';
import type { Element } from '../../game/types';
import { useAsset } from '../../art/assets';

const EGG: Record<Element, { a: string; b: string; spot: string; band: string }> = {
  flame: { a: '#ffd6a8', b: '#ff8a4c', spot: '#ff5d3b', band: '#ffcf4a' },
  tide: { a: '#d6fbff', b: '#4fcbd6', spot: '#2f9cb8', band: '#ff9fc0' },
  leaf: { a: '#eaffd6', b: '#7ec76a', spot: '#4f9a52', band: '#ffb3c7' },
  crystal: { a: '#f3edff', b: '#a58cff', spot: '#7c60e0', band: '#8ff0d8' },
  cloud: { a: '#ffffff', b: '#9ccaff', spot: '#5aa7f5', band: '#ffd86b' },
  moon: { a: '#e8e2ff', b: '#6b5bd6', spot: '#3b2f88', band: '#fff1a8' },
};
export const EGG_PATH = 'M50,4 C78,4 94,46 94,76 C94,104 74,122 50,122 C26,122 6,104 6,76 C6,46 22,4 50,4Z';

/** cracks: 0 none, 1 hairline, 2 big */
export function EggArt({ element, size = 120, cracks = 0, glow }: { element: Element; size?: number; cracks?: 0 | 1 | 2; glow?: boolean }) {
  const painted = useAsset(`/assets/creature-eggs/egg-${element}.webp`);
  const id = 'egg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = EGG[element];
  const crackPath = cracks === 2 ? 'M14,66 L26,58 L34,70 L46,56 L54,70 L64,58 L74,70 L86,60' : 'M30,60 L40,66 L48,58 L56,66';
  return (
    <div className="relative" style={{ width: size, height: size * 1.24 }}>
      {glow && <div className="cv-twinkle absolute -inset-[30%] rounded-full" style={{ background: `radial-gradient(circle, ${c.band}aa 0%, transparent 62%)`, animationDuration: '2.6s' }} />}
      {painted
        ? <img src={painted} alt="" className="relative h-full w-full object-contain" draggable={false} />
        : (
          <svg viewBox="0 0 100 126" className="relative h-full w-full" aria-hidden>
            <defs>
              <radialGradient id={`${id}g`} cx=".36" cy=".3" r=".85"><stop offset="0" stopColor={c.a} /><stop offset=".6" stopColor={c.b} /><stop offset="1" stopColor={c.spot} /></radialGradient>
              <clipPath id={`${id}c`}><path d={EGG_PATH} /></clipPath>
            </defs>
            <path d={EGG_PATH} fill={`url(#${id}g)`} stroke="#3a2d40" strokeOpacity=".25" strokeWidth="2.5" />
            <g clipPath={`url(#${id}c)`}>
              <path d="M0,86 C20,78 30,92 50,84 C70,76 80,92 100,84 L100,98 C80,106 70,90 50,98 C30,106 20,92 0,100Z" fill={c.band} opacity=".85" />
              {[[30, 34, 7], [66, 26, 5], [72, 54, 8], [24, 64, 5], [52, 46, 4], [40, 110, 6], [70, 108, 5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={c.spot} opacity=".45" />)}
              <ellipse cx="34" cy="30" rx="10" ry="16" fill="#fff" opacity=".45" transform="rotate(-20 34 30)" />
            </g>
            {cracks > 0 && <path d={crackPath} stroke="#3a2d40" strokeWidth={cracks === 2 ? 3 : 2} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
          </svg>
        )}
    </div>
  );
}
