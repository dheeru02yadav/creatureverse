// CREATUREVERSE wordmark (built in type) + emblem (painted art when present, SVG badge fallback).
import { useAsset } from '../../art/assets';

export function Emblem({ size = 96, className }: { size?: number; className?: string }) {
  const painted = useAsset('/assets/logo/emblem.webp');
  if (painted) return <img src={painted} alt="CREATUREVERSE emblem" width={size} height={size} className={className} style={{ width: size, height: size, objectFit: 'contain' }} draggable={false} />;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="CREATUREVERSE emblem">
      <defs>
        <radialGradient id="em-bg" cx="50%" cy="38%" r="70%"><stop offset="0" stopColor="#4f8f52" /><stop offset="1" stopColor="#1d3a22" /></radialGradient>
        <linearGradient id="em-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#ffb52e" /></linearGradient>
      </defs>
      {/* leafy ears */}
      <path d="M30 34C18 18 20 6 26 4c8 4 16 14 18 24z" fill="#6cc15a" stroke="#1d3a22" strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 34c12-16 10-28 4-30-8 4-16 14-18 24z" fill="#6cc15a" stroke="#1d3a22" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="60" cy="64" r="50" fill="url(#em-gold)" stroke="#1d3a22" strokeWidth="3.5" />
      <circle cx="60" cy="64" r="41" fill="url(#em-bg)" />
      {/* paw */}
      <g fill="#fff6dc">
        <ellipse cx="60" cy="76" rx="17" ry="14" />
        <ellipse cx="40" cy="58" rx="7" ry="9" transform="rotate(-18 40 58)" />
        <ellipse cx="52" cy="48" rx="7" ry="9.5" transform="rotate(-6 52 48)" />
        <ellipse cx="68" cy="48" rx="7" ry="9.5" transform="rotate(6 68 48)" />
        <ellipse cx="80" cy="58" rx="7" ry="9" transform="rotate(18 80 58)" />
      </g>
      <path d="M60 68c1.8 4.6 3.4 6.2 8 8-4.6 1.8-6.2 3.4-8 8-1.8-4.6-3.4-6.2-8-8 4.6-1.8 6.2-3.4 8-8z" fill="#ff8fb8" />
      <path d="M92 26c1 3 2 4 5 5-3 1-4 2-5 5-1-3-2-4-5-5 3-1 4-2 5-5z" fill="#fff" />
      <path d="M24 92c.8 2.4 1.6 3.2 4 4-2.4.8-3.2 1.6-4 4-.8-2.4-1.6-3.2-4-4 2.4-.8 3.2-1.6 4-4z" fill="#fff" />
    </svg>
  );
}

/** Chunky storybook wordmark: thick forest outline + candy gradient fill. */
export function Wordmark({ size = 44, className }: { size?: number; className?: string }) {
  const stroke = Math.max(4, size * 0.16);
  const common = { fontSize: size, letterSpacing: size * 0.02 } as const;
  return (
    <div className={`relative inline-block select-none font-display leading-none ${className ?? ''}`} aria-label="CREATUREVERSE" role="img">
      <span aria-hidden className="block whitespace-nowrap" style={{ ...common, color: '#1d3a22', WebkitTextStroke: `${stroke}px #1d3a22`, textShadow: `0 ${size * 0.1}px 0 #1d3a22, 0 ${size * 0.18}px ${size * 0.2}px rgba(0,0,0,.25)` }}>
        CREATUREVERSE
      </span>
      <span aria-hidden className="absolute inset-0 block whitespace-nowrap" style={common}>
        <span style={{ background: 'linear-gradient(180deg,#ffffff 0%,#fff6d6 55%,#ffe39a 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>CREATURE</span>
        <span style={{ background: 'linear-gradient(180deg,#ffe27a 0%,#ffbf2e 60%,#ff9a3d 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>VERSE</span>
      </span>
    </div>
  );
}
