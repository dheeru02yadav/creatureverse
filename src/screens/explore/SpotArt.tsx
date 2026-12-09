// Hidden search spots per region (bush / crystals / cloud / warm rock / coral / moonflower) as small SVGs.
import type { RegionId } from '../../game/types';

export function SpotArt({ region, opened, size = 112 }: { region: RegionId; opened?: boolean; size?: number }) {
  const o = opened;
  return (
    <svg viewBox="-60 -86 120 100" width={size} height={size * (100 / 120)} style={{ overflow: 'visible', filter: o ? 'saturate(.6) brightness(.92)' : undefined }} aria-hidden>
      <ellipse cx="0" cy="8" rx="50" ry="9" fill="rgba(0,0,0,.22)" />
      {region === 'forest' && (<>
        <circle cx="-26" cy="-18" r="26" fill="#3f8a45" /><circle cx="24" cy="-16" r="27" fill="#3f8a45" />
        <circle cx="0" cy={o ? -26 : -34} r="32" fill="#4f9f52" />
        <circle cx="-30" cy="-6" r="18" fill="#5fb25a" /><circle cx="30" cy="-4" r="18" fill="#5fb25a" />
        <circle cx="-8" cy="-46" r="12" fill="#86cf6f" opacity=".8" />
        {!o && [[-14, -20], [10, -30], [22, -12], [-28, -28]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill={i % 2 ? '#ff6f9a' : '#7d6cff'} />)}
        <path d="M-40,6 L40,6" stroke="#2f6b36" strokeWidth="6" strokeLinecap="round" />
      </>)}
      {region === 'crystal' && (<>
        <path d="M-34,6 L-34,-34 L-22,-52 L-10,-34 L-10,6Z" fill="#c3b0ff" /><path d="M-22,-52 L-10,-34 L-10,6 L-22,6Z" fill="#8e74ea" />
        <path d="M-12,6 L-12,-56 L4,-80 L20,-56 L20,6Z" fill="#9ff0d8" /><path d="M4,-80 L20,-56 L20,6 L4,6Z" fill="#5fcfb5" />
        <path d="M16,6 L16,-26 L28,-42 L40,-26 L40,6Z" fill="#ffc4e4" /><path d="M28,-42 L40,-26 L40,6 L28,6Z" fill="#e98fc0" />
        <path d="M-6,-50 L-6,-14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
        {o && <path d="M-50,6 L50,6" stroke="#7c60e0" strokeWidth="5" strokeLinecap="round" opacity=".6" />}
      </>)}
      {region === 'cloud' && (<>
        <g transform={o ? 'translate(0,6) scale(1,.85)' : undefined}>
          <circle cx="-28" cy="-14" r="22" fill="#eaf3ff" /><circle cx="-4" cy="-34" r="30" fill="#ffffff" /><circle cx="26" cy="-20" r="24" fill="#f4f8ff" />
          <rect x="-50" y="-16" width="96" height="22" rx="11" fill="#ffffff" />
          <ellipse cx="-2" cy="2" rx="46" ry="6" fill="#cfe0f7" />
          <circle cx="-14" cy="-40" r="9" fill="#fff" opacity=".9" />
        </g>
        {!o && <path transform="translate(30,-50)" d="M0,-8 C1,-2 2,-1 8,0 C2,1 1,2 0,8 C-1,2 -2,1 -8,0 C-2,-1 -1,-2 0,-8Z" fill="#ffd86b" />}
      </>)}
      {region === 'volcano' && (<>
        <path d="M-46,6 C-50,-20 -30,-44 -4,-46 C24,-48 46,-30 46,-6 L44,6Z" fill="#4a2630" />
        <path d="M-46,6 C-50,-20 -30,-44 -4,-46 C-20,-36 -30,-16 -28,6Z" fill="#6a3436" />
        <path d={o ? 'M-20,-30 L-6,-18 L-14,-4 M8,-36 L14,-20 L28,-14' : 'M-20,-30 L-6,-18 L-14,-4 L-2,4 M8,-36 L14,-20 L28,-14 L30,0'} stroke="#ffb347" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-20,-30 L-6,-18 L-14,-4 M8,-36 L14,-20 L28,-14" stroke="#fff1a8" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity=".8" />
      </>)}
      {region === 'ocean' && (<>
        <g fill="none" strokeLinecap="round">
          <path d="M-20,6 C-20,-20 -36,-32 -40,-56 M-20,-16 C-6,-30 -8,-44 -2,-60 M-30,-36 C-42,-40 -48,-44 -52,-50" stroke="#ff7f96" strokeWidth="9" />
          <path d="M16,6 C18,-18 30,-30 34,-50 M22,-20 C34,-24 40,-30 46,-40" stroke="#ffa86b" strokeWidth="8" />
        </g>
        <path d={o ? 'M-6,6 C-6,-6 18,-14 26,-4 L26,6Z' : 'M-14,6 C-14,-14 14,-14 14,6Z'} fill="#f6a8c8" stroke="#ffd0e0" strokeWidth="2" />
        {!o && <circle cx="0" cy="-2" r="5.5" fill="#fff" />}
        <ellipse cx="0" cy="6" rx="46" ry="5" fill="#e7c68e" />
      </>)}
      {region === 'moon' && (<>
        {[[-26, -30, '#a8f0ff'], [6, -52, '#ffc3ee'], [32, -26, '#d2c6ff']].map(([x, y, c], i) => (
          <g key={i}>
            <path d={`M${x},${y} C${(x as number) + 2},-14 ${(x as number) - 2},-4 ${x},6`} stroke="#3f8a8a" strokeWidth="3" fill="none" />
            <path transform={`translate(${x},${y}) ${o ? 'rotate(30)' : ''}`} d="M-12,0 C-12,-20 12,-20 12,0 L8,5 L4,0 L0,6 L-4,0 L-8,5Z" fill={c as string} />
          </g>
        ))}
        <ellipse cx="0" cy="4" rx="40" ry="8" fill="#3b2f88" />
      </>)}
    </svg>
  );
}
