import { motion } from 'framer-motion';

/** Suspense fallback: a bouncing egg that wiggles and peeks. Finishes as soon as the route loads. */
export function LoadingScreen({ label = 'Hatching the next scene…' }: { label?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-4">
        <motion.svg width="96" height="112" viewBox="0 0 96 112" animate={{ rotate: [0, -8, 8, -5, 0], y: [0, -6, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}>
          <defs><radialGradient id="ld-egg" cx=".38" cy=".3"><stop offset="0" stopColor="#fffbe8" /><stop offset=".6" stopColor="#ffd98a" /><stop offset="1" stopColor="#ff9f6b" /></radialGradient></defs>
          <ellipse cx="48" cy="106" rx="26" ry="5" fill="rgba(0,0,0,.12)" />
          <path d="M48 6C26 6 10 40 10 64c0 24 17 40 38 40s38-16 38-40C86 40 70 6 48 6z" fill="url(#ld-egg)" stroke="#2f5d34" strokeWidth="4" />
          <path d="M14 58l10-7 9 9 9-10 9 10 9-9 9 8 9-6" fill="none" stroke="#2f5d34" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx="36" cy="74" r="4.5" fill="#2a2140" /><circle cx="60" cy="74" r="4.5" fill="#2a2140" />
          <circle cx="37.5" cy="72.5" r="1.5" fill="#fff" /><circle cx="61.5" cy="72.5" r="1.5" fill="#fff" />
          <ellipse cx="28" cy="82" rx="5" ry="3" fill="#ff9fb8" opacity=".7" /><ellipse cx="68" cy="82" rx="5" ry="3" fill="#ff9fb8" opacity=".7" />
        </motion.svg>
        <div className="flex gap-1.5">{[0, 1, 2].map((i) => <motion.span key={i} className="size-2.5 rounded-full bg-forest-600" animate={{ y: [0, -7, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }} />)}</div>
        <div className="font-round font-semibold text-forest-700">{label}</div>
      </div>
    </div>
  );
}
