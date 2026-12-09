// Chat + memory actions (package D). Only APPROVED memories are ever sent to the AI or used by the local brain.
// Memories live in this browser's save (localStorage) — nothing here is permanent or unlimited.
import { commit, getState } from '../store';
import type { ChatMessage, MemoryNote, Mood } from '../types';
import { MAX_CHAT, ACTION_XP, FRIENDSHIP_GAIN } from '../constants';
import { changeStats, grantXp, track, uid as makeId } from '../kernel';
import { chatWithPet } from '../../ai/client';
import { parseMemory } from '../../ai/localChat';

export const MAX_MEMORIES = 30;
/** Chat rewards (xp + friendship) at most once per this many ms per creature, so chat can't be farmed. */
export const CHAT_REWARD_COOLDOWN_MS = 15_000;
const lastReward = new Map<string, number>();

const normText = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** Same fact? ("Likes drawing dragons" == "Loves drawing dragons") */
function sameFact(a: string, b: string) {
  if (normText(a) === normText(b)) return true;
  const pa = parseMemory(a), pb = parseMemory(b);
  const k = (x: string) => (x === 'love' ? 'like' : x);
  return k(pa.kind) === k(pb.kind) && (pa.key ?? '') === (pb.key ?? '') && normText(pa.obj) === normText(pb.obj) && pa.kind !== 'other';
}

/** Append a chat message (keeps the last MAX_CHAT). */
export function appendChat(uid: string, msg: Omit<ChatMessage, 'id' | 'at'> & Partial<Pick<ChatMessage, 'id' | 'at'>>): ChatMessage | null {
  return commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c) return null;
    const m: ChatMessage = { id: msg.id ?? makeId('m'), at: msg.at ?? Date.now(), from: msg.from, text: msg.text.slice(0, 1200), ...(msg.live != null ? { live: msg.live } : {}) };
    c.chat.push(m);
    if (c.chat.length > MAX_CHAT) c.chat.splice(0, c.chat.length - MAX_CHAT);
    return m;
  });
}

export interface SendResult { reply: ChatMessage; mood: Mood; live: boolean; proposed: MemoryNote | null; rewarded: boolean }

/** Full chat turn: add the user's line, ask the pet (live AI or local brain), add the reply, apply mood + small bond/xp gain. */
export async function sendChat(uid: string, text: string, opts: { minThinkMs?: number } = {}): Promise<SendResult | null> {
  const t = text.trim().slice(0, 600);
  if (!t) return null;
  const before = getState().creatures.find((x) => x.uid === uid);
  if (!before) return null;
  const memories = before.memories.filter((m) => m.approved).map((m) => m.text);
  appendChat(uid, { from: 'user', text: t });
  // `before` = history without this line (the server appends it). minThinkMs lets the UI show the pet 'typing' briefly.
  const [res] = await Promise.all([chatWithPet(before, t, memories), new Promise((r) => setTimeout(r, opts.minThinkMs ?? 0))]);
  const live = res.source === 'live';
  const now = Date.now();
  const rewarded = now - (lastReward.get(uid) ?? 0) >= CHAT_REWARD_COOLDOWN_MS;
  if (rewarded) lastReward.set(uid, now);
  const reply = commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c) return null;
    const m: ChatMessage = { id: makeId('m'), at: Date.now(), from: 'pet', text: res.reply, live };
    c.chat.push(m);
    if (c.chat.length > MAX_CHAT) c.chat.splice(0, c.chat.length - MAX_CHAT);
    c.mood = res.mood;
    track(s, 'chatted');
    if (rewarded) {
      changeStats(c, { friendship: FRIENDSHIP_GAIN.talk, happiness: 1 });
      grantXp(s, c, ACTION_XP.talk);
    }
    return m;
  });
  if (!reply) return null;
  const proposed = res.memory ? proposeMemory(uid, res.memory) : null;
  return { reply, mood: res.mood, live, proposed, rewarded };
}

/** Add a memory candidate the USER must approve. Skips duplicates. Returns the note (or null). */
export function proposeMemory(uid: string, text: string, source: MemoryNote['source'] = 'chat'): MemoryNote | null {
  const clean = text.trim().replace(/\s+/g, ' ').slice(0, 140);
  if (clean.length < 3) return null;
  return commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c) return null;
    if (c.memories.some((m) => sameFact(m.text, clean))) return null;
    // only one pending suggestion at a time: a newer one replaces the older
    c.memories = c.memories.filter((m) => m.approved);
    const note: MemoryNote = { id: makeId('mem'), text: clean, createdAt: Date.now(), source, approved: false };
    c.memories.push(note);
    return note;
  });
}

/** Add a memory the user typed themselves (approved immediately — they wrote it). */
export function addOwnMemory(uid: string, text: string): MemoryNote | null {
  const clean = text.trim().replace(/\s+/g, ' ').slice(0, 140);
  if (clean.length < 2) return null;
  return commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c || c.memories.filter((m) => m.approved).length >= MAX_MEMORIES) return null;
    if (c.memories.some((m) => sameFact(m.text, clean))) return null;
    const note: MemoryNote = { id: makeId('mem'), text: clean, createdAt: Date.now(), source: 'event', approved: true };
    c.memories.push(note);
    return note;
  });
}

export function approveMemory(uid: string, id: string): boolean {
  return commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid);
    const m = c?.memories.find((x) => x.id === id);
    if (!c || !m) return false;
    if (!m.approved && c.memories.filter((x) => x.approved).length >= MAX_MEMORIES) {
      // full: drop the oldest approved memory to make room
      const oldest = c.memories.filter((x) => x.approved).sort((a, b) => a.createdAt - b.createdAt)[0];
      c.memories = c.memories.filter((x) => x.id !== oldest.id);
    }
    m.approved = true;
    return true;
  });
}

export function editMemory(uid: string, id: string, text: string): boolean {
  const clean = text.trim().replace(/\s+/g, ' ').slice(0, 140);
  return commit((s) => {
    const m = s.creatures.find((x) => x.uid === uid)?.memories.find((x) => x.id === id);
    if (!m || clean.length < 2) return false;
    m.text = clean;
    return true;
  });
}

export function deleteMemory(uid: string, id: string): boolean {
  return commit((s) => {
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c) return false;
    const n = c.memories.length;
    c.memories = c.memories.filter((x) => x.id !== id);
    return c.memories.length < n;
  });
}

export function clearChat(uid: string) {
  commit((s) => { const c = s.creatures.find((x) => x.uid === uid); if (c) c.chat = []; });
}
