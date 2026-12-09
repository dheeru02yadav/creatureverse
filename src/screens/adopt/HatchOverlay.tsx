// Adoption animation: egg wobble -> crack -> burst -> creature reveal with sparkles + hearts -> welcome.
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Species } from '../../game/types';
import { SpeciesArt } from '../../art/CreatureArt';
import { ELEMENT_INFO } from '../../game/data/species';
import { Burst, Button } from '../../ui/kit';
import { sfx } from '../../ui/sfx';
import { useGame } from '../../game/store';
import { Sparkles } from '../world/Ambient';

type Phase = 'wobble' | 'crack' | 'burst' | 'reveal';
const TOP = '0,0 200,0 200,124 178,112 158,134 136,110 114,134 92,110 70,134 48,110 26,132 0,116';
const BOTTOM = '0,116 26,132 48,110 70,134 92,110 114,134 136,110 158,134 178,112 200,124 200,260 0,260';
const CRACK = '16,118 26,132 48,110 70,134 92,110 114,134 136,110 158,134 178,112 186,118';
const EGG = 'M100 14C150 14 184 98 184 154C184 210 148 240 100 240C52 240 16 210 16 154C16 98 50 14 100 14Z';

function EggBody({ species }: { species: Species }) {
  const e = ELEMENT_INFO[species.element];
  return (
    <g>
      <path d={EGG} fill="url(#egg-grad)" stroke="#2a2140" strokeWidth="5" />
      <circle cx="62" cy="96" r="13" fill={species.look.secondary} opacity=".9" />
      <circle cx="136" cy="78" r="9" fill={species.look.secondary} opacity=".9" />
      <circle cx="148" cy="170" r="16" fill={species.look.secondary} opacity=".85" />
      <circle cx="70" cy="190" r="10" fill={species.look.secondary} opacity=".85" />
      <path d="M100 150l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2z" fill={e.color} opacity=".55" />
      <ellipse cx="70" cy="70" rx="14" ry="26" fill="#fff" opacity=".55" transform="rotate(28 70 70)" />
    </g>
  );
}

export function HatchOverlay({ species, name, hello, onDone }: { species: Species; name: string; hello: string; onDone: () => void }) {
  const reduce = useGame((s) => s.settings.reducedMotion);
  const [phase, setPhase] = useState<Phase>(reduce ? 'reveal' : 'wobble');
  const e = ELEMENT_INFO[species.element];

  useEffect(() => {
    if (reduce) { sfx('hatch'); return; }
    const t = [
      setTimeout(() => { setPhase('crack'); sfx('pop'); }, 1500),
      setTimeout(() => sfx('pop'), 2000),
      setTimeout(() => { setPhase('burst'); sfx('hatch'); }, 2700),
      setTimeout(() => setPhase('reveal'), 3050),
    ];
    return () => t.forEach(clearTimeout);
  }, [reduce]);

  const skip = () => { if (phase !== 'reveal') { setPhase('reveal'); sfx('hatch'); } };
  const showEgg = phase !== 'reveal';

  return (
    <motion.div className="fixed inset-0 z-[55] overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} data-testid="hatch-overlay"
      style={{ background: `radial-gradient(120% 70% at 50% 45%, ${e.soft} 0%, ${e.color} 70%, #1d3a22 140%)` }}>
      {/* light rays */}
      <div className="cv-spin-slow absolute left-1/2 top-[42%] size-[900px] -translate-x-1/2 -translate-y-1/2 opacity-40"
        style={{ background: 'repeating-conic-gradient(from 0deg, rgba(255,255,255,.55) 0deg 8deg, transparent 8deg 24deg)', maskImage: 'radial-gradient(closest-side, #000 20%, transparent 75%)', WebkitMaskImage: 'radial-gradient(closest-side, #000 20%, transparent 75%)' }} />
      <Sparkles count={22} color="#ffffff" area={[4, 6, 96, 92]} seed={17} />

      <div className="absolute inset-x-0 flex flex-col items-center px-6 text-center" style={{ top: 'calc(var(--sat) + 28px)' }}>
        <AnimatePresence mode="wait">
          {showEgg ? (
            <motion.div key="t1" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="font-display text-[26px] leading-tight text-white" style={{ textShadow: '0 3px 0 rgba(0,0,0,.18)' }}>
              {phase === 'wobble' ? 'Something is wiggling…' : 'It’s hatching!'}
            </motion.div>
          ) : (
            <motion.div key="t2" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35, type: 'spring', stiffness: 300, damping: 16 }}>
              <div className="font-round text-sm font-semibold uppercase tracking-[.2em] text-white/85">A new friend</div>
              <div className="font-display text-[38px] leading-[1.05] text-white" style={{ textShadow: '0 4px 0 rgba(0,0,0,.2)' }} data-testid="welcome-home">Welcome home, {name}!</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-0 top-[44%] flex -translate-y-1/2 justify-center">
        <div className="relative grid size-[300px] place-items-center" onClick={skip}>
          <div className="absolute inset-6 rounded-full bg-white/35 blur-2xl" />
          {showEgg && (
            <motion.svg viewBox="0 0 200 260" width={190} height={247} className="relative overflow-visible"
              animate={phase === 'wobble' ? { rotate: [0, -7, 7, -5, 5, 0], y: [0, -4, 0] } : phase === 'crack' ? { rotate: [0, -12, 12, -10, 10, -6, 6, 0], x: [0, -3, 3, 0] } : {}}
              transition={{ duration: phase === 'wobble' ? 0.75 : 0.5, repeat: phase === 'burst' ? 0 : Infinity, ease: 'easeInOut' }} style={{ transformOrigin: '50% 90%' }}>
              <defs>
                <radialGradient id="egg-grad" cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor={e.soft} /><stop offset="1" stopColor={e.color} /></radialGradient>
                <clipPath id="egg-top"><polygon points={TOP} /></clipPath>
                <clipPath id="egg-bot"><polygon points={BOTTOM} /></clipPath>
              </defs>
              <ellipse cx="100" cy="246" rx="64" ry="10" fill="rgba(0,0,0,.18)" />
              <motion.g clipPath="url(#egg-bot)" animate={phase === 'burst' ? { y: 50, opacity: 0, rotate: 8 } : {}} transition={{ duration: 0.45 }}><EggBody species={species} /></motion.g>
              <motion.g clipPath="url(#egg-top)" animate={phase === 'burst' ? { y: -170, x: 30, rotate: -40, opacity: 0 } : {}} transition={{ duration: 0.5, ease: 'easeOut' }} style={{ transformOrigin: '100px 120px' }}><EggBody species={species} /></motion.g>
              {phase === 'crack' && (
                <motion.polyline points={CRACK} fill="none" stroke="#2a2140" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
              )}
              {phase === 'crack' && <motion.path d={EGG} fill="none" stroke="#fff7c2" strokeWidth="10" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.8, 0.3, 0.9] }} transition={{ duration: 1, repeat: Infinity }} style={{ filter: 'blur(6px)' }} />}
            </motion.svg>
          )}
          {phase === 'reveal' && (
            <motion.div className="relative" initial={{ scale: 0.2, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 13 }}>
              <div className="cv-bob"><SpeciesArt species={species} size={250} mood="excited" animate /></div>
            </motion.div>
          )}
          {(phase === 'burst' || phase === 'reveal') && <Burst key="b1" kind="sparkle" count={18} />}
          {phase === 'reveal' && <Burst key="b2" kind="heart" count={12} />}
          {phase === 'reveal' && <motion.div className="pointer-events-none absolute inset-0 rounded-full bg-white" initial={{ opacity: reduce ? 0 : 0.95, scale: 0.6 }} animate={{ opacity: 0, scale: 2.4 }} transition={{ duration: 0.6 }} />}
        </div>
      </div>

      <AnimatePresence>
        {phase === 'reveal' && (
          <motion.div className="absolute inset-x-0 flex flex-col items-center gap-4 px-6" style={{ bottom: 'calc(var(--sab) + 28px)' }}
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
            <div className="relative max-w-[300px] rounded-[22px] bg-white px-4 py-3 text-center font-round text-[16px] font-semibold text-ink shadow-[0_10px_30px_-10px_rgba(0,0,0,.4)]">
              {hello}
              <svg className="absolute -top-[11px] left-1/2 -translate-x-1/2 rotate-180" width="22" height="12" viewBox="0 0 22 12"><path d="M0 0h22L12 11a1.4 1.4 0 0 1-2 0z" fill="#fff" /></svg>
            </div>
            <Button size="lg" variant="gold" icon="House" className="w-full max-w-[320px]" sound="happy" data-testid="go-home" onClick={onDone}>Take {name} home</Button>
          </motion.div>
        )}
      </AnimatePresence>
      {showEgg && <div className="absolute inset-x-0 text-center font-round text-xs font-semibold text-white/70" style={{ bottom: 'calc(var(--sab) + 24px)' }}>Tap the egg to hurry it along</div>}
    </motion.div>
  );
}
