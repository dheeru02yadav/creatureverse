// Interaction dock: Pet / Feed / Play / Train / Sleep-Wake / Talk, with food + toy trays.
import { useState, type RefObject } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../ui/Icon';
import { Button, cx } from '../../ui/kit';
import { sfx } from '../../ui/sfx';
import { ItemIcon } from '../../art/ItemIcon';
import { ITEMS } from '../../game/data/world';
import { R } from '../../routes';

type Tray = 'feed' | 'play' | null;
const FOODS = ITEMS.filter((i) => i.kind === 'food');
const TOYS = ITEMS.filter((i) => i.kind === 'toy');

export function ActionDock({ inventory, asleep, napLeft, favFood, petName, petCooldown, onPet, onFeed, onPlay, onTrain, onSleep, onWake, onTalk, targetRef, tray, setTray }: {
  inventory: Record<string, number>; asleep: boolean; napLeft: number; favFood: string; petName: string; petCooldown: number;
  onPet: () => void; onFeed: (id: string) => void; onPlay: (toy?: string) => void; onTrain: () => void; onSleep: () => void; onWake: () => void; onTalk: () => void;
  targetRef: RefObject<HTMLDivElement | null>; tray: Tray; setTray: (t: Tray) => void;
}) {
  const nav = useNavigate();
  const foods = FOODS.filter((f) => (inventory[f.id] ?? 0) > 0);
  const toys = TOYS.filter((t) => (inventory[t.id] ?? 0) > 0);
  const secs = Math.ceil(napLeft / 1000);

  const btns = [
    { id: 'pet', label: 'Pet', icon: 'HandHeart', bg: '#ffd6e5', fg: '#d94f8a', on: onPet, sub: petCooldown > 0 ? `${Math.ceil(petCooldown / 1000)}s` : undefined },
    { id: 'feed', label: 'Feed', icon: 'Cookie', bg: '#fff1b8', fg: '#c27a00', on: () => { sfx('pop'); setTray(tray === 'feed' ? null : 'feed'); }, active: tray === 'feed' },
    { id: 'play', label: 'Play', icon: 'Volleyball', bg: '#cfe6ff', fg: '#2f7fd9', on: () => { sfx('pop'); setTray(tray === 'play' ? null : 'play'); }, active: tray === 'play' },
    { id: 'train', label: 'Train', icon: 'Dumbbell', bg: '#ffd9c7', fg: '#c2611a', on: onTrain },
    asleep
      ? { id: 'wake', label: 'Wake', icon: 'Sunrise', bg: '#ffe27a', fg: '#7a5200', on: onWake, sub: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` }
      : { id: 'sleep', label: 'Sleep', icon: 'Moon', bg: '#e8dcff', fg: '#5b4fc4', on: onSleep },
    { id: 'talk', label: 'Talk', icon: 'MessageCircleHeart', bg: '#dff5cf', fg: '#3b7341', on: onTalk },
  ];

  return (
    <div className="relative">
      <AnimatePresence>
        {tray && (
          <motion.div key={tray} initial={{ y: 16, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 12, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="cv-grain absolute inset-x-0 bottom-[calc(100%+10px)] z-20 rounded-[26px] bg-paper p-3 shadow-[0_18px_40px_-14px_rgba(29,58,34,.55)] ring-1 ring-black/5">
            <div className="mb-2 flex items-center justify-between px-1">
              <div className="font-display text-lg text-ink">{tray === 'feed' ? 'Snack pantry' : 'Play time'}</div>
              <div className="flex items-center gap-1">
                <button onClick={() => { sfx('tap'); nav(R.shop); }} className="rounded-full bg-forest-100 px-3 py-1 font-round text-xs font-semibold text-forest-800">Shop</button>
                <button aria-label="Close tray" onClick={() => setTray(null)} className="grid size-8 place-items-center rounded-full bg-forest-100 text-forest-800"><Icon name="X" size={16} /></button>
              </div>
            </div>
            {tray === 'feed' && (foods.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl bg-butter px-3 py-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#c27a00]"><Icon name="Cookie" size={22} /></div>
                <div className="min-w-0 flex-1 text-sm font-bold text-ink-soft">The pantry is empty! Grab snacks in the shop.</div>
                <Button size="sm" variant="gold" icon="ShoppingBag" onClick={() => nav(R.shop)}>Shop</Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2">
                  {foods.map((f) => <FoodChip key={f.id} id={f.id} name={f.name} count={inventory[f.id]} fav={f.id === favFood} targetRef={targetRef} onFeed={onFeed} />)}
                </div>
                <div className="mt-1.5 px-1 text-[11px] font-bold text-ink-soft">Tap a snack, or drag it onto {petName}.</div>
              </>
            ))}
            {tray === 'play' && (
              <div className="grid grid-cols-4 gap-2">
                <motion.button whileTap={{ scale: 0.92 }} data-testid="play-chase" onClick={() => onPlay()}
                  className="flex w-full flex-col items-center gap-1 rounded-2xl bg-sky px-2 py-2.5">
                  <span className="grid size-11 place-items-center rounded-full bg-white text-[#2f7fd9]"><Icon name="Footprints" size={22} /></span>
                  <span className="font-round text-[13px] font-semibold leading-tight text-ink">Chase</span>
                  <span className="text-[10px] font-bold text-ink-soft">free game</span>
                </motion.button>
                {toys.map((t) => (
                  <motion.button key={t.id} whileTap={{ scale: 0.92 }} data-testid={`toy-${t.id}`} onClick={() => onPlay(t.id)}
                    className="flex w-full flex-col items-center gap-1 rounded-2xl bg-white px-2 py-2.5 ring-1 ring-black/5">
                    <ItemIcon id={t.id} size={44} />
                    <span className="font-round text-[13px] font-semibold leading-tight text-ink">{t.name}</span>
                    <span className="text-[10px] font-bold text-ink-soft">+{t.effect?.happiness ?? 0} happy</span>
                  </motion.button>
                ))}
                {toys.length === 0 && (
                  <button onClick={() => nav(R.shop)} className="flex w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-forest-300 px-2 py-2.5 text-forest-700">
                    <Icon name="ShoppingBag" size={22} /><span className="font-round text-xs font-semibold">Get toys</span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-stretch justify-between gap-1 rounded-[28px] bg-white/95 p-1.5 shadow-[0_16px_40px_-14px_rgba(29,58,34,.55)] ring-1 ring-black/5 backdrop-blur-xl">
        {btns.map((b) => (
          <motion.button key={b.id} data-testid={`act-${b.id}`} whileTap={{ scale: 0.88, y: 2 }} onClick={b.on}
            className={cx('relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[22px] py-1.5 transition-colors', 'active' in b && b.active && 'bg-forest-100')}>
            <span className="grid size-11 place-items-center rounded-full" style={{ background: b.bg, color: b.fg, boxShadow: 'inset 0 -3px 0 rgba(0,0,0,.07)' }}>
              <Icon name={b.icon} size={21} />
            </span>
            <span className="font-round text-[11.5px] font-semibold leading-none text-ink">{b.label}</span>
            {b.sub && <span className="absolute -top-1 right-0.5 rounded-full bg-ink px-1.5 py-px font-round text-[9.5px] font-semibold text-white">{b.sub}</span>}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function FoodChip({ id, name, count, fav, targetRef, onFeed }: { id: string; name: string; count: number; fav: boolean; targetRef: RefObject<HTMLDivElement | null>; onFeed: (id: string) => void }) {
  const [dragging, setDragging] = useState(false);
  return (
    <motion.button data-testid={`food-${id}`} drag dragSnapToOrigin dragElastic={0.9} whileDrag={{ scale: 1.15, zIndex: 50 }} whileTap={{ scale: 0.92 }}
      onDragStart={() => setDragging(true)}
      onDragEnd={(e) => {
        const ev = e as PointerEvent; const r = targetRef.current?.getBoundingClientRect();
        if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) onFeed(id);
        setTimeout(() => setDragging(false), 50);
      }}
      onClick={() => { if (!dragging) onFeed(id); }}
      className={cx('relative flex w-full touch-none flex-col items-center gap-1 rounded-2xl px-2 py-2', fav ? 'bg-rose ring-2 ring-[#ff8fb8]' : 'bg-butter')}>
      <ItemIcon id={id} size={42} />
      <span className="line-clamp-1 font-round text-[12.5px] font-semibold leading-tight text-ink">{name}</span>
      <span className="absolute right-1.5 top-1.5 grid min-w-5 place-items-center rounded-full bg-ink px-1 font-round text-[11px] font-semibold text-white">{count}</span>
      {fav && <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-white text-[#e0457b]" title="Favourite"><Icon name="Heart" size={12} fill="currentColor" /></span>}
    </motion.button>
  );
}
