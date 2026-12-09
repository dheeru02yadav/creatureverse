// Mini-game rewards: idempotent per run, daily full-reward plays, best scores.
import { commit, today } from '../store';
import type { GameId, SaveState } from '../types';
import { MINIGAME } from '../constants';
import { grantReward, track, activeOf, changeStats } from '../kernel';

export const GAMES: { id: GameId; name: string; tagline: string; skill: string; icon: string; tone: 'butter' | 'sky' | 'mint' | 'peach' | 'lilac' | 'rose'; color: string; scoreRef: number }[] = [
  { id: 'memory', name: 'Creature Memory', tagline: 'Flip cards and match creature pairs before time runs out.', skill: 'Memory', icon: 'Brain', tone: 'lilac', color: '#8a6fe6', scoreRef: 1000 },
  { id: 'snack', name: 'Snack Sense', tagline: 'Read each creature’s craving and serve the perfect snack.', skill: 'Feeding', icon: 'Cookie', tone: 'butter', color: '#e0a100', scoreRef: 1600 },
  { id: 'spark', name: 'Spark Step', tagline: 'Tap in rhythm as glowing sparks fly at your companion.', skill: 'Training', icon: 'Zap', tone: 'sky', color: '#3a8fe0', scoreRef: 2400 },
];
export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<GameId, (typeof GAMES)[number]>;

/** Rewards that a given score would earn right now (for previews). */
export function rewardPreview(s: SaveState, game: GameId, score: number) {
  const m = s.minigames[game];
  const used = m.date === today() ? m.rewardedToday : 0;
  const factor = used < MINIGAME.fullRewardPlays ? 1 : MINIGAME.reducedFactor;
  const coins = Math.round(Math.min(MINIGAME.coinCap, score * MINIGAME.coinsPerScore) * factor);
  const q = Math.max(0, Math.min(1, score / GAME_BY_ID[game].scoreRef));
  const xp = Math.round((MINIGAME.xp[0] + (MINIGAME.xp[1] - MINIGAME.xp[0]) * q) * factor);
  return { coins, xp, factor, fullLeft: Math.max(0, MINIGAME.fullRewardPlays - used) };
}

const done = new Map<string, FinishResult>();
const SS_KEY = 'cv.minigame.runs';
try { for (const id of JSON.parse(sessionStorage.getItem(SS_KEY) ?? '[]') as string[]) done.set(id, { coins: 0, xp: 0, best: 0, newBest: false, reduced: false, repeat: true }); } catch { /* ignore */ }

export interface FinishResult { coins: number; xp: number; best: number; newBest: boolean; reduced: boolean; repeat?: boolean }

/** Record a finished run. Calling again with the same runId does nothing (returns the first result). */
export function finishMinigame(game: GameId, score: number, runId: string): FinishResult {
  const prev = done.get(runId);
  if (prev) return { ...prev, repeat: true };
  const res = commit((s) => {
    score = Math.max(0, Math.round(score));
    const m = s.minigames[game];
    const d = today();
    if (m.date !== d) { m.date = d; m.rewardedToday = 0; }
    const { coins, xp, factor } = rewardPreview(s, game, score);
    m.rewardedToday++;
    m.plays++;
    const newBest = score > m.best;
    if (newBest) m.best = score;
    track(s, 'minigames');
    const pet = activeOf(s);
    if (pet) changeStats(pet, { happiness: 8, energy: -4 });
    grantReward(s, { coins, xp }, newBest ? 'New best score!' : 'Game rewards');
    return { coins, xp, best: m.best, newBest, reduced: factor < 1 } as FinishResult;
  });
  done.set(runId, res);
  try { sessionStorage.setItem(SS_KEY, JSON.stringify([...done.keys()].slice(-50))); } catch { /* ignore */ }
  return res;
}
