// PROFILE — keeper card, journey stats, collection, adopt-another, home environment, wardrobe, settings, data, AI.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useGame, exportSave, importSave, resetSave, flushSave, toast } from '../../game/store';
import { activeCreature, keeperLevel, seenCount, ownedCount, speciesOf } from '../../game/selectors';
import { setProfileName, setEnvironment, equipAccessory, setSetting } from '../../game/actions/progression';
import { EXTRA_STARTER_COST, startHungerWatch } from '../../game/actions/care';
import { ENVIRONMENTS, ITEMS } from '../../game/data/world';
import { SPECIES } from '../../game/data/species';
import { aiStatus } from '../../ai/client';
import type { AiStatus } from '../../ai/contract';
import type { CounterKey, Settings } from '../../game/types';
import { CreatureView } from '../../art/CreatureArt';
import { SceneBg, type SceneId } from '../../art/SceneBg';
import { ItemIcon } from '../../art/ItemIcon';
import { AiBadge, Button, Sheet, cx } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { sfx } from '../../ui/sfx';
import { R } from '../../routes';
import { AmbientStyles, Sparkles } from '../world/Ambient';

const ACCESSORIES = ITEMS.filter((i) => i.kind === 'accessory');
const JOURNEY: { key: CounterKey; label: string; icon: string; tone: string; fg: string }[] = [
  { key: 'fed', label: 'Meals', icon: 'Cookie', tone: '#fff1b8', fg: '#c27a00' },
  { key: 'petted', label: 'Pats', icon: 'HandHeart', tone: '#ffd6e5', fg: '#d94f8a' },
  { key: 'played', label: 'Games', icon: 'Volleyball', tone: '#cfe6ff', fg: '#2f7fd9' },
  { key: 'trained', label: 'Training', icon: 'Dumbbell', tone: '#ffd9c7', fg: '#c2611a' },
  { key: 'explored', label: 'Expeditions', icon: 'Compass', tone: '#dff5cf', fg: '#3b7341' },
  { key: 'chatted', label: 'Chats', icon: 'MessageCircleHeart', tone: '#e8dcff', fg: '#7a52d6' },
  { key: 'eggsHatched', label: 'Hatched', icon: 'Egg', tone: '#d6f6f8', fg: '#2f8a8a' },
  { key: 'evolved', label: 'Evolved', icon: 'Sparkles', tone: '#ffe3c2', fg: '#b8741a' },
  { key: 'minigames', label: 'Arcade', icon: 'Gamepad2', tone: '#e6e1ff', fg: '#5b4fc4' },
];

export default function ProfileScreen() {
  useEffect(() => { startHungerWatch(); }, []);
  return (
    <div className="space-y-5">
      <AmbientStyles />
      <KeeperCard />
      <Journey />
      <CollectionCard />
      <AdoptAnother />
      <EnvironmentPicker />
      <Wardrobe />
      <SettingsPanel />
      <DataPanel />
      <AccountPanel />
      <AiPanel />
      <p className="pb-2 text-center font-round text-xs font-semibold text-ink-soft/70">CREATUREVERSE · made with love for keepers everywhere</p>
    </div>
  );
}

function Section({ title, icon, children, action }: { title: string; icon: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section>
      <div className="mb-2.5 flex items-center gap-2 px-1">
        <span className="grid size-8 place-items-center rounded-xl bg-forest-100 text-forest-700"><Icon name={icon} size={17} /></span>
        <h2 className="flex-1 font-display text-[21px] leading-none text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------- keeper
function KeeperCard() {
  const { name, xp, createdAt, streak, coins, gems, count } = useGame((s) => ({ name: s.playerName, xp: s.playerXp, createdAt: s.createdAt, streak: s.login.streak, coins: s.coins, gems: s.gems, count: s.creatures.length }));
  const pet = useGame(activeCreature);
  const k = keeperLevel(xp);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(name);
  const save = () => { setProfileName(draft); setEdit(false); sfx('pop'); };
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(150deg,#3b7341_0%,#2f5d34_45%,#1d3a22_100%)] p-5 text-white shadow-soft">
      <Sparkles count={10} color="#ffe27a" area={[50, 4, 98, 60]} seed={44} />
      <div className="absolute -right-10 -top-10 size-48 rounded-full bg-[radial-gradient(circle,rgba(255,226,122,.35),transparent_70%)]" />
      <div className="relative flex items-center gap-4">
        <div className="relative grid size-[88px] shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_40%,#fff,#e3f0dc)] ring-4 ring-[#ffc83d]">
          {pet && <CreatureView creature={pet} size={84} />}
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-gold px-2 py-0.5 font-display text-[13px] leading-none text-[#5a3b00] shadow">Lv {k.level}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-round text-[11px] font-semibold uppercase tracking-[.18em] text-[#ffe27a]">Keeper</div>
          {edit ? (
            <div className="mt-1 flex items-center gap-1.5">
              <input autoFocus value={draft} maxLength={24} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} data-testid="profile-name-input"
                className="h-10 min-w-0 flex-1 rounded-xl bg-white px-3 font-round text-[17px] font-semibold text-ink outline-none" />
              <button aria-label="Save name" onClick={save} className="grid size-10 place-items-center rounded-xl bg-gold text-[#5a3b00]"><Icon name="Check" size={20} /></button>
            </div>
          ) : (
            <button onClick={() => { setDraft(name); setEdit(true); sfx('tap'); }} className="group mt-0.5 flex max-w-full items-center gap-2 text-left" data-testid="profile-name">
              <span className="truncate font-display text-[30px] leading-none">{name}</span>
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/15"><Icon name="Pencil" size={14} /></span>
            </button>
          )}
          <div className="mt-2 flex items-center gap-2">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/20"><motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#ffe27a,#ffbf2e)]" initial={{ width: 0 }} animate={{ width: `${(k.into / k.need) * 100}%` }} /></div>
            <span className="font-round text-[11px] font-semibold text-white/80">{k.into}/{k.need}</span>
          </div>
        </div>
      </div>
      <div className="relative mt-4 grid grid-cols-4 gap-2">
        <Mini icon="Flame" value={`${streak}d`} label="Streak" />
        <Mini icon="PawPrint" value={count} label="Friends" />
        <Mini icon="Coins" value={coins >= 10000 ? `${Math.round(coins / 1000)}k` : coins} label="Coins" />
        <Mini icon="Gem" value={gems} label="Gems" />
      </div>
      <div className="relative mt-3 flex items-center gap-1.5 text-[12px] font-bold text-white/70"><Icon name="CalendarDays" size={13} />Keeper since {new Date(createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    </div>
  );
}
function Mini({ icon, value, label }: { icon: string; value: ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-white/12 px-1 py-2 text-center ring-1 ring-white/10">
      <div className="flex items-center justify-center gap-1 font-display text-[18px] leading-none"><Icon name={icon} size={14} className="text-[#ffe27a]" />{value}</div>
      <div className="mt-1 text-[10.5px] font-extrabold uppercase tracking-wider text-white/65">{label}</div>
    </div>
  );
}

function Journey() {
  const counters = useGame((s) => s.counters);
  return (
    <Section title="Your journey" icon="Footprints">
      <div className="grid grid-cols-3 gap-2">
        {JOURNEY.map((j) => (
          <div key={j.key} className="rounded-[20px] px-2 py-2.5 text-center" style={{ background: j.tone }}>
            <div className="mx-auto grid size-8 place-items-center rounded-full bg-white/80" style={{ color: j.fg }}><Icon name={j.icon} size={16} /></div>
            <div className="mt-1 font-display text-[22px] leading-none text-ink" data-testid={`counter-${j.key}`}>{counters[j.key] ?? 0}</div>
            <div className="mt-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-ink-soft">{j.label}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function CollectionCard() {
  const nav = useNavigate();
  const { seen, owned } = useGame((s) => ({ seen: seenCount(s), owned: ownedCount(s) }));
  const total = SPECIES.length;
  const pct = seen / total;
  return (
    <motion.button whileTap={{ scale: 0.98 }} onClick={() => { sfx('tap'); nav(R.collection); }} className="flex w-full items-center gap-4 rounded-[28px] bg-sky p-4 text-left shadow-soft">
      <div className="relative grid size-[74px] shrink-0 place-items-center">
        <svg viewBox="0 0 80 80" className="absolute inset-0"><circle cx="40" cy="40" r="33" fill="#fff" /><circle cx="40" cy="40" r="33" fill="none" stroke="#bcd9ff" strokeWidth="8" /><circle cx="40" cy="40" r="33" fill="none" stroke="#2f7fd9" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${pct * 207} 300`} transform="rotate(-90 40 40)" /></svg>
        <span className="relative font-display text-[20px] text-ink">{Math.round(pct * 100)}%</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-display text-[20px] leading-none text-ink">Creature collection</div>
        <div className="mt-1.5 text-[13px] font-bold text-ink-soft">{seen} of {total} species discovered · {owned} befriended</div>
        <div className="mt-2 inline-flex items-center gap-1 font-round text-sm font-semibold text-[#2f7fd9]">Open the encyclopedia <Icon name="ChevronRight" size={16} /></div>
      </div>
    </motion.button>
  );
}

function AdoptAnother() {
  const nav = useNavigate();
  const coins = useGame((s) => s.coins);
  const ok = coins >= EXTRA_STARTER_COST;
  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#fff1b8,#ffd9c7)] p-4 shadow-soft">
      <div className="grid size-14 shrink-0 place-items-center rounded-full bg-white text-[#e07a1a] shadow-sm"><Icon name="Egg" size={28} /></div>
      <div className="min-w-0 flex-1">
        <div className="font-display text-[19px] leading-none text-ink">Adopt another starter</div>
        <div className="mt-1 text-[12.5px] font-bold text-ink-soft">{ok ? `Welcome a new baby for ${EXTRA_STARTER_COST} coins.` : `Costs ${EXTRA_STARTER_COST} coins — you have ${coins}.`}</div>
      </div>
      <Button size="sm" variant="gold" disabled={!ok} onClick={() => nav(R.adopt)} data-testid="adopt-another"><Icon name="Coins" size={14} />{EXTRA_STARTER_COST}</Button>
    </div>
  );
}

// ---------------------------------------------------------------- environment + wardrobe
function EnvironmentPicker() {
  const { env, unlocked, xp } = useGame((s) => ({ env: s.environment, unlocked: s.unlocked.environments, xp: s.playerXp }));
  const lvl = keeperLevel(xp).level;
  return (
    <Section title="Home scene" icon="Palette">
      <div className="grid grid-cols-2 gap-2.5">
        {ENVIRONMENTS.map((e) => {
          const open = unlocked.includes(e.id) || lvl >= e.unlock.level; const on = env === e.id;
          return (
            <motion.button key={e.id} whileTap={open ? { scale: 0.95 } : undefined} data-testid={`env-${e.id}`}
              onClick={() => { if (!open) { sfx('error'); toast('Locked', `Reach keeper level ${e.unlock.level} to unlock ${e.name}.`, 'warn', 'Lock'); return; } sfx('pop'); setEnvironment(e.id); }}
              className={cx('relative overflow-hidden rounded-[22px] text-left ring-[3px] transition-shadow', on ? 'ring-forest-600 shadow-[0_6px_0_0_#24482a]' : 'ring-transparent shadow-soft')}>
              <div className="h-[92px] w-full"><SceneBg scene={e.id as SceneId} className="h-full w-full" ambient={false} /></div>
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-2">
                <span className="min-w-0 flex-1 truncate font-round text-[13.5px] font-semibold text-ink">{e.name}</span>
                {on && <span className="grid size-5 place-items-center rounded-full bg-forest-600 text-white"><Icon name="Check" size={12} /></span>}
              </div>
              {!open && (
                <div className="absolute inset-0 grid place-items-center bg-forest-900/55 backdrop-blur-[2px]">
                  <div className="flex flex-col items-center gap-1 text-white"><span className="grid size-9 place-items-center rounded-full bg-white/20"><Icon name="Lock" size={18} /></span><span className="font-round text-xs font-semibold">Keeper Lv {e.unlock.level}</span></div>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </Section>
  );
}

function Wardrobe() {
  const nav = useNavigate();
  const pet = useGame(activeCreature);
  const inv = useGame((s) => s.inventory);
  if (!pet) return null;
  const sp = speciesOf(pet);
  const on = pet.equipped[0];
  return (
    <Section title="Wardrobe" icon="Shirt" action={<button onClick={() => { sfx('tap'); nav(R.shop); }} className="font-round text-sm font-semibold text-forest-600">Shop</button>}>
      <div className="flex gap-3 rounded-[28px] bg-rose p-3 shadow-soft">
        <div className="relative grid w-[124px] shrink-0 place-items-center rounded-[22px] bg-[radial-gradient(circle_at_50%_60%,#fff,#ffd6e5_80%)]">
          <div className="cv-bob"><CreatureView creature={pet} size={112} /></div>
          <span className="absolute bottom-1.5 max-w-[110px] truncate rounded-full bg-white px-2 py-0.5 font-round text-[11px] font-semibold text-ink shadow-sm">{pet.nickname} · {sp.name}</span>
        </div>
        <div className="grid flex-1 grid-cols-3 gap-1.5">
          {ACCESSORIES.map((a) => {
            const have = (inv[a.id] ?? 0) > 0; const wearing = on === a.id;
            return (
              <motion.button key={a.id} whileTap={{ scale: 0.9 }} title={a.name} data-testid={`wear-${a.id}`}
                onClick={() => { if (!have) { sfx('tap'); nav(R.shop); return; } sfx('pop'); equipAccessory(pet.uid, a.id); }}
                className={cx('relative grid aspect-square place-items-center rounded-2xl', wearing ? 'bg-forest-700 ring-2 ring-forest-700' : have ? 'bg-white' : 'bg-white/45')}>
                <span className={cx(!have && 'opacity-40 grayscale')}><ItemIcon id={a.id} size={34} /></span>
                {!have && <span className="absolute bottom-0.5 font-round text-[9.5px] font-semibold text-ink-soft">{a.price}</span>}
                {wearing && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-gold text-[#5a3b00] ring-2 ring-rose"><Icon name="Check" size={11} /></span>}
              </motion.button>
            );
          })}
        </div>
      </div>
      <p className="mt-1.5 px-1 text-[11.5px] font-bold text-ink-soft">Tap an accessory to put it on {pet.nickname} (one at a time). Faded ones are in the shop.</p>
    </Section>
  );
}

// ---------------------------------------------------------------- settings
function Toggle({ on, onChange, label, sub, icon, testid }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: ReactNode; icon: string; testid?: string }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => { onChange(!on); sfx('tap'); }} data-testid={testid} className="flex w-full items-center gap-3 px-3 py-3 text-left">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-forest-100 text-forest-700"><Icon name={icon} size={19} /></span>
      <span className="min-w-0 flex-1"><span className="block font-round text-[15px] font-semibold text-ink">{label}</span>{sub && <span className="block text-[12px] font-bold leading-snug text-ink-soft">{sub}</span>}</span>
      <span className={cx('relative h-8 w-[52px] shrink-0 rounded-full transition-colors', on ? 'bg-forest-600' : 'bg-black/15')}>
        <motion.span className="absolute top-1 size-6 rounded-full bg-white shadow" animate={{ left: on ? 24 : 4 }} transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
      </span>
    </button>
  );
}

function SettingsPanel() {
  const st = useGame((s) => s.settings);
  const [perm, setPerm] = useState<string>(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSetting(k, v);
  const onNotif = async (v: boolean) => {
    set('notifications', v);
    if (v && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try { const p = await Notification.requestPermission(); setPerm(p); if (p === 'granted') toast('Notifications on', 'We’ll ping you if your pet gets hungry.', 'good', 'Bell'); } catch { /* ignore */ }
    }
  };
  const permText = perm === 'granted' ? 'Browser permission granted.' : perm === 'denied' ? 'Blocked in browser settings — allow notifications for this site to use it.' : perm === 'unsupported' ? 'This browser does not support notifications.' : 'The browser will ask for permission.';
  return (
    <Section title="Settings" icon="Settings">
      <div className="divide-y divide-black/5 overflow-hidden rounded-[26px] bg-paper shadow-soft ring-1 ring-black/5">
        <Toggle icon="Volume2" label="Sound effects" sub="Taps, pops and happy chimes" on={st.sound} onChange={(v) => set('sound', v)} testid="toggle-sound" />
        <Toggle icon="EighthNotes" label="Music" sub="Gentle ambient chimes" on={st.music} onChange={(v) => set('music', v)} testid="toggle-music" />
        <Toggle icon="PersonArmsSpread" label="Reduced motion" sub="Calmer screens, fewer animations" on={st.reducedMotion} onChange={(v) => set('reducedMotion', v)} testid="toggle-motion" />
        <Toggle icon={st.notifications ? 'Bell' : 'BellOff'} label="Hungry-pet alerts" on={st.notifications} onChange={onNotif} testid="toggle-notif"
          sub={<>Shows a notification when your companion gets hungry while this tab is in the background. <b>Only works while the game is open in a tab</b> — no push server. {st.notifications && permText}</>} />
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------- data
function DataPanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState('');
  const nav = useNavigate();
  const doExport = () => {
    flushSave();
    const blob = new Blob([exportSave()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `creatureverse-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    sfx('coin'); setMsg({ ok: true, text: 'Save downloaded. Keep it somewhere safe!' });
  };
  const onFile = async (f?: File | null) => {
    if (!f) return;
    if (f.size > 5_000_000) { setMsg({ ok: false, text: 'That file is too big to be a CREATUREVERSE save.' }); sfx('error'); return; }
    const text = await f.text();
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { setMsg({ ok: false, text: `“${f.name}” is not valid JSON.` }); sfx('error'); return; }
    const p = parsed as { creatures?: unknown; inventory?: unknown };
    if (!p || typeof p !== 'object' || !Array.isArray(p.creatures) || (p.inventory != null && typeof p.inventory !== 'object')) { setMsg({ ok: false, text: 'This JSON is not a CREATUREVERSE save (no creatures list found).' }); sfx('error'); return; }
    if (importSave(text)) { setMsg({ ok: true, text: `Imported ${p.creatures.length} creature${p.creatures.length === 1 ? '' : 's'}. Welcome back!` }); sfx('sparkle'); }
    else { setMsg({ ok: false, text: 'Import failed — the save could not be read.' }); sfx('error'); }
    if (fileRef.current) fileRef.current.value = '';
  };
  return (
    <Section title="Your data" icon="HardDrive">
      <div className="rounded-[26px] bg-paper p-3.5 shadow-soft ring-1 ring-black/5">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="soft" icon="Download" onClick={doExport} data-testid="export-save">Export</Button>
          <Button variant="soft" icon="Upload" onClick={() => fileRef.current?.click()} data-testid="import-save">Import</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" data-testid="import-file" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {msg && <div className={cx('mt-2.5 flex items-start gap-2 rounded-2xl px-3 py-2 text-[13px] font-bold', msg.ok ? 'bg-mint text-forest-800' : 'bg-[#ffe1dc] text-[#a3322a]')} data-testid="data-msg">
          <Icon name={msg.ok ? 'Check' : 'Info'} size={16} className="mt-px shrink-0" />{msg.text}</div>}
        <Button variant="danger" icon="Trash" className="mt-2.5 w-full" onClick={() => { setTyped(''); setConfirm(true); }} data-testid="reset-save">Reset game…</Button>
      </div>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Start over?">
        <p className="text-[15px] font-bold text-ink-soft">This erases every creature, item, coin and memory on this device. It can&rsquo;t be undone — export a backup first if you might want it back.</p>
        <label className="mt-4 block font-round text-xs font-semibold uppercase tracking-wider text-[#a3322a]" htmlFor="reset-confirm">Type RESET to confirm</label>
        <input id="reset-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} data-testid="reset-confirm" className="mt-1.5 h-12 w-full rounded-2xl bg-white px-3 font-round text-lg font-semibold uppercase text-ink outline-none ring-2 ring-[#ffd3cc] focus:ring-[#e0665a]" />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="soft" onClick={() => setConfirm(false)}>Keep playing</Button>
          <Button variant="danger" icon="Trash" disabled={typed.trim().toUpperCase() !== 'RESET'} data-testid="reset-go" onClick={() => { resetSave(); setConfirm(false); nav(R.adopt); }}>Erase all</Button>
        </div>
      </Sheet>
    </Section>
  );
}

function AccountPanel() {
  const name = useGame((s) => s.playerName);
  return (
    <Section title="Account" icon="UserRound">
      <div className="flex items-start gap-3 rounded-[26px] bg-butter p-4 shadow-soft">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-[#c27a00]"><Icon name="ShieldCheck" size={20} /></span>
        <div className="text-[13.5px] font-bold leading-snug text-ink-soft">
          Playing as <b className="text-ink">{name}</b>. Progress is stored locally in this browser on this device — there&rsquo;s no cloud account or sign-in.
          Use <b className="text-ink">Export</b> to back up or move your save to another device.
        </div>
      </div>
    </Section>
  );
}

function AiPanel() {
  const [st, setSt] = useState<AiStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const check = (force = false) => { setBusy(true); aiStatus(force).then((s) => { setSt(s); setBusy(false); }); };
  useEffect(() => { check(); }, []);
  const live = !!st?.text;
  return (
    <Section title="AI features" icon="Bot" action={<button onClick={() => { sfx('tap'); check(true); }} className="flex items-center gap-1 font-round text-sm font-semibold text-forest-600"><Icon name="RotateCcw" size={14} className={busy ? 'cv-spin-slow' : ''} />Recheck</button>}>
      <div className="rounded-[26px] bg-lilac p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          {st ? <AiBadge live={live} /> : <span className="font-round text-sm font-semibold text-ink-soft">Checking…</span>}
          {st && <AiBadge live={!!st.image} label={st.image ? 'AI artwork on' : 'AI artwork off'} />}
        </div>
        <div className="mt-2.5 text-[13px] font-bold leading-snug text-ink-soft">
          {!st ? '' : !st.reachable ? 'The AI helper server isn’t running, so pet chat and the creature creator use built-in local replies.'
            : live ? `Pet chat and creature ideas use ${st.textModel ?? 'a live model'}.${st.image ? ` Portraits use ${st.imageModel}.` : ''}`
            : 'The server is running but no API keys are set, so everything uses local fallbacks.'}
        </div>
        {!live && (
          <ol className="mt-3 space-y-1.5 text-[13px] font-bold text-ink">
            <li className="flex gap-2"><Step n={1} />Copy <Code>.env.example</Code> to <Code>.env</Code></li>
            <li className="flex gap-2"><Step n={2} /><span>Add <Code>ANTHROPIC_API_KEY</Code> (chat + creature text) and/or <Code>GEMINI_API_KEY</Code> (artwork)</span></li>
            <li className="flex gap-2"><Step n={3} /><span>Run <Code>npm run server</Code>, then tap Recheck</span></li>
          </ol>
        )}
      </div>
    </Section>
  );
}
const Step = ({ n }: { n: number }) => <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white font-round text-[11px] font-semibold text-[#7a52d6]">{n}</span>;
const Code = ({ children }: { children: ReactNode }) => <code className="rounded-md bg-white/80 px-1 py-px font-mono text-[12px] text-[#5b3fb0]">{children}</code>;
