// World sheets: daily login track, missions + achievements, active-creature switcher.
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Sheet, Button, cx, ElementChip } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { sfx } from '../../ui/sfx';
import { ItemIcon } from '../../art/ItemIcon';
import { CreatureView } from '../../art/CreatureArt';
import { useGame } from '../../game/store';
import { LOGIN_REWARDS, MISSION_POOL, ACHIEVEMENTS, ITEM_BY_ID } from '../../game/data/world';
import { claimDailyReward, claimMission, claimAchievement, setActive } from '../../game/actions/progression';
import { speciesOf } from '../../game/selectors';
import type { Reward } from '../../game/types';
import { R } from '../../routes';

export function RewardChips({ r, small }: { r: Reward; small?: boolean }) {
  const cls = cx('inline-flex items-center gap-1 rounded-full bg-white/90 font-round font-semibold text-ink ring-1 ring-black/5', small ? 'px-1.5 py-px text-[11px]' : 'px-2 py-0.5 text-xs');
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {!!r.coins && <span className={cls}><Icon name="Coins" size={small ? 11 : 13} className="text-[#e0a100]" />{r.coins}</span>}
      {!!r.gems && <span className={cls}><Icon name="Gem" size={small ? 11 : 13} className="text-[#d94fa0]" />{r.gems}</span>}
      {!!r.xp && <span className={cls}><Icon name="Star" size={small ? 11 : 13} className="text-[#e0a100]" />{r.xp} XP</span>}
      {Object.entries(r.items ?? {}).map(([id, n]) => <span key={id} className={cls}><ItemIcon id={id} size={small ? 13 : 16} />{n}× {ITEM_BY_ID[id]?.name ?? id}</span>)}
    </span>
  );
}

// ---------------------------------------------------------------- daily login
export function DailySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const login = useGame((s) => s.login);
  const idx = (Math.max(1, login.streak) - 1) % LOGIN_REWARDS.length;
  return (
    <Sheet open={open} onClose={onClose} title="Daily gifts">
      <div className="mb-4 flex items-center gap-3 rounded-[22px] bg-[linear-gradient(135deg,#fff1b8,#ffd9c7)] p-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-white text-[#e07a1a]"><Icon name="Flame" size={26} /></div>
        <div>
          <div className="font-display text-xl leading-none text-ink">{login.streak}-day streak</div>
          <div className="mt-1 text-xs font-bold text-ink-soft">Come back every day. Day 7 is a big one!</div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {LOGIN_REWARDS.map((r, i) => {
          const claimed = i < idx || (i === idx && login.claimedToday);
          const today = i === idx && !login.claimedToday;
          const big = i === 6;
          return (
            <div key={i} className={cx('relative flex flex-col items-center gap-1 rounded-[18px] px-1 pb-2 pt-1.5 text-center', big && 'col-span-2',
              today ? 'bg-[linear-gradient(160deg,#ffe27a,#ffbf2e)] shadow-[0_4px_0_0_#c48a00]' : claimed ? 'bg-mint' : 'bg-white ring-1 ring-black/5')}>
              <div className={cx('font-round text-[11px] font-bold uppercase tracking-wider', today ? 'text-[#5a3b00]' : 'text-ink-soft')}>Day {i + 1}</div>
              <div className="grid h-10 place-items-center">
                {r.items ? <ItemIcon id={Object.keys(r.items)[0]} size={36} /> : <Icon name={r.gems ? 'Gem' : 'Coins'} size={30} className={r.gems ? 'text-[#d94fa0]' : 'text-[#e0a100]'} />}
              </div>
              <div className="font-round text-[11px] font-semibold leading-tight text-ink">
                {r.coins ? `${r.coins} coins` : ''}{r.gems ? ` + ${r.gems} gems` : ''}{r.items ? Object.entries(r.items).map(([id, n]) => `${n}× ${ITEM_BY_ID[id]?.name}`).slice(0, 1).join('') + (Object.keys(r.items).length > 1 ? ' +' : '') : ''}
              </div>
              {claimed && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-forest-600 text-white ring-2 ring-paper"><Icon name="Check" size={12} /></span>}
            </div>
          );
        })}
      </div>
      <Button className="mt-5 w-full" size="lg" variant={login.claimedToday ? 'soft' : 'gold'} icon={login.claimedToday ? 'Check' : 'Gift'} disabled={login.claimedToday} sound={null}
        data-testid="claim-daily" onClick={() => { if (claimDailyReward()) { sfx('coin'); } }}>
        {login.claimedToday ? 'Claimed — see you tomorrow!' : `Claim day ${idx + 1} gift`}
      </Button>
    </Sheet>
  );
}

// ---------------------------------------------------------------- missions + achievements
export function MissionsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<'daily' | 'ach'>('daily');
  const { daily, counters, achievements } = useGame((s) => ({ daily: s.daily, counters: s.counters, achievements: s.achievements }));
  const missions = daily.missions.map((id) => MISSION_POOL.find((m) => m.id === id)!).filter(Boolean);
  const achReady = ACHIEVEMENTS.filter((a) => !achievements[a.id] && (counters[a.stat] ?? 0) >= a.target).length;
  const misReady = missions.filter((m) => !daily.claimed.includes(m.id) && (daily.progress[m.id] ?? 0) >= m.target).length;
  return (
    <Sheet open={open} onClose={onClose} title="Missions">
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-[20px] bg-forest-100 p-1">
        {([['daily', 'Daily', misReady], ['ach', 'Achievements', achReady]] as const).map(([id, label, n]) => (
          <button key={id} onClick={() => { sfx('tap'); setTab(id); }} className={cx('relative h-10 rounded-2xl font-round text-sm font-semibold transition-colors', tab === id ? 'text-white' : 'text-forest-800')}>
            {tab === id && <motion.span layoutId="ms-tab" className="absolute inset-0 rounded-2xl bg-forest-700" />}
            <span className="relative">{label}{n > 0 && <span className="ml-1.5 rounded-full bg-magic px-1.5 text-[11px] text-white">{n}</span>}</span>
          </button>
        ))}
      </div>
      {tab === 'daily' ? (
        <div className="space-y-2.5">
          {missions.map((m, i) => {
            const p = daily.progress[m.id] ?? 0; const done = p >= m.target; const claimed = daily.claimed.includes(m.id);
            const tones = ['bg-butter', 'bg-sky', 'bg-mint'];
            return (
              <div key={m.id} className={cx('rounded-[22px] p-3', claimed ? 'bg-white/70 ring-1 ring-black/5' : tones[i % 3])}>
                <div className="flex items-start gap-3">
                  <div className={cx('grid size-10 shrink-0 place-items-center rounded-2xl', claimed ? 'bg-forest-100 text-forest-600' : 'bg-white text-forest-700')}><Icon name={claimed ? 'Check' : 'Target'} size={20} /></div>
                  <div className="min-w-0 flex-1">
                    <div className={cx('font-round text-[15px] font-semibold leading-tight', claimed ? 'text-ink-soft line-through' : 'text-ink')}>{m.title}</div>
                    <div className="mt-1"><RewardChips r={m.reward} small /></div>
                  </div>
                  {done && !claimed && <Button size="sm" variant="gold" sound={null} data-testid={`claim-${m.id}`} onClick={() => { claimMission(m.id); }}>Claim</Button>}
                </div>
                {!claimed && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/80"><motion.div className="h-full rounded-full bg-forest-600" initial={false} animate={{ width: `${(p / m.target) * 100}%` }} /></div>
                    <span className="font-round text-xs font-semibold text-ink-soft">{p}/{m.target}</span>
                  </div>
                )}
              </div>
            );
          })}
          <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-forest-300/70 px-3 py-2.5 text-xs font-bold text-ink-soft">
            <ItemIcon id="fusion-core" size={26} /> Finish all 3 today for a bonus Fusion Core. New missions every midnight.
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {ACHIEVEMENTS.map((a) => {
            const have = Math.min(a.target, counters[a.stat] ?? 0); const claimed = !!achievements[a.id]; const ready = !claimed && have >= a.target;
            return (
              <div key={a.id} className={cx('flex items-center gap-3 rounded-[20px] p-2.5', ready ? 'bg-[linear-gradient(135deg,#fff6d1,#ffe3f0)] ring-2 ring-gold' : claimed ? 'bg-mint' : 'bg-white ring-1 ring-black/5')}>
                <div className={cx('grid size-11 shrink-0 place-items-center rounded-2xl', claimed ? 'bg-forest-600 text-white' : ready ? 'bg-gold text-[#5a3b00]' : 'bg-forest-100 text-forest-700/50')}>
                  <Icon name={claimed || ready ? a.icon : 'Lock'} size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-round text-[15px] font-semibold leading-tight text-ink">{a.title}</div>
                  <div className="text-xs font-bold text-ink-soft">{a.description}</div>
                  {!claimed && <div className="mt-1 flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/8"><div className="h-full rounded-full bg-forest-500" style={{ width: `${(have / a.target) * 100}%` }} /></div><span className="font-round text-[11px] font-semibold text-ink-soft">{have}/{a.target}</span></div>}
                </div>
                {ready ? <Button size="sm" variant="gold" sound={null} onClick={() => claimAchievement(a.id)}>Claim</Button>
                  : claimed ? <span className="font-round text-xs font-semibold text-forest-700">Claimed</span>
                  : <RewardChips r={a.reward.items ? { ...a.reward, items: undefined } : a.reward} small />}
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- switcher
export function SwitcherSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { creatures, activeUid } = useGame((s) => ({ creatures: s.creatures, activeUid: s.activeUid }));
  const nav = useNavigate();
  return (
    <Sheet open={open} onClose={onClose} title="Who's coming home?">
      <div className="grid grid-cols-3 gap-2.5">
        {creatures.map((c) => {
          const sp = speciesOf(c); const on = c.uid === activeUid;
          return (
            <motion.button key={c.uid} whileTap={{ scale: 0.94 }} onClick={() => { sfx('pop'); setActive(c.uid); onClose(); }}
              className={cx('relative flex flex-col items-center rounded-[22px] px-1 pb-2 pt-1', on ? 'bg-forest-700 text-white' : 'bg-white ring-1 ring-black/5')}>
              <CreatureView creature={c} size={84} />
              <span className="max-w-full truncate px-1 font-round text-sm font-semibold">{c.nickname}</span>
              <span className={cx('text-[11px] font-bold', on ? 'text-white/75' : 'text-ink-soft')}>Lv {c.level} · {sp.name}</span>
              {on && <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-gold text-[#5a3b00]"><Icon name="Check" size={12} /></span>}
              {!on && <span className="absolute left-2 top-2"><ElementChip element={sp.element} className="!px-1.5 !text-[10px]" /></span>}
            </motion.button>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="soft" icon="PawPrint" onClick={() => { onClose(); nav(R.creatures); }}>All creatures</Button>
        <Button variant="soft" icon="Egg" onClick={() => { onClose(); nav(R.hatchery); }}>Hatchery</Button>
      </div>
    </Sheet>
  );
}
