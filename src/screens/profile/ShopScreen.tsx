// SHOP — spend coins on food, toys, accessories, evolution items, Fusion Cores and region keys.
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/store';
import { ITEMS } from '../../game/data/world';
import { buyItem, equipAccessory } from '../../game/actions/progression';
import { activeCreature } from '../../game/selectors';
import { ItemIcon } from '../../art/ItemIcon';
import { Button, cx, Burst } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { sfx } from '../../ui/sfx';
import { R } from '../../routes';
import type { Item, ItemKind } from '../../game/types';
import { AmbientStyles, Sparkles } from '../world/Ambient';

const TABS: { id: string; label: string; icon: string; kinds: ItemKind[]; tone: string }[] = [
  { id: 'food', label: 'Food', icon: 'Cookie', kinds: ['food'], tone: '#fff1b8' },
  { id: 'toy', label: 'Toys', icon: 'Volleyball', kinds: ['toy'], tone: '#cfe6ff' },
  { id: 'style', label: 'Style', icon: 'Shirt', kinds: ['accessory'], tone: '#ffd6e5' },
  { id: 'evo', label: 'Evolution', icon: 'Sparkles', kinds: ['evolution'], tone: '#e8dcff' },
  { id: 'special', label: 'Special', icon: 'KeyRound', kinds: ['fusion', 'key'], tone: '#ffd9c7' },
];
const STAT_LABEL: Record<string, { icon: string; color: string }> = {
  hunger: { icon: 'Drumstick', color: '#c27a00' }, happiness: { icon: 'FaceGrinning', color: '#d94f8a' }, energy: { icon: 'Zap', color: '#2f7fd9' }, friendship: { icon: 'Heart', color: '#3b7341' },
};

export default function ShopScreen() {
  const [tab, setTab] = useState('food');
  const coins = useGame((s) => s.coins);
  const cur = TABS.find((t) => t.id === tab)!;
  const items = ITEMS.filter((i) => i.price && cur.kinds.includes(i.kind));
  return (
    <div>
      <AmbientStyles />
      {/* banner */}
      <div className="relative mb-4 overflow-hidden rounded-[30px] bg-[linear-gradient(140deg,#2f5d34_0%,#24482a_60%,#1d3a22_100%)] p-5 text-white shadow-soft">
        <Sparkles count={12} color="#ffe27a" area={[40, 5, 98, 90]} seed={33} />
        <div className="absolute -right-6 -top-10 size-44 rounded-full bg-[radial-gradient(circle,#ffe27a55,transparent_70%)]" />
        <div className="relative flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-round text-xs font-semibold uppercase tracking-[.18em] text-[#ffe27a]">Moonberry Market</div>
            <h1 className="mt-1 font-display text-[32px] leading-none">Shop</h1>
            <p className="mt-1.5 text-[13px] font-bold text-white/75">Treats, toys and treasures for your companions.</p>
          </div>
          <div className="relative grid size-[92px] shrink-0 place-items-center">
            <div className="absolute inset-0 rounded-full bg-white/10" />
            <div className="cv-float"><ItemIcon id="honeycake" size={70} /></div>
          </div>
        </div>
        <div className="relative mt-4 flex items-center gap-2">
          <div className="flex h-10 items-center gap-1.5 rounded-2xl bg-white/15 px-3 font-round text-[17px] font-semibold" data-testid="shop-coins"><Icon name="Coins" size={18} className="text-[#ffd24a]" />{coins.toLocaleString()}</div>
          <span className="text-xs font-bold text-white/70">Earn more from missions, mini-games and expeditions.</span>
        </div>
      </div>

      {/* tabs */}
      <div className="cv-noscroll -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TABS.map((t) => (
          <motion.button key={t.id} whileTap={{ scale: 0.93 }} onClick={() => { sfx('tap'); setTab(t.id); }} data-testid={`shop-tab-${t.id}`}
            className={cx('relative flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-3.5 font-round text-[14px] font-semibold transition-colors', tab === t.id ? 'text-white' : 'bg-white text-forest-800 shadow-soft ring-1 ring-black/5')}>
            {tab === t.id && <motion.span layoutId="shop-tab" className="absolute inset-0 rounded-2xl bg-forest-700" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="relative grid size-6 place-items-center rounded-full" style={{ background: tab === t.id ? 'rgba(255,255,255,.18)' : t.tone }}><Icon name={t.icon} size={14} /></span>
            <span className="relative">{t.label}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="grid grid-cols-2 gap-3">
          {items.map((it) => <ItemCard key={it.id} it={it} tone={cur.tone} />)}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ItemCard({ it, tone }: { it: Item; tone: string }) {
  const nav = useNavigate();
  const owned = useGame((s) => s.inventory[it.id] ?? 0);
  const coins = useGame((s) => s.coins);
  const pet = useGame(activeCreature);
  const gateOpen = useGame((s) => (it.id === 'ember-map' ? s.regions.volcano.unlocked : it.id === 'moon-key' ? s.regions.moon.unlocked : false));
  const [pop, setPop] = useState(0);
  const price = it.price ?? 0;
  const afford = coins >= price;
  const isAcc = it.kind === 'accessory';
  const equipped = isAcc && !!pet?.equipped.includes(it.id);
  const buy = (n = 1) => { if (buyItem(it.id, n)) { sfx('coin'); setPop((p) => p + 1); } else sfx('error'); };

  return (
    <motion.div layout className="cv-grain relative flex flex-col rounded-[24px] bg-paper p-3 shadow-soft ring-1 ring-black/5" data-testid={`shop-item-${it.id}`}>
      <div className="relative mx-auto mb-2 grid h-[92px] w-full place-items-center overflow-hidden rounded-[18px]" style={{ background: `radial-gradient(circle at 50% 60%, #ffffff 0%, ${tone} 75%)` }}>
        <motion.div key={pop} initial={pop ? { scale: 1.3, rotate: -10 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>
          <ItemIcon id={it.id} size={66} />
        </motion.div>
        {pop > 0 && <Burst key={`b${pop}`} kind="coin" count={8} />}
        {owned > 0 && <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-0.5 font-round text-[11px] font-semibold text-forest-800 shadow-sm" data-testid={`owned-${it.id}`}>{isAcc ? 'Owned' : `×${owned}`}</span>}
      </div>
      <div className="font-round text-[15px] font-semibold leading-tight text-ink">{it.name}</div>
      <p className="mt-0.5 line-clamp-2 min-h-[32px] text-[11.5px] font-bold leading-snug text-ink-soft">{it.description}</p>
      {it.effect && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {Object.entries(it.effect).filter(([k]) => k !== 'xp').map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-0.5 rounded-full bg-white px-1.5 py-px font-round text-[11px] font-semibold ring-1 ring-black/5" style={{ color: (v as number) > 0 ? STAT_LABEL[k].color : '#8a7f9a' }}>
              <Icon name={STAT_LABEL[k].icon} size={11} />{(v as number) > 0 ? '+' : ''}{v as number}
            </span>
          ))}
        </div>
      )}
      <div className="mt-auto pt-2.5">
        {isAcc && owned > 0 ? (
          <Button size="sm" variant={equipped ? 'primary' : 'soft'} icon={equipped ? 'Check' : 'Shirt'} className="w-full" disabled={!pet}
            onClick={() => pet && equipAccessory(pet.uid, it.id)}>{equipped ? `On ${pet?.nickname}` : 'Wear it'}</Button>
        ) : gateOpen ? (
          <Button size="sm" variant="soft" icon="DoorOpen" className="w-full" onClick={() => nav(R.explore)}>Gate open</Button>
        ) : (
          <div className="flex gap-1.5">
            <Button size="sm" variant="gold" className="flex-1" disabled={!afford} sound={null} onClick={() => buy(1)} data-testid={`buy-${it.id}`}>
              <Icon name="Coins" size={14} />{price}
            </Button>
            {it.kind === 'food' && <Button size="sm" variant="soft" disabled={coins < price * 5} sound={null} onClick={() => buy(5)} title={`Buy 5 for ${price * 5}`}>×5</Button>}
          </div>
        )}
      </div>
    </motion.div>
  );
}
