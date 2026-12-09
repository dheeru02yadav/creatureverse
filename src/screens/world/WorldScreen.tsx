// WORLD / HOME — the active companion living in its illustrated home, with care actions and daily loop.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/store';
import { activeCreature, evolveStatus, seenCount, speciesOf, xpToNext } from '../../game/selectors';
import { moodFromStats } from '../../game/kernel';
import { petCreature, feed, playWith, train, sleep, wake, asleepLeft, petCooldownLeft, startHungerWatch } from '../../game/actions/care';
import { SceneBg, SCENE_ART, type SceneId } from '../../art/SceneBg';
import { CreatureView } from '../../art/CreatureArt';
import { TopBar } from '../../App';
import { R } from '../../routes';
import { Icon } from '../../ui/Icon';
import { cx } from '../../ui/kit';
import { sfx, type Sfx } from '../../ui/sfx';
import { SPECIES } from '../../game/data/species';
import { MISSION_POOL } from '../../game/data/world';
import type { Creature, Reaction, PetStats } from '../../game/types';
import { AmbientStyles, Clouds, Sparkles, Fireflies, Meadow, NightTint, useNow, timeAgo } from './Ambient';
import { PetStage, MOOD_INFO, type ReactionEvent, type ActionKind } from './PetStage';
import { ActionDock } from './ActionDock';
import { DailySheet, MissionsSheet, SwitcherSheet } from './WorldSheets';

let evtN = 0;
const DARK_SCENES = new Set(['moon', 'bedroom', 'lab']);

export default function WorldScreen() {
  const c = useGame(activeCreature);
  if (!c) return null; // App redirects to /adopt when there are no creatures
  return <World c={c} />;
}

function World({ c }: { c: Creature }) {
  const nav = useNavigate();
  const now = useNow(1000);
  const env = useGame((s) => s.environment) as SceneId;
  const inventory = useGame((s) => s.inventory);
  const sp = speciesOf(c);
  const [evt, setEvt] = useState<ReactionEvent | null>(null);
  const [tray, setTray] = useState<'feed' | 'play' | null>(null);
  const [sheet, setSheet] = useState<'daily' | 'missions' | 'switch' | null>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const giftReady = useGame((s) => !s.login.claimedToday);
  const missionsReady = useGame(claimableCount);

  useEffect(() => { startHungerWatch(); }, []);
  useEffect(() => { setEvt(null); setTray(null); }, [c.uid]);

  const napLeft = asleepLeft(c, now);
  const asleep = napLeft > 0;
  // auto wake when the nap finishes
  const waking = useRef(false);
  useEffect(() => {
    if (c.asleepUntil && c.asleepUntil <= now && !waking.current) { waking.current = true; act('wake', () => wake(c.uid)); setTimeout(() => { waking.current = false; }, 1500); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, c.asleepUntil]);

  const recent = evt && now - evt.id < 6000 ? evt : null;
  const mood = asleep ? 'sleepy' : recent ? recent.r.mood : moodFromStats(c);

  function act(kind: ActionKind, fn: () => Reaction, fav?: boolean) {
    const r = fn();
    const id = Math.max(Date.now(), (evtN = evtN + 1));
    setEvt({ id, kind, r, fav: fav && r.ok });
    const snd: Sfx = !r.ok ? (kind === 'pet' ? 'pop' : 'sad') : ({ pet: 'happy', feed: fav ? 'sparkle' : 'pop', play: 'whoosh', train: 'sparkle', sleep: 'sleep', wake: 'happy', talk: 'happy' } as const)[kind];
    sfx(snd);
  }
  const onFeed = (id: string) => { act('feed', () => feed(c.uid, id), sp.favoriteFood === id); const left = (inventory[id] ?? 0) - 1; if (left <= 0 && Object.entries(inventory).filter(([k, n]) => n > 0 && k !== id && FOOD_IDS.has(k)).length === 0) setTray(null); };
  const onPlay = (toy?: string) => { setTray(null); act('play', () => playWith(c.uid, toy)); };

  const palette = SCENE_ART[env]?.palette ?? SCENE_ART.world.palette;
  const dark = DARK_SCENES.has(env);

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-cream">
      <AmbientStyles />
      {/* ------------------------------------------------ scene */}
      <section className="relative" style={{ height: 'calc(var(--sat) + 496px)' }} onClick={() => tray && setTray(null)}>
        <div className="absolute inset-0"><SceneBg scene={env} className="h-full w-full" /></div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_68%,rgba(255,244,200,.55),transparent_70%)]" />
        <Clouds count={4} top={10} spread={26} />
        <Sparkles count={14} color={dark ? '#ffffff' : '#fff6c9'} area={[4, 14, 96, 70]} />
        <Fireflies count={dark ? 12 : 7} color={dark ? '#fff59a' : '#fffbe0'} area={[4, 42, 96, 84]} />
        <NightTint on={asleep} />
        <Meadow ground={palette[2]} density={1.1} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(180deg,transparent,rgba(251,246,234,.95))]" />

        <div className="absolute inset-x-0 top-0 z-30"><TopBar transparent /></div>

        {/* scene HUD row */}
        <div className="absolute inset-x-0 z-20 flex items-start justify-between px-4" style={{ top: 'calc(max(var(--sat), 10px) + 56px)' }}>
          <motion.button whileTap={{ scale: 0.94 }} onClick={(e) => { e.stopPropagation(); sfx('tap'); setSheet('switch'); }} data-testid="switcher"
            className="flex items-center gap-1.5 rounded-full bg-white/80 py-1 pl-1 pr-3 shadow-soft ring-1 ring-white/70 backdrop-blur-md">
            <SwitchAvatars />
            <span className="font-round text-[13px] font-semibold text-forest-800">Switch</span>
          </motion.button>
          <div className="flex gap-2">
            <HudButton icon="Gift" label="Daily gift" testid="open-daily" onClick={() => setSheet('daily')} pulse={giftReady} tone="#ffbf2e" />
            <HudButton icon="Target" label="Missions" testid="open-missions" onClick={() => setSheet('missions')} badge={missionsReady} tone="#4f8f52" />
          </div>
        </div>

        {/* pet */}
        <div className="absolute inset-x-0 bottom-[88px] z-10 flex flex-col items-center">
          <PetStage creature={c} mood={mood} evt={evt} asleep={asleep} size={224} targetRef={targetRef} platform={dark ? '#b9a6ff' : '#fff7d6'}
            onPet={() => act('pet', () => petCreature(c.uid))} />
        </div>
        <div className="absolute inset-x-0 bottom-[46px] z-10 flex justify-center">
          <Nameplate c={c} mood={mood} napLeft={napLeft} />
        </div>
      </section>

      {/* ------------------------------------------------ dock */}
      <div className="relative z-20 -mt-[34px] px-3">
        <ActionDock inventory={inventory} asleep={asleep} napLeft={napLeft} favFood={sp.favoriteFood} petName={c.nickname} petCooldown={petCooldownLeft(c, now)}
          tray={tray} setTray={setTray} targetRef={targetRef}
          onPet={() => { setTray(null); act('pet', () => petCreature(c.uid)); }}
          onFeed={onFeed} onPlay={onPlay}
          onTrain={() => { setTray(null); act('train', () => train(c.uid)); }}
          onSleep={() => { setTray(null); act('sleep', () => sleep(c.uid)); }}
          onWake={() => { setTray(null); act('wake', () => wake(c.uid)); }}
          onTalk={() => { sfx('tap'); nav(R.talk(c.uid)); }} />
      </div>

      {/* ------------------------------------------------ panels */}
      <div className="space-y-4 px-4 pt-4" style={{ paddingBottom: 'calc(var(--sab) + 108px)' }}>
        <Nudge c={c} asleep={asleep} onFeed={() => setTray('feed')} onSleep={() => act('sleep', () => sleep(c.uid))} onPlay={() => setTray('play')} />
        <StatTiles stats={c.stats} />
        <QuickLinks c={c} />
        <TodayRow onDaily={() => setSheet('daily')} onMissions={() => setSheet('missions')} />
        <EventLog now={now} />
      </div>

      <DailySheet open={sheet === 'daily'} onClose={() => setSheet(null)} />
      <MissionsSheet open={sheet === 'missions'} onClose={() => setSheet(null)} />
      <SwitcherSheet open={sheet === 'switch'} onClose={() => setSheet(null)} />
    </div>
  );
}

const FOOD_IDS = new Set(['berry', 'fish', 'honeycake', 'starfruit', 'mushroom', 'crystalcandy']);
const claimableCount = (s: import('../../game/types').SaveState) =>
  s.daily.missions.filter((id) => { const m = MISSION_POOL.find((x) => x.id === id); return m && !s.daily.claimed.includes(id) && (s.daily.progress[id] ?? 0) >= m.target; }).length;

function HudButton({ icon, label, onClick, pulse, badge, tone, testid }: { icon: string; label: string; onClick: () => void; pulse?: boolean; badge?: number; tone: string; testid?: string }) {
  return (
    <motion.button whileTap={{ scale: 0.9 }} aria-label={label} title={label} data-testid={testid} onClick={(e) => { e.stopPropagation(); sfx('tap'); onClick(); }}
      className={cx('relative grid size-11 place-items-center rounded-2xl bg-white/85 shadow-soft ring-1 ring-white/70 backdrop-blur-md', pulse && 'cvw-pulse')} style={{ color: tone }}>
      <Icon name={icon} size={22} />
      {pulse && <span className="absolute -right-1 -top-1 size-3.5 rounded-full bg-magic ring-2 ring-white" />}
      {!!badge && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-magic px-1 font-round text-[11px] font-semibold text-white ring-2 ring-white">{badge}</span>}
    </motion.button>
  );
}

function SwitchAvatars() {
  const list = useGame((s) => [s.activeUid, ...s.creatures.filter((x) => x.uid !== s.activeUid).slice(0, 2).map((x) => x.uid)].join(','));
  const creatures = useGame((s) => s.creatures);
  const ids = list.split(',').filter(Boolean);
  return (
    <span className="flex -space-x-3">
      {ids.map((id, i) => { const cr = creatures.find((x) => x.uid === id); if (!cr) return null; return (
        <span key={id} className="grid size-9 place-items-center overflow-hidden rounded-full bg-[linear-gradient(160deg,#fff,#e3f0dc)] ring-2 ring-white" style={{ zIndex: 5 - i }}>
          <CreatureView creature={cr} size={40} animate={false} aura={false} />
        </span>); })}
    </span>
  );
}

function Nameplate({ c, mood, napLeft }: { c: Creature; mood: keyof typeof MOOD_INFO; napLeft: number }) {
  const need = xpToNext(c.level); const pct = Math.min(1, c.xp / need);
  const mi = MOOD_INFO[mood]; const secs = Math.ceil(napLeft / 1000);
  return (
    <div className="flex items-center gap-2.5 rounded-full bg-white/90 py-1 pl-1 pr-3.5 shadow-[0_10px_26px_-12px_rgba(29,58,34,.6)] ring-1 ring-white backdrop-blur-md">
      <span className="relative grid size-10 place-items-center rounded-full bg-forest-700 font-display text-[17px] text-white" title={`${c.xp}/${need} XP`}>
        {c.level}
        <svg className="absolute -inset-[3px]" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="3" /><circle cx="23" cy="23" r="21" fill="none" stroke="#ffc83d" strokeWidth="3.4" strokeLinecap="round" strokeDasharray={`${pct * 131.9} 200`} transform="rotate(-90 23 23)" /></svg>
      </span>
      <div className="leading-tight">
        <div className="font-display text-[20px] leading-none text-ink" data-testid="pet-name">{c.nickname}</div>
        <div className="mt-0.5 flex items-center gap-1 font-round text-[12px] font-semibold" style={{ color: mi.color }}>
          <Icon name={mi.icon} size={12} />{napLeft > 0 ? `Napping · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : mi.label}
          <span className="text-ink-soft/70">· {c.xp}/{need} XP</span>
        </div>
      </div>
    </div>
  );
}

const TILE = {
  happiness: { label: 'Happy', icon: 'FaceGrinning', bg: '#ffd6e5', fg: '#d94f8a', bar: '#ff7fae' },
  hunger: { label: 'Full', icon: 'Drumstick', bg: '#fff1b8', fg: '#c27a00', bar: '#ffb347' },
  energy: { label: 'Energy', icon: 'Zap', bg: '#cfe6ff', fg: '#2f7fd9', bar: '#5aa7f5' },
  friendship: { label: 'Bond', icon: 'Heart', bg: '#dff5cf', fg: '#3b7341', bar: '#4f8f52' },
} as const;
function StatTiles({ stats }: { stats: PetStats }) {
  return (
    <div className="grid grid-cols-2 gap-2.5" data-testid="stats">
      {(Object.keys(TILE) as (keyof PetStats)[]).map((k) => {
        const t = TILE[k]; const v = Math.round(stats[k]); const low = v < 25 && k !== 'friendship';
        return (
          <div key={k} className="cv-grain rounded-[22px] px-3 py-2.5" style={{ background: t.bg }} data-stat={k} data-value={v}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-round text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                <span className="grid size-6 place-items-center rounded-full bg-white/80" style={{ color: t.fg }}><Icon name={t.icon} size={14} /></span>{t.label}
              </span>
              <motion.span key={v} initial={{ scale: 1.35, color: t.fg }} animate={{ scale: 1, color: low ? '#d9453a' : '#2a2140' }} className="font-display text-[22px] leading-none">{v}</motion.span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/70">
              <motion.div className="h-full rounded-full" initial={false} animate={{ width: `${Math.max(4, v)}%` }} style={{ background: low ? '#ff6b5e' : t.bar }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Nudge({ c, asleep, onFeed, onSleep, onPlay }: { c: Creature; asleep: boolean; onFeed: () => void; onSleep: () => void; onPlay: () => void }) {
  const st = c.stats;
  const n = asleep ? null
    : st.hunger < 30 ? { text: `${c.nickname} looks hungry!`, sub: 'A snack would really help.', icon: 'Drumstick', btn: 'Feed', on: onFeed, bg: '#fff1b8', fg: '#c27a00' }
    : st.energy < 20 ? { text: `${c.nickname} is exhausted.`, sub: 'Time for a cozy nap?', icon: 'Moon', btn: 'Nap', on: onSleep, bg: '#e8dcff', fg: '#5b4fc4' }
    : st.happiness < 30 ? { text: `${c.nickname} feels lonely...`, sub: 'Play together or give some pats.', icon: 'CloudRain', btn: 'Play', on: onPlay, bg: '#cfe6ff', fg: '#2f7fd9' }
    : null;
  return (
    <AnimatePresence>
      {n && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} data-testid="nudge"
          className="flex items-center gap-3 rounded-[22px] p-2.5 pr-3" style={{ background: n.bg }}>
          <span className="cv-float grid size-11 shrink-0 place-items-center rounded-full bg-white" style={{ color: n.fg, animationDuration: '2.4s' }}><Icon name={n.icon} size={22} /></span>
          <div className="min-w-0 flex-1"><div className="font-round text-[15px] font-semibold text-ink">{n.text}</div><div className="text-xs font-bold text-ink-soft">{n.sub}</div></div>
          <motion.button whileTap={{ scale: 0.92 }} onClick={() => { sfx('tap'); n.on(); }} className="h-9 rounded-2xl bg-white px-3.5 font-round text-sm font-semibold shadow-soft" style={{ color: n.fg }}>{n.btn}</motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function QuickLinks({ c }: { c: Creature }) {
  const nav = useNavigate();
  const info = useGame((s) => ({
    eggs: s.eggs.length, ready: s.eggs.filter((e) => e.warmth >= e.need).length, seen: seenCount(s),
    regions: Object.values(s.regions).filter((r) => r.unlocked).length, evo: evolveStatus(s, c).ready, canEvo: evolveStatus(s, c).canEvolve,
  }));
  const links = [
    { to: R.explore, label: 'Explore', sub: `${info.regions}/6 regions`, icon: 'Compass', bg: '#dff5cf', fg: '#3b7341' },
    { to: R.collection, label: 'Collection', sub: `${info.seen}/${SPECIES.length} found`, icon: 'BookOpen', bg: '#cfe6ff', fg: '#2f7fd9' },
    { to: R.creator, label: 'Creator', sub: 'Dream one up', icon: 'WandSparkles', bg: '#e8dcff', fg: '#7a52d6' },
    { to: R.evolve(c.uid), label: 'Evolution', sub: info.evo ? 'Ready!' : info.canEvo ? 'In progress' : 'Final form', icon: 'Sparkles', bg: '#ffd6e5', fg: '#d94f8a', hot: info.evo },
    { to: R.games, label: 'Mini-games', sub: 'Win coins', icon: 'Gamepad2', bg: '#fff1b8', fg: '#c27a00' },
    { to: R.hatchery, label: 'Hatchery', sub: info.ready ? `${info.ready} ready!` : info.eggs ? `${info.eggs} warming` : 'No eggs yet', icon: 'Egg', bg: '#ffd9c7', fg: '#c2611a', hot: info.ready > 0 },
  ];
  return (
    <div>
      <div className="mb-2 flex items-end justify-between px-1"><h2 className="font-display text-[22px] leading-none text-ink">Adventures</h2></div>
      <div className="grid grid-cols-3 gap-2.5">
        {links.map((l) => (
          <motion.button key={l.label} whileTap={{ scale: 0.93 }} onClick={() => { sfx('tap'); nav(l.to); }} data-testid={`go-${l.label.toLowerCase()}`}
            className="relative flex flex-col items-center gap-1.5 rounded-[22px] bg-white px-1 pb-2.5 pt-3 shadow-soft ring-1 ring-black/5">
            <span className="grid size-13 place-items-center rounded-full" style={{ background: l.bg, color: l.fg, width: 52, height: 52, boxShadow: 'inset 0 -3px 0 rgba(0,0,0,.06)' }}><Icon name={l.icon} size={24} /></span>
            <span className="font-round text-[13.5px] font-semibold leading-none text-ink">{l.label}</span>
            <span className={cx('font-round text-[11px] font-semibold leading-none', l.hot ? 'text-magic' : 'text-ink-soft')}>{l.sub}</span>
            {l.hot && <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-magic ring-2 ring-white" />}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function TodayRow({ onDaily, onMissions }: { onDaily: () => void; onMissions: () => void }) {
  const { claimed, streak, done, total, ready } = useGame((s) => ({
    claimed: s.login.claimedToday, streak: s.login.streak, total: s.daily.missions.length,
    done: s.daily.claimed.length, ready: claimableCount(s),
  }));
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <motion.button whileTap={{ scale: 0.96 }} onClick={() => { sfx('tap'); onDaily(); }}
        className={cx('relative overflow-hidden rounded-[22px] p-3 text-left', claimed ? 'bg-white ring-1 ring-black/5' : 'bg-[linear-gradient(140deg,#ffe27a,#ffbf2e)] shadow-[0_5px_0_0_#c48a00]')}>
        <span className={cx('grid size-10 place-items-center rounded-2xl', claimed ? 'bg-butter text-[#c27a00]' : 'cvw-pulse bg-white text-[#e07a1a]')}><Icon name="Gift" size={22} /></span>
        <div className="mt-2 font-display text-[17px] leading-none text-ink">{claimed ? 'Gift claimed' : 'Daily gift!'}</div>
        <div className="mt-1 font-round text-xs font-semibold text-ink-soft">{streak}-day streak</div>
        {!claimed && <Sparkles count={5} color="#ffffff" area={[50, 5, 95, 60]} seed={9} />}
      </motion.button>
      <motion.button whileTap={{ scale: 0.96 }} onClick={() => { sfx('tap'); onMissions(); }} className="relative rounded-[22px] bg-forest-700 p-3 text-left text-white shadow-[0_5px_0_0_#1d3a22]">
        <span className="grid size-10 place-items-center rounded-2xl bg-white/15"><Icon name="Target" size={22} /></span>
        <div className="mt-2 font-display text-[17px] leading-none">Missions</div>
        <div className="mt-1.5 flex items-center gap-1.5">
          {Array.from({ length: total }).map((_, i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < done ? 'bg-gold' : 'bg-white/25')} />)}
          <span className="font-round text-xs font-semibold text-white/85">{done}/{total}</span>
        </div>
        {ready > 0 && <span className="absolute right-2.5 top-2.5 rounded-full bg-magic px-2 py-0.5 font-round text-[11px] font-semibold">{ready} to claim</span>}
      </motion.button>
    </div>
  );
}

function EventLog({ now }: { now: number }) {
  const log = useGame((s) => s.log.slice(0, 5));
  return (
    <div className="cv-grain rounded-[24px] bg-paper p-3.5 shadow-soft">
      <div className="mb-2 flex items-center gap-2"><Icon name="ScrollText" size={18} className="text-forest-600" /><h2 className="font-display text-lg leading-none text-ink">Recent moments</h2></div>
      {log.length === 0 ? <p className="text-sm font-bold text-ink-soft">Your story starts now. Every hug, snack and adventure lands here.</p> : (
        <ul className="space-y-1.5">
          {log.map((l, i) => (
            <motion.li key={l.at + l.text} initial={i === 0 ? { opacity: 0, x: -8 } : false} animate={{ opacity: 1, x: 0 }} className="flex items-start gap-2 text-[13.5px] font-bold text-ink">
              <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: ['#ff8fb8', '#ffbf2e', '#5aa7f5', '#4f8f52', '#9b7bff'][i % 5] }} />
              <span className="min-w-0 flex-1">{l.text}</span>
              <span className="shrink-0 font-round text-[11px] font-semibold text-ink-soft">{timeAgo(l.at, now)}</span>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}

