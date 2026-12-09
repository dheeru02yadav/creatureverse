// Tiny WebAudio synth: no audio files. Respects settings.sound / settings.music.
import { getState } from '../game/store';
let ctx: AudioContext | null = null;
const ac = () => (ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)());

function tone(freq: number, dur = 0.12, type: OscillatorType = 'sine', gain = 0.08, delay = 0, slide = 0) {
  const c = ac(); const t = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
const SOUNDS = {
  tap: () => tone(660, 0.06, 'triangle', 0.05),
  pop: () => { tone(520, 0.08, 'sine', 0.07, 0, 300); },
  happy: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, i * 0.07)); },
  coin: () => { tone(988, 0.07, 'square', 0.035); tone(1319, 0.16, 'square', 0.035, 0.07); },
  sparkle: () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.1, 'sine', 0.04, i * 0.05)); },
  levelup: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.08)); },
  sad: () => { tone(440, 0.25, 'sine', 0.05, 0, -160); },
  sleep: () => { tone(330, 0.4, 'sine', 0.04, 0, -80); tone(262, 0.5, 'sine', 0.035, 0.3, -60); },
  error: () => { tone(200, 0.15, 'sawtooth', 0.03); },
  whoosh: () => { tone(300, 0.3, 'triangle', 0.04, 0, 900); },
  hatch: () => { tone(300, 0.06, 'square', 0.04); tone(420, 0.06, 'square', 0.04, 0.1); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', 0.06, 0.25 + i * 0.07)); },
} as const;
export type Sfx = keyof typeof SOUNDS;
export function sfx(name: Sfx) {
  try { if (!getState().settings.sound) return; if (ac().state === 'suspended') ac().resume(); SOUNDS[name](); } catch { /* audio blocked */ }
}

// Gentle generative ambient music (pentatonic chimes) when settings.music is on.
let musicTimer: ReturnType<typeof setInterval> | null = null;
export function syncMusic() {
  const on = getState().settings.music;
  if (on && !musicTimer) {
    const notes = [392, 440, 523, 587, 659, 784, 880];
    musicTimer = setInterval(() => { try { if (ac().state === 'suspended') return; const n = notes[Math.floor(Math.random() * notes.length)]; tone(n, 1.6, 'sine', 0.025); if (Math.random() < 0.4) tone(n / 2, 2.2, 'sine', 0.018, 0.2); } catch { /* */ } }, 900);
  } else if (!on && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
