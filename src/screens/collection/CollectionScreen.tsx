// COLLECTION / ENCYCLOPEDIA — all 33 species: discovered in full art, undiscovered as silhouettes. Progress rings,
// search, filters, sorting, a species detail sheet (evolution line, discovery info, personal notes) and an Originals shelf.
import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/store';
import { speciesOf } from '../../game/selectors';
import { setDexNote } from '../../game/actions/progression';
import { SPECIES, SPECIES_BY_ID, ELEMENT_INFO, ELEMENTS, RARITY_INFO } from '../../game/data/species';
import { REGION_BY_ID, REGIONS, ITEM_BY_ID } from '../../game/data/world';
import type { Element, Rarity, RegionId, Species, Discovery, Creature } from '../../game/types';
import { SpeciesArt, CreatureView } from '../../art/CreatureArt';
import { ItemIcon } from '../../art/ItemIcon';
import { R } from '../../routes';
import { Icon } from '../../ui/Icon';
import { Button, ScreenHeader, Sheet, ElementChip, RarityBadge, Burst, cx } from '../../ui/kit';
import { sfx } from '../../ui/sfx';
import { ELEMENT_BG, ELEMENT_DEEP, Sparkles, ProgressRing, ElementFilter, PillSelect, fmtDate, originInfo, ACTIVITY_LABEL } from '../creatures/parts';

type Status = 'all' | 'discovered' | 'caught' | 'undiscovered';
type SortKey = 'dex' | 'name' | 'rarity' | 'date';
const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const DEX = Object.fromEntries(SPECIES.map((s, i) => [s.id, i + 1])) as Record<string, number>;
const num = (id: string) => `#${String(DEX[id]).padStart(3, '0')}`;
const DARK_BG = 'radial-gradient(120% 95% at 50% 15%, #5a527f 0%, #3b3561 55%, #2a2548 100%)';

export default function CollectionScreen() {
  const discoveries = useGame((s) => s.discoveries);
  const creatures = useGame((s) => s.creatures);
  const [q, setQ] = useState('');
  const [el, setEl] = useState<Element | 'all'>('all');
  const [status, setStatus] = useState<Status>('all');
  const [rar, setRar] = useState<Rarity | 'all'>('all');
  const [region, setRegion] = useState<RegionId | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('dex');
  const [open, setOpen] = useState<string | null>(null);

  const seen = SPECIES.filter((s) => discoveries[s.id]).length;
  const caught = SPECIES.filter((s) => discoveries[s.id]?.caught).length;
  const originals = creatures.filter((c) => c.custom);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase().replace(/^#0*/, '');
    const out = SPECIES.filter((s) => {
      const d = discoveries[s.id];
      if (el !== 'all' && s.element !== el) return false;
      if (rar !== 'all' && s.rarity !== rar) return false;
      if (region !== 'all' && s.habitat !== region) return false;
      if (status === 'discovered' && !d) return false;
      if (status === 'caught' && !d?.caught) return false;
      if (status === 'undiscovered' && d) return false;
      if (term) {
        const byNum = /^\d+$/.test(term) && String(DEX[s.id]).startsWith(term);
        const byName = !!d && (s.name.toLowerCase().includes(term) || s.abilities.some((a) => a.toLowerCase().includes(term)));
        if (!byNum && !byName) return false;
      }
      return true;
    });
    const disc = (s: Species) => discoveries[s.id];
    out.sort((a, b) => {
      if (sort === 'name') { const da = !!disc(a), db = !!disc(b); if (da !== db) return da ? -1 : 1; return da ? a.name.localeCompare(b.name) : DEX[a.id] - DEX[b.id]; }
      if (sort === 'rarity') return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || DEX[a.id] - DEX[b.id];
      if (sort === 'date') { const ta = disc(a)?.at ?? 0, tb = disc(b)?.at ?? 0; if (!ta !== !tb) return ta ? -1 : 1; return tb - ta || DEX[a.id] - DEX[b.id]; }
      return DEX[a.id] - DEX[b.id];
    });
    return out;
  }, [discoveries, q, el, rar, region, status, sort]);

  const filtered = q || el !== 'all' || status !== 'all' || rar !== 'all' || region !== 'all';
  const reset = () => { setQ(''); setEl('all'); setStatus('all'); setRar('all'); setRegion('all'); sfx('tap'); };

  return (
    <div>
      <ScreenHeader eyebrow="Creature encyclopedia" title="Collection" />
      <ProgressHero seen={seen} caught={caught} discoveries={discoveries} />

      <Originals list={originals} />

      <div className="mb-3 mt-6 flex items-end justify-between">
        <h2 className="font-display text-[22px] leading-none text-ink">Species</h2>
        <span className="font-round text-sm font-semibold text-ink-soft" data-testid="dex-count">{list.length} shown</span>
      </div>

      <label className="mb-3 flex h-12 items-center gap-2 rounded-[18px] bg-white px-3.5 shadow-soft ring-1 ring-black/5 focus-within:ring-2 focus-within:ring-forest-300">
        <Icon name="Search" size={19} className="text-forest-600" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ability or #number" aria-label="Search species"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-ink outline-none placeholder:text-ink-soft/60" />
        {q && <button aria-label="Clear search" onClick={() => { setQ(''); sfx('tap'); }} className="grid size-7 place-items-center rounded-full bg-forest-100 text-forest-700"><Icon name="X" size={15} /></button>}
      </label>

      <div className="mb-3 grid grid-cols-4 gap-1 rounded-[18px] bg-forest-100/80 p-1" role="tablist" aria-label="Discovery status">
        {([['all', 'All'], ['discovered', 'Seen'], ['caught', 'Caught'], ['undiscovered', 'Unknown']] as [Status, string][]).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={status === k} onClick={() => { setStatus(k); sfx('tap'); }}
            className={cx('relative h-9 rounded-[14px] font-round text-[13px] font-semibold transition-colors', status === k ? 'text-white' : 'text-forest-800')}>
            {status === k && <motion.span layoutId="dex-status" className="absolute inset-0 rounded-[14px] bg-forest-700" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <ElementFilter value={el} onChange={setEl} />

      <div className="mt-3 grid grid-cols-2 gap-2">
        <PillSelect label="Rarity" icon="Star" value={rar} onChange={setRar} options={[{ v: 'all', label: 'All' }, ...RARITY_ORDER.map((r) => ({ v: r, label: RARITY_INFO[r].name }))]} />
        <PillSelect label="Region" icon="Map" value={region} onChange={setRegion} options={[{ v: 'all', label: 'All' }, ...REGIONS.map((r) => ({ v: r.id, label: r.name.replace(/^(Whispering|Volcanic|Moonlight) /, '') }))]} />
      </div>
      <div className="mt-2 flex gap-2">
        <PillSelect label="Sort" icon="ArrowDownUp" value={sort} onChange={setSort} options={[{ v: 'dex', label: 'Dex number' }, { v: 'name', label: 'Name' }, { v: 'rarity', label: 'Rarity' }, { v: 'date', label: 'Discovery date' }]} />
        {filtered && <button onClick={reset} className="flex h-10 shrink-0 items-center gap-1 rounded-2xl bg-forest-100 px-3 font-round text-[13px] font-semibold text-forest-800"><Icon name="RotateCcw" size={14} />Reset</button>}
      </div>

      <motion.div layout className="mt-4 grid grid-cols-3 gap-2.5">
        {list.map((s, i) => <DexCard key={s.id} s={s} d={discoveries[s.id]} i={i} onOpen={() => { sfx('pop'); setOpen(s.id); }} />)}
      </motion.div>
      {list.length === 0 && (
        <div className="mt-2 grid place-items-center gap-2 rounded-[28px] border-2 border-dashed border-forest-300/70 bg-white/55 px-6 py-8 text-center">
          <Icon name="SearchX" size={28} className="text-forest-600" />
          <div className="font-display text-xl text-ink">Nothing here yet</div>
          <p className="text-sm font-semibold text-ink-soft">{status === 'caught' || status === 'discovered' ? 'Go exploring to discover and befriend more creatures.' : 'Try a different search or filter.'}</p>
          <div className="flex gap-2"><Button size="sm" variant="soft" icon="RotateCcw" onClick={reset}>Reset filters</Button><ExploreBtn /></div>
        </div>
      )}

      <SpeciesSheet id={open} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  );
}

function ExploreBtn() { const nav = useNavigate(); return <Button size="sm" icon="Compass" onClick={() => nav(R.explore)}>Explore</Button>; }

function ProgressHero({ seen, caught, discoveries }: { seen: number; caught: number; discoveries: Record<string, Discovery> }) {
  const total = SPECIES.length;
  const pct = Math.round((seen / total) * 100);
  const done = seen === total;
  const [burst, setBurst] = useState(0);
  useEffect(() => { if (done) setBurst(1); }, [done]);
  return (
    <div className="cv-grain relative overflow-hidden rounded-[30px] bg-forest-800 p-4 text-white shadow-[0_18px_40px_-18px_rgba(29,58,34,.8)]">
      <div className="absolute -right-12 -top-14 size-52 rounded-full bg-[#ffe27a] opacity-25 blur-2xl" />
      <div className="absolute -bottom-16 -left-10 size-48 rounded-full bg-[#9b6bff] opacity-30 blur-2xl" />
      <Sparkles count={10} seed={7} color="#fff6c9" />
      <div className="relative flex items-center gap-4">
        <button onClick={() => { sfx('sparkle'); setBurst((b) => b + 1); }} aria-label={`${pct}% discovered`} className="relative">
          <ProgressRing value={seen / total} size={112} stroke={12} gradient={['#ffe27a', '#ff8fd0']}>
            <div className="font-display text-[30px] leading-none">{pct}%</div>
            <div className="font-round text-[11px] font-semibold text-white/70">{done ? 'Complete!' : 'discovered'}</div>
          </ProgressRing>
          {burst > 0 && <Burst key={burst} kind="star" count={14} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[22px] leading-tight">{done ? 'Master Keeper!' : seen === 0 ? 'Your journey begins' : 'Keep exploring!'}</div>
          <div className="mt-2 grid gap-1.5">
            <div className="flex items-center gap-2 rounded-2xl bg-white/12 px-2.5 py-1.5 font-round text-[14px] font-semibold"><Icon name="Eye" size={16} className="text-[#9fe3ff]" />Seen<span className="ml-auto">{seen}/{total}</span></div>
            <div className="flex items-center gap-2 rounded-2xl bg-white/12 px-2.5 py-1.5 font-round text-[14px] font-semibold"><Icon name="PawPrint" size={16} className="text-[#ffe27a]" />Caught<span className="ml-auto">{caught}/{total}</span></div>
          </div>
        </div>
      </div>
      <div className="relative mt-4 grid grid-cols-6 gap-1">
        {ELEMENTS.map((e) => {
          const all = SPECIES.filter((s) => s.element === e);
          const n = all.filter((s) => discoveries[s.id]).length;
          const info = ELEMENT_INFO[e];
          return (
            <div key={e} className="flex flex-col items-center gap-1">
              <ProgressRing value={n / all.length} size={46} stroke={5} color={info.color} track="rgba(255,255,255,.14)">
                <Icon name={info.icon} size={17} style={{ color: n === all.length ? '#ffe27a' : '#fff' }} />
              </ProgressRing>
              <span className="font-round text-[11px] font-semibold text-white/80">{n}/{all.length}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Originals({ list }: { list: Creature[] }) {
  const nav = useNavigate();
  const all = useGame((s) => s);
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="font-display text-[22px] leading-none text-ink">Originals</h2>
        <span className="font-round text-sm font-semibold text-ink-soft">{list.length ? `${list.length} one-of-a-kind` : 'Created & fused'}</span>
      </div>
      {list.length === 0 ? (
        <div className="relative overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#fff0fb,#efe6ff)] p-4 ring-1 ring-[#ecd3fb]">
          <Sparkles count={6} seed={11} color="#c9a7ff" />
          <div className="relative flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-[#9a4fe0] shadow-sm"><Icon name="WandSparkles" size={26} /></span>
            <p className="text-[14px] font-bold leading-snug text-ink-soft">Creatures you dream up in the Creator or fuse in the lab get their own shelf here.</p>
          </div>
          <div className="relative mt-3 grid grid-cols-2 gap-2">
            <Button size="sm" variant="magic" icon="WandSparkles" onClick={() => nav(R.creator)}>Create</Button>
            <Button size="sm" variant="white" icon="Combine" onClick={() => nav(R.fusion)}>Fuse</Button>
          </div>
        </div>
      ) : (
        <div className="cv-noscroll -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {list.map((c) => {
            const sp = speciesOf(c);
            const o = originInfo(c, all);
            return (
              <motion.button key={c.uid} whileTap={{ scale: 0.95 }} onClick={() => { sfx('pop'); nav(R.creature(c.uid)); }}
                className="w-[150px] shrink-0 overflow-hidden rounded-[24px] bg-paper text-left shadow-soft ring-1 ring-black/5">
                <div className="relative grid h-[120px] place-items-center" style={{ background: ELEMENT_BG[sp.element] }}>
                  <Sparkles count={4} seed={c.uid.length} />
                  <CreatureView creature={c} size={104} />
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#ff6fb5,#9b6bff)] px-2 py-0.5 font-round text-[10px] font-bold text-white"><Icon name={o.icon} size={10} />{c.custom?.origin === 'fusion' ? 'Fusion' : 'Created'}</span>
                </div>
                <div className="p-2.5">
                  <div className="truncate font-display text-[17px] leading-tight text-ink">{c.nickname}</div>
                  <div className="truncate font-round text-[11px] font-semibold text-ink-soft">{o.detail ?? sp.name}</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DexCard({ s, d, i, onOpen }: { s: Species; d?: Discovery; i: number; onOpen: () => void }) {
  const known = !!d;
  const info = ELEMENT_INFO[s.element];
  return (
    <motion.button layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.025 }}
      whileTap={{ scale: 0.95 }} onClick={onOpen} aria-label={known ? `${s.name}, ${num(s.id)}` : `Unknown species ${num(s.id)}`} data-dex={s.id} data-known={known ? '1' : '0'}
      className={cx('relative overflow-hidden rounded-[22px] text-left shadow-soft ring-1', known ? 'bg-paper ring-black/5' : 'bg-[#2f2a50] ring-white/5')}>
      <div className="relative grid h-[96px] place-items-center" style={{ background: known ? ELEMENT_BG[s.element] : DARK_BG }}>
        {!known && <Sparkles count={4} seed={DEX[s.id]} color="rgba(255,255,255,.35)" />}
        {s.legendary && known && <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,226,122,.55),transparent_60%)]" />}
        <SpeciesArt species={s} size={84} silhouette={!known} aura={known ? s.element : false} />
        <span className={cx('absolute left-1.5 top-1.5 rounded-full px-1.5 py-px font-round text-[10px] font-bold', known ? 'bg-white/85 text-ink-soft' : 'bg-white/10 text-white/60')}>{num(s.id)}</span>
        {d?.caught && <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-forest-700 text-white shadow-sm" title="Caught"><Icon name="PawPrint" size={13} /></span>}
        {d && !d.caught && <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-[#2f7fd9] shadow-sm" title="Seen"><Icon name="Eye" size={13} /></span>}
      </div>
      <div className="px-2 pb-2 pt-1.5">
        <div className={cx('truncate font-display text-[15px] leading-tight', known ? 'text-ink' : 'text-white/70')}>{known ? s.name : '???'}</div>
        <div className="mt-0.5 flex items-center gap-1">
          {known ? <>
            <Icon name={info.icon} size={11} style={{ color: info.color }} />
            <span className="truncate font-round text-[10.5px] font-semibold" style={{ color: RARITY_INFO[s.rarity].color }}>{RARITY_INFO[s.rarity].name}</span>
          </> : <span className="font-round text-[10.5px] font-semibold text-white/45">Undiscovered</span>}
        </div>
      </div>
    </motion.button>
  );
}

function SpeciesSheet({ id, onClose, onOpen }: { id: string | null; onClose: () => void; onOpen: (id: string) => void }) {
  const nav = useNavigate();
  const discoveries = useGame((s) => s.discoveries);
  const owned = useGame((s) => s.creatures);
  const s = id ? SPECIES_BY_ID[id] : null;
  const d = id ? discoveries[id] : undefined;
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(true);
  useEffect(() => { setNote(d?.note ?? ''); setSaved(true); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const line = useMemo(() => {
    if (!s?.line) return [];
    return SPECIES.filter((x) => x.line === s.line).sort((a, b) => (a.stage ?? 1) - (b.stage ?? 1));
  }, [s]);

  if (!s) return <Sheet open={false} onClose={onClose}><div /></Sheet>;
  const known = !!d;
  const region = REGION_BY_ID[s.habitat];
  const food = ITEM_BY_ID[s.favoriteFood];
  const yours = owned.filter((c) => !c.custom && c.speciesId === s.id);
  const save = () => { setDexNote(s.id, note); setSaved(true); sfx('pop'); };

  return (
    <Sheet open={!!id} onClose={onClose} title={known ? s.name : 'Unknown species'}>
      <div className="relative -mx-1 mb-3 grid h-[200px] place-items-center overflow-hidden rounded-[26px]" style={{ background: known ? ELEMENT_BG[s.element] : DARK_BG }}>
        <Sparkles count={8} seed={DEX[s.id] + 3} color={known ? '#fff' : 'rgba(255,255,255,.4)'} />
        <div className="absolute inset-x-12 bottom-5 h-6 rounded-[50%] opacity-25 blur-[3px]" style={{ background: known ? ELEMENT_DEEP[s.element] : '#000' }} />
        <div className={known ? 'cv-bob' : ''}><SpeciesArt species={s} size={170} silhouette={!known} animate={known} aura={known ? s.element : false} /></div>
        <span className={cx('absolute left-3 top-3 rounded-full px-2 py-0.5 font-round text-[12px] font-bold', known ? 'bg-white/85 text-ink-soft' : 'bg-white/10 text-white/70')}>{num(s.id)}</span>
        {d?.caught && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-forest-700 px-2 py-0.5 font-round text-[12px] font-bold text-white"><Icon name="PawPrint" size={12} />Caught</span>}
        {d && !d.caught && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 font-round text-[12px] font-bold text-[#2f7fd9]"><Icon name="Eye" size={12} />Seen</span>}
      </div>

      {!known ? (
        <div className="text-center">
          <p className="font-semibold text-ink-soft">Nobody knows much about this creature yet.</p>
          <div className="mx-auto mt-3 inline-flex items-center gap-2 rounded-2xl bg-mint px-3 py-2 font-round text-[14px] font-semibold text-forest-800"><Icon name="MapPin" size={16} />Rumoured to live in {region?.name}</div>
          <Button className="mt-4 w-full" icon="Compass" onClick={() => nav(R.explore)}>Go exploring</Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            <ElementChip element={s.element} /><RarityBadge rarity={s.rarity} />
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 font-round text-xs font-semibold text-forest-800"><Icon name="MapPin" size={12} />{region?.name}</span>
            {s.stage && <span className="inline-flex items-center gap-1 rounded-full bg-sky px-2.5 py-0.5 font-round text-xs font-semibold text-[#2b6cb0]"><Icon name="Layers" size={12} />Stage {s.stage}</span>}
          </div>
          <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-soft">{s.description}</p>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-[16px] bg-peach px-2 py-2 text-center"><div className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">Nature</div><div className="font-round text-[13px] font-semibold leading-tight text-ink">{s.personality}</div></div>
            <div className="rounded-[16px] bg-butter px-2 py-2 text-center"><div className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">Loves</div><div className="flex items-center justify-center gap-1 font-round text-[13px] font-semibold leading-tight text-ink">{food && <ItemIcon id={food.id} size={18} />}{food?.name ?? s.favoriteFood}</div></div>
            <div className="rounded-[16px] bg-rose px-2 py-2 text-center"><div className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">Hobby</div><div className="font-round text-[13px] font-semibold leading-tight text-ink">{ACTIVITY_LABEL[s.favoriteActivity] ?? s.favoriteActivity}</div></div>
          </div>

          <div className="mt-4 font-round text-[13px] font-bold uppercase tracking-wider text-ink">Abilities</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {s.abilities.map((a) => <span key={a} className="rounded-xl px-2.5 py-1 font-round text-[13px] font-semibold" style={{ background: ELEMENT_INFO[s.element].soft, color: ELEMENT_DEEP[s.element] }}>{a}</span>)}
          </div>

          {line.length > 0 && (
            <>
              <div className="mt-4 font-round text-[13px] font-bold uppercase tracking-wider text-ink">Evolution line</div>
              <div className="mt-2 flex items-center justify-between gap-1 rounded-[22px] bg-white p-2 ring-1 ring-black/5">
                {line.map((x, i) => {
                  const k = !!discoveries[x.id];
                  return (
                    <div key={x.id} className="flex flex-1 items-center gap-1">
                      {i > 0 && <Icon name="ChevronRight" size={16} className="shrink-0 text-ink-soft/60" />}
                      <button disabled={!k || x.id === s.id} onClick={() => { sfx('tap'); onOpen(x.id); }}
                        className={cx('flex min-w-0 flex-1 flex-col items-center rounded-2xl p-1', x.id === s.id && 'bg-forest-100 ring-2 ring-forest-300')}>
                        <span className="grid size-16 place-items-center overflow-hidden rounded-2xl" style={{ background: k ? ELEMENT_BG[x.element] : DARK_BG }}><SpeciesArt species={x} size={58} silhouette={!k} aura={false} /></span>
                        <span className="mt-0.5 w-full truncate text-center font-round text-[11px] font-semibold text-ink">{k ? x.name : '???'}</span>
                        <span className="text-[10px] font-bold text-ink-soft">Stage {x.stage}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-[18px] bg-sky/70 p-2.5"><div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-ink-soft"><Icon name="CalendarDays" size={11} />Discovered</div><div className="font-round text-[14px] font-semibold text-ink">{fmtDate(d.at)}</div>{d.region && <div className="text-[11px] font-bold text-ink-soft">in {REGION_BY_ID[d.region]?.name}</div>}</div>
            <div className="rounded-[18px] bg-lilac/80 p-2.5"><div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-ink-soft"><Icon name="Eye" size={11} />Times seen</div><div className="font-round text-[14px] font-semibold text-ink">{d.seen}</div><div className="text-[11px] font-bold text-ink-soft">{d.caught ? 'Befriended' : 'Not caught yet'}</div></div>
          </div>

          {yours.length > 0 && (
            <div className="mt-3">
              <div className="mb-1.5 font-round text-[13px] font-bold uppercase tracking-wider text-ink">Yours</div>
              <div className="flex flex-wrap gap-2">
                {yours.map((c) => (
                  <button key={c.uid} onClick={() => { sfx('tap'); nav(R.creature(c.uid)); }} className="flex items-center gap-2 rounded-2xl bg-white py-1 pl-1 pr-3 ring-1 ring-black/5">
                    <span className="grid size-9 place-items-center overflow-hidden rounded-xl" style={{ background: ELEMENT_BG[s.element] }}><CreatureView creature={c} size={36} aura={false} /></span>
                    <span className="font-round text-[13px] font-semibold text-ink">{c.nickname} · Lv {c.level}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between font-round text-[13px] font-bold uppercase tracking-wider text-ink">
            <span>My field notes</span>{!saved && <span className="normal-case tracking-normal text-[#c47a00]">Unsaved</span>}
          </div>
          <textarea value={note} maxLength={400} rows={3} onChange={(e) => { setNote(e.target.value); setSaved(false); }} onBlur={() => { if (!saved) save(); }} aria-label="Field notes"
            placeholder={`Where did you spot ${s.name}? What did it do?`}
            className="mt-1.5 w-full resize-none rounded-2xl bg-white p-3 text-[15px] font-semibold text-ink outline-none ring-1 ring-black/10 placeholder:text-ink-soft/60 focus:ring-2 focus:ring-forest-300" />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11px] font-bold text-ink-soft">{note.length}/400 · saved in this browser</span>
            <Button size="sm" variant={saved ? 'soft' : 'primary'} icon="Save" disabled={saved} onClick={save}>Save note</Button>
          </div>
        </>
      )}
    </Sheet>
  );
}
