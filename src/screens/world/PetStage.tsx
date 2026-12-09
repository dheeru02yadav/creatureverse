// The living pet: idle bob/hop/look-around, tap-to-pet, reaction animations, speech bubble, stat deltas.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { motion, AnimatePresence, useAnimate } from 'framer-motion';
import type { Creature, Mood, Reaction, PetStats } from '../../game/types';
import { CreatureView } from '../../art/CreatureArt';
import { Burst } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { useGame } from '../../game/store';
import { PetPlatform, Zzz } from './Ambient';

export type ActionKind = 'pet' | 'feed' | 'play' | 'train' | 'sleep' | 'wake' | 'talk';
export interface ReactionEvent { id: number; kind: ActionKind; r: Reaction; fav?: boolean }

export const MOOD_INFO: Record<Mood, { label: string; icon: string; color: string; soft: string }> = {
  happy: { label: 'Happy', icon: 'FaceGrinning', color: '#d94f8a', soft: '#ffd6e5' },
  excited: { label: 'Excited', icon: 'PartyPopper', color: '#c27a00', soft: '#fff1b8' },
  sleepy: { label: 'Sleepy', icon: 'Moon', color: '#5b4fc4', soft: '#e8dcff' },
  sad: { label: 'Sad', icon: 'CloudRain', color: '#4a6fa5', soft: '#cfe6ff' },
  curious: { label: 'Curious', icon: 'Search', color: '#2f8a8a', soft: '#d6f6f8' },
  proud: { label: 'Proud', icon: 'Trophy', color: '#b8741a', soft: '#ffe3c2' },
  affectionate: { label: 'Affectionate', icon: 'Heart', color: '#e0457b', soft: '#ffd6e5' },
  neutral: { label: 'Calm', icon: 'Leaf', color: '#3b7341', soft: '#dff5cf' },
  hungry: { label: 'Hungry', icon: 'Drumstick', color: '#c2611a', soft: '#ffd9c7' },
};

const DELTA_STYLE: Record<keyof PetStats, { icon: string; color: string }> = {
  happiness: { icon: 'FaceGrinning', color: '#e0457b' },
  hunger: { icon: 'Drumstick', color: '#d9861a' },
  energy: { icon: 'Zap', color: '#2f7fd9' },
  friendship: { icon: 'Heart', color: '#3b7341' },
};

export function PetStage({ creature, mood, evt, asleep, size, onPet, targetRef, platform }: {
  creature: Creature; mood: Mood; evt: ReactionEvent | null; asleep: boolean; size: number;
  onPet: () => void; targetRef: RefObject<HTMLDivElement | null>; platform: string;
}) {
  const reduce = useGame((s) => s.settings.reducedMotion);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [facing, setFacing] = useState<1 | -1>(1);
  const [taps, setTaps] = useState(0);
  const [bubble, setBubble] = useState<ReactionEvent | null>(null);
  const busy = useRef(false);

  // idle life: hop, look around, wiggle
  useEffect(() => {
    if (asleep || reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(async () => {
        if (!busy.current && scope.current) {
          const r = Math.random();
          if (r < 0.4) await animate(scope.current, { y: [0, -24, 0, -8, 0], scaleY: [1, 1.08, 0.9, 1.03, 1], scaleX: [1, 0.94, 1.08, 0.98, 1] }, { duration: 0.85, ease: 'easeOut' });
          else if (r < 0.75) { setFacing(-1); setTimeout(() => setFacing(1), 1700); }
          else await animate(scope.current, { rotate: [0, -6, 6, -3, 0] }, { duration: 0.8 });
        }
        loop();
      }, 3800 + Math.random() * 3500);
    };
    loop();
    return () => clearTimeout(t);
  }, [asleep, reduce, animate, scope]);

  // reaction animations
  useEffect(() => {
    if (!evt) return;
    setBubble(evt);
    const hide = setTimeout(() => setBubble((b) => (b?.id === evt.id ? null : b)), 4800);
    const el = scope.current;
    if (!el || reduce) return () => clearTimeout(hide);
    busy.current = true;
    const run = async () => {
      if (!evt.r.ok) {
        if (evt.r.mood === 'sleepy' && asleep) await animate(el, { scaleY: [1, 0.96, 1] }, { duration: 0.6 });
        else await animate(el, { x: [0, -12, 12, -9, 9, -4, 0], rotate: [0, -4, 4, -3, 3, 0, 0] }, { duration: 0.6 });
      } else if (evt.kind === 'pet') {
        await animate(el, { scaleY: [1, 0.86, 1.08, 1], scaleX: [1, 1.12, 0.95, 1] }, { duration: 0.55 });
      } else if (evt.kind === 'feed') {
        await animate(el, { scaleY: [1, 0.92, 1.05, 0.93, 1.04, 1], y: [0, 0, -6, 0, -4, 0] }, { duration: 0.8 });
        if (evt.fav) await animate(el, { y: [0, -50, 0], rotate: [0, 360] }, { duration: 0.8, ease: 'easeInOut' });
      } else if (evt.kind === 'play') {
        await animate(el, { y: [0, -60, 0, -34, 0], rotate: [0, 180, 360, 360, 360], scaleY: [1, 1.1, 0.88, 1.05, 1] }, { duration: 1.1, ease: 'easeOut' });
      } else if (evt.kind === 'train') {
        await animate(el, { scaleY: [1, 0.78, 1.18, 1], scaleX: [1, 1.18, 0.9, 1], y: [0, 6, -70, 0] }, { duration: 0.9, ease: 'easeOut' });
        await animate(el, { rotate: [0, -8, 8, 0] }, { duration: 0.4 });
      } else if (evt.kind === 'sleep') {
        await animate(el, { scaleY: [1, 0.85, 0.92], y: [0, 6, 4] }, { duration: 0.9 });
        await animate(el, { scaleY: 1, y: 0 }, { duration: 0.6 });
      } else if (evt.kind === 'wake') {
        await animate(el, { scaleY: [0.9, 1.15, 1], y: [0, -30, 0] }, { duration: 0.7 });
      }
      busy.current = false;
    };
    run();
    return () => clearTimeout(hide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evt?.id]);

  const burstKind = evt?.r.ok ? ({ pet: 'heart', feed: evt.fav ? 'heart' : 'sparkle', play: 'star', train: 'star', sleep: 'sparkle', wake: 'sparkle', talk: 'heart' } as const)[evt.kind] : null;
  const mi = MOOD_INFO[mood];
  const deltas = evt?.r.ok ? (Object.entries(evt.r.deltas) as [keyof PetStats, number][]).filter(([, v]) => v) : [];

  return (
    <div ref={targetRef} className="relative" style={{ width: size, height: size }}>
      <PetPlatform color={platform} width={size * 1.15} />
      <motion.div ref={scope} className="relative h-full w-full" style={{ transformOrigin: '50% 92%' }}>
        <div className={asleep ? 'cv-breathe h-full w-full' : 'cv-bob h-full w-full'} style={asleep ? { animationDuration: '4.6s' } : undefined}>
          <button type="button" aria-label={`Pet ${creature.nickname}`} data-testid="pet-creature"
            onClick={() => { setTaps((n) => n + 1); onPet(); }}
            className="block h-full w-full cursor-pointer rounded-full outline-none focus-visible:ring-4 focus-visible:ring-white/70">
            <motion.div className="h-full w-full" animate={{ scaleX: facing }} transition={{ duration: 0.25 }} style={{ filter: asleep ? 'saturate(.8) brightness(.92)' : undefined }}>
              <CreatureView creature={creature} mood={mood} size={size} animate={!asleep} />
            </motion.div>
          </button>
        </div>
      </motion.div>

      {asleep && <Zzz />}

      {/* mood emote */}
      <motion.div key={mood} initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}
        className="pointer-events-none absolute right-[6%] top-[8%] grid size-10 place-items-center rounded-full ring-[3px] ring-white shadow-soft"
        style={{ background: mi.soft, color: mi.color }} title={mi.label}>
        <Icon name={mi.icon} size={20} />
      </motion.div>

      {/* bursts */}
      {burstKind && <Burst key={`b${evt!.id}`} kind={burstKind} count={evt!.fav ? 16 : 11} />}
      {taps > 0 && <Burst key={`t${taps}`} kind="heart" count={6} />}

      {/* floating stat deltas */}
      <div className="pointer-events-none absolute inset-x-0 top-[18%] flex flex-col items-center">
        <AnimatePresence>
          {evt && deltas.length > 0 && (
            <motion.div key={`d${evt.id}`} className="flex flex-wrap justify-center gap-1.5" initial={{ y: 10, opacity: 0 }} animate={{ y: -70, opacity: [0, 1, 1, 0] }} transition={{ duration: 2.4, times: [0, 0.15, 0.75, 1] }}>
              {deltas.map(([k, v]) => (
                <span key={k} className="flex items-center gap-0.5 rounded-full bg-white/95 px-2 py-0.5 font-round text-sm font-bold shadow-soft" style={{ color: v > 0 ? DELTA_STYLE[k].color : '#8a7f9a' }}>
                  {v > 0 ? '+' : ''}{Math.round(v)} <Icon name={DELTA_STYLE[k].icon} size={14} />
                </span>
              ))}
              {evt.r.xp > 0 && <span className="rounded-full bg-[linear-gradient(135deg,#ffe27a,#ffbf2e)] px-2 py-0.5 font-round text-sm font-bold text-[#5a3b00] shadow-soft">+{evt.r.xp} XP</span>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* speech bubble */}
      <div className="pointer-events-none absolute bottom-[calc(100%-6px)] left-1/2 z-10 w-max max-w-[min(280px,80vw)] -translate-x-1/2">
        <AnimatePresence mode="wait">
          {bubble && (
            <motion.div key={bubble.id} data-testid="speech-bubble" initial={{ scale: 0.5, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0, y: -6 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="relative rounded-[22px] bg-white px-4 py-2.5 text-center font-round text-[15px] font-semibold leading-snug text-ink shadow-[0_10px_30px_-10px_rgba(42,33,64,.45)]">
              {bubble.r.line}
              <svg className="absolute -bottom-[11px] left-1/2 -translate-x-1/2" width="22" height="12" viewBox="0 0 22 12"><path d="M0 0h22L12 11a1.4 1.4 0 0 1-2 0z" fill="#fff" /></svg>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
