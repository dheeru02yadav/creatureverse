// Illustrated portrait world map (400×560). Landmark positions are exported so screens can overlay pins exactly.
import { useId } from 'react';
import type { RegionId } from '../../game/types';
import { Pine, RoundTree, Crystal, Cloud, RadialDef, LinearDef, scatter, smooth } from './kit';

export const MAP_W = 400, MAP_H = 560;
/** Landmark centres in map units. */
export const MAP_POS: Record<RegionId, [number, number]> = {
  moon: [96, 104], cloud: [300, 92], forest: [112, 262], crystal: [292, 250], ocean: [100, 448], volcano: [298, 418],
};
export const HOME_POS: [number, number] = [200, 340];
export const MAP_ROUTE: RegionId[] = ['forest', 'crystal', 'ocean', 'cloud', 'volcano', 'moon'];

const star = 'M0,-8 C1,-2 2,-1 8,0 C2,1 1,2 0,8 C-1,2 -2,1 -8,0 C-2,-1 -1,-2 0,-8Z';

export function MapArt({ className, slice }: { className?: string; slice?: boolean }) {
  const p = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const land: [number, number][] = [[60, 200], [120, 170], [200, 190], [290, 175], [360, 210], [370, 300], [350, 380], [372, 460], [300, 500], [210, 470], [140, 395], [50, 360], [36, 280], [60, 200]];
  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} preserveAspectRatio={slice ? 'xMidYMid slice' : 'xMidYMid meet'} className={className} aria-hidden>
      <defs>
        <LinearDef id={`${p}sea`} stops={[[0, '#9fe2ec'], [0.5, '#5cc6d8'], [1, '#2f9cb8']]} />
        <LinearDef id={`${p}land`} stops={[[0, '#b8e08f'], [1, '#86c46e']]} />
        <RadialDef id={`${p}night`} color="#4a3ba8" inner={1} />
        <RadialDef id={`${p}lava`} color="#ffb347" />
        <RadialDef id={`${p}glow`} color="#ffffff" inner={0.7} />
        <LinearDef id={`${p}cr`} stops={[[0, '#e9e0ff'], [1, '#b9a6ff']]} />
        <pattern id={`${p}waves`} width="48" height="26" patternUnits="userSpaceOnUse">
          <path d="M4,14 q8,-7 16,0 q8,7 16,0" stroke="#ffffff" strokeWidth="1.6" fill="none" opacity=".35" />
        </pattern>
      </defs>
      <rect width={MAP_W} height={MAP_H} fill={`url(#${p}sea)`} />
      <rect width={MAP_W} height={MAP_H} fill={`url(#${p}waves)`} />
      {/* main island: shore, sand, grass */}
      <path d={smooth(land, true)} fill="#e9f8ff" opacity=".55" transform="translate(200,330) scale(1.06) translate(-200,-330)" />
      <path d={smooth(land, true)} fill="#f3dfa8" />
      <path d={smooth(land, true)} fill={`url(#${p}land)`} transform="translate(200,330) scale(.95) translate(-200,-330)" />
      {/* forest */}
      {scatter(201, 11, 60, 170, 222, 312).map((t) => t.i % 3 === 0
        ? <RoundTree key={t.i} x={t.x} y={t.y} h={30 + t.r * 10} fill="#4f9a52" trunk="#6b4a32" light="#8fcf73" />
        : <Pine key={t.i} x={t.x} y={t.y} h={34 + t.r * 14} fill="#3f8448" shade="#2f6b38" />)}
      {/* crystal valley */}
      <ellipse cx="292" cy="262" rx="66" ry="40" fill="#cbbaf5" opacity=".75" />
      {scatter(202, 7, 240, 345, 240, 290).map((c) => <Crystal key={c.i} x={c.x} y={c.y} h={26 + c.r * 22} w={11} tilt={(c.r - 0.5) * 30} light="#f6f1ff" mid={c.i % 3 === 0 ? '#9ff0d8' : '#b9a6ff'} dark="#7c60e0" />)}
      {/* volcano */}
      <ellipse cx="298" cy="440" rx="74" ry="44" fill="#8a4a44" opacity=".55" />
      <circle cx="298" cy="392" r="40" fill={`url(#${p}lava)`} className="cv-a-pulse" />
      <path d="M244,452 C268,420 284,396 290,388 L306,388 C314,396 330,420 352,452Z" fill="#7a3b45" />
      <path d="M298,388 L306,388 C314,396 330,420 352,452 L322,452Z" fill="#5c2c36" />
      <path d="M292,390 C290,410 300,420 290,446" stroke="#ff8a3d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <ellipse cx="298" cy="388" rx="9" ry="3" fill="#ffd27a" />
      {[0, 1, 2].map((i) => <circle key={i} cx={300 + i * 6} cy={374 - i * 12} r={5 + i * 3} fill="#d8b3b0" opacity={0.6 - i * 0.15} />)}
      {/* home village */}
      <g transform={`translate(${HOME_POS[0]},${HOME_POS[1]})`}>
        <circle r="30" fill={`url(#${p}glow)`} />
        <rect x="-11" y="-12" width="22" height="14" fill="#fff4e2" /><path d="M-15,-11 L0,-25 L15,-11Z" fill="#e7766a" />
        <rect x="-3" y="-6" width="6" height="8" rx="3" fill="#8f5a3a" />
      </g>
      {/* ocean realm: reef in the south-west sea */}
      <g transform="translate(100,452)">
        <ellipse rx="64" ry="34" fill="#9ff3f0" opacity=".7" />
        <ellipse rx="44" ry="20" fill="#7fe0e3" opacity=".7" />
        {[[-26, 6, '#ff8f9e'], [0, -4, '#ffa86b'], [24, 8, '#c38bff'], [-8, 14, '#ff8fc8']].map(([x, y, c], i) => (
          <path key={i} transform={`translate(${x},${y})`} d="M0,0 C0,-8 -6,-12 -8,-20 M0,0 C1,-10 6,-14 7,-22 M-3,-10 C-8,-12 -12,-14 -13,-18" stroke={c as string} strokeWidth="4" fill="none" strokeLinecap="round" />
        ))}
        <circle cx="16" cy="-12" r="4" fill="#fff" /><circle cx="15" cy="-13" r="1.4" fill="#fff" opacity=".9" />
      </g>
      {/* moonlight garden: night isle in the north-west */}
      <g transform="translate(96,104)">
        <circle r="78" fill={`url(#${p}night)`} opacity=".9" />
        <ellipse cx="0" cy="18" rx="62" ry="28" fill="#3b2f88" />
        <ellipse cx="0" cy="14" rx="54" ry="22" fill="#5a4bb8" />
        {[-30, -8, 18, 36].map((x, i) => <g key={i}><path d={`M${x},12 L${x},${-6 - (i % 2) * 6}`} stroke="#d9d2ff" strokeWidth="2.5" /><circle cx={x} cy={-12 - (i % 2) * 6} r={9} fill="#cfc4ff" /></g>)}
        <circle cx="26" cy="-42" r="16" fill="#fff6dc" /><circle cx="33" cy="-47" r="14" fill="#4a3ba8" />
        {[[-40, -30], [-14, -48], [44, -14], [-50, 6]].map(([x, y], i) => <path key={i} transform={`translate(${x},${y}) scale(.45)`} d={star} fill="#fff8d6" />)}
      </g>
      {/* cloud kingdom: floating in the north-east */}
      <g transform="translate(300,96)">
        <ellipse cx="0" cy="44" rx="60" ry="10" fill="#2f7fa0" opacity=".25" />
        <Cloud x={0} y={10} s={0.52} fill="#ffffff" shade="#d6e6fb" />
        <g transform="translate(0,4) scale(.3)">
          <rect x="-60" y="-70" width="120" height="70" fill="#f5f8ff" />
          <rect x="-90" y="-110" width="36" height="110" fill="#f5f8ff" /><path d="M-96,-110 L-72,-160 L-48,-110Z" fill="#7fa6ee" />
          <rect x="54" y="-100" width="36" height="100" fill="#f5f8ff" /><path d="M48,-100 L72,-146 L96,-100Z" fill="#7fa6ee" />
          <rect x="-22" y="-140" width="44" height="80" fill="#f5f8ff" /><path d="M-30,-140 L0,-200 L30,-140Z" fill="#ff9fc4" />
        </g>
        <Cloud x={-46} y={26} s={0.22} fill="#f4f8ff" />
      </g>
      {/* compass + decorations */}
      <g transform="translate(352,524)" opacity=".85">
        <circle r="20" fill="#fff8e6" stroke="#b0704a" strokeWidth="2" />
        <path d="M0,-17 L4,0 L0,17 L-4,0Z" fill="#e7766a" /><path d="M-17,0 L0,-4 L17,0 L0,4Z" fill="#b0704a" opacity=".7" />
        <text y="-23" textAnchor="middle" fontSize="9" fontWeight="800" fill="#7a4a2a" fontFamily="Fredoka, sans-serif">N</text>
      </g>
      {[[30, 520], [200, 540], [380, 160], [20, 160]].map(([x, y], i) => (
        <path key={i} d={`M${x - 12},${y} q6,-6 12,0 q6,6 12,0`} stroke="#fff" strokeWidth="2" fill="none" opacity=".5" />
      ))}
    </svg>
  );
}

/** Dotted travel route between landmarks (drawn over the map art, under the pins). */
export function MapRoute({ unlocked, className }: { unlocked: Record<RegionId, boolean>; className?: string }) {
  const segs: [RegionId | 'home', RegionId][] = [['home', 'forest'], ['home', 'crystal'], ['home', 'ocean'], ['forest', 'moon'], ['crystal', 'cloud'], ['crystal', 'volcano']];
  const pos = (id: RegionId | 'home') => (id === 'home' ? HOME_POS : MAP_POS[id]);
  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className={className} aria-hidden>
      {segs.map(([a, b], i) => {
        const [x1, y1] = pos(a), [x2, y2] = pos(b);
        const mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15;
        const open = unlocked[b];
        return <path key={i} d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" stroke={open ? '#fff6d6' : '#ffffff'} strokeWidth={open ? 3.5 : 2.5} strokeDasharray={open ? '2 9' : '1 8'} strokeLinecap="round" opacity={open ? 0.95 : 0.45} />;
      })}
    </svg>
  );
}
