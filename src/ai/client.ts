// AI client. Talks to server/index.mjs (/api, proxied to :8794). Whenever the server is unreachable, has no key,
// or errors, it falls back to the local demo brain / designer and reports source:'local' honestly. Never fakes "live".
import type { AiStatus, SpecResult, ChatResult, PortraitResult, CreatureSpec } from './contract';
import type { Creature, Mood, Element, Rarity, Look } from '../game/types';
import { speciesOf } from '../game/kernel';
import { getState } from '../game/store';
import { localChat } from './localChat';
import { localCreatureSpec, designCreature } from './localCreature';

const OFFLINE: AiStatus = { text: false, image: false, textModel: null, imageModel: null, reachable: false };
let statusCache: Promise<AiStatus> | null = null;
let statusAt = 0;
let lastStatus: AiStatus | null = null;
const STATUS_TTL = 5 * 60_000;

async function getJson(path: string, init?: RequestInit, timeoutMs = 25_000): Promise<Record<string, unknown>> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(path, { ...init, signal: ctl.signal, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok) throw new Error(String(j.error ?? `HTTP ${r.status}`));
    return j;
  } finally { clearTimeout(t); }
}
const post = (path: string, body: unknown, timeoutMs?: number) => getJson(path, { method: 'POST', body: JSON.stringify(body) }, timeoutMs);

/** Cached server capability check (5 min). force=true re-checks. */
export function aiStatus(force = false): Promise<AiStatus> {
  if (!statusCache || force || Date.now() - statusAt > STATUS_TTL) {
    statusAt = Date.now();
    statusCache = getJson('/api/status', undefined, 4000)
      .then((j) => ({ text: !!j.text, image: !!j.image, textModel: (j.textModel as string) ?? null, imageModel: (j.imageModel as string) ?? null, reachable: true }))
      .catch(() => OFFLINE)
      .then((s) => (lastStatus = s));
  }
  return statusCache;
}
/** Last known status without waiting (null until the first check resolves). */
export const aiStatusNow = () => lastStatus;
function markTextDown() { if (lastStatus) { lastStatus = { ...lastStatus, text: false }; statusCache = Promise.resolve(lastStatus); } }

const MOODS: Mood[] = ['happy', 'excited', 'sleepy', 'sad', 'curious', 'proud', 'affectionate', 'neutral', 'hungry'];

export async function chatWithPet(pet: Creature, message: string, memories: string[]): Promise<ChatResult> {
  const sp = speciesOf(pet);
  const local = () => localChat({ pet, species: sp, message, memories, playerName: getState().playerName });
  const st = await aiStatus();
  if (!st.text) return local();
  try {
    const j = await post('/api/chat', {
      message,
      memories,
      history: pet.chat.slice(-12).map((m) => ({ from: m.from, text: m.text })),
      pet: { name: pet.nickname, species: sp.name, personality: sp.personality, element: sp.element, favoriteFood: sp.favoriteFood, favoriteActivity: sp.favoriteActivity, friendship: Math.round(pet.stats.friendship), mood: pet.mood },
    });
    if (j.configured === false) { markTextDown(); return local(); }
    const reply = typeof j.reply === 'string' ? j.reply.trim() : '';
    if (!reply) return local();
    const mood = MOODS.includes(j.mood as Mood) ? (j.mood as Mood) : 'happy';
    return { source: 'live', reply, mood, memory: typeof j.memory === 'string' ? j.memory.trim().slice(0, 140) : '' };
  } catch {
    return local();
  }
}

// ---------------- creature spec ----------------
const ENUM = {
  element: ['flame', 'tide', 'leaf', 'crystal', 'cloud', 'moon'] as Element[],
  rarity: ['common', 'uncommon', 'rare', 'epic', 'legendary'] as Rarity[],
  body: ['round', 'tall', 'long', 'tiny', 'chunky'], eyes: ['round', 'sleepy', 'sparkle', 'fierce', 'happy'],
  wings: ['none', 'feather', 'butterfly', 'bat', 'crystal'], horns: ['none', 'nub', 'antler', 'crystal', 'curl'],
  tail: ['none', 'fluffy', 'flame', 'fin', 'leaf', 'star'], ears: ['cat', 'bunny', 'round', 'fin', 'none'],
};
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim());
const oneOf = <T extends string>(v: unknown, list: readonly string[], fb: T): T => (typeof v === 'string' && list.includes(v) ? (v as T) : fb);
const strArr = (v: unknown, fb: string[]) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x: string) => x.trim().slice(0, 40)).slice(0, 6) : fb);
const str = (v: unknown, fb: string, max = 400) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fb);

/** Validate a live spec; anything missing/invalid is filled from the local design of the same prompt. */
function sanitizeSpec(raw: unknown, prompt: string): CreatureSpec {
  const fb = designCreature(prompt);
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const l = (r.look && typeof r.look === 'object' ? r.look : {}) as Record<string, unknown>;
  const look: Look = {
    body: oneOf(l.body, ENUM.body, fb.look.body), eyes: oneOf(l.eyes, ENUM.eyes, fb.look.eyes), wings: oneOf(l.wings, ENUM.wings, fb.look.wings),
    horns: oneOf(l.horns, ENUM.horns, fb.look.horns), tail: oneOf(l.tail, ENUM.tail, fb.look.tail), ears: oneOf(l.ears, ENUM.ears, fb.look.ears),
    primary: isHex(l.primary) ? l.primary : fb.look.primary, secondary: isHex(l.secondary) ? l.secondary : fb.look.secondary, accent: isHex(l.accent) ? l.accent : fb.look.accent,
    pattern: fb.look.pattern,
  };
  return {
    name: str(r.name, fb.name, 20), species: str(r.species, fb.species, 40), personality: str(r.personality, fb.personality, 60), habitat: str(r.habitat, fb.habitat, 80),
    element: oneOf(r.element, ENUM.element, fb.element), rarity: oneOf(r.rarity, ENUM.rarity, fb.rarity), description: str(r.description, fb.description, 500),
    abilities: strArr(r.abilities, fb.abilities), traits: strArr(r.traits, fb.traits), favoriteFood: str(r.favoriteFood, fb.favoriteFood, 40),
    favoriteActivity: str(r.favoriteActivity, fb.favoriteActivity, 40), look,
  };
}

export async function generateCreatureSpec(prompt: string): Promise<SpecResult> {
  const st = await aiStatus();
  if (!st.text) return localCreatureSpec(prompt);
  try {
    const j = await post('/api/creature', { prompt }, 60_000);
    if (j.configured === false) { markTextDown(); return localCreatureSpec(prompt); }
    if (!j.creature) throw new Error('empty');
    return { source: 'live', spec: sanitizeSpec(j.creature, prompt), note: 'Designed by live AI' };
  } catch {
    return { ...localCreatureSpec(prompt), note: 'Live AI request failed — generated by the local creature designer' };
  }
}

export async function generatePortrait(prompt: string): Promise<PortraitResult> {
  const st = await aiStatus();
  if (!st.image) return { source: 'none', note: st.reachable ? 'AI artwork unavailable until an image API key is configured.' : 'AI artwork unavailable: the AI server is not running.' };
  try {
    const j = await post('/api/image', { prompt }, 90_000);
    if (j.configured === false) return { source: 'none', note: 'AI artwork unavailable until an image API key is configured.' };
    if (typeof j.dataUrl !== 'string' || !j.dataUrl.startsWith('data:image/')) throw new Error('no image');
    return { source: 'live', dataUrl: j.dataUrl, note: 'Painted by live AI' };
  } catch (e) {
    return { source: 'none', note: `AI artwork request failed (${(e as Error).message || 'error'}). Your creature uses its hand-drawn look.` };
  }
}
