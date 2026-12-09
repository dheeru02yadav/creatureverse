// CREATURE DETAIL — hero art (reference-style), info tiles, stats, abilities, evolution, memories, notes, accessories, manage.
import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { useGame, toast } from '../../game/store';
import { speciesOf, evolveStatus, xpToNext, speciesName } from '../../game/selectors';
import { moodFromStats } from '../../game/kernel';
import { setActive, renameCreature, setCreatureNotes, equipAccessory, releaseCreature } from '../../game/actions/progression';
import { ELEMENT_INFO, RARITY_INFO, SPECIES_BY_ID } from '../../game/data/species';
import { ITEM_BY_ID, REGION_BY_ID, ITEMS } from '../../game/data/world';
import type { Creature } from '../../game/types';
import { CreatureView } from '../../art/CreatureArt';
import { ItemIcon } from '../../art/ItemIcon';
import { R } from '../../routes';
import { Icon } from '../../ui/Icon';
import { Button, IconButton, StatBar, InfoTile, ElementChip, RarityBadge, Sheet, Burst, cx } from '../../ui/kit';
import { sfx } from '../../ui/sfx';
import { ELEMENT_BG, ELEMENT_DEEP, MOOD_INFO, Sparkles, originInfo, fmtDate, ACTIVITY_LABEL } from './parts';

export default function CreatureDetail() {
  const { id } = useParams();
  const c = useGame((s) => s.creatures.find((x) => x.uid === (id === 'active' ? s.activeUid : id)));
  if (!c) return <Navigate to={R.creatures} replace />;
  return <Detail c={c} />;
}

function Card({ title, icon, action, children, className }: { title: string; icon: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('cv-grain mt-4 rounded-[26px] bg-paper p-4 shadow-soft ring-1 ring-black/5', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-[20px] leading-none text-ink"><Icon name={icon} size={18} className="text-forest-600" />{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Detail({ c }: { c: Creature }) {
  const nav = useNavigate();
  const state = useGame((s) => s);
  const sp = speciesOf(c);
  const el = ELEMENT_INFO[sp.element];
  const active = state.activeUid === c.uid;
  const mood = MOOD_INFO[c.asleepUntil && c.asleepUntil > Date.now() ? 'sleepy' : moodFromStats(c)];
  const evo = evolveStatus(state, c);
  const origin = originInfo(c, state);
  const approved = c.memories.filter((m) => m.approved).length;
  const pending = c.memories.length - approved;
  const [burst, setBurst] = useState(0);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(c.nickname);
  const [notes, setNotes] = useState(c.notes);
  const [notesSaved, setNotesSaved] = useState(true);
  const [release, setRelease] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => { setNotes(c.notes); setName(c.nickname); }, [c.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const need = xpToNext(c.level);
  const ownedAcc = ITEMS.filter((it) => it.kind === 'accessory' && ((state.inventory[it.id] ?? 0) > 0 || c.equipped.includes(it.id)));
  const region = REGION_BY_ID[sp.habitat];
  const food = ITEM_BY_ID[sp.favoriteFood];
  const stageLabel = c.custom ? 'Original' : sp.stage ? `${sp.stage} of 3` : 'Single';
  const base = sp.baseStats;
  const growth = 1 + (c.level - 1) * 0.08;

  const makeActive = () => { if (active) { sfx('happy'); setBurst((b) => b + 1); return; } setActive(c.uid); sfx('happy'); setBurst((b) => b + 1); toast(`${c.nickname} is now your companion`, undefined, 'good', 'Heart'); };
  const saveName = () => { renameCreature(c.uid, name); setRenaming(false); sfx('pop'); };
  const saveNotes = () => { setCreatureNotes(c.uid, notes); setNotesSaved(true); sfx('pop'); toast('Notes saved', 'Stored in this browser’s save', 'good', 'NotebookPen'); };

  return (
    <div className="-mt-1">
      {/* HERO */}
      <div className="relative overflow-hidden rounded-[34px] shadow-[0_20px_40px_-22px_rgba(42,33,64,.55)]" style={{ background: ELEMENT_BG[sp.element] }}>
        <div className="absolute left-1/2 top-[44%] size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/55 blur-2xl" />
        <Sparkles count={12} seed={9} color="#ffffff" />
        <div className="absolute inset-x-10 bottom-8 h-8 rounded-[50%] opacity-25 blur-[3px]" style={{ background: ELEMENT_DEEP[sp.element] }} />
        <div className="relative flex items-center justify-between p-3">
          <IconButton icon="ChevronLeft" label="Back to My Creatures" onClick={() => nav(R.creatures)} />
          <div className="flex gap-2">
            <IconButton icon="MessageCircleHeart" label={`Talk with ${c.nickname}`} onClick={() => nav(R.talk(c.uid))} />
            <IconButton icon="Ellipsis" label="More options" onClick={() => setMore(true)} />
          </div>
        </div>
        <div className="relative -mt-4 grid h-[262px] place-items-center">
          <motion.div className="cv-bob" whileTap={{ scale: 0.94, rotate: -3 }} onClick={() => { sfx('happy'); setBurst((b) => b + 1); }}>
            <CreatureView creature={c} size={236} animate />
          </motion.div>
          {burst > 0 && <Burst key={burst} kind="heart" count={12} />}
        </div>
        <div className="relative flex justify-center gap-1.5 pb-4">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 font-round text-[12px] font-semibold shadow-sm" style={{ color: mood.color }}><Icon name={mood.icon} size={13} />{mood.label}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 font-round text-[12px] font-semibold text-ink shadow-sm"><Icon name={origin.icon} size={13} className="text-forest-600" />{origin.label}</span>
        </div>
      </div>

      {/* NAME ROW */}
      <div className="mt-4 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {renaming ? (
            <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
              <input autoFocus value={name} maxLength={20} onChange={(e) => setName(e.target.value)} aria-label="New name"
                className="h-11 min-w-0 flex-1 rounded-2xl bg-white px-3 font-display text-2xl text-forest-700 shadow-soft outline-none ring-2 ring-forest-300 focus:ring-forest-500" />
              <IconButton icon="Check" label="Save name" variant="forest" onClick={saveName} />
            </form>
          ) : (
            <button className="group flex max-w-full items-center gap-2 text-left" onClick={() => { sfx('tap'); setRenaming(true); }} aria-label="Rename">
              <h1 className="truncate font-display text-[36px] leading-none text-forest-700">{c.nickname}</h1>
              <Icon name="Pencil" size={16} className="shrink-0 text-forest-500" />
            </button>
          )}
          <div className="mt-1.5 flex items-center gap-1 font-round text-[14px] font-semibold text-ink-soft">
            <Icon name="MapPin" size={15} className="text-forest-600" />{sp.name} · {region?.name ?? 'Unknown lands'}
          </div>
        </div>
        <motion.button whileTap={{ scale: 0.88 }} onClick={makeActive} aria-pressed={active} aria-label={active ? 'Your companion' : 'Set as companion'}
          className={cx('grid size-[60px] shrink-0 place-items-center rounded-full shadow-[0_8px_18px_-8px_rgba(29,58,34,.8)]', active ? 'bg-forest-700 text-white' : 'bg-white text-forest-700 ring-2 ring-forest-300')}>
          <Icon name="Heart" size={26} fill={active ? 'currentColor' : 'none'} />
        </motion.button>
      </div>
      {!active && <p className="mt-1 text-right font-round text-[11px] font-semibold text-ink-soft">Tap the heart to make {c.nickname} your companion</p>}

      {/* INFO TILES */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <InfoTile label="Level" value={c.level} tone="butter" />
        <InfoTile label="Stage" value={stageLabel} tone="sky" />
        <InfoTile label="Element" value={<span style={{ color: el.color }}>{el.name}</span>} tone="mint" />
        <InfoTile label="Rarity" value={<span style={{ color: RARITY_INFO[sp.rarity].color }}>{RARITY_INFO[sp.rarity].name}</span>} tone="lilac" />
        <InfoTile label="Loves" value={<span className="inline-flex items-center gap-1">{food ? <ItemIcon id={food.id} size={20} /> : null}<span className="truncate text-[13px]">{food?.name ?? sp.favoriteFood}</span></span>} tone="peach" />
        <InfoTile label="Hobby" value={ACTIVITY_LABEL[sp.favoriteActivity] ?? sp.favoriteActivity} tone="rose" />
      </div>

      {/* KEEPER / TALK ROW (like the owner row in the reference) */}
      <div className="mt-4 flex items-center gap-3 rounded-[24px] bg-forest-100/80 p-3 ring-1 ring-forest-300/40">
        <div className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-forest-700 shadow-sm"><Icon name="Brain" size={24} /></div>
        <div className="min-w-0 flex-1">
          <div className="font-round text-[15px] font-semibold text-ink">{approved} {approved === 1 ? 'memory' : 'memories'}{pending ? ` · ${pending} to review` : ''}</div>
          <div className="truncate text-[12px] font-bold text-ink-soft">You approve each · saved in this browser</div>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => { sfx('tap'); nav(R.talk(c.uid)); }} aria-label="Open chat" className="grid size-11 place-items-center rounded-full bg-[#c8ef9a] text-forest-800"><Icon name="MessageSquareText" size={20} /></motion.button>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => { sfx('tap'); nav(`${R.talk(c.uid)}?memories=1`); }} aria-label="Review memories" className="grid size-11 place-items-center rounded-full bg-butter text-[#a26a00]"><Icon name="BookHeart" size={20} /></motion.button>
      </div>

      {/* ABOUT */}
      <div className="mt-5">
        <div className="font-round text-[13px] font-bold uppercase tracking-wider text-ink">About {c.nickname}</div>
        <p className="mt-1.5 text-[15px] font-semibold leading-relaxed text-ink-soft">{sp.description}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <ElementChip element={sp.element} /><RarityBadge rarity={sp.rarity} />
          <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-0.5 font-round text-xs font-semibold text-[#9a4a1c]"><Icon name="Sparkle" size={12} />{sp.personality}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sky px-2.5 py-0.5 font-round text-xs font-semibold text-[#2b6cb0]"><Icon name="CalendarHeart" size={12} />Since {fmtDate(c.adoptedAt)}</span>
        </div>
        {origin.detail && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#fff0fb,#efe6ff)] px-3 py-2.5 ring-1 ring-[#ecd3fb]">
            <Icon name={origin.icon} size={18} className="text-[#9a4fe0]" />
            <span className="font-round text-[13px] font-semibold text-ink">{origin.detail}</span>
          </div>
        )}
      </div>

      <Button size="lg" className="mt-5 w-full" icon="MessageCircleHeart" onClick={() => nav(R.talk(c.uid))}>Talk with {c.nickname}</Button>

      {/* STATS */}
      <Card title="Wellbeing" icon="HeartPulse" action={<span className="font-round text-[12px] font-semibold text-ink-soft">{Math.round(c.xp)}/{need} XP</span>}>
        <div className="mb-3 h-3 overflow-hidden rounded-full bg-black/8">
          <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#ffe27a,#ffbf2e)]" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (c.xp / need) * 100)}%` }} transition={{ duration: 0.8 }} />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <StatBar stat="happiness" value={c.stats.happiness} />
          <StatBar stat="hunger" value={c.stats.hunger} />
          <StatBar stat="energy" value={c.stats.energy} />
          <StatBar stat="friendship" value={c.stats.friendship} />
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {([['power', 'Swords', '#ff7a59', 'bg-peach'], ['spirit', 'Sparkles', '#9b6bff', 'bg-lilac'], ['speed', 'Wind', '#2f9fd9', 'bg-sky'], ['charm', 'Heart', '#e0457f', 'bg-rose']] as const).map(([k, icon, col, bg]) => (
            <div key={k} className={cx('rounded-[16px] px-1 py-2 text-center', bg)}>
              <Icon name={icon} size={16} style={{ color: col }} className="mx-auto" />
              <div className="font-display text-[20px] leading-tight text-ink">{Math.round(base[k] * growth)}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">{k}</div>
              <div className="text-[10px] font-bold text-ink-soft/80">base {base[k]}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-3 font-round text-[12px] font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1"><Icon name="Dumbbell" size={13} />{c.trainingCount} trainings</span>
          <span className="inline-flex items-center gap-1"><Icon name="Compass" size={13} />{c.exploreCount} expeditions</span>
        </div>
      </Card>

      {/* ABILITIES */}
      <Card title="Abilities" icon="Zap">
        <div className="flex flex-wrap gap-2">
          {sp.abilities.map((a, i) => (
            <span key={a} className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 font-round text-[14px] font-semibold" style={{ background: el.soft, color: ELEMENT_DEEP[sp.element] }}>
              <Icon name={i === 0 ? 'Star' : el.icon} size={15} />{a}
            </span>
          ))}
        </div>
      </Card>

      {/* EVOLUTION */}
      <Card title="Evolution" icon="Sparkles" action={evo.canEvolve ? <span className={cx('rounded-full px-2.5 py-0.5 font-round text-[12px] font-bold', evo.ready ? 'bg-[#dff5e3] text-[#1f7a3a]' : 'bg-butter text-[#8a5a00]')}>{evo.ready ? 'Ready!' : `${evo.reqs.filter((r) => r.ok).length}/${evo.reqs.length}`}</span> : undefined}>
        {evo.canEvolve ? (
          <>
            <p className="mb-2 text-[13px] font-bold text-ink-soft">Next form: <span className="text-ink">{speciesName(evo.next!)}</span> · stage {evo.stage + 1}</p>
            <ul className="space-y-1.5">
              {evo.reqs.map((r) => (
                <li key={r.label} className="flex items-center gap-2.5 rounded-xl bg-white/70 px-2.5 py-1.5">
                  <span className={cx('grid size-6 place-items-center rounded-full', r.ok ? 'bg-forest-600 text-white' : 'bg-black/8 text-ink-soft')}><Icon name={r.ok ? 'Check' : 'Circle'} size={14} /></span>
                  <span className="flex-1 font-round text-[14px] font-semibold text-ink">{r.label}</span>
                  <span className={cx('font-round text-[13px] font-semibold', r.ok ? 'text-forest-600' : 'text-ink-soft')}>{Math.min(r.have, r.need)}/{r.need}</span>
                </li>
              ))}
            </ul>
            <Button className="mt-3 w-full" variant={evo.ready ? 'magic' : 'soft'} icon="Sparkles" sound={evo.ready ? 'sparkle' : 'tap'} onClick={() => nav(R.evolve(c.uid))}>
              {evo.ready ? `Evolve ${c.nickname}!` : 'See evolution path'}
            </Button>
          </>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl bg-lilac/70 p-3">
            <Icon name={c.custom ? 'Gem' : 'Crown'} size={22} className="text-[#7f62e6]" />
            <p className="text-[13px] font-bold text-ink-soft">{c.custom ? 'Originals are one of a kind and stay in their unique form forever.' : sp.stage === 3 ? `${c.nickname} has reached the final form of its line.` : `${sp.name} doesn't evolve, but it keeps growing stronger with every level.`}</p>
          </div>
        )}
        {c.evolutionHistory.length > 0 && (
          <div className="mt-3 border-t border-black/5 pt-3">
            <div className="mb-1.5 font-round text-[12px] font-bold uppercase tracking-wider text-ink-soft">History</div>
            {c.evolutionHistory.map((h, i) => (
              <div key={i} className="flex items-center gap-2 py-1 font-round text-[13px] font-semibold text-ink">
                <Icon name="ArrowUpRight" size={14} className="text-[#9a4fe0]" />
                {SPECIES_BY_ID[h.from]?.name ?? h.from} → {SPECIES_BY_ID[h.to]?.name ?? h.to}
                <span className="ml-auto text-[12px] text-ink-soft">Lv {h.level} · {fmtDate(h.at)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ACCESSORIES */}
      <Card title="Accessories" icon="Shirt">
        {ownedAcc.length ? (
          <div className="cv-noscroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {ownedAcc.map((it) => {
              const on = c.equipped.includes(it.id);
              return (
                <motion.button key={it.id} whileTap={{ scale: 0.92 }} onClick={() => { equipAccessory(c.uid, it.id); sfx(on ? 'tap' : 'sparkle'); }} aria-pressed={on}
                  className={cx('flex w-[84px] shrink-0 flex-col items-center gap-1 rounded-[18px] p-2 transition-colors', on ? 'bg-forest-700 text-white' : 'bg-white text-ink ring-1 ring-black/5')}>
                  <ItemIcon id={it.id} size={44} />
                  <span className="w-full truncate text-center font-round text-[12px] font-semibold">{it.name}</span>
                  <span className={cx('text-[10px] font-bold', on ? 'text-white/80' : 'text-ink-soft')}>{on ? 'Wearing' : 'Wear'}</span>
                </motion.button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <p className="flex-1 text-[13px] font-bold text-ink-soft">No accessories yet. Bows, scarves and crowns are in the shop.</p>
            <Button size="sm" variant="soft" icon="ShoppingBag" onClick={() => nav(R.shop)}>Shop</Button>
          </div>
        )}
      </Card>

      {/* NOTES */}
      <Card title="Keeper notes" icon="NotebookPen" action={!notesSaved ? <span className="font-round text-[12px] font-semibold text-[#c47a00]">Unsaved</span> : undefined}>
        <textarea value={notes} maxLength={600} rows={3} onChange={(e) => { setNotes(e.target.value); setNotesSaved(false); }} onBlur={() => { if (!notesSaved) saveNotes(); }}
          placeholder={`Write anything about ${c.nickname}... favourite nap spot, funny moments.`} aria-label="Personal notes"
          className="w-full resize-none rounded-2xl bg-white p-3 text-[15px] font-semibold text-ink outline-none ring-1 ring-black/10 placeholder:text-ink-soft/60 focus:ring-2 focus:ring-forest-300" />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[11px] font-bold text-ink-soft">{notes.length}/600 · saved in this browser</span>
          <Button size="sm" variant={notesSaved ? 'soft' : 'primary'} icon="Save" disabled={notesSaved} onClick={saveNotes}>Save</Button>
        </div>
      </Card>

      {/* MANAGE */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="white" icon={active ? 'Star' : 'Heart'} onClick={makeActive} disabled={active}>{active ? 'Companion' : 'Set active'}</Button>
        <Button variant="danger" icon="DoorOpen" onClick={() => setRelease(true)}>Release</Button>
      </div>

      <Sheet open={more} onClose={() => setMore(false)} title={c.nickname}>
        <div className="grid gap-2">
          <Button variant="soft" icon="Pencil" onClick={() => { setMore(false); setRenaming(true); }}>Rename</Button>
          <Button variant="soft" icon="MessageCircleHeart" onClick={() => nav(R.talk(c.uid))}>Talk</Button>
          {evo.canEvolve && <Button variant="soft" icon="Sparkles" onClick={() => nav(R.evolve(c.uid))}>Evolution</Button>}
          <Button variant="soft" icon="BookOpen" onClick={() => nav(R.collection)}>Open encyclopedia</Button>
          <Button variant="danger" icon="DoorOpen" onClick={() => { setMore(false); setRelease(true); }}>Release…</Button>
        </div>
      </Sheet>

      <Sheet open={release} onClose={() => setRelease(false)} title={`Release ${c.nickname}?`}>
        <div className="mb-4 grid place-items-center"><div className="opacity-90"><CreatureView creature={c} size={120} mood="sad" /></div></div>
        {state.creatures.length <= 1 ? (
          <>
            <p className="mb-4 text-center font-semibold text-ink-soft">{c.nickname} is your only creature. Every keeper needs at least one friend, so you can’t release them.</p>
            <Button className="w-full" variant="primary" onClick={() => setRelease(false)}>Keep {c.nickname}</Button>
          </>
        ) : (
          <>
            <p className="mb-4 text-center font-semibold text-ink-soft">{c.nickname} will return to the wild with all memories and chats. This can’t be undone.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="soft" onClick={() => setRelease(false)}>Keep</Button>
              <Button variant="danger" icon="DoorOpen" sound="sad" onClick={() => { const name0 = c.nickname; if (releaseCreature(c.uid)) { toast(`${name0} went home to the wild`, 'Goodbye, friend!', 'info', 'DoorOpen'); nav(R.creatures); } }}>Release</Button>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
