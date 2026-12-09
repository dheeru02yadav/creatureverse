// CREATUREVERSE API server (keeps AI keys off the client). Port 8794; Vite proxies /api here.
// Optional .env keys: ANTHROPIC_API_KEY (pet chat + creature text), GEMINI_API_KEY (creature art).
// With no keys every endpoint answers {configured:false} and the client uses its local fallbacks.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(join(ROOT, '.env'))) {
  for (const line of readFileSync(join(ROOT, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const PORT = Number(process.env.CV_API_PORT || 8794);
const TEXT_MODEL = process.env.CV_TEXT_MODEL || 'claude-opus-5-5';
const IMAGE_MODEL = process.env.CV_IMAGE_MODEL || 'gemini-2.5-flash-image';
const hasText = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const hasImage = !!process.env.GEMINI_API_KEY;
const claude = hasText ? new Anthropic() : null;

async function ask({ system, messages, schema, maxTokens = 2000 }) {
  const res = await claude.beta.messages.create({
    model: TEXT_MODEL,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
    system,
    messages,
  });
  if (res.stop_reason === 'refusal') throw new Error('The model declined this request.');
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return schema ? JSON.parse(text) : text;
}

const str = { type: 'string' };
const CHAT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['reply', 'mood', 'memory'],
  properties: {
    reply: str,
    mood: { type: 'string', enum: ['happy', 'excited', 'sleepy', 'sad', 'curious', 'proud', 'affectionate', 'neutral'] },
    memory: { type: 'string', description: 'One short fact worth remembering about the USER from their last message, or empty string.' },
  },
};
const ENUMS = {
  element: ['flame', 'tide', 'leaf', 'crystal', 'cloud', 'moon'],
  rarity: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
  body: ['round', 'tall', 'long', 'tiny', 'chunky'],
  eyes: ['round', 'sleepy', 'sparkle', 'fierce', 'happy'],
  wings: ['none', 'feather', 'butterfly', 'bat', 'crystal'],
  horns: ['none', 'nub', 'antler', 'crystal', 'curl'],
  tail: ['none', 'fluffy', 'flame', 'fin', 'leaf', 'star'],
  ears: ['cat', 'bunny', 'round', 'fin', 'none'],
};
const CREATURE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['name', 'species', 'personality', 'habitat', 'element', 'rarity', 'description', 'abilities', 'traits', 'favoriteFood', 'favoriteActivity', 'look'],
  properties: {
    name: str, species: str, personality: str, habitat: str, description: str, favoriteFood: str, favoriteActivity: str,
    element: { type: 'string', enum: ENUMS.element }, rarity: { type: 'string', enum: ENUMS.rarity },
    abilities: { type: 'array', items: str }, traits: { type: 'array', items: str },
    look: {
      type: 'object', additionalProperties: false,
      required: ['body', 'eyes', 'wings', 'horns', 'tail', 'ears', 'primary', 'secondary', 'accent'],
      properties: {
        body: { type: 'string', enum: ENUMS.body }, eyes: { type: 'string', enum: ENUMS.eyes }, wings: { type: 'string', enum: ENUMS.wings },
        horns: { type: 'string', enum: ENUMS.horns }, tail: { type: 'string', enum: ENUMS.tail }, ears: { type: 'string', enum: ENUMS.ears },
        primary: { type: 'string', description: 'hex colour' }, secondary: { type: 'string', description: 'hex colour' }, accent: { type: 'string', description: 'hex colour' },
      },
    },
  },
};

const routes = {
  'GET /api/status': async () => ({ text: hasText, image: hasImage, textModel: hasText ? TEXT_MODEL : null, imageModel: hasImage ? IMAGE_MODEL : null }),

  'POST /api/chat': async (b) => {
    if (!hasText) return { configured: false };
    const p = b.pet || {};
    const system =
      `You are ${p.name}, a ${p.species} creature companion in the cozy fantasy game CREATUREVERSE. ` +
      `Personality: ${p.personality}. Element: ${p.element}. Favourite food: ${p.favoriteFood}. Favourite activity: ${p.favoriteActivity}. ` +
      `Friendship level with the player: ${p.friendship}/100. Current mood: ${p.mood}. ` +
      `Speak in character: warm, playful, short (1-3 sentences), kid-friendly, no emojis overload. ` +
      `Things you remember about the player (approved by them): ${(b.memories || []).map((m) => '- ' + m).join(' ') || 'nothing yet'}. ` +
      `Use a memory naturally when it fits. Never claim to remember things not listed. ` +
      `In "memory", put a short fact about the player worth remembering from their LAST message (likes, hobbies, name, plans) or "" if none.`;
    const history = (b.history || []).slice(-12).map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', content: String(m.text).slice(0, 800) }));
    const messages = [...history, { role: 'user', content: String(b.message || '').slice(0, 800) }];
    while (messages.length && messages[0].role !== 'user') messages.shift();
    return { configured: true, ...(await ask({ system, messages, schema: CHAT_SCHEMA, maxTokens: 1200 })) };
  },

  'POST /api/creature': async (b) => {
    if (!hasText) return { configured: false };
    const system = 'You design ORIGINAL cute fantasy creatures for a cozy 2D creature-collection game. Never use existing franchise characters or names. Colours must be pleasant pastel/vibrant hex values.';
    const creature = await ask({ system, schema: CREATURE_SCHEMA, maxTokens: 3000, messages: [{ role: 'user', content: `Design a creature from this idea: ${String(b.prompt || '').slice(0, 600)}` }] });
    return { configured: true, creature };
  },

  'POST /api/image': async (b) => {
    if (!hasImage) return { configured: false };
    const prompt = `Premium 2D fantasy storybook illustration of an adorable original creature, soft painterly digital art, rounded shapes, soft dark outlines, pastel colours, warm magical light, big expressive eyes, full body, centred on a plain pure white background, no text. Creature: ${String(b.prompt || '').slice(0, 800)}`;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!r.ok) throw new Error(`image API ${r.status}`);
    const j = await r.json();
    const part = j.candidates?.[0]?.content?.parts?.find((x) => x.inlineData);
    if (!part) throw new Error('image API returned no image');
    return { configured: true, dataUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
  },
};

http.createServer(async (req, res) => {
  const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  const handler = routes[`${req.method} ${req.url.split('?')[0]}`];
  if (!handler) return send(404, { error: 'not found' });
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
  req.on('end', async () => {
    try { send(200, await handler(body ? JSON.parse(body) : {})); }
    catch (e) { console.error(e); send(502, { error: e.message || 'AI request failed' }); }
  });
}).listen(PORT, '127.0.0.1', () => console.log(`CREATUREVERSE API on :${PORT}  text:${hasText} image:${hasImage}`));
