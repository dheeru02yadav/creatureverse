// Shared bits for package D screens (creatures / talk / collection). Phone-only layouts.
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Element, Mood, Creature, SaveState } from '../../game/types';
import { ELEMENT_INFO, SPECIES_BY_ID, ELEMENTS } from '../../game/data/species';
import { Icon } from '../../ui/Icon';
import { cx } from '../../ui/kit';
import { sfx } from '../../ui/sfx';

/** Soft painted backdrop per element (used behind creatures). */
export const ELEMENT_BG: Record<Element, string> = {
  flame: 'radial-gradient(120% 95% at 50% 15%, #fff7ea 0%, #ffdcc0 52%, #ffb488 100%)',
  tide: 'radial-gradient(120% 95% at 50% 15%, #f1fdff 0%, #c4eff3 52%, #86d6e2 100%)',
  leaf: 'radial-gradient(120% 95% at 50% 15%, #f8ffec 0%, #d6efc2 52%, #a2d68c 100%)',
  crystal: 'radial-gradient(120% 95% at 50% 15%, #fbf7ff 0%, #e2d6ff 52%, #bea9ff 100%)',
  cloud: 'radial-gradient(120% 95% at 50% 15%, #f7fbff 0%, #d6eaff 52%, #a6cdff 100%)',
  moon: 'radial-gradient(120% 95% at 50% 15%, #f1ecff 0%, #c8bbf6 52%, #8a7ad8 100%)',
};
/** Deeper ground tone per element (floor ellipse / ribbons). */
export const ELEMENT_DEEP: Record<Element, string> = { flame: '#e56a35', tide: '#1f9fb3', leaf: '#4f9a42', crystal: '#7f62e6', cloud: '#3f8ee6', moon: '#4d3fb3' };

export const MOOD_INFO: Record<Mood, { label: string; icon: string; color: string }> = {
  happy: { label: 'Happy', icon: 'Smile', color: '#e0679a' },
  excited: { label: 'Excited', icon: 'PartyPopper', color: '#e08a00' },
  sleepy: { label: 'Sleepy', icon: 'Moon', color: '#6b5bd6' },
  sad: { label: 'A bit sad', icon: 'Frown', color: '#4f7fc9' },
  curious: { label: 'Curious', icon: 'Search', color: '#2f9d8f' },
  proud: { label: 'Proud', icon: 'Award', color: '#c47a00' },
  affectionate: { label: 'Loving', icon: 'Heart', color: '#e0457f' },
  neutral: { label: 'Calm', icon: 'Meh', color: '#6f7a6f' },
  hungry: { label: 'Hungry', icon: 'Cookie', color: '#d9782a' },
};

/** Twinkling sparkle glyphs scattered over a box (pure CSS animation; disabled under reduced motion). */
export function Sparkles({ count = 7, color = '#fff', seed = 3, className }: { count?: number; color?: string; seed?: number; className?: string }) {
  const pts = Array.from({ length: count }, (_, i) => {
    const a = Math.sin((i + 1) * 12.9898 * seed) * 43758.5453;
    const b = Math.sin((i + 1) * 78.233 * seed) * 12543.123;
    return { x: (a - Math.floor(a)) * 92 + 4, y: (b - Math.floor(b)) * 80 + 6, s: 8 + ((i * 7) % 9), d: (i * 0.37) % 2.4 };
  });
  return (
    <div className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {pts.map((p, i) => (
        <span key={i} className="cv-twinkle absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.d}s`, color }}>
          <svg width={p.s} height={p.s} viewBox="0 0 10 10"><path d="M5 0 L6.1 3.9 L10 5 L6.1 6.1 L5 10 L3.9 6.1 L0 5 L3.9 3.9 Z" fill="currentColor" /></svg>
        </span>
      ))}
    </div>
  );
}

/** Circular progress ring. */
export function ProgressRing({ value, size = 96, stroke = 10, color = '#ffc83d', track = 'rgba(255,255,255,.18)', children, gradient }:
  { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; gradient?: [string, string] }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const id = `pr${size}${stroke}${color.replace('#', '')}`;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        {gradient && <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={gradient[0]} /><stop offset="1" stopColor={gradient[1]} /></linearGradient></defs>}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={gradient ? `url(#${id})` : color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}

/** Thin stat bar with an icon (cards). */
export function MiniStat({ icon, value, color }: { icon: string; value: number; color: string }) {
  const low = value < 25;
  return (
    <div className="flex items-center gap-1.5">
      <Icon name={icon} size={12} style={{ color: low ? '#e0483c' : color }} />
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/8">
        <div className="h-full rounded-full" style={{ width: `${Math.max(4, value)}%`, background: low ? '#ff6b5e' : color }} />
      </div>
    </div>
  );
}

/** Pastel round filter "category" circles like the reference (All + elements). */
export function ElementFilter({ value, onChange, counts }: { value: Element | 'all'; onChange: (v: Element | 'all') => void; counts?: Partial<Record<Element | 'all', number>> }) {
  const opts: (Element | 'all')[] = ['all', ...ELEMENTS];
  return (
    <div className="cv-noscroll -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
      {opts.map((o) => {
        const on = value === o;
        const info = o === 'all' ? { name: 'All', icon: 'LayoutGrid', soft: '#e3f0dc', color: '#2f5d34' } : ELEMENT_INFO[o];
        return (
          <motion.button key={o} whileTap={{ scale: 0.9 }} onClick={() => { sfx('tap'); onChange(o); }} aria-pressed={on} aria-label={info.name}
            className="flex shrink-0 flex-col items-center gap-1">
            <span className={cx('relative grid size-[52px] place-items-center rounded-full transition-colors', on ? 'text-white shadow-[0_6px_14px_-6px_rgba(29,58,34,.7)]' : '')}
              style={{ background: on ? (o === 'all' ? '#2f5d34' : info.color) : info.soft, color: on ? '#fff' : info.color }}>
              <Icon name={info.icon} size={22} />
              {counts?.[o] != null && <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-white px-1 font-round text-[10px] font-bold text-ink shadow-sm ring-1 ring-black/5">{counts[o]}</span>}
            </span>
            <span className={cx('font-round text-[12px] font-semibold', on ? 'text-ink' : 'text-ink-soft')}>{info.name}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** Pill-styled native select (phone friendly). */
export function PillSelect<T extends string>({ label, value, options, onChange, icon }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; icon?: string }) {
  const cur = options.find((o) => o.v === value);
  return (
    <label className="relative flex h-10 min-w-0 flex-1 items-center gap-1.5 rounded-2xl bg-white px-3 font-round text-[13px] font-semibold text-ink shadow-soft ring-1 ring-black/5">
      {icon && <Icon name={icon} size={15} className="shrink-0 text-forest-600" />}
      <span className="truncate"><span className="text-ink-soft">{label}: </span>{cur?.label}</span>
      <Icon name="ChevronDown" size={15} className="ml-auto shrink-0 text-ink-soft" />
      <select aria-label={label} value={value} onChange={(e) => { sfx('tap'); onChange(e.target.value as T); }} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Human readable origin of an owned creature (custom/fused shows creator/fusion + parents). */
export function originInfo(c: Creature, s: Pick<SaveState, 'creatures'>): { icon: string; label: string; detail?: string } {
  if (c.custom?.origin === 'fusion') {
    const nameOf = (id: string) => s.creatures.find((x) => x.uid === id)?.nickname ?? SPECIES_BY_ID[id]?.name ?? id;
    const p = c.custom.parents;
    return { icon: 'Combine', label: 'Fusion hybrid', detail: p ? `Fused from ${nameOf(p[0])} + ${nameOf(p[1])}` : 'Born in the Fusion Lab' };
  }
  if (c.custom) return { icon: 'WandSparkles', label: 'Original creation', detail: c.custom.aiText ? 'Designed with live AI in the Creator' : 'Designed in the Creature Creator' };
  const map: Record<Creature['origin'], [string, string]> = {
    starter: ['Heart', 'First companion'], wild: ['Compass', 'Befriended in the wild'], egg: ['Egg', 'Hatched from an egg'],
    created: ['WandSparkles', 'Original creation'], fusion: ['Combine', 'Fusion hybrid'], legendary: ['Crown', 'Legendary encounter'],
  };
  const [icon, label] = map[c.origin];
  return { icon, label };
}

export const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const ACTIVITY_LABEL: Record<string, string> = { play: 'Playing', train: 'Training', explore: 'Exploring', nap: 'Napping', chat: 'Chatting' };
