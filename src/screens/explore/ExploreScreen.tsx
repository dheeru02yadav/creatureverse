// EXPLORE: illustrated world map with six glowing region landmarks, region details, unlocks and trip launcher.
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../../game/store';
import type { RegionId } from '../../game/types';
import { REGIONS, REGION_BY_ID } from '../../game/data/world';
import { SPECIES_BY_ID, ELEMENT_INFO } from '../../game/data/species';
import { EXPEDITION } from '../../game/constants';
import { regionStatus, activeCreature } from '../../game/selectors';
import { unlockRegion } from '../../game/actions/progression';
import { startExpedition, canExplore } from '../../game/actions/explore';
import { R } from '../../routes';
import { Button, Panel, ScreenHeader, ElementChip, cx, Pill } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { sfx } from '../../ui/sfx';
import { SceneBg } from '../../art/SceneBg';
import { SpeciesArt, CreatureView } from '../../art/CreatureArt';
import { MapRoute, MAP_POS, MAP_W, MAP_H, HOME_POS } from '../../art/scenes/map';
import { REGION_ICON, REGION_SHORT, unlockRows } from './meta';
import { toast } from '../../game/store';

export default function ExploreScreen() {
  const nav = useNavigate();
  const s = useGame((x) => x);
  const pet = activeCreature(s);
  const [sel, setSel] = useState<RegionId>(() => s.expedition?.region ?? 'forest');
  const unlocked = Object.fromEntries(REGIONS.map((r) => [r.id, s.regions[r.id].unlocked])) as Record<RegionId, boolean>;
  const readyEggs = s.eggs.filter((e) => e.warmth >= e.need).length;
  const bestGame = Math.max(...Object.values(s.minigames).map((m) => m.best));

  const cardRef = useRef<HTMLDivElement>(null);
  const pickRegion = (id: RegionId) => { sfx('pop'); setSel(id); setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };

  return (
    <div>
      <ScreenHeader eyebrow="World map" title="Explore" subtitle="Pick a region, search its hidden spots and meet wild creatures." />

      {/* map */}
      <div className="relative -mx-1 overflow-hidden rounded-[30px] shadow-[0_18px_40px_-18px_rgba(20,60,80,.55)] ring-4 ring-white/80" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
        <SceneBg scene="map" className="absolute inset-0" ambient />
        <MapRoute unlocked={unlocked} className="pointer-events-none absolute inset-0 h-full w-full" />
        {/* home marker */}
        <div className="pointer-events-none absolute -translate-x-1/2 translate-y-2 rounded-full bg-white/85 px-2 py-0.5 font-round text-[10px] font-bold text-forest-800 shadow-soft"
          style={{ left: `${(HOME_POS[0] / MAP_W) * 100}%`, top: `${(HOME_POS[1] / MAP_H) * 100}%` }}>Home</div>
        {REGIONS.map((r, i) => {
          const st = regionStatus(s, r.id);
          const on = sel === r.id;
          const el = ELEMENT_INFO[r.element];
          const here = s.expedition?.region === r.id;
          return (
            <motion.button key={r.id} data-region={r.id} aria-label={r.name} onClick={() => pickRegion(r.id)}
              className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: `${(MAP_POS[r.id][0] / MAP_W) * 100}%`, top: `${(MAP_POS[r.id][1] / MAP_H) * 100}%` }}
              initial={{ scale: 0, y: 10 }} animate={{ scale: on ? 1.12 : 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 18, delay: i * 0.05 }} whileTap={{ scale: 0.92 }}>
              <span className="relative grid size-[50px] place-items-center">
                {st.unlocked && <span className="cv-twinkle absolute -inset-2 rounded-full" style={{ background: `radial-gradient(circle, ${el.color}88 0%, transparent 70%)`, animationDuration: '3s' }} />}
                {st.canUnlock && <span className="absolute -inset-1.5 animate-ping rounded-full bg-gold/60" />}
                <span className={cx('relative grid size-[46px] place-items-center rounded-full ring-[3px] shadow-[0_6px_14px_-4px_rgba(0,0,0,.45)]', on ? 'ring-white' : 'ring-white/80')}
                  style={{ background: st.unlocked ? `linear-gradient(145deg, ${el.soft}, ${el.color})` : 'linear-gradient(145deg,#d9d6e4,#8e88a8)' }}>
                  <Icon name={st.unlocked ? REGION_ICON[r.id] : 'Lock'} size={22} className={st.unlocked ? 'text-white drop-shadow' : 'text-white/90'} />
                </span>
                {here && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-magic text-white ring-2 ring-white"><Icon name="Footprints" size={11} /></span>}
              </span>
              <span className={cx('mt-0.5 whitespace-nowrap rounded-full px-2 py-0.5 font-round text-[10.5px] font-bold shadow-soft', on ? 'bg-forest-700 text-white' : 'bg-white/90 text-ink')}>
                {REGION_SHORT[r.id]}
              </span>
            </motion.button>
          );
        })}
        {/* companion chip */}
        {pet && (
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-2xl bg-white/80 py-1 pl-1 pr-2.5 shadow-soft backdrop-blur-md">
            <span className="grid size-8 place-items-center overflow-hidden rounded-xl bg-forest-100"><CreatureView creature={pet} size={34} animate={false} /></span>
            <span className="leading-tight">
              <span className="block font-round text-[11px] font-bold text-ink">{pet.nickname}</span>
              <span className="flex items-center gap-0.5 text-[10.5px] font-bold" style={{ color: pet.stats.energy < EXPEDITION.energyCost ? '#d9453a' : '#3a8fe0' }}><Icon name="Zap" size={11} />{Math.floor(pet.stats.energy)} energy</span>
            </span>
          </div>
        )}
      </div>

      <div ref={cardRef} className="scroll-mt-20" />
      <AnimatePresence mode="wait">
        <RegionCard key={sel} id={sel} onGo={() => {
          const res = startExpedition(sel);
          if (res.ok) { sfx('whoosh'); nav(R.expedition(sel)); }
          else { sfx('error'); toast('Can’t set off yet', res.why, 'warn', 'Compass'); }
        }} />
      </AnimatePresence>

      {/* more adventures */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <motion.button whileTap={{ scale: 0.96 }} onClick={() => { sfx('tap'); nav(R.hatchery); }} className="relative h-[136px] overflow-hidden rounded-[26px] text-left shadow-soft" data-testid="to-hatchery">
          <SceneBg scene="nursery" className="absolute inset-0" ambient={false} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#7a4a2a]/85 via-[#7a4a2a]/20 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <div className="mb-1 grid size-9 place-items-center rounded-xl bg-white/25 backdrop-blur"><Icon name="Egg" size={20} /></div>
            <div className="font-display text-xl leading-none">Hatchery</div>
            <div className="mt-0.5 text-[12px] font-bold opacity-90">{s.eggs.length ? `${s.eggs.length} egg${s.eggs.length > 1 ? 's' : ''}${readyEggs ? ` · ${readyEggs} ready!` : ''}` : 'Find eggs exploring'}</div>
          </div>
          {readyEggs > 0 && <span className="absolute right-3 top-3 rounded-full bg-gold px-2 py-0.5 font-round text-[11px] font-bold text-[#5a3b00]">Ready!</span>}
        </motion.button>
        <motion.button whileTap={{ scale: 0.96 }} onClick={() => { sfx('tap'); nav(R.games); }} className="relative h-[136px] overflow-hidden rounded-[26px] text-left shadow-soft" data-testid="to-games">
          <SceneBg scene="bedroom" className="absolute inset-0" ambient={false} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#241c5c]/90 via-[#241c5c]/25 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <div className="mb-1 grid size-9 place-items-center rounded-xl bg-white/25 backdrop-blur"><Icon name="Gamepad2" size={20} /></div>
            <div className="font-display text-xl leading-none">Mini-games</div>
            <div className="mt-0.5 text-[12px] font-bold opacity-90">{bestGame > 0 ? `Best score ${bestGame}` : '3 games · win coins'}</div>
          </div>
        </motion.button>
      </div>
    </div>
  );
}

function RegionCard({ id, onGo }: { id: RegionId; onGo: () => void }) {
  const s = useGame((x) => x);
  const r = REGION_BY_ID[id];
  const st = regionStatus(s, id);
  const pet = activeCreature(s);
  const can = canExplore(s, id);
  const here = s.expedition?.region === id;
  const reg = s.regions[id];
  const species = r.species.map((sid) => SPECIES_BY_ID[sid]).filter(Boolean);
  const found = species.filter((sp) => s.discoveries[sp.id]).length;
  const rows = unlockRows(s, id);
  const el = ELEMENT_INFO[r.element];

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
      <Panel className="mt-4 overflow-hidden" data-testid="region-card">
        <SceneBg scene={id} className="h-[132px]" ambient={st.unlocked} dim={st.unlocked ? 0 : 0.35}>
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
            <div>
              <div className="mb-1 flex gap-1.5"><ElementChip element={r.element} />{!st.unlocked && <Pill color="#fff" soft="rgba(0,0,0,.4)"><Icon name="Lock" size={11} />Locked</Pill>}</div>
              <h2 className="font-display text-[27px] leading-none drop-shadow">{r.name}</h2>
            </div>
            <div className="flex gap-1">{r.palette.map((c) => <span key={c} className="size-4 rounded-full ring-2 ring-white/80" style={{ background: c }} />)}</div>
          </div>
        </SceneBg>
        <div className="p-4">
          <p className="text-[14px] font-semibold leading-snug text-ink-soft">{r.blurb}</p>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Tile label="Trips" value={reg.expeditions} tone="bg-mint" icon="Footprints" />
            <Tile label="Found" value={`${found}/${species.length}`} tone="bg-lilac" icon="Eye" />
            <Tile label="Cost" value={`${EXPEDITION.energyCost}`} tone="bg-sky" icon="Zap" suffix="energy" />
          </div>

          <div className="mt-3.5 font-round text-[13px] font-bold uppercase tracking-wider text-ink-soft">Creatures here</div>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 cv-noscroll">
            {species.map((sp) => {
              const d = s.discoveries[sp.id];
              return (
                <div key={sp.id} className="flex w-[76px] shrink-0 flex-col items-center rounded-[18px] p-1.5" style={{ background: d ? el.soft : '#efedf5' }}>
                  <div className="relative">
                    <SpeciesArt species={sp} size={58} silhouette={!d} animate={false} />
                    {d?.caught && <span className="absolute -right-1 top-0 grid size-5 place-items-center rounded-full bg-forest-600 text-white ring-2 ring-white"><Icon name="Check" size={11} /></span>}
                    {sp.legendary && <span className="absolute -left-1 top-0 grid size-5 place-items-center rounded-full bg-gold text-[#5a3b00] ring-2 ring-white"><Icon name="Crown" size={11} /></span>}
                  </div>
                  <div className="w-full truncate text-center font-round text-[11px] font-bold text-ink">{d ? sp.name : '???'}</div>
                </div>
              );
            })}
          </div>

          {st.unlocked ? (
            <div className="mt-4">
              <Button variant={here ? 'magic' : 'primary'} size="lg" icon={here ? 'Footprints' : 'Compass'} className="w-full" disabled={!here && !can.ok} onClick={onGo} sound={null} data-testid="go-explore">
                {here ? 'Continue expedition' : 'Start expedition'}
              </Button>
              <div className="mt-2 flex items-center justify-center gap-1.5 text-center text-[12.5px] font-bold" style={{ color: can.ok || here ? '#5b5370' : '#c2453a' }}>
                <Icon name={can.ok || here ? 'Info' : 'BatteryLow'} size={14} />
                {here ? 'Your trip is waiting where you left it.' : can.ok ? `${pet?.nickname ?? 'Your pet'} uses ${EXPEDITION.energyCost} energy and ${EXPEDITION.hungerCost} fullness.` : (!can.ok ? can.why : '')}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-[20px] bg-cream p-3 ring-1 ring-black/5">
              <div className="mb-2 flex items-center gap-2 font-round text-[14px] font-semibold text-ink"><Icon name="LockOpen" size={16} className="text-forest-600" />To unlock: {st.label}</div>
              <div className="space-y-1.5">
                {rows.map((row) => (
                  <div key={row.label} className="flex items-center gap-2 text-[13px] font-bold">
                    <Icon name={row.ok ? 'CircleCheck' : row.icon} size={15} className={row.ok ? 'text-forest-600' : 'text-ink-soft'} />
                    <span className="flex-1 text-ink-soft">{row.label}</span>
                    <span className="h-2 w-20 overflow-hidden rounded-full bg-black/8"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (row.have / row.need) * 100)}%`, background: row.ok ? '#4f8f52' : '#ffc83d' }} /></span>
                    <span className={cx('w-12 text-right', row.ok ? 'text-forest-600' : 'text-ink')}>{Math.min(row.have, row.need)}/{row.need}</span>
                  </div>
                ))}
              </div>
              <Button variant="gold" icon="LockOpen" className="mt-3 w-full" disabled={!st.canUnlock} sound="sparkle" data-testid="unlock-region"
                onClick={() => { if (unlockRegion(id)) sfx('levelup'); }}>
                {st.canUnlock ? `Unlock ${r.name}` : 'Not yet'}
              </Button>
            </div>
          )}
        </div>
      </Panel>
    </motion.div>
  );
}

function Tile({ label, value, tone, icon, suffix }: { label: string; value: string | number; tone: string; icon: string; suffix?: string }) {
  return (
    <div className={cx('rounded-[18px] px-2 py-2', tone)}>
      <div className="flex items-center justify-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-soft"><Icon name={icon} size={11} />{label}</div>
      <div className="font-round text-[17px] font-semibold leading-tight text-ink">{value}{suffix && <span className="ml-0.5 text-[10px] font-bold text-ink-soft">{suffix}</span>}</div>
    </div>
  );
}
