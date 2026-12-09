// The six explorable regions as painted-style SVG scenes, composed natively for tall phone-portrait frames
// (600×1000 art space; the central ~490 units are always visible, ground/play area is y≈620-900).
import type { ReactNode } from 'react';
import { Sky, ridge, scatter, Pine, RoundTree, Crystal, Cloud, RadialDef, LinearDef, rng, smooth, Room } from './kit';

export type SceneProps = { p: string };

/** Small corner framing pieces sized relative to the frame width. */
export function Corners({ children, w = '26%', max = 380, vb = '0 0 380 460', flip = true, top }: { children: ReactNode; w?: string; max?: number; vb?: string; flip?: boolean; top?: boolean }) {
  const st = { width: `min(${w}, ${max}px)`, ['--d' as string]: 22 };
  const pos = top ? 'top-0' : 'bottom-0';
  return (
    <>
      <svg aria-hidden viewBox={vb} className={`cv-layer pointer-events-none absolute ${pos} left-[-1%]`} style={st}>{children}</svg>
      {flip && <svg aria-hidden viewBox={vb} className={`cv-layer pointer-events-none absolute ${pos} right-[-1%]`} style={{ ...st, transform: 'scaleX(-1)' }}>{children}</svg>}
    </>
  );
}

/** Soft light beams fanning down from a point. */
function Rays({ x, y = -40, n = 6, spread = 50, from = -25, color = '#fff8d8', op = 0.2, len = 1100 }: { x: number; y?: number; n?: number; spread?: number; from?: number; color?: string; op?: number; len?: number }) {
  const r = rng(x * 7 + n);
  return (
    <g className="cv-a-rays" style={{ mixBlendMode: 'screen' }}>
      {Array.from({ length: n }, (_, i) => {
        const a = ((from + (i / Math.max(1, n - 1)) * spread) * Math.PI) / 180, w = 18 + r() * 34;
        const ex = x + Math.sin(a) * len, ey = y + Math.cos(a) * len;
        return <path key={i} d={`M${x - 5},${y} L${x + 5},${y} L${ex + w},${ey} L${ex - w},${ey} Z`} fill={color} opacity={op * (0.5 + r() * 0.8)} />;
      })}
    </g>
  );
}
const tuft = (x: number, y: number) => `M${x - 9},${y + 7} Q${x - 6},${y - 12} ${x - 2},${y + 5} Q${x + 2},${y - 18} ${x + 5},${y + 5} Q${x + 9},${y - 10} ${x + 11},${y + 7}Z`;
const sparkle = 'M0,-8 C1,-2 2,-1 8,0 C2,1 1,2 0,8 C-1,2 -2,1 -8,0 C-2,-1 -1,-2 0,-8Z';

// ------------------------------------------------------------------ FOREST
export function ForestScene({ p }: SceneProps) {
  return (
    <>
      <Sky stops="#8fd0c4 0%, #c4e8cf 26%, #f3f0c8 46%, #f7e4ae 60%" />
      <Room>
        <defs>
          <RadialDef id={`${p}sun`} color="#fff6cf" inner={0.95} />
          <RadialDef id={`${p}mg`} color="#8ff7ff" />
          <RadialDef id={`${p}pg`} color="#ff9fd8" />
          <LinearDef id={`${p}ground`} stops={[[0, '#79b85c'], [0.4, '#4f8f48'], [1, '#2b5530']]} />
          <LinearDef id={`${p}mist`} stops={[[0, '#f2f6dc', 0], [1, '#f2f6dc', 0.85]]} />
          <LinearDef id={`${p}trunk`} stops={[[0, '#3a2a20'], [0.6, '#5a4030'], [1, '#3a2a20']]} x2={1} y2={0} />
        </defs>
        <circle cx="390" cy="250" r="300" fill={`url(#${p}sun)`} />
        <circle cx="390" cy="250" r="54" fill="#fffbe6" opacity=".9" />
        <path d={ridge(3, { w: 600, h: 1000, y: 420, amp: 50, n: 5 })} fill="#b8dcc4" />
        <path d={ridge(4, { w: 600, h: 1000, y: 470, amp: 30, n: 7 })} fill="#a2cfb2" />
        {scatter(11, 14, -20, 620, 470, 500).map((t) => <Pine key={t.i} x={t.x} y={t.y + 20} h={80 + t.r * 60} fill="#88bd99" />)}
        <rect x="0" y="420" width="600" height="160" fill={`url(#${p}mist)`} />
        <Rays x={390} y={200} n={7} spread={70} from={-40} op={0.22} />
        <path d={ridge(5, { w: 600, h: 1000, y: 570, amp: 20, n: 5 })} fill="#62a066" />
        {scatter(12, 7, 20, 580, 580, 600).map((t) => t.i % 3 === 1
          ? <RoundTree key={t.i} x={t.x} y={t.y + 14} h={200 + t.r * 70} fill="#5aa05c" trunk="#4b3a2a" light="#8fcf73" />
          : <Pine key={t.i} x={t.x} y={t.y + 16} h={190 + t.r * 110} fill="#4f8a56" shade="#356b40" />)}
        <path d={ridge(6, { w: 600, h: 1000, y: 640, amp: 18, n: 4 })} fill={`url(#${p}ground)`} />
        <path d="M250,1000 C270,900 330,820 300,740 C290,700 320,670 350,650 C365,660 372,672 368,690 C340,720 380,800 400,880 C410,930 400,970 420,1000Z" fill="#d9c38a" opacity=".7" />
        {scatter(14, 42, 0, 600, 660, 980).map((t) => <path key={t.i} d={tuft(t.x, t.y)} fill={t.r > 0.5 ? '#86c76f' : '#2f6b36'} />)}
        {scatter(15, 26, 0, 600, 660, 960).map((t) => <circle key={t.i} cx={t.x} cy={t.y} r={3 + t.r * 3} fill={['#fff3a8', '#ffc0dc', '#ffffff', '#c9b6ff'][t.i % 4]} />)}
        {[[70, 760, 1], [520, 720, 0], [110, 900, 0], [500, 930, 1]].map(([x, y, k], i) => {
          const pink = k === 1, s = 0.8 + (i % 2) * 0.3;
          return (
            <g key={i} transform={`translate(${x},${y}) scale(${s})`}>
              <circle cx="0" cy="-26" r="70" fill={`url(#${p}${pink ? 'pg' : 'mg'})`} className="cv-a-pulse" style={{ animationDelay: `${-i}s` }} />
              <rect x="-5" y="-26" width="10" height="28" rx="5" fill="#fff4dc" />
              <path d="M-26,-24 Q0,-62 26,-24 Z" fill={pink ? '#ff8fc8' : '#62d9e8'} />
              <circle cx="-9" cy="-36" r="4" fill="#fff" opacity=".9" /><circle cx="8" cy="-31" r="3" fill="#fff" opacity=".8" />
              <rect x="14" y="-14" width="7" height="16" rx="3.5" fill="#fff4dc" />
              <path d="M5,-12 Q17.5,-32 30,-12 Z" fill={pink ? '#ffb3dc' : '#8deaf4'} />
            </g>
          );
        })}
        {/* giant framing trees */}
        {[0, 1].map((k) => (
          <g key={k} transform={k ? 'translate(600,0) scale(-1,1)' : undefined}>
            <path d="M0,1000 L0,0 L96,0 C80,200 70,420 84,640 C92,780 120,900 150,1000Z" fill={`url(#${p}trunk)`} />
            <path d="M40,1000 C50,800 40,600 52,380 C56,280 50,160 58,0" stroke="#6a4a36" strokeWidth="5" fill="none" opacity=".5" />
            <path d="M120,1000 C110,960 130,930 170,940 C150,960 160,980 190,1000Z" fill="#2e2018" />
            {[[40, 60, 120], [150, 20, 110], [90, 170, 95], [-10, 200, 100], [230, -20, 90]].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 ? '#2f6b38' : '#3b7d42'} />
            ))}
            {[[60, 40, 40], [160, 10, 34], [100, 150, 30]].map(([cx, cy, r], i) => <circle key={i} cx={cx - 14} cy={cy - 16} r={r} fill="#5aa05c" opacity=".55" />)}
            <path d="M150,180 C160,240 150,300 170,360" stroke="#3f6e3c" strokeWidth="4" fill="none" />
            {[220, 260, 300, 340].map((y, i) => <ellipse key={i} cx={158 + (i % 2) * 14} cy={y} rx="12" ry="6" fill="#5a9a52" transform={`rotate(${i % 2 ? 30 : -30} ${158 + (i % 2) * 14} ${y})`} />)}
            {[[40, 960, -40, 110], [70, 990, -5, 140], [0, 900, -70, 100]].map(([x, y, rot, l], i) => (
              <path key={i} transform={`translate(${x},${y}) rotate(${rot})`} d={`M0,0 C${l * 0.3},${-l * 0.25} ${l * 0.75},${-l * 0.2} ${l},0 C${l * 0.75},${l * 0.2} ${l * 0.3},${l * 0.25} 0,0Z`} fill={i % 2 ? '#356f3a' : '#2c5d33'} />
            ))}
          </g>
        ))}
      </Room>
    </>
  );
}

// ------------------------------------------------------------------ CRYSTAL
export function CrystalScene({ p }: SceneProps) {
  return (
    <>
      <Sky stops="#a9a2ef 0%, #cfc4f7 24%, #f6dcef 44%, #ffe8dc 58%" />
      <Room>
        <defs>
          <RadialDef id={`${p}glow`} color="#d4c2ff" />
          <RadialDef id={`${p}mint`} color="#9ff5dd" />
          <RadialDef id={`${p}sun`} color="#ffffff" inner={0.9} />
          <LinearDef id={`${p}ground`} stops={[[0, '#cdbcff'], [0.45, '#a690f2'], [1, '#5f4dbd']]} />
          <LinearDef id={`${p}mtn`} stops={[[0, '#f5eeff'], [1, '#c6b4f3']]} />
        </defs>
        <circle cx="170" cy="230" r="260" fill={`url(#${p}sun)`} opacity=".8" />
        <Rays x={170} y={180} n={6} spread={60} from={-10} color="#ffffff" op={0.18} />
        {/* floating geode */}
        <g className="cv-a-bob" style={{ animationDuration: '7s' }}>
          <circle cx="430" cy="240" r="120" fill={`url(#${p}glow)`} />
          <Crystal x={430} y={290} h={130} w={56} light="#f6f1ff" mid="#c3b0ff" dark="#8a6fe6" />
          <Crystal x={400} y={290} h={80} w={36} tilt={-20} light="#e2fff6" mid="#9ff0d8" dark="#5fcfb5" />
          <path d="M392,290 L470,290 L440,330 L425,345Z" fill="#8a6fe6" opacity=".8" />
        </g>
        <path d={ridge(31, { w: 600, h: 1000, y: 430, amp: 80, n: 6, sharp: true })} fill={`url(#${p}mtn)`} />
        <path d={ridge(32, { w: 600, h: 1000, y: 490, amp: 50, n: 9, sharp: true })} fill="#cbbaf5" />
        {scatter(21, 7, -20, 620, 500, 530).map((c) => <Crystal key={c.i} x={c.x} y={c.y + 30} h={90 + c.r * 80} w={30 + c.r * 16} tilt={(c.r - 0.5) * 16} light="#f4eeff" mid="#d6c8ff" dark="#b6a2f3" />)}
        <path d={ridge(33, { w: 600, h: 1000, y: 590, amp: 20, n: 5 })} fill="#b3a0f2" />
        {[[90, 620, 0], [300, 600, 1], [520, 625, 2]].map(([x, y, k]) => (
          <g key={k}>
            <circle cx={x} cy={y - 70} r={130} fill={`url(#${p}${k === 1 ? 'mint' : 'glow'})`} className="cv-a-pulse" style={{ animationDelay: `${-k}s` }} />
            <Crystal x={x - 34} y={y + 10} h={120} w={40} tilt={-14} light="#efe7ff" mid="#bda8ff" dark="#8e74ea" />
            <Crystal x={x} y={y + 14} h={k === 1 ? 230 : 180} w={58} tilt={2} light={k === 1 ? '#e2fff6' : '#f3edff'} mid={k === 1 ? '#9ff0d8' : '#c3b0ff'} dark={k === 1 ? '#5fcfb5' : '#8a6fe6'} />
            <Crystal x={x + 38} y={y + 12} h={100} w={36} tilt={18} light="#fff0f8" mid="#ffc4e4" dark="#e98fc0" />
          </g>
        ))}
        <path d={ridge(34, { w: 600, h: 1000, y: 650, amp: 16, n: 4 })} fill={`url(#${p}ground)`} />
        <ellipse cx="300" cy="800" rx="240" ry="70" fill="#e6dcff" opacity=".25" />
        {scatter(35, 30, 0, 600, 670, 980).map((s) => <path key={s.i} transform={`translate(${s.x},${s.y}) scale(${0.5 + s.r * 0.8})`} d={sparkle} fill="#fff" opacity={0.45 + s.r * 0.5} />)}
        {scatter(36, 8, 20, 580, 700, 960).map((c) => <Crystal key={c.i} x={c.x} y={c.y} h={30 + c.r * 34} w={16} tilt={(c.r - 0.5) * 40} light="#ffffff" mid="#d9cbff" dark="#a991f5" />)}
        {[0, 1].map((k) => (
          <g key={k} transform={k ? 'translate(600,0) scale(-1,1)' : undefined}>
            <circle cx="40" cy="900" r="150" fill={`url(#${p}glow)`} />
            <Crystal x={20} y={1010} h={300} w={90} tilt={-10} light="#f1ebff" mid="#b49cff" dark="#7c60e0" />
            <Crystal x={100} y={1010} h={180} w={64} tilt={16} light="#e6fff8" mid="#97ecd4" dark="#4fbfa5" />
            <Crystal x={-20} y={1010} h={170} w={60} tilt={-28} light="#fff1f9" mid="#ffbfe0" dark="#df86b8" />
          </g>
        ))}
      </Room>
    </>
  );
}

// ------------------------------------------------------------------ CLOUD
function Castle({ x, y, s = 1, c = '#f5f8ff', roof = '#7fa6ee' }: { x: number; y: number; s?: number; c?: string; roof?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x="-60" y="-70" width="120" height="70" fill={c} />
      <rect x="-90" y="-110" width="36" height="110" fill={c} /><path d="M-96,-110 L-72,-160 L-48,-110Z" fill={roof} />
      <rect x="54" y="-100" width="36" height="100" fill={c} /><path d="M48,-100 L72,-146 L96,-100Z" fill={roof} />
      <rect x="-22" y="-140" width="44" height="80" fill={c} /><path d="M-30,-140 L0,-200 L30,-140Z" fill={roof} />
      <path d="M0,-200 L0,-222 L18,-214 L0,-206" fill="#ff8fb8" />
      <rect x="-10" y="-34" width="20" height="34" rx="10" fill={roof} opacity=".7" />
      {[-72, 72, 0].map((wx, i) => <rect key={i} x={wx - 5} y={i === 2 ? -116 : -86} width="10" height="14" rx="5" fill="#ffe8a8" />)}
      <path d="M54,-100 L90,-100 L90,0 L54,0Z M-22,-140 L22,-140 L22,-70 L-22,-70Z" fill="#000" opacity=".06" />
    </g>
  );
}
export function CloudScene({ p }: SceneProps) {
  return (
    <>
      <Sky stops="#4f98e8 0%, #7cb8f4 24%, #b5d9fb 46%, #e6f1ff 62%" />
      <Room>
        <defs>
          <RadialDef id={`${p}sun`} color="#fff7cf" inner={0.95} />
          <LinearDef id={`${p}floor`} stops={[[0, '#ffffff'], [0.5, '#eaf2ff'], [1, '#dfe2fb']]} />
          <LinearDef id={`${p}rain`} stops={[[0, '#ff9aa8'], [0.2, '#ffc98a'], [0.4, '#fff19a'], [0.6, '#a8f0a8'], [0.8, '#9cc8ff'], [1, '#c9a8ff']]} />
        </defs>
        <circle cx="480" cy="140" r="220" fill={`url(#${p}sun)`} />
        <circle cx="480" cy="140" r="46" fill="#fffbe8" />
        <g opacity=".42">
          {['#ff9aa8', '#ffc98a', '#fff19a', '#a8f0a8', '#9cc8ff', '#c9a8ff'].map((c, i) => <path key={c} d={`M-80,640 A${380 - i * 16},${380 - i * 16} 0 0 1 ${680 - i * 32},640`} transform={`translate(${i * 16},0)`} fill="none" stroke={c} strokeWidth="17" />)}
        </g>
        <g className="cv-a-bob" style={{ animationDuration: '9s' }}>
          <Cloud x={420} y={330} s={0.95} fill="#f4f8ff" shade="#d3e4fb" />
          <path d="M345,352 L495,352 L460,400 L420,430 L380,395Z" fill="#b6c9e6" />
          <Castle x={420} y={320} s={0.52} />
        </g>
        <g className="cv-a-bob" style={{ animationDuration: '11s', animationDelay: '-4s' }}>
          <Cloud x={120} y={250} s={0.6} fill="#f4f8ff" shade="#d3e4fb" />
          <Castle x={120} y={244} s={0.28} c="#fff6fb" roof="#ff9fc4" />
        </g>
        {scatter(41, 6, -60, 660, 560, 600).map((b) => <Cloud key={b.i} x={b.x} y={b.y} s={0.9 + b.r * 0.5} fill="#e4effe" shade="#c9dcf7" />)}
        {scatter(42, 6, -60, 660, 640, 680).map((b) => <Cloud key={b.i} x={b.x} y={b.y} s={1.1 + b.r * 0.4} fill="#ffffff" shade="#d6e6fb" />)}
        <rect x="0" y="680" width="600" height="320" fill={`url(#${p}floor)`} />
        {[740, 820, 910].map((y, row) => scatter(44 + row, 7, -40, 640, y, y + 10).map((b) => (
          <g key={`${row}-${b.i}`}>
            <ellipse cx={b.x} cy={b.y + 26} rx={70 + b.r * 30} ry="16" fill="#c4d8f6" opacity=".55" />
            <ellipse cx={b.x} cy={b.y} rx={64 + b.r * 30} ry={30 + b.r * 8} fill={row === 2 ? '#f6f0ff' : '#ffffff'} />
            <ellipse cx={b.x - 16} cy={b.y - 10} rx={24} ry={10} fill="#ffffff" opacity=".9" />
          </g>
        )))}
        <path d="M360,700 C400,640 500,640 540,700" fill="none" stroke={`url(#${p}rain)`} strokeWidth="16" strokeLinecap="round" opacity=".85" />
        {scatter(43, 12, 0, 600, 720, 980).map((s) => <path key={s.i} transform={`translate(${s.x},${s.y})`} d={sparkle} fill="#ffd86b" opacity=".85" />)}
        {[0, 1].map((k) => (
          <g key={k} transform={k ? 'translate(600,0) scale(-1,1)' : undefined}>
            <Cloud x={30} y={960} s={1.3} fill="#ffffff" shade="#cfe0f7" />
            <Cloud x={-10} y={880} s={0.7} fill="#f4f8ff" />
          </g>
        ))}
        <g transform="translate(110,470)" className="cv-a-bob" style={{ animationDuration: '5s' }}>
          <path d="M0,-40 L30,0 L0,40 L-30,0Z" fill="#ffb3cf" stroke="#fff" strokeWidth="4" />
          <path d="M0,-40 L0,40 M-30,0 L30,0" stroke="#fff" strokeWidth="2" opacity=".7" />
          <path d="M0,40 C-10,80 20,110 0,160" stroke="#fff" strokeWidth="2.5" fill="none" />
        </g>
      </Room>
    </>
  );
}

// ------------------------------------------------------------------ VOLCANO
export function VolcanoScene({ p }: SceneProps) {
  return (
    <>
      <Sky stops="#f77f86 0%, #ff9f86 22%, #ffc596 44%, #ffdcaa 58%" />
      <Room>
        <defs>
          <RadialDef id={`${p}lava`} color="#ffb347" />
          <RadialDef id={`${p}sun`} color="#fff0b8" inner={1} />
          <LinearDef id={`${p}cone`} stops={[[0, '#a24a5e'], [1, '#5a2a3a']]} />
          <LinearDef id={`${p}river`} stops={[[0, '#ffe27a'], [0.5, '#ff8a3d'], [1, '#ff5a3b']]} x2={1} y2={0} />
          <LinearDef id={`${p}ground`} stops={[[0, '#6a3436'], [1, '#2a1520']]} />
        </defs>
        <circle cx="130" cy="430" r="200" fill={`url(#${p}sun)`} />
        <circle cx="130" cy="430" r="62" fill="#fff3c4" />
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={360 + i * 18 - (i % 2) * 20} cy={250 - i * 42} r={46 + i * 14} fill="#c08a92" opacity={0.6 - i * 0.07} className="cv-a-bob" style={{ animationDelay: `${-i}s`, animationDuration: '7s' }} />)}
        <path d={ridge(52, { w: 600, h: 1000, y: 540, amp: 40, n: 5 })} fill="#cf7a80" opacity=".75" />
        <circle cx="360" cy="320" r="150" fill={`url(#${p}lava)`} className="cv-a-pulse" />
        <path d="M60,700 C170,560 270,400 320,320 C345,306 375,306 400,320 C450,400 550,560 660,700Z" fill={`url(#${p}cone)`} />
        <path d="M320,320 C345,306 375,306 400,320 C375,336 345,336 320,320Z" fill="#ffd27a" />
        <path d="M345,328 C330,400 360,460 320,540 C300,580 320,640 290,700" stroke="#ff7a3d" strokeWidth="22" fill="none" strokeLinecap="round" opacity=".35" />
        <path d="M345,328 C330,400 360,460 320,540 C300,580 320,640 290,700" stroke="#ff9a3d" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M380,328 C400,390 385,440 430,520" stroke="#ffb347" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M400,320 C450,400 550,560 660,700 L470,700 C440,560 420,420 400,320Z" fill="#3e1d2c" opacity=".3" />
        <path d={ridge(53, { w: 600, h: 1000, y: 640, amp: 40, n: 6, sharp: true })} fill="#7a3b45" />
        <path d={ridge(54, { w: 600, h: 1000, y: 680, amp: 24, n: 6 })} fill="#5c2c36" />
        <path d="M-20,740 C120,700 220,770 340,730 C460,690 520,740 620,720" stroke="#ff7a3d" strokeWidth="30" fill="none" opacity=".4" />
        <path d="M-20,740 C120,700 220,770 340,730 C460,690 520,740 620,720" stroke={`url(#${p}river)`} strokeWidth="13" fill="none" />
        <path d={ridge(55, { w: 600, h: 1000, y: 770, amp: 14, n: 4 })} fill={`url(#${p}ground)`} />
        {scatter(56, 9, 0, 600, 800, 980).map((c) => <path key={c.i} d={`M${c.x},${c.y} l${16 + c.r * 24},${6 - c.r * 12} l${12 + c.r * 16},${8}`} stroke="#ff8a3d" strokeWidth="3" fill="none" opacity=".75" />)}
        {scatter(51, 12, 20, 580, 790, 980).map((f) => (
          <g key={f.i} transform={`translate(${f.x},${f.y}) scale(${0.7 + f.r * 0.6})`}>
            <circle r="26" fill={`url(#${p}lava)`} className="cv-a-pulse" style={{ animationDelay: `${-f.i * 0.4}s` }} />
            <path d="M0,0 L0,22" stroke="#4a2a2a" strokeWidth="3" />
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-8" rx="5" ry="9" fill={f.i % 2 ? '#ff7a3d' : '#ffb347'} transform={`rotate(${a})`} />)}
            <circle r="4" fill="#fff1a8" />
          </g>
        ))}
        {[0, 1].map((k) => (
          <g key={k} transform={k ? 'translate(600,0) scale(-1,1)' : undefined}>
            <path d="M0,1000 L0,760 C30,740 70,750 90,780 C110,760 150,770 170,820 C200,840 210,900 230,1000Z" fill="#2c161d" />
            <path d="M0,760 C30,740 70,750 90,780 L60,800 C40,790 20,790 0,805Z" fill="#4a2630" />
            <path d="M40,1000 C50,950 80,910 120,900" stroke="#ff8a3d" strokeWidth="3" fill="none" opacity=".8" />
          </g>
        ))}
      </Room>
    </>
  );
}

// ------------------------------------------------------------------ OCEAN (underwater)
function Coral({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} fill="none" stroke={c} strokeLinecap="round">
      <path d="M0,0 C0,-40 -30,-60 -40,-110" strokeWidth="16" /><path d="M0,0 C4,-50 30,-70 34,-120" strokeWidth="16" />
      <path d="M-20,-50 C-50,-70 -70,-70 -80,-90" strokeWidth="12" /><path d="M18,-60 C48,-80 64,-86 72,-104" strokeWidth="12" />
      <path d="M-34,-90 C-20,-120 -10,-130 -6,-150" strokeWidth="10" />
      {[[-40, -110], [34, -120], [-80, -90], [72, -104], [-6, -150]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="9" fill={c} stroke="none" />)}
    </g>
  );
}
function Kelp({ x, y, h, c, i }: { x: number; y: number; h: number; c: string; i: number }) {
  const pts: [number, number][] = Array.from({ length: 7 }, (_, k) => [x + Math.sin(k * 1.2 + i) * 16, y - (k * h) / 6]);
  return (
    <g className="cv-a-sea" style={{ animationDelay: `${-i * 0.7}s`, animationDuration: `${5 + (i % 3)}s` }}>
      <path d={smooth(pts)} stroke={c} strokeWidth="11" fill="none" strokeLinecap="round" />
      {pts.slice(1).map(([px, py], k) => <ellipse key={k} cx={px + (k % 2 ? 14 : -14)} cy={py} rx="17" ry="7" fill={c} transform={`rotate(${k % 2 ? -30 : 30} ${px} ${py})`} />)}
    </g>
  );
}
function Fish({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return <g transform={`translate(${x},${y}) scale(${s})`}><path d="M-20,0 C-10,-12 12,-12 20,0 C12,12 -10,12 -20,0Z M18,0 L32,-10 L30,0 L32,10Z" fill={c} /><circle cx="-10" cy="-2" r="2.4" fill="#1b4f60" /></g>;
}
export function OceanScene({ p }: SceneProps) {
  return (
    <>
      <Sky stops="#d4faf4 0%, #8be0e4 16%, #45c3d4 40%, #2a9cb6 62%, #1f7f99 80%" />
      <Room>
        <defs>
          <LinearDef id={`${p}sand`} stops={[[0, '#ffe9bf'], [1, '#e2bf86']]} />
          <RadialDef id={`${p}pearl`} color="#ffffff" />
          <RadialDef id={`${p}glow`} color="#b8fbff" />
        </defs>
        <g className="cv-a-shimmer">
          <path d="M-60,40 C40,70 100,10 200,40 C300,70 360,10 460,40 C540,64 600,20 660,40 L660,-10 L-60,-10Z" fill="#ffffff" opacity=".4" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 80 - 20},${80 + (i % 3) * 22} q20,-10 40,0 q20,10 40,0`} stroke="#fff" strokeWidth="3" fill="none" opacity=".3" />)}
        </g>
        <Rays x={300} y={-20} n={9} spread={70} from={-35} color="#ffffff" op={0.17} len={900} />
        <g className="cv-a-bob" style={{ animationDuration: '8s' }} opacity=".55">
          <Fish x={140} y={300} s={1.1} c="#1f7f99" /><Fish x={180} y={330} s={0.8} c="#1f7f99" /><Fish x={110} y={340} s={0.7} c="#1f7f99" />
        </g>
        <g className="cv-a-bob" style={{ animationDuration: '6s', animationDelay: '-2s' }}>
          <Fish x={450} y={420} s={1.2} c="#ffb36b" /><Fish x={490} y={450} s={0.9} c="#ff9fc0" />
        </g>
        <path d={ridge(61, { w: 600, h: 1000, y: 560, amp: 50, n: 6 })} fill="#5ccad4" opacity=".5" />
        {scatter(62, 5, 0, 600, 600, 620).map((c) => <Coral key={c.i} x={c.x} y={c.y + 30} s={0.9 + c.r * 0.5} c="#82d9df" />)}
        <path d={ridge(63, { w: 600, h: 1000, y: 680, amp: 20, n: 5 })} fill="#d9bd8a" opacity=".55" />
        <path d="M150,720 C150,560 280,500 380,550 C460,590 470,680 470,720 L430,720 C430,650 410,610 370,600 C300,585 210,620 200,720Z" fill="#ff8f9e" />
        <path d="M150,720 C150,560 280,500 380,550 L372,566 C280,530 200,580 194,720Z" fill="#ffb1bc" opacity=".8" />
        {[[220, 560], [330, 540], [430, 600]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill="#ffd0d7" />)}
        <Coral x={510} y={740} s={1} c="#ffa86b" />
        <Coral x={90} y={740} s={0.85} c="#c38bff" />
        <path d={ridge(64, { w: 600, h: 1000, y: 740, amp: 14, n: 4 })} fill={`url(#${p}sand)`} />
        <path d="M0,880 C150,860 260,900 400,880 C500,866 560,890 600,880 L600,1000 L0,1000Z" fill="#f3d9a6" opacity=".7" />
        {scatter(65, 12, 30, 570, 780, 980).map((s) => s.i % 3 === 0
          ? <g key={s.i} transform={`translate(${s.x},${s.y})`}><circle r="36" fill={`url(#${p}pearl)`} /><path d="M-20,4 C-20,-20 20,-20 20,4Z" fill="#f6a8c8" /><circle cx="0" cy="-2" r="8" fill="#fff" /></g>
          : s.i % 3 === 1
            ? <path key={s.i} transform={`translate(${s.x},${s.y}) scale(${0.7 + s.r * 0.5})`} d="M0,-18 L5,-6 L18,-6 L8,2 L12,16 L0,8 L-12,16 L-8,2 L-18,-6 L-5,-6Z" fill="#ff9a6b" stroke="#ffc6a4" strokeWidth="2" />
            : <path key={s.i} transform={`translate(${s.x},${s.y}) scale(${0.6 + s.r * 0.5})`} d="M-16,6 C-16,-12 16,-12 16,6Z M-10,6 L-6,-8 M0,6 L0,-10 M10,6 L6,-8" fill="#fff3e0" stroke="#e3b98a" strokeWidth="2" />)}
        {[0, 1].map((k) => (
          <g key={k} transform={k ? 'translate(600,0) scale(-1,1)' : undefined}>
            <Kelp x={30} y={1010} h={620} c="#2f9a6c" i={1 + k} />
            <Kelp x={80} y={1010} h={420} c="#45b47c" i={3 + k} />
            <Coral x={140} y={1010} s={0.9} c={k ? '#ff9fc0' : '#ff7f96'} />
          </g>
        ))}
      </Room>
    </>
  );
}

// ------------------------------------------------------------------ MOON GARDEN
function SilverTree({ x, y, h, i }: { x: number; y: number; h: number; i: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <path d={`M-8,0 C-10,${-h * 0.3} 6,${-h * 0.5} -4,${-h * 0.7} M-4,${-h * 0.5} C20,${-h * 0.6} 30,${-h * 0.62} 50,${-h * 0.7} M-6,${-h * 0.42} C-30,${-h * 0.5} -40,${-h * 0.56} -56,${-h * 0.66}`} stroke="#d9d2ff" strokeWidth={Math.max(5, h * 0.03)} fill="none" strokeLinecap="round" />
      <circle cx="-4" cy={-h * 0.82} r={h * 0.22} fill="#cfc4ff" opacity=".92" />
      <circle cx={50} cy={-h * 0.74} r={h * 0.15} fill="#bfb2fb" opacity=".92" />
      <circle cx={-56} cy={-h * 0.7} r={h * 0.14} fill="#bfb2fb" opacity=".92" />
      <circle cx="-16" cy={-h * 0.9} r={h * 0.1} fill="#f2eeff" opacity=".6" />
      {[[50, -h * 0.6], [-56, -h * 0.57]].map(([lx, ly], k) => (
        <g key={k} className="cv-a-pulse" style={{ animationDelay: `${-(i + k) * 0.8}s` }}>
          <line x1={lx} y1={ly - 20} x2={lx} y2={ly} stroke="#8f84cf" strokeWidth="2" />
          <circle cx={lx} cy={ly + 10} r="26" fill="#ffd27a" opacity=".25" />
          <rect x={lx - 7} y={ly} width="14" height="18" rx="6" fill="#ffd98a" />
        </g>
      ))}
    </g>
  );
}
export function MoonScene({ p }: SceneProps) {
  return (
    <>
      <Sky stops="#100e30 0%, #221d5e 26%, #4a3ca6 46%, #8f78dc 58%" />
      <Room>
        <defs>
          <RadialDef id={`${p}moon`} color="#fff4d6" inner={0.8} />
          <RadialDef id={`${p}fl`} color="#9ff0ff" />
          <RadialDef id={`${p}fp`} color="#ff9fe0" />
          <LinearDef id={`${p}ground`} stops={[[0, '#5a4bb8'], [1, '#1f1850']]} />
          <mask id={`${p}cres`}><rect x="-200" y="-200" width="400" height="400" fill="#fff" /><circle cx="56" cy="-34" r="112" fill="#000" /></mask>
        </defs>
        {scatter(71, 70, 0, 600, 10, 560).map((s) => <circle key={s.i} cx={s.x} cy={s.y} r={0.7 + s.r * 2} fill="#fff" opacity={0.3 + s.r * 0.6} />)}
        <g transform="translate(390,220)">
          <circle r="260" fill={`url(#${p}moon)`} opacity=".5" />
          <g mask={`url(#${p}cres)`}><circle r="120" fill="#fff6dc" /><circle cx="-50" cy="34" r="20" fill="#f1e3bd" opacity=".7" /><circle cx="-80" cy="-24" r="11" fill="#f1e3bd" opacity=".6" /></g>
        </g>
        <path d={ridge(72, { w: 600, h: 1000, y: 520, amp: 46, n: 5 })} fill="#6b59c4" opacity=".75" />
        <path d={ridge(73, { w: 600, h: 1000, y: 580, amp: 26, n: 7 })} fill="#4b3d9e" />
        {scatter(74, 6, 20, 580, 585, 600).map((t) => <SilverTree key={t.i} x={t.x} y={t.y + 20} h={110 + t.r * 50} i={t.i} />)}
        <path d={ridge(75, { w: 600, h: 1000, y: 670, amp: 16, n: 5 })} fill="#3b2f88" />
        <path d="M70,420 C200,500 400,500 530,420" stroke="#b8aef0" strokeWidth="2" fill="none" opacity=".7" />
        {[120, 190, 260, 340, 410, 480].map((x, i) => { const y = 420 + Math.sin(((x - 70) / 460) * Math.PI) * 62; return <g key={i} className="cv-a-pulse" style={{ animationDelay: `${-i * 0.5}s` }}><circle cx={x} cy={y + 10} r="20" fill="#ffd27a" opacity=".3" /><circle cx={x} cy={y + 10} r="6" fill={['#ffe08a', '#ffb3e6', '#a8f0ff'][i % 3]} /></g>; })}
        <path d={ridge(76, { w: 600, h: 1000, y: 720, amp: 14, n: 4 })} fill={`url(#${p}ground)`} />
        <path d="M240,1000 C270,900 320,820 300,760 C296,740 320,725 340,720 C350,728 352,740 348,752 C330,800 380,880 400,1000Z" fill="#8f7fe0" opacity=".35" />
        {scatter(77, 18, 30, 570, 750, 980).map((f) => (
          <g key={f.i} transform={`translate(${f.x},${f.y}) scale(${0.7 + f.r * 0.7})`}>
            <circle r="30" fill={`url(#${p}${f.i % 2 ? 'fl' : 'fp'})`} className="cv-a-pulse" style={{ animationDelay: `${-f.i * 0.3}s` }} />
            <path d="M0,0 C2,10 -2,18 0,26" stroke="#2f2470" strokeWidth="3" fill="none" />
            <path d="M-9,-2 C-9,-16 9,-16 9,-2 L6,2 L3,-2 L0,3 L-3,-2 L-6,2Z" fill={f.i % 2 ? '#a8f0ff' : '#ffc3ee'} />
          </g>
        ))}
        {[0, 1].map((k) => (
          <g key={k} transform={k ? 'translate(600,0) scale(-1,1)' : undefined}>
            <SilverTree x={40} y={760} h={430} i={k * 3} />
            <path d="M0,1000 L0,860 C40,840 70,880 70,920 C100,900 150,910 160,950 C190,950 210,980 220,1000Z" fill="#1a1540" />
          </g>
        ))}
      </Room>
    </>
  );
}
