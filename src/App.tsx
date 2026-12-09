import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, NavLink, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { NAV, R } from './routes';
import { useGame, onUi, type UiEvent } from './game/store';
import { ensureDailyRollover } from './game/actions/progression';
import { keeperLevel } from './game/selectors';
import { Icon } from './ui/Icon';
import { cx, Button } from './ui/kit';
import { sfx, syncMusic } from './ui/sfx';
import { ITEM_BY_ID } from './game/data/world';
import type { Toast } from './game/types';
import { LoadingScreen } from './ui/LoadingScreen';

const P = (f: () => Promise<{ default: React.ComponentType }>) => lazy(f);
const WorldScreen = P(() => import('./screens/world/WorldScreen'));
const AdoptScreen = P(() => import('./screens/adopt/AdoptScreen'));
const ProfileScreen = P(() => import('./screens/profile/ProfileScreen'));
const ShopScreen = P(() => import('./screens/profile/ShopScreen'));
const ExploreScreen = P(() => import('./screens/explore/ExploreScreen'));
const ExpeditionScreen = P(() => import('./screens/explore/ExpeditionScreen'));
const HatcheryScreen = P(() => import('./screens/hatchery/HatcheryScreen'));
const GamesHub = P(() => import('./screens/games/GamesHub'));
const GameScreen = P(() => import('./screens/games/GameScreen'));
const CreatorScreen = P(() => import('./screens/creator/CreatorScreen'));
const FusionScreen = P(() => import('./screens/fusion/FusionScreen'));
const EvolveScreen = P(() => import('./screens/evolve/EvolveScreen'));
const CreaturesScreen = P(() => import('./screens/creatures/CreaturesScreen'));
const CreatureDetail = P(() => import('./screens/creatures/CreatureDetail'));
const TalkScreen = P(() => import('./screens/talk/TalkScreen'));
const CollectionScreen = P(() => import('./screens/collection/CollectionScreen'));

/** Screens that paint their own full-bleed scene (no paper background). */
const FULL_BLEED = [/^\/$/, /^\/explore\/.+/, /^\/adopt/, /^\/evolve\//, /^\/play\/.+/];

export default function App() {
  const loc = useLocation();
  const hasPet = useGame((s) => s.creatures.length > 0);
  const reduce = useGame((s) => s.settings.reducedMotion);
  const music = useGame((s) => s.settings.music);

  useEffect(() => { ensureDailyRollover(); const t = setInterval(ensureDailyRollover, 30_000); return () => clearInterval(t); }, []);
  useEffect(() => { document.documentElement.classList.toggle('cv-reduce', reduce); }, [reduce]);
  useEffect(() => { syncMusic(); }, [music]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  const full = FULL_BLEED.some((r) => r.test(loc.pathname));
  if (!hasPet && loc.pathname !== R.adopt) return <Navigate to={R.adopt} replace />;

  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
      <div className="min-h-dvh bg-[radial-gradient(120%_80%_at_50%_0%,#e9f4df_0%,#fbf6ea_55%,#f6eedb_100%)]">
        {hasPet && !full && <TopBar />}
        <main className={cx(full ? '' : 'mx-auto max-w-md px-4 pt-3')} style={full ? undefined : { paddingBottom: 'calc(var(--sab) + 108px)' }}>
          <Suspense fallback={<LoadingScreen />}>
            <AnimatePresence mode="wait">
              <motion.div key={loc.pathname.split('/').slice(0, 2).join('/')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                <Routes location={loc}>
                  <Route path="/" element={<WorldScreen />} />
                  <Route path="/adopt" element={<AdoptScreen />} />
                  <Route path="/profile" element={<ProfileScreen />} />
                  <Route path="/shop" element={<ShopScreen />} />
                  <Route path="/creatures" element={<CreaturesScreen />} />
                  <Route path="/creatures/:id" element={<CreatureDetail />} />
                  <Route path="/talk/:id" element={<TalkScreen />} />
                  <Route path="/collection" element={<CollectionScreen />} />
                  <Route path="/creator" element={<CreatorScreen />} />
                  <Route path="/fusion" element={<FusionScreen />} />
                  <Route path="/evolve/:id" element={<EvolveScreen />} />
                  <Route path="/explore" element={<ExploreScreen />} />
                  <Route path="/explore/:region" element={<ExpeditionScreen />} />
                  <Route path="/hatchery" element={<HatcheryScreen />} />
                  <Route path="/play" element={<GamesHub />} />
                  <Route path="/play/:game" element={<GameScreen />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>
        {hasPet && <BottomNav />}
        <Overlays />
      </div>
    </MotionConfig>
  );
}

export function TopBar({ transparent }: { transparent?: boolean }) {
  const { coins, gems, xp, name } = useGame((s) => ({ coins: s.coins, gems: s.gems, xp: s.playerXp, name: s.playerName }));
  const k = keeperLevel(xp);
  const nav = useNavigate();
  return (
    <div style={{ paddingTop: 'max(var(--sat), 10px)' }} className={cx('sticky top-0 z-30 px-4 pb-2', !transparent && 'bg-[#fbf6ea]/80 backdrop-blur-lg')}>
      <div className="mx-auto flex max-w-md items-center gap-2">
        <button onClick={() => nav(R.profile)} className="flex items-center gap-2 rounded-2xl bg-white/80 py-1 pl-1 pr-3 shadow-soft ring-1 ring-black/5">
          <span className="relative grid size-9 place-items-center rounded-xl bg-forest-700 font-display text-white">{k.level}
            <svg className="absolute -inset-1" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="none" stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(k.into / k.need) * 125.6} 200`} transform="rotate(-90 22 22)" /></svg>
          </span>
          <span className="hidden text-left leading-tight sm:block"><span className="block text-[11px] font-bold text-ink-soft">Keeper</span><span className="block max-w-28 truncate font-round text-sm font-semibold">{name}</span></span>
        </button>
        <div className="ml-auto flex items-center gap-2">
          <Currency icon="Coins" value={coins} color="#e0a100" onClick={() => nav(R.shop)} />
          <Currency icon="Gem" value={gems} color="#d94fa0" />
        </div>
      </div>
    </div>
  );
}
function Currency({ icon, value, color, onClick }: { icon: string; value: number; color: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex h-10 items-center gap-1.5 rounded-2xl bg-white/85 px-3 font-round text-[15px] font-semibold shadow-soft ring-1 ring-black/5">
      <Icon name={icon} size={18} style={{ color }} />
      <motion.span key={value} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{value.toLocaleString()}</motion.span>
      {onClick && <Icon name="Plus" size={14} className="text-forest-600" />}
    </button>
  );
}

function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3" style={{ paddingBottom: 'max(var(--sab), 12px)' }} aria-label="Main">
      <div className="flex w-full max-w-md items-center justify-between gap-1 rounded-[26px] bg-white/90 p-1.5 shadow-[0_12px_40px_-10px_rgba(29,58,34,.45)] ring-1 ring-black/5 backdrop-blur-xl">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={() => sfx('tap')} aria-label={n.label}
            className={({ isActive }) => cx('relative flex h-12 min-w-0 flex-1 items-center justify-center rounded-[20px] transition-colors', isActive ? 'text-white' : 'text-forest-700/70')}>
            {({ isActive }) => (<>
              {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-[20px] bg-forest-700" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
              <span className="relative flex flex-col items-center gap-0.5">
                <Icon name={n.icon} size={20} />
                <span className={cx('text-[9.5px] font-bold leading-none', isActive ? 'opacity-100' : 'opacity-70')}>{n.label}</span>
              </span>
            </>)}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}


// ---------------- global overlays: toasts, rewards, level ups ----------------
function Overlays() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [big, setBig] = useState<UiEvent | null>(null);
  const creatures = useGame((s) => s.creatures);
  useEffect(() => onUi((e) => {
    if (e.type === 'toast') {
      setToasts((t) => [...t.slice(-2), e.toast]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.toast.id)), 3200);
      if (e.toast.tone === 'magic') sfx('sparkle');
    } else if (e.type === 'reward') {
      sfx('coin');
      const parts = [e.coins && `+${e.coins} coins`, e.gems && `+${e.gems} gems`, e.xp && `+${e.xp} XP`, ...Object.entries(e.items ?? {}).map(([id, n]) => `${n}× ${ITEM_BY_ID[id]?.name ?? id}`)].filter(Boolean);
      const id = `r${Date.now()}${Math.random()}`;
      setToasts((t) => [...t.slice(-2), { id, title: e.title, body: parts.join(' · '), tone: 'good', icon: 'Gift' }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    } else { sfx('levelup'); setBig(e); }
  }), []);
  const lvlCreature = big?.type === 'levelup' ? creatures.find((c) => c.uid === big.uid) : undefined;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} layout initial={{ y: -30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }}
              className={cx('pointer-events-auto flex max-w-sm items-center gap-3 rounded-[20px] px-4 py-2.5 shadow-[0_12px_30px_-10px_rgba(0,0,0,.35)] ring-1',
                t.tone === 'warn' ? 'bg-[#fff1ec] ring-[#ffcfc2]' : t.tone === 'magic' ? 'bg-[linear-gradient(135deg,#fff,#fbe9ff)] ring-[#f1cdf7]' : 'bg-white ring-black/5')}>
              <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', t.tone === 'warn' ? 'bg-[#ffd9cd] text-[#b4412d]' : t.tone === 'magic' ? 'bg-[#f6d7ff] text-[#9a3fbf]' : 'bg-forest-100 text-forest-700')}>
                <Icon name={t.icon ?? 'Sparkles'} size={18} />
              </span>
              <div className="min-w-0"><div className="font-round text-[15px] font-semibold text-ink">{t.title}</div>{t.body && <div className="truncate text-xs font-semibold text-ink-soft">{t.body}</div>}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {big && (
          <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-forest-900/55 p-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBig(null)}>
            <motion.div initial={{ scale: 0.6, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="cv-grain relative w-full max-w-sm overflow-hidden rounded-[32px] bg-paper p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="absolute inset-x-0 -top-24 mx-auto size-64 rounded-full bg-[radial-gradient(circle,#ffe27a_0%,transparent_70%)] opacity-70" />
              <div className="relative mx-auto mb-2 grid size-20 place-items-center rounded-full bg-[linear-gradient(135deg,#ffe27a,#ffbf2e)] font-display text-4xl text-[#5a3b00] shadow-[0_6px_0_0_#c48a00]">
                {big.type === 'levelup' || big.type === 'keeperLevel' ? big.level : '★'}
              </div>
              <div className="relative font-display text-3xl text-ink">{big.type === 'keeperLevel' ? 'Keeper level up!' : 'Level up!'}</div>
              <p className="relative mt-1 font-semibold text-ink-soft">
                {big.type === 'levelup' ? `${lvlCreature?.nickname ?? 'Your creature'} grew stronger and loves you a little more.` : 'New environments and regions may now be unlocked.'}
              </p>
              <Button className="relative mt-5 w-full" variant="gold" onClick={() => setBig(null)}>Yay!</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
