// ADOPT — welcome/onboarding, keeper name, starter carousel, adoption hatch. Also reachable later (500 coins).
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/store';
import { STARTERS, ELEMENT_INFO, RARITY_INFO } from '../../game/data/species';
import { REGION_BY_ID, ITEM_BY_ID } from '../../game/data/world';
import { setProfileName } from '../../game/actions/progression';
import { adoptStarter, EXTRA_STARTER_COST, startHungerWatch } from '../../game/actions/care';
import { SpeciesArt } from '../../art/CreatureArt';
import { SceneBg } from '../../art/SceneBg';
import { ItemIcon } from '../../art/ItemIcon';
import { Button, cx, ElementChip, RarityBadge } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { sfx } from '../../ui/sfx';
import { R } from '../../routes';
import type { Species } from '../../game/types';
import { AmbientStyles, Sparkles } from '../world/Ambient';
import { Emblem, Wordmark } from './Logo';
import { HatchOverlay } from './HatchOverlay';

const ACTIVITY: Record<string, { label: string; icon: string }> = {
  play: { label: 'Playing', icon: 'Volleyball' }, train: { label: 'Training', icon: 'Dumbbell' }, explore: { label: 'Exploring', icon: 'Compass' },
  nap: { label: 'Napping', icon: 'Moon' }, chat: { label: 'Chatting', icon: 'MessageCircleHeart' },
};
const NAME_IDEAS: Record<string, string[]> = {
  flame: ['Pip', 'Ember', 'Sparky', 'Cinder', 'Mango'], tide: ['Bubbles', 'Splash', 'Coral', 'Wiggles', 'Puddle'],
  leaf: ['Sprout', 'Clover', 'Fern', 'Moss', 'Pebble'], crystal: ['Gem', 'Prism', 'Chime', 'Opal', 'Quartz'],
  cloud: ['Puff', 'Breezy', 'Cumulo', 'Fluff', 'Sky'], moon: ['Luna', 'Nova', 'Dreamy', 'Star', 'Hush'],
};

export default function AdoptScreen() {
  const hasPet = useGame((s) => s.creatures.length > 0);
  const [step, setStep] = useState<'welcome' | 'choose'>(hasPet ? 'choose' : 'welcome');
  const [hatch, setHatch] = useState<{ species: Species; name: string; hello: string } | null>(null);
  const nav = useNavigate();
  useEffect(() => { startHungerWatch(); }, []);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-forest-900">
      <AmbientStyles />
      <AnimatePresence mode="wait">
        {step === 'welcome' && !hatch && <Welcome key="w" onNext={() => setStep('choose')} />}
        {step === 'choose' && <Choose key="c" hasPet={hasPet && !hatch} onBack={() => (hasPet ? nav(R.profile) : setStep('welcome'))} onAdopted={setHatch} />}
      </AnimatePresence>
      {hatch && <HatchOverlay species={hatch.species} name={hatch.name} hello={hatch.hello} onDone={() => nav(R.world)} />}
    </div>
  );
}

// ---------------------------------------------------------------- welcome
function Welcome({ onNext }: { onNext: () => void }) {
  const current = useGame((s) => s.playerName);
  const [name, setName] = useState(current === 'Keeper' ? '' : current);
  const go = () => { setProfileName(name); sfx('sparkle'); onNext(); };
  const ring = useMemo(() => STARTERS.map((sp, i) => ({ sp, x: [8, 64, 2, 70, 22, 54][i], y: [4, 0, 44, 42, 66, 64][i], s: [86, 80, 78, 84, 82, 88][i], d: i * 0.45 })), []);
  return (
    <motion.div className="relative flex min-h-dvh flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }}>
      <div className="absolute inset-0"><SceneBg scene="world" className="h-full w-full" /></div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(29,58,34,.0)_0%,rgba(29,58,34,.08)_45%,rgba(29,58,34,.55)_100%)]" />
      <Sparkles count={16} color="#fff6c9" area={[4, 8, 96, 60]} seed={21} />

      <div className="relative flex flex-col items-center px-5 text-center" style={{ paddingTop: 'calc(var(--sat) + 14px)' }}>
        <motion.div initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 13 }} className="cv-float drop-shadow-[0_10px_18px_rgba(29,58,34,.35)]">
          <Emblem size={92} />
        </motion.div>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="mt-1">
          <Wordmark size={42} />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}
          className="mt-3 rounded-full bg-white/80 px-3.5 py-1 font-round text-[13px] font-semibold text-forest-800 shadow-soft backdrop-blur">
          A world of magical companions
        </motion.div>
      </div>

      {/* floating starters */}
      <div className="relative mx-auto mt-2 h-[250px] w-full max-w-[380px] flex-1">
        {ring.map(({ sp, x, y, s, d }) => (
          <motion.div key={sp.id} className="absolute" style={{ left: `${x}%`, top: `${y}%` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + d * 0.3, type: 'spring', stiffness: 260, damping: 14 }}>
            <div className="cv-float" style={{ animationDelay: `${-d * 2}s`, animationDuration: `${5 + (d % 2)}s` }}>
              <div className="rounded-full p-1" style={{ background: `radial-gradient(circle, ${ELEMENT_INFO[sp.element].soft} 0%, transparent 70%)` }}>
                <SpeciesArt species={sp} size={s} animate />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, type: 'spring', stiffness: 200, damping: 24 }}
        className="cv-grain relative mx-3 rounded-[32px] bg-paper p-5 shadow-[0_-10px_40px_-10px_rgba(0,0,0,.35)]" style={{ marginBottom: 'calc(var(--sab) + 12px)' }}>
        <h1 className="font-display text-[30px] leading-[1.05] text-ink">Let&rsquo;s find your companion</h1>
        <p className="mt-1.5 text-[14.5px] font-bold text-ink-soft">Six baby creatures are waiting for a keeper. Care for them, explore, and grow together.</p>
        <label className="mt-4 block font-round text-xs font-semibold uppercase tracking-wider text-forest-700" htmlFor="keeper-name">Your keeper name</label>
        <div className="mt-1.5 flex items-center gap-2 rounded-[18px] bg-white px-3 ring-2 ring-forest-100 focus-within:ring-forest-500">
          <Icon name="UserRound" size={18} className="text-forest-600" />
          <input id="keeper-name" data-testid="keeper-name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()}
            placeholder="e.g. Aria" className="h-12 min-w-0 flex-1 bg-transparent font-round text-[17px] font-semibold text-ink outline-none placeholder:text-ink-soft/50" />
        </div>
        <Button size="lg" icon="PawPrint" className="mt-4 w-full" onClick={go} sound={null} data-testid="welcome-next">Meet the starters</Button>
        <p className="mt-2.5 text-center text-[11.5px] font-bold text-ink-soft/80">Your progress is saved on this device.</p>
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------- starter carousel
function Choose({ hasPet, onBack, onAdopted }: { hasPet: boolean; onBack: () => void; onAdopted: (h: { species: Species; name: string; hello: string }) => void }) {
  const coins = useGame((s) => s.coins);
  const first = useGame((s) => s.creatures.length === 0);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [names, setNames] = useState<Record<string, string>>({});
  const [hop, setHop] = useState(0);
  const sp = STARTERS[i];
  const el = ELEMENT_INFO[sp.element];
  const name = names[sp.id] ?? '';
  const cost = first ? 0 : EXTRA_STARTER_COST;
  const short = cost > coins;

  const go = (d: number) => { sfx('whoosh'); setDir(d); setI((x) => (x + d + STARTERS.length) % STARTERS.length); };
  const pickName = () => { const pool = NAME_IDEAS[sp.element]; const cur = names[sp.id]; const next = pool[(pool.indexOf(cur ?? '') + 1) % pool.length]; sfx('pop'); setNames({ ...names, [sp.id]: next }); };
  const adopt = () => {
    const r = adoptStarter(sp.id, name || sp.name);
    if (!r.ok) { sfx('error'); return; }
    onAdopted({ species: sp, name: name.trim() || sp.name, hello: r.line });
  };
  const onDragEnd = (_: unknown, info: PanInfo) => { if (info.offset.x < -50) go(1); else if (info.offset.x > 50) go(-1); };

  return (
    <motion.div className="relative min-h-dvh bg-cream" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
      style={{ paddingBottom: hasPet ? 'calc(var(--sab) + 108px)' : 'calc(var(--sab) + 20px)' }}>
      {/* hero */}
      <div className="relative overflow-hidden rounded-b-[40px] transition-[background] duration-500" style={{ background: `radial-gradient(90% 70% at 50% 55%, #ffffff 0%, ${el.soft} 45%, ${el.color}cc 120%)`, height: 'calc(var(--sat) + 360px)' }}>
        <Sparkles count={14} color="#ffffff" area={[4, 16, 96, 80]} seed={i + 3} />
        <div className="absolute left-1/2 top-[56%] size-[270px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `${el.color}33` }} />
        <div className="absolute left-1/2 top-[56%] size-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `${el.color}26` }} />

        <div className="absolute inset-x-0 z-10 flex items-center justify-between px-4" style={{ top: 'calc(var(--sat) + 6px)' }}>
          <motion.button whileTap={{ scale: 0.9 }} aria-label="Back" onClick={() => { sfx('tap'); onBack(); }} className="grid size-11 place-items-center rounded-2xl bg-white text-forest-800 shadow-soft"><Icon name="ChevronLeft" size={22} /></motion.button>
          <div className="rounded-full bg-white/85 px-3 py-1.5 font-round text-[13px] font-semibold text-forest-800 shadow-soft">{hasPet || !first ? 'Adopt another starter' : 'Choose your starter'}</div>
          <div className="grid h-11 min-w-11 place-items-center rounded-2xl bg-white px-2 font-round text-sm font-semibold text-ink shadow-soft">{i + 1}/{STARTERS.length}</div>
        </div>

        <motion.div className="absolute inset-x-0 bottom-[54px] top-[calc(var(--sat)+56px)] flex cursor-grab items-center justify-center active:cursor-grabbing"
          drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={onDragEnd} data-testid="carousel">
          <AnimatePresence mode="popLayout" custom={dir} initial={false}>
            <motion.div key={sp.id} custom={dir} initial={{ x: dir * 220, opacity: 0, scale: 0.7 }} animate={{ x: 0, opacity: 1, scale: 1 }} exit={{ x: -dir * 220, opacity: 0, scale: 0.7 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }} className="relative">
              <motion.div key={hop} animate={hop ? { y: [0, -40, 0], scaleY: [1, 1.1, 0.9, 1] } : {}} transition={{ duration: 0.6 }}>
                <div className="cv-bob"><SpeciesArt species={sp} size={236} mood="happy" animate aura={sp.element} /></div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
        <button aria-label="Previous starter" onClick={() => go(-1)} className="absolute left-3 top-[58%] z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-forest-800 shadow-soft"><Icon name="ChevronLeft" size={20} /></button>
        <button aria-label="Next starter" data-testid="next-starter" onClick={() => go(1)} className="absolute right-3 top-[58%] z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-forest-800 shadow-soft"><Icon name="ChevronRight" size={20} /></button>

        {/* thumbnails */}
        <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
          {STARTERS.map((s, k) => (
            <motion.button key={s.id} whileTap={{ scale: 0.9 }} aria-label={s.name} onClick={() => { if (k !== i) { setDir(k > i ? 1 : -1); setI(k); sfx('pop'); } }}
              className={cx('grid size-10 place-items-center overflow-hidden rounded-full bg-white/80 ring-2 transition-all', k === i ? 'scale-110 ring-forest-700' : 'ring-white/80 opacity-80')}>
              <SpeciesArt species={s} size={40} />
            </motion.button>
          ))}
        </div>
      </div>

      {/* info */}
      <div className="px-4 pt-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.h1 key={sp.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="font-display text-[34px] leading-none text-forest-700">{sp.name}</motion.h1>
            </AnimatePresence>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5"><ElementChip element={sp.element} /><RarityBadge rarity={sp.rarity} /><span className="font-round text-xs font-semibold text-ink-soft">Stage 1 of 3</span></div>
          </div>
          <motion.button whileTap={{ scale: 0.85 }} aria-label={`Say hi to ${sp.name}`} onClick={() => { sfx('happy'); setHop((h) => h + 1); }}
            className="grid size-14 shrink-0 place-items-center rounded-full bg-forest-700 text-white shadow-[0_5px_0_0_#1d3a22]"><Icon name="Heart" size={26} fill="currentColor" /></motion.button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Tile label="Species" value={sp.name} tone="#fff1b8" />
          <Tile label="Element" value={el.name} tone="#cfe6ff" icon={el.icon} />
          <Tile label="Rarity" value={RARITY_INFO[sp.rarity].name} tone="#dff5cf" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Tile label="Personality" value={sp.personality} tone="#ffd9c7" />
          <Tile label="Habitat" value={REGION_BY_ID[sp.habitat].name} tone="#e8dcff" icon="MapPin" />
          <Tile label="Favourite food" value={<span className="inline-flex items-center gap-1.5"><ItemIcon id={sp.favoriteFood} size={22} />{ITEM_BY_ID[sp.favoriteFood]?.name}</span>} tone="#ffd6e5" />
          <Tile label="Loves" value={ACTIVITY[sp.favoriteActivity]?.label ?? sp.favoriteActivity} tone="#d6f6f8" icon={ACTIVITY[sp.favoriteActivity]?.icon} />
        </div>

        <div className="mt-4">
          <div className="font-round text-xs font-semibold uppercase tracking-wider text-ink-soft">About {sp.name}</div>
          <p className="mt-1 text-[14.5px] font-bold leading-relaxed text-ink/85">{sp.description}</p>
        </div>

        <label className="mt-4 block font-round text-xs font-semibold uppercase tracking-wider text-forest-700" htmlFor="pet-name">Name your {sp.name}</label>
        <div className="mt-1.5 flex items-center gap-2 rounded-[18px] bg-white pl-3 pr-1.5 ring-2 ring-forest-100 focus-within:ring-forest-500">
          <Icon name="Pencil" size={17} className="text-forest-600" />
          <input id="pet-name" data-testid="pet-name-input" value={name} maxLength={20} placeholder={sp.name}
            onChange={(e) => setNames({ ...names, [sp.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && !short && adopt()}
            className="h-12 min-w-0 flex-1 bg-transparent font-round text-[17px] font-semibold text-ink outline-none placeholder:text-ink-soft/50" />
          <motion.button whileTap={{ rotate: 180, scale: 0.9 }} aria-label="Suggest a name" onClick={pickName} className="grid size-10 place-items-center rounded-xl bg-forest-100 text-forest-700"><Icon name="Dices" size={19} /></motion.button>
        </div>

        <div className="mt-4">
          {cost > 0 && (
            <div className={cx('mb-2 flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2 font-round text-[13px] font-semibold', short ? 'bg-[#ffe1dc] text-[#a3322a]' : 'bg-butter text-[#7a5200]')}>
              <Icon name="Coins" size={15} />{short ? `You need ${cost - coins} more coins (you have ${coins.toLocaleString()})` : `Adopting another starter costs ${cost} coins`}
            </div>
          )}
          <Button size="lg" variant={cost ? 'gold' : 'primary'} icon="Heart" className="h-16 w-full rounded-[24px] text-xl" disabled={short} sound={null} onClick={adopt} data-testid="adopt-cta">
            Adopt {name.trim() || sp.name}{cost ? ` · ${cost}` : ''}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

function Tile({ label, value, tone, icon }: { label: string; value: React.ReactNode; tone: string; icon?: string }) {
  return (
    <div className="rounded-[18px] px-2.5 py-2 text-center" style={{ background: tone }}>
      <div className="flex items-center justify-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-ink-soft">{icon && <Icon name={icon} size={11} />}{label}</div>
      <div className="mt-0.5 font-round text-[14px] font-semibold leading-tight text-ink">{value}</div>
    </div>
  );
}
