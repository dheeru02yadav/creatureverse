// Shared AI contract between client UI and server/index.mjs (port 8794, proxied at /api).
import type { Look, Element, Rarity, Mood } from '../game/types';

export interface AiStatus { text: boolean; image: boolean; textModel: string | null; imageModel: string | null; reachable: boolean }

export interface CreatureSpec {
  name: string; species: string; personality: string; habitat: string; element: Element; rarity: Rarity;
  description: string; abilities: string[]; traits: string[]; favoriteFood: string; favoriteActivity: string; look: Look;
}
export interface SpecResult { source: 'live' | 'local'; spec: CreatureSpec; note?: string }
export interface ChatResult { source: 'live' | 'local'; reply: string; mood: Mood; memory: string }
export interface PortraitResult { source: 'live' | 'none'; dataUrl?: string; note: string }
