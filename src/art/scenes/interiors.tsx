// Home floating isle + cosy interiors, composed for tall phone-portrait frames (600-unit-wide art).
import type { ReactNode } from 'react';
import { Layer, Sky, ridge, scatter, RoundTree, Cloud, RadialDef, LinearDef, Pine, Room } from './kit';
import { Corners, type SceneProps } from './regions';

function Defs({ children }: { children: ReactNode }) {
  return <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }}><defs>{children}</defs></svg>;
}
const star = 'M0,-8 C1,-2 2,-1 8,0 C2,1 1,2 0,8 C-1,2 -2,1 -8,0 C-2,-1 -1,-2 0,-8Z';

// ------------------------------------------------------------------ WORLD (home floating isle)
function Isle({ x, y, s, fall }: { x: number; y: number; s: number; fall?: boolean }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {fall && <path d="M18,10 L30,10 L34,150 L14,150Z" fill="#dff6ff" opacity=".75" />}
      <path d="M-70,0 C-60,30 -30,70 -6,110 C0,118 8,118 12,108 C34,70 60,30 70,0Z" fill="#b58a62" />
      <path d="M-70,0 C-50,22 -30,40 -10,46 L-6,110 C-30,70 -60,30 -70,0Z" fill="#8f6a4a" />
      <ellipse cx="0" cy="0" rx="72" ry="16" fill="#7cc46a" />
      <RoundTree x={-24} y={2} h={70} fill="#5fae5a" trunk="#6b4a32" light="#9ad97a" />
      <RoundTree x={26} y={4} h={52} fill="#6dbb62" trunk="#6b4a32" />
    </g>
  );
}
export function WorldScene({ p }: SceneProps) {
  return (
    <>
      <Defs>
        <RadialDef id={`${p}sun`} color="#fff4cc" />
        <LinearDef id={`${p}meadow`} stops={[[0, '#a8db86'], [0.5, '#7cc46a'], [1, '#4f9a52']]} />
        <LinearDef id={`${p}far`} stops={[[0, '#b9dcd6'], [1, '#cfe9d6']]} />
      </Defs>
      <Sky stops="#7cc3ee 0%, #a9dbf3 28%, #e3f1ea 52%, #fff0cf 72%, #ffe6b6 100%" glow="radial-gradient(60% 34% at 82% 14%, rgba(255,247,214,.95), transparent 70%)" />
      <Layer top height="62%" vh={620} vw={600} align="xMidYMin slice" depth={2}>
        <Cloud x={110} y={120} s={0.55} fill="#ffffff" opacity={0.9} />
        <Cloud x={500} y={250} s={0.45} fill="#ffffff" opacity={0.8} />
        <g className="cv-a-bob" style={{ animationDuration: '8s' }}><Isle x={110} y={330} s={0.7} fall /></g>
        <g className="cv-a-bob" style={{ animationDuration: '10s', animationDelay: '-3s' }}><Isle x={490} y={170} s={0.48} /></g>
        <g className="cv-a-bob" style={{ animationDuration: '12s', animationDelay: '-6s' }}><Isle x={420} y={410} s={0.3} /></g>
      </Layer>
      <Layer depth={4} height="52%" vh={520} vw={600}>
        <path d={ridge(81, { w: 600, h: 520, y: 210, amp: 60, n: 5 })} fill={`url(#${p}far)`} />
        <path d={ridge(82, { w: 600, h: 520, y: 270, amp: 30, n: 6 })} fill="#a8d6b2" />
        {scatter(83, 9, -20, 620, 280, 300).map((t) => <Pine key={t.i} x={t.x} y={t.y + 14} h={50 + t.r * 30} fill="#8cc29b" />)}
      </Layer>
      <Layer depth={8} height="40%" vh={400} vw={600}>
        <path d={ridge(84, { w: 600, h: 400, y: 150, amp: 34, n: 4 })} fill="#8fcd78" />
        {[[40, 160, 120], [560, 150, 140], [100, 170, 80]].map(([x, y, h], i) => <RoundTree key={i} x={x} y={y} h={h} fill={i === 1 ? '#5fae5a' : '#6dbb62'} trunk="#6b4a32" light="#a5df82" />)}
        {/* cottage */}
        <g transform="translate(470,170) scale(.8)">
          <rect x="-40" y="-50" width="80" height="50" fill="#fff4e2" />
          <path d="M-52,-48 L0,-96 L52,-48Z" fill="#e7766a" /><path d="M0,-96 L52,-48 L30,-48Z" fill="#c95a52" />
          <rect x="-10" y="-28" width="20" height="28" rx="10" fill="#8f5a3a" /><rect x="18" y="-38" width="14" height="14" rx="3" fill="#ffd98a" />
          <rect x="22" y="-110" width="12" height="26" fill="#b0705a" />
        </g>
      </Layer>
      <Layer depth={13} height="27%" vh={300} vw={600}>
        <path d={ridge(85, { w: 600, h: 300, y: 70, amp: 16, n: 4 })} fill={`url(#${p}meadow)`} />
        <path d="M240,300 C260,220 300,150 330,80 C345,74 360,76 370,82 C350,150 340,220 360,300Z" fill="#f2d9a4" opacity=".8" />
        {scatter(86, 34, 0, 600, 90, 290).map((f) => (
          <g key={f.i} transform={`translate(${f.x},${f.y})`}>
            <path d="M-6,6 Q-4,-8 -1,4 Q1,-12 3,4 Q6,-6 8,6Z" fill={f.r > 0.5 ? '#6db85a' : '#3f8a45'} />
            {f.i % 2 === 0 && <circle cx="6" cy="-4" r={2.5 + f.r * 2} fill={['#fff3a8', '#ffb8d6', '#ffffff', '#c9b6ff'][f.i % 4]} />}
          </g>
        ))}
      </Layer>
      <Corners w="30%" max={200} vb="0 0 200 260">
        {[[20, 230, -30], [50, 250, 0], [80, 260, 30], [0, 200, -60]].map(([x, y, r], i) => (
          <path key={i} transform={`translate(${x},${y}) rotate(${r})`} d="M0,0 C-10,-40 -6,-80 0,-110 C6,-80 10,-40 0,0Z" fill={i % 2 ? '#4f9a52' : '#6db85a'} />
        ))}
        {[[40, 150, '#ffb8d6'], [90, 190, '#fff3a8'], [15, 120, '#ffffff']].map(([x, y, c], i) => (
          <g key={i} transform={`translate(${x},${y})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-7" rx="5" ry="8" fill={c as string} transform={`rotate(${a})`} />)}<circle r="4" fill="#ffc83d" /></g>
        ))}
      </Corners>
    </>
  );
}

// ------------------------------------------------------------------ NURSERY
export function NurseryScene({ p }: SceneProps) {
  return (
    <>
      <Room>
        <defs>
          <LinearDef id={`${p}wall`} stops={[[0, '#ffe6cf'], [1, '#ffd2b6']]} />
          <LinearDef id={`${p}floor`} stops={[[0, '#c98f62'], [1, '#9b6b4e']]} />
          <LinearDef id={`${p}win`} stops={[[0, '#9fd6f6'], [1, '#ffe9c4']]} />
          <LinearDef id={`${p}beam`} stops={[[0, '#fff6d6', 0.55], [1, '#fff6d6', 0]]} />
          <RadialDef id={`${p}lamp`} color="#ffe2a0" />
          <RadialDef id={`${p}rug`} color="#ffffff" inner={0.5} />
          <pattern id={`${p}paper`} width="60" height="60" patternUnits="userSpaceOnUse">
            <path transform="translate(15,15) scale(.7)" d={star} fill="#ffffff" opacity=".7" />
            <circle cx="45" cy="45" r="3" fill="#f6b99a" opacity=".6" />
          </pattern>
        </defs>
        <rect width="600" height="1000" fill={`url(#${p}wall)`} />
        <rect width="600" height="640" fill={`url(#${p}paper)`} />
        {/* window */}
        <g transform="translate(300,0)">
          <path d="M-130,420 L-130,190 C-130,100 130,100 130,190 L130,420Z" fill="#fff4e6" />
          <path d="M-112,404 L-112,196 C-112,120 112,120 112,196 L112,404Z" fill={`url(#${p}win)`} />
          <Cloud x={-40} y={240} s={0.4} fill="#fff" /><Cloud x={60} y={300} s={0.3} fill="#fff" />
          <path d="M-112,360 C-60,330 0,350 40,330 C70,316 100,330 112,320 L112,404 L-112,404Z" fill="#9ed59a" />
          <path d="M0,124 L0,404 M-112,270 L112,270" stroke="#fff4e6" strokeWidth="10" />
          <rect x="-150" y="404" width="300" height="22" rx="8" fill="#f1c49c" />
          <path d="M-170,110 C-150,200 -175,300 -150,430 L-200,430 C-205,300 -190,190 -205,110Z" fill="#ff9fb8" />
          <path d="M170,110 C150,200 175,300 150,430 L200,430 C205,300 190,190 205,110Z" fill="#ff9fb8" />
          <rect x="-215" y="96" width="430" height="16" rx="8" fill="#b0704a" />
        </g>
        <path d="M190,420 L410,420 L560,880 L40,880Z" fill={`url(#${p}beam)`} className="cv-a-rays" />
        {/* wainscot */}
        <rect y="600" width="600" height="110" fill="#f7c3a4" />
        {[30, 170, 310, 450].map((x) => <rect key={x} x={x} y="618" width="120" height="74" rx="10" fill="#f3b694" />)}
        <rect y="596" width="600" height="12" fill="#e9a988" />
        {/* floor */}
        <rect y="708" width="600" height="292" fill={`url(#${p}floor)`} />
        {[760, 830, 920].map((y) => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#8a5c40" strokeWidth="3" opacity=".35" />)}
        <ellipse cx="300" cy="860" rx="290" ry="100" fill="#ffd9e6" />
        <ellipse cx="300" cy="860" rx="250" ry="80" fill="#ffeaf1" />
        <ellipse cx="300" cy="860" rx="200" ry="60" fill="none" stroke="#ffc2d6" strokeWidth="6" strokeDasharray="2 14" strokeLinecap="round" />
        {/* shelf left */}
        <rect x="50" y="470" width="150" height="12" rx="4" fill="#b0704a" />
        <g transform="translate(90,470)"><circle cx="0" cy="-22" r="20" fill="#bfe3ff" /><circle cx="-12" cy="-40" r="8" fill="#bfe3ff" /><circle cx="12" cy="-40" r="8" fill="#bfe3ff" /><circle cx="-6" cy="-24" r="2.5" fill="#2a2140" /><circle cx="6" cy="-24" r="2.5" fill="#2a2140" /></g>
        <g transform="translate(150,470)"><rect x="-14" y="-44" width="28" height="44" rx="8" fill="#e8dcff" opacity=".9" /><rect x="-10" y="-30" width="20" height="26" rx="5" fill="#ffd27a" /></g>
        {/* lamp right */}
        <circle cx="490" cy="520" r="150" fill={`url(#${p}lamp)`} className="cv-a-pulse" />
        <path d="M460,500 L520,500 L505,455 L475,455Z" fill="#fff1c4" />
        <rect x="487" y="500" width="6" height="200" fill="#b0704a" /><ellipse cx="490" cy="704" rx="30" ry="8" fill="#b0704a" />
        {/* hanging star mobile */}
        <g className="cv-a-bob" style={{ animationDuration: '6s' }}>
          <line x1="480" y1="0" x2="480" y2="70" stroke="#b0704a" strokeWidth="3" />
          <path d="M430,70 Q480,58 530,70" stroke="#b0704a" strokeWidth="3" fill="none" />
          {[[430, '#ffd27a'], [480, '#ffb3cf'], [530, '#bfe3ff']].map(([x, c], i) => (
            <g key={i}><line x1={x as number} y1={70 - (i === 1 ? 12 : 0)} x2={x as number} y2={110 + i * 14} stroke="#b0704a" strokeWidth="2" /><path transform={`translate(${x},${118 + i * 14}) scale(1.5)`} d={star} fill={c as string} /></g>
          ))}
        </g>
      </Room>
    </>
  );
}

// ------------------------------------------------------------------ BEDROOM (night)
export function BedroomScene({ p }: SceneProps) {
  const stars = scatter(91, 18, 200, 400, 150, 380);
  return (
    <Room>
      <defs>
        <LinearDef id={`${p}wall`} stops={[[0, '#2e2766'], [1, '#463c8c']]} />
        <LinearDef id={`${p}win`} stops={[[0, '#141238'], [1, '#3d3488']]} />
        <RadialDef id={`${p}lamp`} color="#ffd98a" />
        <RadialDef id={`${p}bulb`} color="#ffe7a8" />
        <RadialDef id={`${p}moon`} color="#fff4d6" />
      </defs>
      <rect width="600" height="1000" fill={`url(#${p}wall)`} />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 52} y="0" width="2" height="640" fill="#ffffff" opacity=".04" />)}
      <g transform="translate(300,0)">
        <rect x="-140" y="130" width="280" height="300" rx="20" fill="#5b4fa8" />
        <rect x="-124" y="146" width="248" height="268" rx="12" fill={`url(#${p}win)`} />
        {stars.map((s) => <circle key={s.i} cx={s.x - 300} cy={s.y} r={0.8 + s.r * 2} fill="#fff" opacity={0.5 + s.r * 0.5} />)}
        <circle cx="50" cy="220" r="80" fill={`url(#${p}moon)`} opacity=".6" />
        <circle cx="50" cy="220" r="38" fill="#fff6dc" /><circle cx="68" cy="206" r="34" fill="#2b2470" />
        <path d="M0,146 L0,414 M-124,280 L124,280" stroke="#5b4fa8" strokeWidth="8" />
        <rect x="-160" y="420" width="320" height="18" rx="8" fill="#6d60c0" />
      </g>
      <path d="M20,60 Q150,130 300,90 Q450,50 580,120" stroke="#8b80d6" strokeWidth="2" fill="none" />
      {[60, 110, 160, 210, 260, 340, 390, 440, 490, 540].map((x, i) => {
        const y = x < 300 ? 60 + (x - 20) * 0.22 + Math.sin(x / 50) * 18 : 90 + (x - 300) * 0.1 + Math.sin(x / 40) * 10;
        return <g key={x} className="cv-a-pulse" style={{ animationDelay: `${-i * 0.4}s` }}><circle cx={x} cy={y + 10} r="22" fill={`url(#${p}bulb)`} /><circle cx={x} cy={y + 10} r="6" fill={['#ffe08a', '#ffb3e6', '#a8f0ff'][i % 3]} /></g>;
      })}
      <rect y="640" width="600" height="360" fill="#3b2f7a" />
      <rect y="636" width="600" height="10" fill="#5b4fa8" />
      <ellipse cx="300" cy="860" rx="290" ry="100" fill="#6b5bd6" opacity=".55" />
      <ellipse cx="300" cy="860" rx="230" ry="72" fill="#8f7fe0" opacity=".45" />
      {/* bed left */}
      <g transform="translate(60,600)">
        <rect x="-40" y="40" width="200" height="140" rx="22" fill="#ffd6e5" />
        <rect x="-40" y="20" width="160" height="50" rx="24" fill="#fff4f8" />
        <rect x="-60" y="-60" width="30" height="260" rx="12" fill="#b0704a" />
        <path d="M-40,110 C40,90 110,110 160,100 L160,180 L-40,180Z" fill="#ff9fc0" />
      </g>
      {/* lamp right */}
      <circle cx="490" cy="560" r="170" fill={`url(#${p}lamp)`} className="cv-a-pulse" />
      <rect x="440" y="640" width="100" height="90" rx="10" fill="#b0704a" />
      <path d="M460,570 L520,570 L508,520 L472,520Z" fill="#ffe2a0" /><rect x="487" y="570" width="6" height="70" fill="#8f5a3a" />
    </Room>
  );
}

// ------------------------------------------------------------------ LAB (fusion)
export function LabScene({ p }: SceneProps) {
  return (
    <Room>
      <defs>
        <LinearDef id={`${p}wall`} stops={[[0, '#2a1d52'], [1, '#4b3388']]} />
        <RadialDef id={`${p}portal`} color="#ff9fe0" />
        <RadialDef id={`${p}rune`} color="#b98bff" />
        <RadialDef id={`${p}g1`} color="#7ff5d0" />
        <RadialDef id={`${p}g2`} color="#ffb36b" />
        <RadialDef id={`${p}g3`} color="#ff8fd8" />
        <LinearDef id={`${p}gal`} stops={[[0, '#5a2fa8'], [0.5, '#c46bd6'], [1, '#ffb3e0']]} x2={1} y2={1} />
      </defs>
      <rect width="600" height="1000" fill={`url(#${p}wall)`} />
      {Array.from({ length: 13 }, (_, r) => Array.from({ length: 7 }, (_, c) => (
        <rect key={`${r}-${c}`} x={c * 90 - (r % 2) * 45} y={r * 48} width="84" height="42" rx="6" fill="#ffffff" opacity={0.025 + ((r * 7 + c) % 5) * 0.008} />
      )))}
      <g transform="translate(300,260)">
        <circle r="230" fill={`url(#${p}portal)`} opacity=".45" />
        <circle r="150" fill="#3b2a6b" stroke="#c9a8ff" strokeWidth="10" />
        <circle r="136" fill={`url(#${p}gal)`} opacity=".85" />
        <g className="cv-spin-slow" style={{ transformOrigin: '0 0', transformBox: 'view-box' }}>
          {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} transform={`rotate(${a})`} d="M0,0 C40,-20 80,-10 120,30" stroke="#fff" strokeWidth="3" fill="none" opacity=".35" />)}
        </g>
        {scatter(101, 14, -110, 110, -110, 110).map((s) => <path key={s.i} transform={`translate(${s.x},${s.y}) scale(${0.4 + s.r * 0.6})`} d={star} fill="#fff" opacity={0.5 + s.r * 0.5} />)}
        <path d="M0,-150 L0,150 M-150,0 L150,0" stroke="#c9a8ff" strokeWidth="6" opacity=".5" />
      </g>
      {[[130, 520], [470, 520]].map(([x, y], k) => (
        <g key={k}>
          <rect x={x - 66} y={y} width="132" height="12" rx="4" fill="#6b4a8a" />
          {[[-40, '#7ff5d0', 'g1'], [0, '#ffb36b', 'g2'], [40, '#ff8fd8', 'g3']].map(([dx, c, g], i) => (
            <g key={i} transform={`translate(${x + (dx as number)},${y})`}>
              <circle cy="-24" r="34" fill={`url(#${p}${g})`} className="cv-a-pulse" style={{ animationDelay: `${-(i + k) * 0.7}s` }} />
              <path d={i === 1 ? 'M-6,-52 L6,-52 L6,-36 L16,-6 C18,0 -18,0 -16,-6 L-6,-36Z' : 'M-5,-48 L5,-48 L5,-30 C16,-26 16,0 0,0 C-16,0 -16,-26 -5,-30Z'} fill="#ffffff" opacity=".35" stroke="#fff" strokeWidth="2" />
              <path d={i === 1 ? 'M-12,-16 L12,-16 L16,-6 C18,0 -18,0 -16,-6Z' : 'M-12,-18 C-14,-4 -8,0 0,0 C8,0 14,-4 12,-18Z'} fill={c as string} />
            </g>
          ))}
        </g>
      ))}
      <rect y="660" width="600" height="340" fill="#2e2160" />
      <rect y="656" width="600" height="10" fill="#6b4a8a" />
      {[700, 760, 840, 940].map((y, i) => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#ffffff" strokeWidth="2" opacity={0.05 + i * 0.01} />)}
      <ellipse cx="300" cy="850" rx="290" ry="110" fill={`url(#${p}rune)`} className="cv-a-pulse" />
      <ellipse cx="300" cy="850" rx="230" ry="80" fill="none" stroke="#d9b8ff" strokeWidth="4" opacity=".8" />
      <ellipse cx="300" cy="850" rx="190" ry="62" fill="none" stroke="#ffb3e0" strokeWidth="3" strokeDasharray="10 12" opacity=".8" />
      <g transform="translate(300,850) scale(1,.34)" opacity=".75">{[0, 45, 90, 135].map((a) => <ellipse key={a} rx="150" ry="40" fill="none" stroke="#e9d4ff" strokeWidth="5" transform={`rotate(${a})`} />)}<circle r="26" fill="#ffe7ff" /></g>
      {[[110, 0], [300, 0], [490, 0]].map(([x], i) => (
        <g key={i} className="cv-a-bob" style={{ animationDelay: `${-i}s` }}>
          <line x1={x} y1="0" x2={x} y2="40" stroke="#8f74c9" strokeWidth="2" />
          <circle cx={x} cy="56" r="30" fill={`url(#${p}g2)`} /><rect x={x - 9} y="40" width="18" height="26" rx="7" fill="#ffd98a" />
        </g>
      ))}
    </Room>
  );
}
