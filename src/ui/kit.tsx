// CREATUREVERSE UI kit. Use these instead of ad-hoc styles so every screen feels like one game.
import { motion, AnimatePresence, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { sfx, type Sfx } from './sfx';
import { ELEMENT_INFO, RARITY_INFO } from '../game/data/species';
import type { Element, Rarity } from '../game/types';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type BtnVariant = 'primary' | 'soft' | 'ghost' | 'magic' | 'gold' | 'danger' | 'white';
const VARIANTS: Record<BtnVariant, string> = {
  primary: 'bg-forest-700 text-white shadow-[0_5px_0_0_#1d3a22] hover:bg-forest-600',
  soft: 'bg-forest-100 text-forest-800 shadow-[0_4px_0_0_#b9d6b0] hover:bg-[#d6eacd]',
  ghost: 'bg-white/0 text-forest-800 hover:bg-forest-100/70',
  magic: 'text-white shadow-[0_5px_0_0_#7a2c8f] bg-[linear-gradient(135deg,#ff6fb5,#9b6bff)] hover:brightness-110',
  gold: 'text-[#5a3b00] shadow-[0_5px_0_0_#c48a00] bg-[linear-gradient(135deg,#ffe27a,#ffbf2e)] hover:brightness-105',
  danger: 'bg-[#ffe1dc] text-[#a3322a] shadow-[0_4px_0_0_#f0b3aa] hover:bg-[#ffd3cc]',
  white: 'bg-white text-forest-800 shadow-[0_4px_0_0_rgba(29,58,34,.18)] hover:bg-cream',
};
export function Button({ variant = 'primary', size = 'md', icon, children, className, sound = 'tap', disabled, onClick, ...rest }:
  { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: string; sound?: Sfx | null } & HTMLMotionProps<'button'>) {
  const sz = size === 'sm' ? 'h-9 px-3.5 text-sm gap-1.5 rounded-2xl' : size === 'lg' ? 'h-14 px-7 text-lg gap-2.5 rounded-[22px]' : 'h-11 px-5 text-base gap-2 rounded-[18px]';
  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { y: 3, scale: 0.97, boxShadow: '0 1px 0 0 rgba(0,0,0,0.25)' }}
      transition={{ type: 'spring', stiffness: 600, damping: 28 }}
      disabled={disabled}
      onClick={(e) => { if (sound && !disabled) sfx(sound); onClick?.(e); }}
      className={cx('inline-flex select-none items-center justify-center font-round font-semibold tracking-wide transition-colors disabled:opacity-45 disabled:shadow-none', sz, VARIANTS[variant], className)}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : size === 'lg' ? 22 : 19} />}
      {children as ReactNode}
    </motion.button>
  );
}

export function IconButton({ icon, label, className, onClick, badge, variant = 'white' }: { icon: string; label: string; className?: string; onClick?: () => void; badge?: boolean | number; variant?: 'white' | 'glass' | 'forest' }) {
  const v = variant === 'glass' ? 'bg-white/25 text-white backdrop-blur-md ring-1 ring-white/40' : variant === 'forest' ? 'bg-forest-700 text-white' : 'bg-white text-forest-800 shadow-soft';
  return (
    <motion.button aria-label={label} title={label} whileTap={{ scale: 0.9 }} onClick={() => { sfx('tap'); onClick?.(); }}
      className={cx('relative grid size-11 place-items-center rounded-2xl', v, className)}>
      <Icon name={icon} size={20} />
      {!!badge && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-magic px-1 text-[11px] font-bold text-white ring-2 ring-white">{typeof badge === 'number' ? badge : ''}</span>}
    </motion.button>
  );
}

/** Cream paper panel. tone tints it with a pastel. */
export function Panel({ children, className, tone, ...rest }: { tone?: 'paper' | 'butter' | 'sky' | 'mint' | 'peach' | 'lilac' | 'rose' | 'glass' | 'forest' } & HTMLMotionProps<'div'>) {
  const t = { paper: 'bg-paper', butter: 'bg-butter', sky: 'bg-sky', mint: 'bg-mint', peach: 'bg-peach', lilac: 'bg-lilac', rose: 'bg-rose',
    glass: 'bg-white/70 backdrop-blur-xl ring-1 ring-white/70', forest: 'bg-forest-800 text-white' }[tone ?? 'paper'];
  return <motion.div className={cx('cv-grain rounded-[28px] shadow-soft', t, className)} {...rest}>{children as ReactNode}</motion.div>;
}

export function SectionTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-3 flex items-end justify-between gap-3', className)}>
      <h2 className="font-display text-[22px] leading-none tracking-wide text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function ScreenHeader({ title, subtitle, right, eyebrow }: { title: string; subtitle?: string; right?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-1 font-round text-sm font-semibold text-forest-600">{eyebrow}</div>}
        <h1 className="font-display text-[34px] leading-[1.02] text-ink md:text-[42px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-xl text-[15px] font-semibold text-ink-soft">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

const STAT_STYLE = {
  happiness: { icon: 'Smile', color: '#ff8fb8', label: 'Happy', tile: 'bg-rose' },
  hunger: { icon: 'Drumstick', color: '#ffb347', label: 'Full', tile: 'bg-butter' },
  energy: { icon: 'Zap', color: '#5aa7f5', label: 'Energy', tile: 'bg-sky' },
  friendship: { icon: 'Heart', color: '#4f8f52', label: 'Bond', tile: 'bg-mint' },
} as const;
export type StatKey = keyof typeof STAT_STYLE;

export function StatBar({ stat, value, compact }: { stat: StatKey; value: number; compact?: boolean }) {
  const st = STAT_STYLE[stat];
  const low = value < 25;
  return (
    <div className="flex items-center gap-2.5">
      <div className={cx('grid shrink-0 place-items-center rounded-xl', compact ? 'size-7' : 'size-9', st.tile)} style={{ color: st.color }}>
        <Icon name={st.icon} size={compact ? 15 : 18} />
      </div>
      <div className="min-w-0 flex-1">
        {!compact && <div className="mb-1 flex justify-between font-round text-xs font-semibold text-ink-soft"><span>{st.label}</span><span className={low ? 'text-[#d9453a]' : ''}>{Math.round(value)}</span></div>}
        <div className={cx('overflow-hidden rounded-full bg-black/8', compact ? 'h-2' : 'h-2.5')}>
          <motion.div className="h-full rounded-full" style={{ background: low ? '#ff6b5e' : st.color }} initial={false} animate={{ width: `${Math.max(3, value)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>
      </div>
    </div>
  );
}

const TONE_BG = { butter: 'bg-butter', sky: 'bg-sky', mint: 'bg-mint', peach: 'bg-peach', lilac: 'bg-lilac', rose: 'bg-rose' } as const;
/** Pastel info tile (like Gender/Age/Weight in the reference) */
export function InfoTile({ label, value, tone = 'butter', icon }: { label: string; value: ReactNode; tone?: 'butter' | 'sky' | 'mint' | 'peach' | 'lilac' | 'rose'; icon?: string }) {
  return (
    <div className={cx('rounded-[18px] px-3 py-2.5 text-center', TONE_BG[tone])}>
      <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">{icon && <Icon name={icon} size={12} />}{label}</div>
      <div className="mt-0.5 font-round text-base font-semibold text-ink">{value}</div>
    </div>
  );
}

export function Pill({ children, className, color, soft }: { children: ReactNode; className?: string; color?: string; soft?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-round text-xs font-semibold', className)} style={{ color, background: soft }}>{children}</span>;
}
export function ElementChip({ element, className }: { element: Element; className?: string }) {
  const e = ELEMENT_INFO[element];
  return <Pill className={className} color={e.color} soft={e.soft}><Icon name={e.icon} size={12} />{e.name}</Pill>;
}
export function RarityBadge({ rarity, className }: { rarity: Rarity; className?: string }) {
  const r = RARITY_INFO[rarity];
  return <Pill className={cx(rarity === 'legendary' && 'ring-1 ring-gold', className)} color={r.color} soft={r.soft}>{rarity === 'legendary' ? '★ ' : ''}{r.name}</Pill>;
}

/** Modal: bottom sheet on mobile, centered card on desktop. */
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-forest-900/45 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className={cx('cv-grain relative max-h-[88vh] w-full overflow-y-auto rounded-t-[32px] bg-paper p-5 pb-8 shadow-2xl md:rounded-[32px] md:p-7', wide ? 'md:max-w-3xl' : 'md:max-w-lg')}
            initial={{ y: 80, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-black/10 md:hidden" />
            <div className="mb-4 flex items-center justify-between gap-3">
              {title && <h2 className="font-display text-2xl text-ink">{title}</h2>}
              <button aria-label="Close" onClick={onClose} className="ml-auto grid size-10 place-items-center rounded-2xl bg-forest-100 text-forest-800"><Icon name="X" size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Burst of sparkles/hearts at a spot. Render conditionally with a key to replay. */
export function Burst({ kind = 'sparkle', count = 10, className }: { kind?: 'sparkle' | 'heart' | 'star' | 'coin'; count?: number; className?: string }) {
  const glyph = { sparkle: '✦', heart: '♥', star: '★', coin: '●' }[kind];
  const color = { sparkle: '#ffd84a', heart: '#ff6fb5', star: '#ffc83d', coin: '#ffbf2e' }[kind];
  return (
    <div className={cx('pointer-events-none absolute inset-0 grid place-items-center', className)}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.5, d = 60 + Math.random() * 70;
        return <motion.span key={i} className="absolute text-xl" style={{ color, textShadow: '0 0 8px rgba(255,255,255,.9)' }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d - 30, opacity: 0, scale: 1.2, rotate: 90 }}
          transition={{ duration: 0.9 + Math.random() * 0.4, ease: 'easeOut' }}>{glyph}</motion.span>;
      })}
    </div>
  );
}

export function Empty({ icon = 'Sparkles', title, body, action }: { icon?: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 rounded-[28px] border-2 border-dashed border-forest-300/70 bg-white/50 px-6 py-10 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-forest-100 text-forest-700"><Icon name={icon} size={26} /></div>
      <div className="font-display text-xl text-ink">{title}</div>
      {body && <p className="max-w-sm text-sm font-semibold text-ink-soft">{body}</p>}
      {action}
    </div>
  );
}

export function AiBadge({ live, label }: { live: boolean; label?: string }) {
  return live
    ? <Pill color="#1f7a3a" soft="#dcf5e3"><span className="size-2 rounded-full bg-[#2fbf5a]" />{label ?? 'Live AI connected'}</Pill>
    : <Pill color="#8a5a00" soft="#fff1c4"><Icon name="PlugZap" size={12} />{label ?? 'Live AI not connected — local demo'}</Pill>;
}
