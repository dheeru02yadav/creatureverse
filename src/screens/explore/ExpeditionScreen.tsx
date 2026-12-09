// EXPEDITION (full-bleed): the region scene, your companion walking in, three hidden spots to search,
// wild-creature encounters (befriend with a treat / let it go) and the end-of-trip summary. Resumes after refresh.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame, getState } from '../../game/store';
import type { RegionId, SpotResult, Species } from '../../game/types';
import { REGION_BY_ID, ITEM_BY_ID, REGIONS } from '../../game/data/world';
import { SPECIES_BY_ID, ELEMENT_INFO } from '../../game/data/species';
import { EXPEDITION } from '../../game/constants';
import { activeCreature, regionStatus } from '../../game/selectors';
import { startExpedition, openSpot, befriend, letGo, endExpedition, canExplore, befriendChance, type ExpeditionSummary } from '../../game/actions/explore';
import { R } from '../../routes';
import { Button, IconButton, ElementChip, RarityBadge, Burst, cx, Pill } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { sfx } from '../../ui/sfx';
import { SceneBg } from '../../art/SceneBg';
import { CreatureView, SpeciesArt } from '../../art/CreatureArt';
import { ItemIcon } from '../../art/ItemIcon';
import { SpotArt } from './SpotArt';
import { EggArt } from '../hatchery/EggArt';
import { REGION_ICON, SPOT_NAME } from './meta';

const isRegion = (x?: string): x is RegionId => !!x && REGIONS.some((r) => r.id === x);
type Reveal = { spotId: number; result: SpotResult; isNew?: boolean };
type Outcome = { ok: boolean; speciesId: string };

export default function ExpeditionScreen() {
  const { region: param } = useParams();
  const nav = useNavigate();
  const region: RegionId = isRegion(param) ? param : 'forest';
  const ex = useGame((s) => s.expedition);
  const pet = useGame((s) => activeCreature(s));
  const status = useGame((s) => regionStatus(s, region));
  const [searching, setSearching] = useState<number | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [summary, setSummary] = useState<ExpeditionSummary | null>(null);
  const [petAt, setPetAt] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const R0 = REGION_BY_ID[region];

  const mine = ex && ex.region === region ? ex : null;
  // a creature still waiting for an answer (also after a refresh)
  const pending = mine?.spots.find((sp) => sp.result?.kind === 'creature' && !sp.result.befriended && !sp.result.fled);
  const opened = mine?.spots.filter((sp) => sp.opened).length ?? 0;
  const allDone = !!mine && opened === mine.spots.length && !pending;

  useEffect(() => { if (!isRegion(param)) nav(R.explore, { replace: true }); }, [param, nav]);

  const search = (id: number) => {
    if (searching !== null || reveal || pending || !mine) return;
    const sp = mine.spots.find((x) => x.id === id); if (!sp || sp.opened) return;
    sfx('pop');
    setSearching(id);
    setPetAt({ x: Math.max(14, Math.min(86, sp.x + (sp.x > 50 ? -16 : 16))), y: sp.y - 4 });
    setTimeout(() => {
      const res = openSpot(id);
      setSearching(null);
      if (!res) return;
      sfx(res.result.kind === 'creature' ? 'sparkle' : res.result.kind === 'nothing' ? 'sad' : res.result.kind === 'coins' ? 'coin' : 'happy');
      setReveal({ spotId: id, ...res });
    }, 1000);
  };

  const finish = () => {
    sfx('whoosh');
    const sum = endExpedition();
    if (sum) setSummary(sum);
  };

  // ---------------------------------------------------------------- not on a trip here
  if (!mine && !summary) {
    const elsewhere = ex && ex.region !== region ? REGION_BY_ID[ex.region] : null;
    const can = canExplore(getState(), region);
    return (
      <SceneBg scene={region} className="h-dvh">
        <TopBar title={R0.name} icon={REGION_ICON[region]} onBack={() => nav(R.explore)} />
        <div className="absolute inset-x-0 px-4" style={{ bottom: 'calc(var(--sab) + 104px)' }}>
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="cv-grain rounded-[30px] bg-paper/95 p-5 shadow-2xl backdrop-blur">
            <div className="flex items-center gap-3">
              {pet && <div className="grid size-16 shrink-0 place-items-center rounded-[20px] bg-forest-100"><CreatureView creature={pet} size={62} /></div>}
              <div className="min-w-0">
                <ElementChip element={R0.element} />
                <div className="mt-1 font-display text-2xl leading-none text-ink">{elsewhere ? 'Mid-trip elsewhere' : status.unlocked ? 'Ready to explore?' : 'Region locked'}</div>
              </div>
            </div>
            <p className="mt-2.5 text-[14px] font-semibold text-ink-soft">
              {elsewhere ? `${pet?.nickname ?? 'Your companion'} is still exploring ${elsewhere.name}. Finish that trip first.`
                : status.unlocked ? `${R0.blurb} Search 3 hidden ${SPOT_NAME[region]}s for treasure, eggs and wild creatures.`
                  : `To open this region: ${status.label}.`}
            </p>
            <div className="mt-4 flex gap-2">
              <Button variant="white" icon="Map" onClick={() => nav(R.explore)}>Map</Button>
              {elsewhere
                ? <Button className="flex-1" icon="Footprints" onClick={() => nav(R.expedition(elsewhere.id))}>Go to {elsewhere.name.split(' ').slice(-1)[0]}</Button>
                : status.unlocked && (
                  <Button className="flex-1" icon="Compass" disabled={!can.ok} sound="whoosh" data-testid="start-expedition"
                    onClick={() => { const r = startExpedition(region); if (r.ok) setPetAt({ x: 50, y: 50 }); }}>
                    Start · {EXPEDITION.energyCost}<Icon name="Zap" size={16} />
                  </Button>
                )}
            </div>
            {!can.ok && status.unlocked && !elsewhere && <div className="mt-2 flex items-center justify-center gap-1 text-[12.5px] font-bold text-[#c2453a]"><Icon name="BatteryLow" size={14} />{can.why}</div>}
          </motion.div>
        </div>
      </SceneBg>
    );
  }

  // ---------------------------------------------------------------- summary
  if (summary) return <Summary sum={summary} onMap={() => nav(R.explore)} onAgain={() => { const r = startExpedition(summary.region); if (r.ok) { setSummary(null); setPetAt({ x: 50, y: 50 }); } }} />;

  // ---------------------------------------------------------------- the trip
  return (
    <SceneBg scene={region} className="h-dvh select-none">
      <TopBar title={R0.name} icon={REGION_ICON[region]} onBack={() => nav(R.explore)}
        right={<Pill className="!px-3 !py-1.5 !text-[13px] shadow-soft" color="#2f5d34" soft="rgba(255,255,255,.88)" ><Icon name="Search" size={14} />{opened}/{mine!.spots.length}</Pill>} />

      {/* hint */}
      <AnimatePresence>
        {opened === 0 && searching === null && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="absolute inset-x-0 flex justify-center" style={{ top: 'calc(var(--sat) + 64px)' }}>
            <div className="flex items-center gap-1.5 rounded-full bg-white/85 px-3.5 py-1.5 font-round text-[13px] font-semibold text-ink shadow-soft backdrop-blur">
              <Icon name="Hand" size={15} className="text-forest-600" />Tap a glowing {SPOT_NAME[region]} to search it
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* spots */}
      {mine!.spots.map((sp) => {
        const busy = searching === sp.id;
        return (
          <motion.button key={sp.id} data-spot={sp.id} aria-label={sp.opened ? 'Searched spot' : `Search the ${SPOT_NAME[region]}`}
            disabled={sp.opened} onClick={() => search(sp.id)}
            className="absolute z-10 -translate-x-1/2 -translate-y-[70%]" style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
            initial={{ scale: 0 }} animate={busy ? { scale: 1, rotate: [0, -7, 7, -6, 6, -3, 0] } : { scale: 1, rotate: 0 }}
            transition={busy ? { duration: 0.9 } : { type: 'spring', stiffness: 300, damping: 16, delay: 0.3 + sp.id * 0.12 }}
            whileTap={sp.opened ? undefined : { scale: 0.9 }}>
            {!sp.opened && <span className="cv-twinkle absolute -inset-4 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,246,190,.75) 0%, transparent 65%)', animationDuration: '2.2s' }} />}
            <span className={cx('relative block', !sp.opened && 'cv-bob')} style={{ animationDuration: '3.4s', animationDelay: `${-sp.id}s` }}>
              <SpotArt region={region} opened={sp.opened} size={104} />
            </span>
            {!sp.opened && !busy && <span className="absolute -right-1 -top-3 grid size-8 place-items-center rounded-full bg-white font-display text-lg text-forest-700 shadow-soft ring-2 ring-gold">?</span>}
            {sp.opened && sp.result && <span className="absolute -right-1 -top-2 grid size-9 place-items-center rounded-full bg-white shadow-soft ring-2 ring-white"><ResultBadge r={sp.result} /></span>}
            {busy && <><Burst kind="sparkle" count={8} /><Rustle region={region} /></>}
          </motion.button>
        );
      })}

      {/* companion */}
      {pet && (
        <motion.div className="pointer-events-none absolute z-[5] -translate-x-1/2 -translate-y-full" initial={{ left: '-20%', top: '50%' }}
          animate={{ left: `${petAt.x}%`, top: `${petAt.y}%` }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}>
          <div className="cv-bob" style={{ animationDuration: searching !== null ? '.45s' : '2.6s' }}>
            <CreatureView creature={pet} size={118} mood={searching !== null ? 'curious' : 'happy'} facing={petAt.x > 55 ? -1 : 1} />
          </div>
        </motion.div>
      )}

      {/* bottom action */}
      <div className="absolute inset-x-0 z-20 flex justify-center px-4" style={{ bottom: 'calc(var(--sab) + 100px)' }}>
        <AnimatePresence mode="wait">
          {allDone ? (
            <motion.div key="done" initial={{ y: 30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} className="w-full max-w-sm">
              <Button variant="gold" size="lg" icon="Flag" className="w-full" onClick={finish} sound={null} data-testid="end-expedition">Finish expedition</Button>
            </motion.div>
          ) : (
            <motion.button key="early" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={finish} data-testid="end-early"
              className="rounded-full bg-black/25 px-4 py-1.5 font-round text-[13px] font-semibold text-white backdrop-blur-md">
              Head home early
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* reveal / encounter */}
      <AnimatePresence>
        {pending && pending.result?.kind === 'creature' && !outcome && (
          <Encounter key={`enc-${pending.id}`} speciesId={pending.result.speciesId} isNew={reveal?.spotId === pending.id ? reveal.isNew : false}
            onDone={(o) => { setReveal(null); if (o) setOutcome(o); }} />
        )}
        {reveal && reveal.result.kind !== 'creature' && (
          <Found key={`f-${reveal.spotId}`} r={reveal.result} onClose={() => { sfx('tap'); setReveal(null); }} />
        )}
        {outcome && <Befriended key="out" o={outcome} onClose={() => setOutcome(null)} />}
      </AnimatePresence>
    </SceneBg>
  );
}

function TopBar({ title, icon, onBack, right }: { title: string; icon: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--sat) + 6px)' }}>
      <IconButton icon="ChevronLeft" label="Back to map" variant="white" onClick={onBack} />
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-white/85 px-3 py-2 shadow-soft backdrop-blur">
        <Icon name={icon} size={18} className="shrink-0 text-forest-700" />
        <span className="truncate font-display text-[19px] leading-none text-ink">{title}</span>
      </div>
      {right}
    </div>
  );
}

function Rustle({ region }: { region: RegionId }) {
  const colors: Record<RegionId, string[]> = { forest: ['#7cc06a', '#4f9f52', '#c7e57a'], crystal: ['#c3b0ff', '#9ff0d8', '#ffc4e4'], cloud: ['#ffffff', '#eaf3ff', '#cfe0f7'], volcano: ['#ffb347', '#ff7a3d', '#6a3436'], ocean: ['#ff9fc0', '#7fe0e3', '#ffffff'], moon: ['#a8f0ff', '#ffc3ee', '#d2c6ff'] };
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return <motion.span key={i} className="absolute left-1/2 top-1/2 size-3 rounded-[60%_10%]" style={{ background: colors[region][i % 3] }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(a) * 70, y: Math.sin(a) * 50 - 30, opacity: 0, rotate: 200 }} transition={{ duration: 0.9, delay: (i % 3) * 0.12 }} />;
      })}
    </div>
  );
}

function ResultBadge({ r }: { r: SpotResult }) {
  if (r.kind === 'item') return <ItemIcon id={r.itemId} size={26} />;
  if (r.kind === 'coins') return <Icon name="Coins" size={18} className="text-[#e0a100]" />;
  if (r.kind === 'egg') return <Icon name="Egg" size={18} style={{ color: ELEMENT_INFO[r.element].color }} />;
  if (r.kind === 'creature') return <Icon name={r.befriended ? 'Heart' : 'PawPrint'} size={18} className={r.befriended ? 'text-magic' : 'text-ink-soft'} />;
  return <Icon name="Wind" size={18} className="text-ink-soft" />;
}

function Modal({ children, onClose, tone = 'paper' }: { children: React.ReactNode; onClose?: () => void; tone?: 'paper' | 'magic' }) {
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center px-3" style={{ paddingBottom: 'calc(var(--sab) + 96px)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-forest-900/45 backdrop-blur-[2px]" onClick={onClose} />
      <motion.div role="dialog" aria-modal="true" initial={{ y: 60, scale: 0.92 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        className={cx('cv-grain relative w-full max-w-sm rounded-[32px] p-5 text-center shadow-2xl', tone === 'magic' ? 'bg-[linear-gradient(160deg,#fffdf7,#fbe9ff)]' : 'bg-paper')}>
        {children}
      </motion.div>
    </motion.div>
  );
}

function Found({ r, onClose }: { r: SpotResult; onClose: () => void }) {
  const item = r.kind === 'item' ? ITEM_BY_ID[r.itemId] : undefined;
  const title = r.kind === 'item' ? (item?.kind === 'key' ? 'A precious key!' : 'You found something!') : r.kind === 'coins' ? 'Shiny coins!' : r.kind === 'egg' ? 'A mysterious egg!' : 'Nothing here…';
  return (
    <Modal onClose={onClose}>
      <div className="pointer-events-none absolute inset-x-0 -top-10 mx-auto size-56 rounded-full bg-[radial-gradient(circle,#ffe27a_0%,transparent_68%)] opacity-70" />
      <div className="relative mx-auto -mt-16 mb-1 grid h-32 place-items-center">
        {r.kind === 'item' && <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}><ItemIcon id={r.itemId} size={110} /></motion.div>}
        {r.kind === 'coins' && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }} className="relative grid size-28 place-items-center rounded-full bg-[linear-gradient(135deg,#ffe27a,#ffbf2e)] shadow-[0_6px_0_0_#c48a00]"><Icon name="Coins" size={58} className="text-[#7a5200]" /></motion.div>}
        {r.kind === 'egg' && <motion.div initial={{ scale: 0, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}><EggArt element={r.element} size={96} glow /></motion.div>}
        {r.kind === 'nothing' && <div className="grid size-24 place-items-center rounded-full bg-sky text-[#3a8fe0]"><Icon name="Wind" size={46} /></div>}
        {r.kind !== 'nothing' && <Burst kind={r.kind === 'coins' ? 'coin' : 'sparkle'} count={12} />}
      </div>
      <div className="relative font-display text-[28px] leading-tight text-ink">{title}</div>
      <p className="relative mt-1 text-[15px] font-semibold text-ink-soft" data-testid="found-text">
        {r.kind === 'item' && <>{r.qty > 1 ? `${r.qty}× ` : ''}<b className="text-ink">{item?.name}</b> — {item?.description}</>}
        {r.kind === 'coins' && <><b className="text-ink">+{r.amount} coins</b> tucked under a leaf.</>}
        {r.kind === 'egg' && <>A warm <b style={{ color: ELEMENT_INFO[r.element].color }}>{ELEMENT_INFO[r.element].name}</b> egg. It’s been sent to your Hatchery to keep cosy.</>}
        {r.kind === 'nothing' && r.line}
      </p>
      <Button className="relative mt-4 w-full" variant={r.kind === 'nothing' ? 'white' : 'primary'} onClick={onClose} sound={null} data-testid="found-ok">{r.kind === 'nothing' ? 'Keep looking' : 'Collect'}</Button>
    </Modal>
  );
}

function Encounter({ speciesId, isNew, onDone }: { speciesId: string; isNew?: boolean; onDone: (o: Outcome | null) => void }) {
  const sp: Species = SPECIES_BY_ID[speciesId];
  const inv = useGame((s) => s.inventory);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState<'befriend' | null>(null);
  const foods = useMemo(() => Object.entries(inv).filter(([id, n]) => n > 0 && ITEM_BY_ID[id]?.kind === 'food').map(([id, n]) => ({ id, n })), [inv]);
  const el = ELEMENT_INFO[sp.element];

  const offer = (foodId?: string) => {
    setBusy('befriend'); sfx('pop');
    setTimeout(() => {
      const r = befriend(speciesId, foodId);
      sfx(r.ok ? 'happy' : 'sad');
      onDone({ ok: r.ok, speciesId });
    }, 900);
  };

  return (
    <Modal tone="magic">
      <div className="pointer-events-none absolute inset-x-0 -top-16 mx-auto size-72 rounded-full opacity-80" style={{ background: `radial-gradient(circle, ${el.color}66 0%, transparent 65%)` }} />
      <motion.div className="relative mx-auto -mt-24 grid place-items-center" initial={{ y: 60, scale: 0.3, opacity: 0 }} animate={busy ? { y: [0, -16, 0, -10, 0], scale: 1, opacity: 1 } : { y: 0, scale: 1, opacity: 1 }}
        transition={busy ? { duration: 0.9 } : { type: 'spring', stiffness: 220, damping: 12, delay: 0.1 }}>
        <SpeciesArt species={sp} size={170} mood={busy ? 'curious' : 'excited'} aura={sp.element} />
        {isNew && (
          <motion.div initial={{ scale: 2.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -12, opacity: 1 }} transition={{ delay: 0.45, type: 'spring', stiffness: 400, damping: 14 }}
            className="absolute -left-2 top-4 rounded-xl border-[3px] border-[#e0457a] bg-white/90 px-2.5 py-1 font-display text-[19px] leading-none text-[#e0457a] shadow-lg" data-testid="new-species">
            NEW SPECIES!
          </motion.div>
        )}
      </motion.div>
      <div className="relative mt-1 flex justify-center gap-1.5"><ElementChip element={sp.element} /><RarityBadge rarity={sp.rarity} /></div>
      <div className="relative mt-1 font-display text-[30px] leading-tight text-ink">A wild {sp.name}!</div>
      <p className="relative text-[14px] font-semibold text-ink-soft">{sp.personality}. {sp.description.split('.')[0]}.</p>

      {!picking ? (
        <div className="relative mt-4 flex gap-2">
          <Button variant="white" className="flex-1" icon="Hand" onClick={() => { letGo(speciesId); sfx('tap'); onDone(null); }} sound={null} data-testid="let-go">Let it go</Button>
          <Button variant="magic" className="flex-[1.4]" icon="HeartHandshake" onClick={() => setPicking(true)} data-testid="befriend">Befriend</Button>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-3 text-left">
          <div className="mb-2 flex items-center justify-between font-round text-[13px] font-bold text-ink-soft"><span>Offer a treat?</span><span className="flex items-center gap-1 text-magic"><Icon name="Heart" size={13} />Loves {ITEM_BY_ID[sp.favoriteFood]?.name}</span></div>
          <div className="grid max-h-[210px] grid-cols-2 gap-2 overflow-y-auto pb-1 cv-noscroll">
            <FoodBtn label="No treat" sub={`${Math.round(befriendChance(getState(), speciesId) * 100)}% chance`} onClick={() => offer()} disabled={!!busy} testid="food-none" />
            {foods.map((f) => (
              <FoodBtn key={f.id} id={f.id} fav={f.id === sp.favoriteFood} label={ITEM_BY_ID[f.id].name} sub={`${Math.round(befriendChance(getState(), speciesId, f.id) * 100)}% · ×${f.n}`} onClick={() => offer(f.id)} disabled={!!busy} testid={`food-${f.id}`} />
            ))}
          </div>
          {busy && <div className="mt-2 text-center font-round text-sm font-semibold text-ink-soft">{sp.name} sniffs your hand…</div>}
        </motion.div>
      )}
    </Modal>
  );
}

function FoodBtn({ id, label, sub, fav, onClick, disabled, testid }: { id?: string; label: string; sub: string; fav?: boolean; onClick: () => void; disabled?: boolean; testid: string }) {
  return (
    <motion.button whileTap={{ scale: 0.95 }} disabled={disabled} onClick={onClick} data-testid={testid}
      className={cx('relative flex items-center gap-2 rounded-[18px] p-2 text-left ring-2 disabled:opacity-50', fav ? 'bg-rose ring-magic' : 'bg-white ring-black/5')}>
      {id ? <ItemIcon id={id} size={38} /> : <span className="grid size-[38px] place-items-center rounded-full bg-forest-100 text-forest-700"><Icon name="Hand" size={20} /></span>}
      <span className="min-w-0"><span className="block truncate font-round text-[13px] font-semibold text-ink">{label}</span><span className="block text-[11.5px] font-bold text-ink-soft">{sub}</span></span>
      {fav && <span className="absolute -right-1 -top-2 rounded-full bg-magic px-1.5 font-round text-[10px] font-bold text-white">Fav!</span>}
    </motion.button>
  );
}

function Befriended({ o, onClose }: { o: Outcome; onClose: () => void }) {
  const sp = SPECIES_BY_ID[o.speciesId];
  return (
    <Modal onClose={onClose} tone={o.ok ? 'magic' : 'paper'}>
      <motion.div className="relative mx-auto -mt-20 grid place-items-center" initial={o.ok ? { scale: 0.5 } : { x: 0 }} animate={o.ok ? { scale: 1 } : { x: [0, -10, 260], opacity: [1, 1, 0] }} transition={o.ok ? { type: 'spring', stiffness: 260, damping: 12 } : { duration: 1.2, delay: 0.3 }}>
        <SpeciesArt species={sp} size={150} mood={o.ok ? 'affectionate' : 'sad'} />
        {o.ok && <Burst kind="heart" count={14} />}
      </motion.div>
      <div className="relative font-display text-[28px] leading-tight text-ink" data-testid="befriend-result">{o.ok ? `${sp.name} joined you!` : `${sp.name} ran off…`}</div>
      <p className="relative mt-1 text-[14px] font-semibold text-ink-soft">{o.ok ? 'Your new friend is waiting in your sanctuary. Say hi on the Creatures tab!' : 'It got shy and scampered away. It’s logged in your Collection — maybe next time!'}</p>
      <Button className="relative mt-4 w-full" variant={o.ok ? 'magic' : 'white'} onClick={onClose} data-testid="outcome-ok">{o.ok ? 'Yay!' : 'Keep exploring'}</Button>
    </Modal>
  );
}

function Summary({ sum, onMap, onAgain }: { sum: ExpeditionSummary; onMap: () => void; onAgain: () => void }) {
  const pet = useGame((s) => activeCreature(s));
  const can = useGame((s) => canExplore(s, sum.region));
  const R0 = REGION_BY_ID[sum.region];
  const line = (r: SpotResult) => {
    if (r.kind === 'item') return { icon: <ItemIcon id={r.itemId} size={34} />, text: `${r.qty > 1 ? `${r.qty}× ` : ''}${ITEM_BY_ID[r.itemId]?.name}` };
    if (r.kind === 'coins') return { icon: <span className="grid size-[34px] place-items-center rounded-full bg-butter"><Icon name="Coins" size={18} className="text-[#e0a100]" /></span>, text: `${r.amount} coins` };
    if (r.kind === 'egg') return { icon: <EggArt element={r.element} size={26} />, text: `${ELEMENT_INFO[r.element].name} egg → Hatchery` };
    if (r.kind === 'creature') return { icon: <SpeciesArt species={SPECIES_BY_ID[r.speciesId]} size={34} animate={false} />, text: `${SPECIES_BY_ID[r.speciesId]?.name} ${r.befriended ? 'befriended!' : 'spotted'}` };
    return { icon: <span className="grid size-[34px] place-items-center rounded-full bg-sky"><Icon name="Wind" size={16} className="text-[#3a8fe0]" /></span>, text: 'A quiet spot' };
  };
  return (
    <SceneBg scene={sum.region} className="h-dvh" dim={0.15}>
      <div className="absolute inset-x-0 px-4" style={{ top: 'calc(var(--sat) + 70px)' }}>
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="cv-grain relative rounded-[32px] bg-paper/95 p-5 pt-16 shadow-2xl" data-testid="summary">
          <div className="absolute inset-x-0 -top-14 flex justify-center">{pet && <div className="cv-bob"><CreatureView creature={pet} size={120} mood="proud" /></div>}</div>
          <div className="text-center">
            <div className="font-round text-sm font-semibold text-forest-600">{R0.name}</div>
            <div className="font-display text-[30px] leading-tight text-ink">Expedition complete!</div>
          </div>
          <div className="mt-3 space-y-2">
            {sum.results.length ? sum.results.map((r, i) => {
              const L = line(r);
              return (
                <motion.div key={i} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.12 }} className="flex items-center gap-3 rounded-[18px] bg-white px-3 py-2 shadow-sm ring-1 ring-black/5">
                  <span className="grid size-9 place-items-center">{L.icon}</span><span className="font-round text-[15px] font-semibold text-ink">{L.text}</span>
                </motion.div>
              );
            }) : <div className="rounded-[18px] bg-white p-3 text-center text-sm font-semibold text-ink-soft">You headed home before searching. A nice walk anyway!</div>}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-[18px] bg-butter px-3 py-2 text-center"><div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">{sum.petName}</div><div className="font-round text-lg font-semibold text-ink">+{sum.xp} XP</div></div>
            <div className="rounded-[18px] bg-mint px-3 py-2 text-center"><div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Trips here</div><div className="font-round text-lg font-semibold text-ink">{getState().regions[sum.region].expeditions}</div></div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button variant="white" icon="Map" className="flex-1" onClick={onMap} data-testid="summary-map">Map</Button>
            <Button icon="RotateCcw" className="flex-1" disabled={!can.ok} onClick={onAgain} sound="whoosh">Again</Button>
          </div>
          {!can.ok && <div className="mt-2 text-center text-[12.5px] font-bold text-ink-soft">{can.why}</div>}
        </motion.div>
      </div>
    </SceneBg>
  );
}
