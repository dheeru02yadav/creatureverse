// MY CREATURES — the player's sanctuary: companion hero, element filter circles, sort/rarity, gorgeous creature cards.
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useGame, toast } from '../../game/store';
import { speciesOf } from '../../game/selectors';
import { moodFromStats } from '../../game/kernel';
import { setActive } from '../../game/actions/progression';
import { RARITY_INFO, ELEMENT_INFO } from '../../game/data/species';
import type { Creature, Element, Rarity } from '../../game/types';
import { CreatureView } from '../../art/CreatureArt';
import { R } from '../../routes';
import { Icon } from '../../ui/Icon';
import { Button, ScreenHeader, RarityBadge } from '../../ui/kit';
import { sfx } from '../../ui/sfx';
import { ELEMENT_BG, ELEMENT_DEEP, MOOD_INFO, Sparkles, MiniStat, ElementFilter, PillSelect } from './parts';

type SortKey = 'level' | 'name' | 'rarity' | 'newest' | 'bond';
const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export default function CreaturesScreen() {
  const creatures = useGame((s) => s.creatures);
  const activeUid = useGame((s) => s.activeUid);
  const nav = useNavigate();
  const [el, setEl] = useState<Element | 'all'>('all');
  const [rar, setRar] = useState<Rarity | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('level');

  const counts = useMemo(() => {
    const c: Partial<Record<Element | 'all', number>> = { all: creatures.length };
    for (const x of creatures) { const e = speciesOf(x).element; c[e] = (c[e] ?? 0) + 1; }
    return c;
  }, [creatures]);

  const list = useMemo(() => {
    const out = creatures.filter((c) => {
      const sp = speciesOf(c);
      return (el === 'all' || sp.element === el) && (rar === 'all' || sp.rarity === rar);
    });
    const r = (c: Creature) => RARITY_ORDER.indexOf(speciesOf(c).rarity);
    out.sort((a, b) =>
      sort === 'level' ? b.level - a.level || b.xp - a.xp
        : sort === 'name' ? a.nickname.localeCompare(b.nickname)
          : sort === 'rarity' ? r(b) - r(a) || b.level - a.level
            : sort === 'bond' ? b.stats.friendship - a.stats.friendship
              : b.adoptedAt - a.adoptedAt);
    return out;
  }, [creatures, el, rar, sort]);

  const active = creatures.find((c) => c.uid === activeUid) ?? creatures[0];

  return (
    <div>
      <ScreenHeader eyebrow="Your sanctuary" title="My Creatures"
        right={<button onClick={() => { sfx('tap'); nav(R.collection); }} className="flex h-11 items-center gap-1.5 rounded-2xl bg-white px-3 font-round text-sm font-semibold text-forest-800 shadow-soft ring-1 ring-black/5"><Icon name="BookOpen" size={18} />Dex</button>} />

      {active && <CompanionHero c={active} total={creatures.length} />}

      <div className="mt-6 mb-3 flex items-end justify-between">
        <h2 className="font-display text-[22px] leading-none text-ink">Friends</h2>
        <span className="font-round text-sm font-semibold text-ink-soft">{list.length} of {creatures.length}</span>
      </div>
      <ElementFilter value={el} onChange={setEl} counts={counts} />
      <div className="mt-3 flex gap-2">
        <PillSelect label="Sort" icon="ArrowDownUp" value={sort} onChange={setSort}
          options={[{ v: 'level', label: 'Level' }, { v: 'rarity', label: 'Rarity' }, { v: 'bond', label: 'Bond' }, { v: 'name', label: 'Name' }, { v: 'newest', label: 'Newest' }]} />
        <PillSelect label="Rarity" icon="Star" value={rar} onChange={setRar}
          options={[{ v: 'all', label: 'All' }, ...RARITY_ORDER.map((r) => ({ v: r, label: RARITY_INFO[r].name }))]} />
      </div>

      <motion.div layout className="mt-4 grid grid-cols-2 gap-3">
        <AnimatePresence mode="popLayout">
          {list.map((c, i) => <CreatureCard key={c.uid} c={c} active={c.uid === activeUid} i={i} />)}
        </AnimatePresence>
      </motion.div>
      {list.length === 0 && (
        <div className="mt-4 grid place-items-center gap-2 rounded-[28px] border-2 border-dashed border-forest-300/70 bg-white/55 px-6 py-8 text-center">
          <Icon name="SearchX" size={28} className="text-forest-600" />
          <div className="font-display text-xl text-ink">No friends match</div>
          <p className="text-sm font-semibold text-ink-soft">Try another element or rarity.</p>
          <Button size="sm" variant="soft" icon="RotateCcw" onClick={() => { setEl('all'); setRar('all'); }}>Show everyone</Button>
        </div>
      )}

      <FindMore />
    </div>
  );
}

function CompanionHero({ c, total }: { c: Creature; total: number }) {
  const nav = useNavigate();
  const sp = speciesOf(c);
  const mood = MOOD_INFO[c.asleepUntil && c.asleepUntil > Date.now() ? 'sleepy' : moodFromStats(c)];
  return (
    <div className="cv-grain relative overflow-hidden rounded-[30px] bg-forest-800 p-4 text-white shadow-[0_18px_40px_-18px_rgba(29,58,34,.8)]">
      <div className="absolute -left-10 -top-16 size-56 rounded-full opacity-60 blur-2xl" style={{ background: ELEMENT_INFO[sp.element].color }} />
      <div className="absolute -bottom-20 right-0 size-52 rounded-full bg-[#ffe27a] opacity-20 blur-2xl" />
      <Sparkles count={9} color="#fff6c9" seed={5} />
      <div className="relative flex items-center gap-3">
        <button onClick={() => { sfx('pop'); nav(R.creature(c.uid)); }} className="relative grid size-[128px] shrink-0 place-items-center rounded-[26px]" style={{ background: ELEMENT_BG[sp.element] }} aria-label={`Open ${c.nickname}`}>
          <div className="cv-bob"><CreatureView creature={c} size={112} animate /></div>
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-2.5 py-0.5 font-round text-[11px] font-bold text-[#5a3b00] shadow-[0_3px_0_0_#c48a00]">Lv {c.level}</span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="font-round text-[12px] font-semibold uppercase tracking-wider text-white/65">Companion · {total} friend{total === 1 ? '' : 's'}</div>
          <div className="truncate font-display text-[30px] leading-tight">{c.nickname}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 font-round text-xs font-semibold"><Icon name={mood.icon} size={12} />{mood.label}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 font-round text-xs font-semibold"><Icon name={ELEMENT_INFO[sp.element].icon} size={12} />{sp.name}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="gold" icon="MessageCircleHeart" onClick={() => nav(R.talk(c.uid))}>Talk</Button>
            <Button size="sm" variant="white" icon="House" onClick={() => nav(R.world)}>Home</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreatureCard({ c, active, i }: { c: Creature; active: boolean; i: number }) {
  const nav = useNavigate();
  const sp = speciesOf(c);
  const info = ELEMENT_INFO[sp.element];
  const original = !!c.custom;
  return (
    <motion.div layout initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
      transition={{ delay: Math.min(i, 8) * 0.04, type: 'spring', stiffness: 300, damping: 26 }}
      data-card={c.uid} data-element={sp.element}
      className="relative overflow-hidden rounded-[26px] bg-paper shadow-soft ring-1 ring-black/5">
      <button className="block w-full text-left" onClick={() => { sfx('pop'); nav(R.creature(c.uid)); }} aria-label={`Open ${c.nickname}`}>
        <div className="relative h-[148px] overflow-hidden" style={{ background: ELEMENT_BG[sp.element] }}>
          <Sparkles count={5} seed={i + 2} color="rgba(255,255,255,.95)" />
          <div className="absolute inset-x-6 bottom-3 h-5 rounded-[50%] opacity-25 blur-[2px]" style={{ background: ELEMENT_DEEP[sp.element] }} />
          <div className="absolute inset-0 grid place-items-center pt-2"><div className="cv-breathe" style={{ animationDelay: `${i * 0.3}s` }}><CreatureView creature={c} size={118} /></div></div>
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 font-round text-[12px] font-bold text-forest-800 shadow-sm">Lv {c.level}</span>
          {active && <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-full bg-forest-700 px-2 py-0.5 font-round text-[11px] font-bold text-white shadow-sm"><Icon name="Star" size={11} fill="currentColor" />Companion</span>}
          {original && !active && <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#ff6fb5,#9b6bff)] px-2 py-0.5 font-round text-[11px] font-bold text-white shadow-sm"><Icon name={c.custom?.origin === 'fusion' ? 'Combine' : 'WandSparkles'} size={11} />Original</span>}
        </div>
        <div className="px-3 pb-3 pt-2.5">
          <div className="truncate font-display text-[19px] leading-tight text-ink">{c.nickname}</div>
          <div className="mb-2 flex items-center gap-1 truncate font-round text-[12px] font-semibold" style={{ color: info.color }}>
            <Icon name={info.icon} size={12} /><span className="truncate">{sp.name}</span>
          </div>
          <div className="space-y-1">
            <MiniStat icon="Smile" value={c.stats.happiness} color="#ff8fb8" />
            <MiniStat icon="Drumstick" value={c.stats.hunger} color="#ffb347" />
            <MiniStat icon="Heart" value={c.stats.friendship} color="#4f8f52" />
          </div>
          <div className="mt-2"><RarityBadge rarity={sp.rarity} className="!text-[11px]" /></div>
        </div>
      </button>
      <motion.button whileTap={{ scale: 0.85 }} aria-label={active ? `${c.nickname} is your companion` : `Set ${c.nickname} as companion`} aria-pressed={active}
        onClick={() => { if (!active) { setActive(c.uid); sfx('happy'); toast(`${c.nickname} is now your companion`, undefined, 'good', 'Heart'); } }}
        className={`absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full shadow-sm ${active ? 'bg-forest-700 text-white' : 'bg-white/90 text-forest-700'}`}>
        <Icon name="Heart" size={17} fill={active ? 'currentColor' : 'none'} />
      </motion.button>
    </motion.div>
  );
}

function FindMore() {
  const nav = useNavigate();
  const items = [
    { to: R.explore, icon: 'Compass', label: 'Explore', sub: 'Befriend wild ones', bg: 'bg-mint', fg: 'text-forest-700' },
    { to: R.hatchery, icon: 'Egg', label: 'Hatchery', sub: 'Warm your eggs', bg: 'bg-butter', fg: 'text-[#a26a00]' },
    { to: R.creator, icon: 'WandSparkles', label: 'Create', sub: 'Dream one up', bg: 'bg-lilac', fg: 'text-[#6b4fd6]' },
  ];
  return (
    <div className="mt-6">
      <h2 className="mb-3 font-display text-[22px] leading-none text-ink">Find more friends</h2>
      <div className="grid grid-cols-3 gap-2.5">
        {items.map((it) => (
          <motion.button key={it.label} whileTap={{ scale: 0.95 }} onClick={() => { sfx('tap'); nav(it.to); }} className={`cv-grain flex flex-col items-center gap-1.5 rounded-[22px] px-2 py-3.5 text-center ${it.bg}`}>
            <span className={`grid size-11 place-items-center rounded-2xl bg-white/80 ${it.fg}`}><Icon name={it.icon} size={22} /></span>
            <span className="font-round text-[14px] font-semibold text-ink">{it.label}</span>
            <span className="text-[11px] font-bold leading-tight text-ink-soft">{it.sub}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
