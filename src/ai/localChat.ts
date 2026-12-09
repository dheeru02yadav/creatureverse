// Local "demo brain": a rule-based companion that makes chatting feel alive without any API key.
// Intent detection × species personality × mood/stats × friendship tier × approved memories.
// It never claims to be live AI (results carry source:'local').
import type { Creature, Species, Mood, Element } from '../game/types';
import type { ChatResult } from './contract';
import { ELEMENT_INFO } from '../game/data/species';
import { ITEM_BY_ID, REGION_BY_ID } from '../game/data/world';
import { xpToNext } from '../game/constants';

export interface ChatContext {
  pet: Creature;
  species: Species;
  message: string;
  memories: string[];      // APPROVED memories only
  playerName?: string;
  now?: number;
}

// ------------------------------------------------------------------ helpers
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pickN = <T,>(arr: readonly T[], seed: number, offset = 0): T => arr[((seed + offset) >>> 0) % arr.length];
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const lowerFirst = (s: string) => (s && !/^[A-Z]{2}/.test(s) && !/^I\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ?!]+/g, ' ').replace(/\s+/g, ' ').trim();

const STOP_OBJ = /^(you|u|ya|it|this|that|them|him|her|me|everything|nothing|stuff|things|so|too|to)$/i;

/** Clean the object part of "I like ___". */
function cleanObj(raw: string): string {
  let o = raw.split(/[.!?,;:]|\b(?:but|because|cause|cuz|and you|so|when|if)\b/i)[0] ?? '';
  o = o.replace(/\b(too|a lot|so much|very much|lots|really|alot|a bunch)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  o = o.replace(/^(doing )/i, '');
  const words = o.split(' ').filter(Boolean).slice(0, 6);
  o = words.join(' ');
  if (!o || STOP_OBJ.test(o) || /^you\b/i.test(o) || o.length < 2) return '';
  return lowerFirst(o);
}
const capName = (n: string) => n.split(/\s+/).slice(0, 2).map(cap).join(' ');

// ------------------------------------------------------------------ memory: extraction + parsing
export type MemKind = 'name' | 'like' | 'love' | 'dislike' | 'fav' | 'has' | 'learning' | 'birthday' | 'age' | 'lives' | 'wants' | 'plays' | 'good' | 'rel' | 'other';
export interface ParsedMemory { kind: MemKind; obj: string; key?: string; raw: string }

/** Extract a fact about the USER from their message as a canonical memory line ("Loves drawing dragons"), or ''. */
export function extractMemory(message: string): string {
  const m = message.replace(/[’]/g, "'").trim();
  let r: RegExpMatchArray | null;
  if ((r = m.match(/\b(?:my name is|my name's|i'm called|i am called|call me)\s+([a-z][a-z'-]{1,20}(?:\s+[a-z][a-z'-]{1,20})?)/i))) {
    const n = r[1].replace(/\b(and|but|so|btw)\b.*$/i, '').trim();
    if (n && !STOP_OBJ.test(n)) return `Name is ${capName(n)}`;
  }
  if ((r = m.match(/\bmy (?:fav(?:ou?rite)?|fave)\s+([a-z ]{2,24}?)\s+(?:is|are)\s+(.+)/i))) {
    const o = cleanObj(r[2]); if (o) return `Favourite ${r[1].trim().toLowerCase()} is ${o}`;
  }
  if ((r = m.match(/\bmy birthday (?:is )?(?:on )?(.+)/i))) { const o = cleanObj(r[1]); if (o) return `Birthday is ${o}`; }
  if ((r = m.match(/\bmy (best friend|friend|sister|brother|mom|mum|dad|cat|dog|puppy|kitten|teacher|grandma|grandpa|bunny|hamster)(?:'s name)? is (?:called |named )?([a-z][a-z'-]{1,20})/i))) {
    return `${cap(r[1].toLowerCase())} is called ${capName(r[2])}`;
  }
  if ((r = m.match(/\bi (?:really |absolutely |totally |so )?(?:hate|dislike|don't like|do not like|can't stand|cannot stand)\s+(.+)/i))) {
    const o = cleanObj(r[1]); if (o) return `Dislikes ${o}`;
  }
  if ((r = m.match(/\bi (?:really |really really |absolutely |totally |so |also )*(love|adore|like|enjoy)\s+(.+)/i))) {
    const o = cleanObj(r[2]); if (o) return `${/love|adore/i.test(r[1]) ? 'Loves' : 'Likes'} ${o}`;
  }
  if ((r = m.match(/\bi(?:'m| am) (?:learning|studying|practi[cs]ing)\s+(?:how to\s+)?(.+)/i))) { const o = cleanObj(r[1]); if (o) return `Is learning ${o}`; }
  if ((r = m.match(/\bi(?:'m| am) (\d{1,2})(?: years? old)?\b/i))) return `Is ${r[1]} years old`;
  if ((r = m.match(/\bi(?:'m| am) good at\s+(.+)/i))) { const o = cleanObj(r[1]); if (o) return `Is good at ${o}`; }
  if ((r = m.match(/\bi (?:have|got|own) (a|an|two|three|four|\d+|some) (.+)/i))) { const o = cleanObj(r[2]); if (o) return `Has ${r[1].toLowerCase()} ${o}`; }
  if ((r = m.match(/\bi live in\s+(.+)/i))) { const o = cleanObj(r[1]); if (o) return `Lives in ${o.replace(/^[a-z]/, (c) => c.toUpperCase())}`; }
  if ((r = m.match(/\bi want to (?:be|become)\s+(.+)/i))) { const o = cleanObj(r[1]); if (o) return `Wants to be ${o}`; }
  if ((r = m.match(/\bi (?:play|go to)\s+(.+?)(?: every| on |$)/i))) { const o = cleanObj(r[1]); if (o && !/^with\b/.test(o)) return `Plays ${o}`; }
  return '';
}

/** Parse a stored memory (canonical, or free text from live AI like "The user loves dragons"). */
export function parseMemory(text: string): ParsedMemory {
  const raw = text.trim();
  const t = raw.replace(/^(the user|user|the player|player|they|keeper|my keeper)\s+/i, '').replace(/\.$/, '');
  let r: RegExpMatchArray | null;
  const M = (re: RegExp) => (r = t.match(re));
  if (M(/^(?:name is|is named|is called|'s name is)\s+(.+)/i)) return { kind: 'name', obj: r![1], raw };
  if (M(/^favou?rite\s+(.+?)\s+is\s+(.+)/i)) return { kind: 'fav', key: r![1], obj: r![2], raw };
  if (M(/^birthday is\s+(.+)/i)) return { kind: 'birthday', obj: r![1], raw };
  if (M(/^(best friend|friend|sister|brother|mom|mum|dad|cat|dog|puppy|kitten|teacher|grandma|grandpa|bunny|hamster) is called\s+(.+)/i)) return { kind: 'rel', key: r![1].toLowerCase(), obj: r![2], raw };
  if (M(/^(?:dislikes|hates|doesn't like|does not like)\s+(.+)/i)) return { kind: 'dislike', obj: r![1], raw };
  if (M(/^(?:loves|adores)\s+(.+)/i)) return { kind: 'love', obj: r![1], raw };
  if (M(/^(?:likes|enjoys)\s+(.+)/i)) return { kind: 'like', obj: r![1], raw };
  if (M(/^is learning\s+(.+)/i)) return { kind: 'learning', obj: r![1], raw };
  if (M(/^is (\d{1,2}) years old/i)) return { kind: 'age', obj: r![1], raw };
  if (M(/^is good at\s+(.+)/i)) return { kind: 'good', obj: r![1], raw };
  if (M(/^(?:has|owns)\s+(.+)/i)) return { kind: 'has', obj: r![1], raw };
  if (M(/^lives in\s+(.+)/i)) return { kind: 'lives', obj: r![1], raw };
  if (M(/^wants to be\s+(.+)/i)) return { kind: 'wants', obj: r![1], raw };
  if (M(/^plays\s+(.+)/i)) return { kind: 'plays', obj: r![1], raw };
  return { kind: 'other', obj: t, raw };
}

/** "Loves drawing dragons" → "you love drawing dragons" (for cards and recall lines). */
export function youForm(text: string): string {
  const p = parseMemory(text);
  switch (p.kind) {
    case 'name': return `your name is ${p.obj}`;
    case 'fav': return `your favourite ${p.key} is ${p.obj}`;
    case 'birthday': return `your birthday is ${p.obj}`;
    case 'rel': return `your ${p.key} is called ${p.obj}`;
    case 'dislike': return `you don't like ${p.obj}`;
    case 'love': return `you love ${p.obj}`;
    case 'like': return `you like ${p.obj}`;
    case 'learning': return `you're learning ${p.obj}`;
    case 'age': return `you're ${p.obj} years old`;
    case 'good': return `you're good at ${p.obj}`;
    case 'has': return `you have ${p.obj}`;
    case 'lives': return `you live in ${p.obj}`;
    case 'wants': return `you want to be ${p.obj}`;
    case 'plays': return `you play ${p.obj}`;
    default: return lowerFirst(p.obj.replace(/\buser's\b/gi, 'your').replace(/\bthe user\b/gi, 'you'));
  }
}

const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

// ------------------------------------------------------------------ personality voice
type Voice = 'shy' | 'bold' | 'dreamy' | 'playful' | 'wise' | 'grumpy' | 'sweet';
export function voiceOf(personality: string): Voice {
  const p = personality.toLowerCase();
  if (/shy|nervous|timid|quiet/.test(p)) return 'shy';
  if (/grump|aloof|stubborn|sassy/.test(p)) return 'grumpy';
  if (/bold|brave|fearless|cheeky|confident|fierce|loyal|proud/.test(p)) return 'bold';
  if (/playful|giggl|silly|bubbl|cheerful|joyful|free|busy|ditzy|loud|energetic|mischiev/.test(p)) return 'playful';
  if (/wise|thought|clever|noble|ancient|patient|steady|calm|unshak|serene|guardian/.test(p)) return 'wise';
  if (/dream|sleep|gentle|soft|drift|easygoing|lazy|night/.test(p)) return 'dreamy';
  return 'sweet';
}
const OPENERS: Record<Voice, string[]> = {
  shy: ['Um... ', 'Oh! ', '*peeks out* ', ''],
  bold: ['Ha! ', 'Heh, ', 'Alright! ', ''],
  dreamy: ['Mmm~ ', 'Oh, ', '*blinks slowly* ', ''],
  playful: ['Hehe! ', 'Ooh! ', 'Yay! ', ''],
  wise: ['Hm. ', 'Ah, ', 'Well, ', ''],
  grumpy: ['Hmph. ', 'Fine, fine. ', 'Pfft... ', ''],
  sweet: ['Aww, ', 'Oh! ', '', ''],
};
const ACTIONS: Record<Element, string[]> = {
  flame: ['*tail flickers happily*', '*puffs a tiny smoke ring*', '*glows a warm orange*'],
  tide: ['*blows a little bubble*', '*splashes happily*', '*frills wiggle*'],
  leaf: ['*a tiny sprout pops up*', '*rustles happily*', '*a flower bud blooms*'],
  crystal: ['*chimes softly*', '*crystals sparkle*', '*shell twinkles*'],
  cloud: ['*floats a little higher*', '*fluffs up*', '*a tiny rainbow appears*'],
  moon: ['*ear tips twinkle*', '*glows like moonlight*', '*hums a little lullaby*'],
};
const GLOW_PART: Record<Element, string> = { flame: 'tail flame', tide: 'frills', leaf: 'sprouts', crystal: 'crystals', cloud: 'fluff', moon: 'ear tips' };
const ELEMENT_FACT: Record<Element, string> = {
  flame: 'My tummy is like a tiny campfire, so I stay warm even in snow!',
  tide: 'I can hold my breath for ages and I make the best bubbles.',
  leaf: 'Little plants grow wherever I nap. Sunshine is my snack!',
  crystal: 'My crystals ring like bells when I feel happy.',
  cloud: 'I am mostly fluff and wind, so I float when I get excited!',
  moon: 'I glow at night, so you never have to be scared of the dark with me.',
};
const COLOUR_NAME: Record<Element, string> = { flame: 'Sunset orange', tide: 'Lagoon blue', leaf: 'Mossy green', crystal: 'Shimmery lilac', cloud: 'Sky blue', moon: 'Midnight purple' };
const ACTIVITY_PHRASE: Record<string, string> = { play: 'playing games', train: 'training', explore: 'exploring new places', nap: 'cozy naps', chat: 'chatting with you' };

// ------------------------------------------------------------------ intents
type Intent =
  | 'safety' | 'rememberList' | 'rememberQ' | 'sadUser' | 'lonely' | 'happyUser' | 'love' | 'story' | 'joke'
  | 'aboutName' | 'aboutElement' | 'aboutAbilities' | 'favFood' | 'favActivity' | 'favColour' | 'aboutLevel' | 'aboutAge' | 'aboutHome' | 'aboutSelf' | 'likeMe'
  | 'howAreYou' | 'food' | 'play' | 'train' | 'sleep' | 'explore' | 'compliment' | 'thanks' | 'bye' | 'greeting' | 'userFact' | 'question' | 'chatter';

const RX: [Intent, RegExp][] = [
  ['safety', /\b(kill myself|want to die|hurt myself|end my life|suicid|self harm)\b/],
  ['rememberList', /\bwhat do you (remember|know) about me\b|\bwhat do you remember\b|\btell me what you (remember|know)\b|\bwhat have i told you\b|\bdo you remember me\b|\bwhat'?s in your memory/],
  ['rememberQ', /\b(do|did) you remember\b|\bremember when\b|\bremember that i\b/],
  ['lonely', /\b(i'?m|i am|i feel|feeling) (so |really |very )?(lonely|alone)\b|\bno (one|body) (likes|loves|plays with) me\b|\bi have no friends\b/],
  ['sadUser', /\b(i'?m|i am|i feel|feeling|im) (so |really |very |a bit |kinda )?(sad|down|upset|bad|unhappy|scared|worried|anxious|angry|mad|sick|stressed|tired of)\b|\bbad day\b|\bi cried\b|\bi'?m crying\b/],
  ['happyUser', /\b(i'?m|i am|i feel|feeling|im) (so |really |very |super )?(happy|great|excited|good|awesome|fantastic|amazing)\b|\bgreat day\b|\bbest day\b/],
  ['love', /\bi (love|luv|adore|like) (you|u)\b|\blove (you|u|ya)\b|\byou'?re my best friend\b|\bbest friends?\b/],
  ['story', /\b(story|tale|bedtime)\b/],
  ['joke', /\b(joke|funny|make me laugh|something silly)\b/],
  ['favFood', /\bfav(ou?rite)? (food|snack|treat)\b|\bwhat do you (like to )?eat\b|\bwhat'?s? your fav(ou?rite)? food/],
  ['favActivity', /\bfav(ou?rite)? (thing|activity|game|hobby)\b|\bwhat do you like (to do|doing)\b/],
  ['favColour', /\bfav(ou?rite)? colou?r\b/],
  ['aboutAbilities', /\bwhat can you do\b|\b(abilities|ability|powers?|moves|skills|special move|magic)\b/],
  ['aboutElement', /\b(element|what type|which type|what kind of creature|what are you)\b/],
  ['aboutName', /\bwhat'?s? (is )?your name\b|\bwho are you\b|\byour name\b/],
  ['aboutLevel', /\b(what|which) level\b|\bhow strong\b|\byour level\b|\bhow much xp\b/],
  ['aboutAge', /\bhow old are you\b|\bwhen did we meet\b/],
  ['aboutHome', /\bwhere (are you from|do you live|is your home)\b|\byour home\b|\bhabitat\b/],
  ['likeMe', /\bdo you (like|love) me\b|\bare we friends\b|\bdo you trust me\b/],
  ['aboutSelf', /\b(tell me about (yourself|you)|what are you like|your personality|describe yourself)\b/],
  ['howAreYou', /\bhow are (you|u|ya)\b|\bhow'?s it going\b|\bhow (do|are) you feel\b|\bhow r u\b|\bhow have you been\b|\byou ok\b|\bwhat'?s up\b|\bwassup\b|\bsup\b/],
  ['food', /\b(hungry|food|eat|snack|dinner|lunch|breakfast|treat|feed|yummy|cake|berr(y|ies)|fish|candy)\b/],
  ['play', /\b(play|game|games|fetch|fun|ball|tag|hide and seek)\b/],
  ['train', /\b(train|training|practi[cs]e|exercise|workout|stronger)\b/],
  ['sleep', /\b(sleep|sleepy|nap|bed|tired|good ?night|night night|rest|yawn)\b/],
  ['explore', /\b(explore|adventure|expedition|journey|travel|forest|ocean|volcano|cloud kingdom|moon garden|crystal valley)\b/],
  ['compliment', /\b(you'?re|you are|ur|so) (so |really |very |super )?(cute|adorable|pretty|beautiful|smart|clever|amazing|awesome|cool|the best|fluffy|sweet|brave|strong|funny)\b|\bgood (boy|girl|job|pet)\b|\bcutie\b/],
  ['thanks', /\b(thank|thanks|thx|ty)\b/],
  ['bye', /\b(bye|goodbye|see you|see ya|gotta go|later|cya)\b/],
  ['greeting', /^(hi+|hey+|hello+|hiya|howdy|yo|good (morning|afternoon|evening)|greetings|heya)\b/],
];

export function detectIntent(message: string): { intent: Intent; fact: string } {
  const n = norm(message);
  const isQuestion = /\?\s*$/.test(message.trim()) || /^(why|what|how|when|where|who|do|does|did|can|could|would|is|are|will)\b/.test(n);
  // facts are only taken from statements, never from questions ("do you remember what I like?")
  const fact = isQuestion ? '' : extractMemory(message);
  const FACT_WINS: Intent[] = ['food', 'play', 'train', 'sleep', 'explore', 'greeting', 'compliment', 'favFood', 'favActivity', 'favColour', 'aboutName', 'aboutElement', 'aboutAbilities', 'aboutLevel', 'aboutHome', 'happyUser', 'thanks'];
  for (const [intent, rx] of RX) {
    if (!rx.test(n)) continue;
    // a stated fact outranks loose keyword topics ("I love fish", "my favourite colour is green")
    if (fact && FACT_WINS.includes(intent)) return { intent: 'userFact', fact };
    return { intent, fact };
  }
  if (fact) return { intent: 'userFact', fact };
  if (isQuestion) return { intent: 'question', fact };
  return { intent: 'chatter', fact };
}

// ------------------------------------------------------------------ memory hooks (approved memories woven into replies)
const CREATURE_NOUNS = ['dragon', 'cat', 'dog', 'unicorn', 'fox', 'bunny', 'rabbit', 'bird', 'horse', 'dinosaur', 'owl', 'monster', 'robot', 'creature', 'mermaid', 'puppy', 'kitten', 'turtle', 'frog', 'bear', 'wolf', 'phoenix', 'fairy', 'butterfly', 'whale', 'shark', 'penguin', 'panda', 'tiger', 'lion'];
const singular = (w: string) => w.replace(/(ies)$/, 'y').replace(/(xes|ches|shes)$/, (m) => m.slice(0, -2)).replace(/s$/, '');
function creatureNoun(obj: string): string | null {
  for (const w of obj.toLowerCase().split(/\s+/)) { const s = singular(w); if (CREATURE_NOUNS.includes(s)) return s; }
  return null;
}
const ART_RX = /\b(draw|drawing|paint|painting|sketch|sketching|art|doodl|colou?ring|crafts?)\w*/i;
const MUSIC_RX = /\b(music|sing|singing|songs?|piano|guitar|violin|drums?|dance|dancing|flute|ukulele)\b/i;
const SPORT_RX = /\b(football|soccer|basketball|tennis|swimming|running|cricket|baseball|skating|gymnastics|cycling|biking)\b/i;
const FOOD_RX = /\b(pizza|cake|ice cream|cookies?|chocolate|pasta|burgers?|fries|sushi|pancakes?|apples?|bananas?|strawberr\w*|candy|noodles|tacos?|cheese|dumplings?|mango(es)?)\b/i;
const BOOK_RX = /\b(reading|books?|stories|comics?|manga)\b/i;

/** A natural line that uses an approved memory. */
export function memoryHook(mem: string, ctx: ChatContext): string {
  const p = parseMemory(mem);
  const o = p.obj;
  switch (p.kind) {
    case 'like': case 'love': {
      const verb = p.kind === 'love' ? 'love' : 'like';
      const noun = creatureNoun(o);
      const art = o.match(ART_RX);
      if (art && noun) return `Maybe we should create a ${noun} together! I remember you ${verb} ${art[0].toLowerCase()}.`;
      if (art) return `I remember you ${verb} ${o}. Will you draw me someday? I'll pose very still!`;
      if (noun) return `I remember you ${verb} ${o}! Do you think a ${noun} would want to be my friend?`;
      if (MUSIC_RX.test(o)) return `Will you share some ${o} with me? I remember you ${verb} it, and I'd wiggle along!`;
      if (SPORT_RX.test(o)) return `I remember you ${verb} ${o}! Teach me sometime? I have very bouncy legs.`;
      if (FOOD_RX.test(o)) return `Ooh, I remember you ${verb} ${o}! Do you think creatures are allowed to try some?`;
      if (BOOK_RX.test(o)) return `I remember you ${verb} ${o}. Will you read me something before my next nap?`;
      return `I remember you ${verb} ${o}! Tell me what makes it so special?`;
    }
    case 'dislike': return `Don't worry, I'll keep ${o} far away. I remember you don't like it!`;
    case 'name': return `I like saying your name, ${o}. It sounds like a hero's name.`;
    case 'fav': return `I remember your favourite ${p.key} is ${o}! Mine is ${foodName(ctx.species)}.`;
    case 'birthday': return `I remember your birthday is ${o}! I'm already planning a ${foodName(ctx.species)} party.`;
    case 'rel': return `How is ${o}? I remember your ${p.key} is called ${o}!`;
    case 'learning': return `How's learning ${o} going? I remember you're practising, and I'm proud of you!`;
    case 'age': return `${o} years old... you're so grown up for a keeper!`;
    case 'good': return `I remember you're good at ${o}. Show me sometime?`;
    case 'has': return `How is ${o.replace(/^(a|an) /, 'your ')}? I remember you have ${o}!`;
    case 'lives': return `Is it sunny in ${o} today? I remember that's where you live.`;
    case 'wants': return `I remember you want to be ${o}. I just know you'll do it!`;
    case 'plays': return `I remember you play ${o}! Did you have fun last time?`;
    default: return `I remember that ${youForm(mem)}.`;
  }
}

const stem = (w: string) => singular(w).replace(/(ing|ed|er)$/, '');
const MEM_STOP = new Set(['like', 'love', 'what', 'that', 'this', 'remember', 'your', 'about', 'with', 'have', 'know', 'tell', 'does', 'favourite', 'favorite']);
function relevantMemory(memories: string[], message: string): string | null {
  const toks = (t: string) => norm(t).replace(/[?!]/g, ' ').split(' ').filter((w) => w.length > 2 && !MEM_STOP.has(w)).map(stem).filter((w) => w.length > 2);
  const words = new Set(toks(message));
  let best: string | null = null, score = 0;
  for (const m of memories) {
    const s = toks(m).filter((w) => words.has(w)).length;
    if (s > score) { score = s; best = m; }
  }
  return best;
}

// ------------------------------------------------------------------ main reply
const foodName = (sp: Species) => ITEM_BY_ID[sp.favoriteFood]?.name ?? sp.favoriteFood;
const activityName = (sp: Species) => ACTIVITY_PHRASE[sp.favoriteActivity] ?? sp.favoriteActivity;
const regionName = (sp: Species) => REGION_BY_ID[sp.habitat]?.name ?? (sp.habitat || 'a faraway land');

type Tier = 'new' | 'friend' | 'close';
const tierOf = (f: number): Tier => (f < 25 ? 'new' : f < 60 ? 'friend' : 'close');

const JOKES = [
  'What do you call a sleepy dinosaur? A dino-snore!',
  'What do clouds wear under their shorts? Thunderwear!',
  "Why was the moon hungry? It was down to its last quarter!",
  "What's a cat's favourite colour? Purr-ple!",
  'Why do fish live in salt water? Because pepper makes them sneeze!',
  'What do you call a bear with no teeth? A gummy bear!',
  "Why did the cookie go to the doctor? It was feeling crummy!",
  'How do you make a tissue dance? Put a little boogie in it!',
  "What did one volcano say to the other? I lava you!",
  "Why don't crystals ever get lost? They always know where they're shining!",
];
const JOKE_BY_ELEMENT: Partial<Record<Element, string>> = {
  flame: 'What did one volcano say to the other? I lava you!',
  cloud: 'What do clouds wear under their shorts? Thunderwear!',
  moon: 'Why was the moon hungry? It was down to its last quarter!',
  tide: 'Why do fish live in salt water? Because pepper makes them sneeze!',
};
const LAUGH: Record<Voice, string> = { shy: '...hehe, was that okay?', bold: 'Ha! I crack myself up.', dreamy: 'Hehe~ I thought of that one in a dream.', playful: 'HAHA! Get it? Get it?!', wise: 'An old one, but a good one.', grumpy: "...Don't tell anyone I'm funny.", sweet: 'Hehe! Did that make you smile?' };

const STORY_FINDS = ['a glowing acorn', 'a lost little star', 'a map drawn on a leaf', 'a singing seashell', 'a tiny door in a tree', 'a feather made of moonlight'];
const STORY_HELPERS = ['a sleepy cloud sheep', 'a brave little hedgehog', 'a giggling bubble jellyfish', 'a wise crystal owl', 'a moth with lantern wings'];

function makeStory(ctx: ChatContext, seed: number, user: string): string {
  const { species: sp, pet } = ctx;
  const find = pickN(STORY_FINDS, seed);
  const helper = pickN(STORY_HELPERS, seed, 2);
  let twist = `Together they followed it all the way home, and ${pet.nickname} learned that the best treasure is a friend who walks beside you.`;
  const dragonMem = ctx.memories.map(parseMemory).find((m) => (m.kind === 'like' || m.kind === 'love') && creatureNoun(m.obj));
  if (dragonMem) {
    const noun = creatureNoun(dragonMem.obj)!;
    twist = `At the very end of the path waited a friendly ${noun}${ART_RX.test(dragonMem.obj) ? `, looking exactly like the ones ${user} loves to draw` : ''}, and it shared ${foodName(sp)} with everyone.`;
  }
  return `Once upon a time in ${regionName(sp)}, a little ${sp.name} named ${pet.nickname} found ${find}. With help from ${helper}, ${pet.nickname} used ${sp.abilities[0] ?? 'a little magic'} to light the way. ${twist} The end! *bows*`;
}

/** Build the local reply. Deterministic-ish: seeded by message + chat length; avoids repeating the last pet line. */
export function localChat(ctx: ChatContext): ChatResult {
  const lastPet = [...ctx.pet.chat].reverse().find((m) => m.from === 'pet')?.text ?? '';
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = buildReply(ctx, attempt);
    if (r.reply !== lastPet || attempt === 4) return r;
  }
  return buildReply(ctx, 0);
}

function buildReply(ctx: ChatContext, attempt: number): ChatResult {
  const { pet, species: sp, memories } = ctx;
  const seed = hash(`${ctx.message}|${pet.chat.length}|${pet.uid}`) + attempt * 7;
  const voice = voiceOf(sp.personality);
  const tier = tierOf(pet.stats.friendship);
  const el = sp.element;
  const { intent, fact } = detectIntent(ctx.message);
  const nameMem = memories.map(parseMemory).find((m) => m.kind === 'name');
  const factName = fact.startsWith('Name is ') ? fact.slice(8) : '';
  const user = factName || nameMem?.obj || ctx.playerName || 'friend';
  const food = foodName(sp), activity = activityName(sp), region = regionName(sp);
  const ability = pickN(sp.abilities.length ? sp.abilities : ['a little magic'], seed);
  const action = pickN(ACTIONS[el], seed, 1);
  const P = <T,>(arr: readonly T[], o = 0) => pickN(arr, seed, o);
  const { hunger, energy, happiness } = pet.stats;
  const asleep = !!pet.asleepUntil && pet.asleepUntil > (ctx.now ?? Date.now());
  const hungry = hunger < 30, tired = energy < 22, glum = happiness < 32;

  let mood: Mood = 'happy';
  let body = '';
  let useOpener = true;
  let allowHook = false;

  if (asleep && !['safety', 'sadUser', 'lonely'].includes(intent)) {
    return { source: 'local', mood: 'sleepy', memory: fact,
      reply: P([`*zzz...* mmm... ${food}... *zzz* (${pet.nickname} is napping. Try again when they wake up!)`, `*snore* ...five more minutes, ${user}... *zzz*`, `*mumbles in sleep* ...${region}... so sparkly... *zzz*`]) };
  }

  switch (intent) {
    case 'safety':
      useOpener = false; mood = 'affectionate';
      body = `${user}, I'm really glad you told me. That sounds like a lot to carry, and you deserve real help right now: please talk to a grown-up you trust, or call your local emergency or helpline number. You matter so much. *stays close*`;
      break;
    case 'rememberList': {
      useOpener = false; mood = memories.length ? 'proud' : 'curious';
      if (!memories.length) body = P([`My memory pouch is empty so far! Tell me about yourself, and if you say it's okay, I'll keep it in this game's save.`, `Hmm, I don't have any memories saved yet. What do you love doing? If you approve, I'll keep it safe.`]);
      else {
        const list = memories.slice(0, 4).map(youForm);
        body = `I remember that ${joinList(list)}! ${memories.length > 4 ? `And ${memories.length - 4} more things. ` : ''}I keep them safe in my memory pouch. ${action}`;
        const hookMem = memories.find((m) => { const k = parseMemory(m).kind; return k === 'like' || k === 'love'; });
        if (hookMem && ART_RX.test(hookMem) && creatureNoun(hookMem)) body += ` ${memoryHook(hookMem, ctx)}`;
      }
      break;
    }
    case 'rememberQ': {
      useOpener = false;
      const m = relevantMemory(memories, ctx.message);
      if (m) { mood = 'proud'; body = `${P(['Of course I do!', 'Yes! How could I forget?', 'I sure do!'])} ${cap(youForm(m))}. ${action}`; }
      else { mood = 'curious'; body = P([`Hmm... I don't have that in my memory pouch yet. Tell me about it?`, `I don't think you've told me that yet! I only remember things you've said I can keep.`]); }
      break;
    }
    case 'sadUser':
      useOpener = false; mood = 'affectionate';
      body = P([`Oh no... come here. *snuggles close* Do you want to tell me what happened? I'm right here, ${user}.`, `*leans against you* Bad feelings are like rain clouds. They pass, and I'll stay with you until they do.`, `I'm sorry you feel that way. Want a hug, a silly joke, or just some quiet time together? I'm good at all three.`]);
      break;
    case 'lonely':
      useOpener = false; mood = 'affectionate';
      body = P([`You're not alone. I'm here, and I'm so glad you're my keeper. Want to go on an adventure together?`, `*curls up next to you* As long as I'm around, you'll always have a friend. Promise.`]);
      break;
    case 'happyUser':
      mood = 'excited';
      body = P([`Yay! Your happiness is contagious. ${action}`, `That's the best news! Let's celebrate with ${food}!`, `Hooray! When you're happy, my ${GLOW_PART[el]} go all sparkly.`]);
      allowHook = true;
      break;
    case 'love':
      mood = 'affectionate';
      body = tier === 'new'
        ? P([`Oh! That's... *hides face* ...really nice. I think I'm starting to like you a lot too.`, `*blushes* We only just met... but I feel the same way, a tiny bit. Maybe a big bit.`])
        : tier === 'friend'
          ? P([`I love you too! You're one of my very favourite people. ${action}`, `*happy wiggle* You're the best keeper a ${sp.name} could ask for!`])
          : P([`I love you too, ${user}! You're my favourite person in the whole Creatureverse. ${action}`, `*nuzzles you* Best friends forever. That's a promise sealed with ${food}!`]);
      break;
    case 'story':
      useOpener = false; mood = 'excited';
      body = `${P(['Story time!', 'Ooh, I know a good one!', 'Get cozy...'])} ${makeStory(ctx, seed, user)}`;
      break;
    case 'joke':
      mood = 'excited'; useOpener = false;
      body = `${attempt === 0 && JOKE_BY_ELEMENT[el] && seed % 3 === 0 ? JOKE_BY_ELEMENT[el] : P(JOKES)} ${LAUGH[voice]}`;
      break;
    case 'aboutName':
      mood = 'proud';
      body = pet.nickname !== sp.name
        ? `I'm ${pet.nickname}! I'm a ${sp.name}, but you gave me my name, and I love it.`
        : `I'm ${pet.nickname}, a ${sp.name}! ${sp.personality} is how creatures describe me.`;
      break;
    case 'aboutElement':
      mood = 'proud';
      body = `I'm a ${ELEMENT_INFO[el].name} creature! ${ELEMENT_FACT[el]}`;
      break;
    case 'aboutAbilities':
      mood = 'proud';
      body = `I know ${joinList(sp.abilities)}! My favourite is ${ability}. Want to train together so I can show you?`;
      break;
    case 'favFood':
      mood = hungry ? 'hungry' : 'happy';
      body = P([`${food}! Without a doubt. Just thinking about it makes my ${GLOW_PART[el]} tingle.`, `${food}, ${food}, ${food}! Did I say ${food}?`, `My absolute favourite is ${food}. If you ever have one spare... *hopeful eyes*`]);
      break;
    case 'favActivity':
      body = `I love ${activity}! ${sp.favoriteActivity === 'chat' ? "Like right now. This is perfect." : "Can we do that soon?"}`;
      mood = 'excited';
      break;
    case 'favColour':
      body = `${COLOUR_NAME[el]}! It's the colour of home. What's yours?`;
      mood = 'curious';
      break;
    case 'aboutLevel': {
      mood = 'proud';
      const need = xpToNext(pet.level) - pet.xp;
      body = `I'm level ${pet.level}! Only ${Math.max(0, Math.round(need))} XP until I grow stronger. Training and adventures help the most!`;
      break;
    }
    case 'aboutAge': {
      const days = Math.max(0, Math.floor(((ctx.now ?? Date.now()) - pet.adoptedAt) / 86400e3));
      body = days < 1 ? `We met today! So I guess I'm brand new in keeper years. ${action}` : `We met ${days} day${days === 1 ? '' : 's'} ago, so I'm ${days} day${days === 1 ? '' : 's'} old in keeper years!`;
      mood = 'happy';
      break;
    }
    case 'aboutHome':
      body = `I come from ${region}! ${REGION_BY_ID[sp.habitat]?.blurb ?? 'It is a magical place.'} Let's visit someday.`;
      mood = 'curious';
      break;
    case 'aboutSelf':
      body = `I'm ${sp.personality.toLowerCase()}! I love ${activity}, ${food} and, um... you. ${action}`;
      mood = 'proud';
      break;
    case 'likeMe':
      mood = 'affectionate';
      body = tier === 'new' ? `I do! I'm still a little shy, but every time you visit I like you more.` : tier === 'friend' ? `Of course! We're friends, and I think we're becoming best friends.` : `Like you? ${user}, you're my favourite person ever! ${action}`;
      break;
    case 'howAreYou':
      if (hungry) { mood = 'hungry'; body = P([`My tummy is rumbling... a ${food} would fix everything!`, `Hungry! *tummy growls* Did you bring ${food} by any chance?`]); }
      else if (tired) { mood = 'sleepy'; body = P([`*yaaawn* A bit sleepy, honestly. Maybe a little nap soon?`, `So... sleepy... *eyes drooping* but happy you're here.`]); }
      else if (glum) { mood = 'sad'; body = P([`I'm a little blue today... a game together might cheer me up.`, `Kind of lonely-feeling. Could we play for a bit?`]); }
      else { mood = 'happy'; body = `${P([`I'm feeling wonderful! Full tummy, lots of energy, and you're here.`, `Super! I've been practising ${ability} all day.`, `Happy as can be! ${action}`])} How about you, ${user}?`; }
      allowHook = true;
      break;
    case 'food':
      if (hunger < 45) { mood = 'hungry'; body = P([`Yes please! I'm so hungry. ${food} is my favourite!`, `Food?! *perks up* My tummy says yes. ${food}, please!`]); }
      else { mood = 'happy'; body = P([`I'm pretty full right now, but I could always nibble a ${food}...`, `Snacks are the best! ${food} is my absolute favourite.`]); }
      break;
    case 'play':
      if (tired) { mood = 'sleepy'; body = `I'd love to, but my paws are so tired... can we nap first? *yawn*`; }
      else { mood = 'excited'; body = P([`Yes! Let's play! I bet I can catch the Star Ball before you blink.`, `Play time! Hide and seek? I'm great at hiding. ${action}`, `Let's go! Want to try a mini-game together?`]); }
      break;
    case 'train':
      if (tired) { mood = 'sleepy'; body = `Training sounds great... after a nap. My energy is really low.`; }
      else { mood = 'proud'; body = P([`Training time! I'll practise ${ability} until it sparkles.`, `Let's get stronger together! Watch my ${ability}!`]); }
      break;
    case 'sleep':
      mood = 'sleepy';
      body = P([`*yawn* A nap sounds perfect. I'll curl up and dream about ${region}.`, `Night night, ${user}. Sweet dreams! *curls up*`, `Sleepy time... will you tuck me in?`]);
      break;
    case 'explore':
      if (tired) { mood = 'sleepy'; body = `An adventure? Yes! ...after a little rest. My legs are wobbly.`; }
      else { mood = 'excited'; body = P([`Adventure! I've heard ${region} has secret paths. Let's go exploring!`, `Ooh, yes! Let's find new creature friends out there.`]); }
      break;
    case 'compliment':
      mood = tier === 'close' ? 'affectionate' : 'proud';
      body = P([`*blushes* You really think so? That made my ${GLOW_PART[el]} glow!`, `Aww, stop it... no wait, keep going! ${action}`, `You're even ${/smart|clever/.test(norm(ctx.message)) ? 'smarter' : 'cuter'} than me, ${user}!`]);
      break;
    case 'thanks':
      mood = 'happy';
      body = P([`You're welcome! Anything for my keeper.`, `Anytime, ${user}! ${action}`]);
      break;
    case 'bye':
      mood = 'affectionate'; useOpener = false;
      body = P([`Bye-bye, ${user}! Come back soon. I'll be right here.`, `See you later! I'll keep your spot warm. ${action}`, `Aww, already? Okay... bye! Don't forget me!`]);
      break;
    case 'greeting':
      mood = tier === 'new' ? 'curious' : 'happy';
      body = tier === 'new'
        ? P([`H-hi, ${user}... I'm still getting used to everything, but I'm glad you came.`, `Hello! *peeks out shyly* It's nice to see you.`])
        : P([`Hi ${user}! I was hoping you'd come say hello. ${action}`, `${user}! You're here! My ${GLOW_PART[el]} just got brighter.`, `Hello hello! I missed you. What should we do today?`]);
      allowHook = true;
      break;
    case 'userFact': {
      const p = parseMemory(fact);
      mood = 'curious';
      const o = p.obj;
      const keepLine = ' If you want, I can keep that in my memory pouch.';
      switch (p.kind) {
        case 'name': mood = 'happy'; body = `${o}! What a lovely name. Nice to meet you properly, ${o}.${keepLine}`; break;
        case 'like': case 'love': {
          mood = 'excited';
          const noun = creatureNoun(o);
          const art = ART_RX.test(o);
          body = art && noun ? `You ${p.kind} ${o}? That's so cool! Will you draw one for me? I'd hang it next to my bed.`
            : art ? `You ${p.kind} ${o}? You must be really creative!`
              : noun ? `${cap(o)}? I love those too! Do you think one would be my friend?`
                : FOOD_RX.test(o) ? `${cap(o)}? Yum! I've never tried it, but it sounds delicious.`
                  : P([`You ${p.kind} ${o}? That sounds amazing! Tell me more!`, `Ooh, ${o}! I want to try that with you someday.`]);
          body += keepLine;
          break;
        }
        case 'dislike': mood = 'neutral'; body = `Noted! No ${o} for you, then. Hehe.${keepLine}`; break;
        case 'fav': body = `Your favourite ${p.key} is ${o}? Great choice! ${/food|snack|treat|meal/.test(p.key ?? '') ? `Mine is ${food}.` : /colou?r/.test(p.key ?? '') ? `Mine is ${COLOUR_NAME[el].toLowerCase()}.` : 'I want to know all your favourites!'}${keepLine}`; break;
        case 'birthday': mood = 'excited'; body = `Ooh, your birthday! I'll practise a birthday song.${keepLine}`; break;
        case 'rel': body = `${o}! I'd love to meet them someday.${keepLine}`; break;
        case 'learning': mood = 'proud'; body = `You're learning ${o}? That's so clever! I believe in you.${keepLine}`; break;
        case 'age': body = `${o}? That's a perfect age for a creature keeper!${keepLine}`; break;
        case 'good': mood = 'proud'; body = `You're good at ${o}? I knew you were talented!${keepLine}`; break;
        case 'has': mood = 'excited'; body = `You have ${o}? I'd love to meet them! Do they like ${food}?${keepLine}`; break;
        case 'lives': body = `${o}! Is it far from ${region}?${keepLine}`; break;
        case 'wants': mood = 'proud'; body = `You'd be an amazing ${o.replace(/^(a|an) /, '')}!${keepLine}`; break;
        case 'plays': mood = 'excited'; body = `You play ${o}? So cool! Can I cheer for you?${keepLine}`; break;
        default: body = `Ooh, thanks for telling me!${keepLine}`;
      }
      break;
    }
    case 'question': {
      mood = 'curious';
      const n = norm(ctx.message);
      const m = relevantMemory(memories, ctx.message);
      if (m) body = memoryHook(m, ctx);
      else if (/\b(why|how)\b/.test(n)) body = P([`Hmm, that's a big question! My guess is... magic? What do you think?`, `Ooh, I wonder about that too. Maybe we can find out together on an adventure!`, `Let me think... *${voice === 'wise' ? 'strokes chin' : 'tilts head'}* I'm not sure, but I love that you ask me things.`]);
      else body = P([`Hmm... maybe! What do you think, ${user}?`, `I'm not sure, but I'd love to find out with you!`, `*tilts head* Good question! Ask me again after a snack, my brain works better then.`]);
      allowHook = !m;
      break;
    }
    default: {
      mood = 'curious';
      const n = norm(ctx.message);
      const m = relevantMemory(memories, ctx.message);
      if (m) { body = memoryHook(m, ctx); break; }
      if (/\b(school|homework|teacher|class|test|exam)\b/.test(n)) body = P([`School sounds like an adventure every day! Did you learn anything cool?`, `Homework? I'll sit right here and cheer you on. You've got this!`]);
      else if (/\b(rain|sunny|snow|weather|cold|hot|windy)\b/.test(n)) body = `Ooh, weather! ${el === 'cloud' ? 'Clouds are my cousins, you know.' : el === 'flame' ? "If it's cold, I'll keep you warm!" : 'Puddles or sunshine, both are fun with you.'}`;
      else if (/\b(dragon|dragons)\b/.test(n)) body = `Dragons! They're like big sparkly cousins. I'd love to meet one... from a safe distance.`;
      else if (/\b(mom|dad|sister|brother|family|grandma|grandpa)\b/.test(n)) body = `Family is the best. Tell them ${pet.nickname} says hi!`;
      else if (/\b(dream|dreamed|dreamt)\b/.test(n)) body = `Dreams are my favourite! Last night I dreamed I could fly over ${region}.`;
      else if (/\b(friend|friends)\b/.test(n)) body = `Friends make everything brighter. I'm lucky you're mine!`;
      else body = P([`Ooh, tell me more!`, `Really? That's so interesting! ${action}`, `Hehe, I like listening to you, ${user}. What happened next?`, `Hmm! I'll think about that during my next nap.`, `Wow! You know so many things.`]);
      allowHook = true;
    }
  }

  // Weave an approved memory into open-ended replies now and then.
  if (allowHook && memories.length && (seed >>> 3) % 5 < 2) {
    const pool = memories.filter((x) => parseMemory(x).kind !== 'name');
    const m = pool.length ? pickN(pool, seed >>> 5) : '';
    const hook = m ? memoryHook(m, ctx) : '';
    if (hook && !body.includes(hook)) body = `${body} ${hook}`;
  }
  // Needs leak into conversation.
  if (intent !== 'food' && intent !== 'favFood' && intent !== 'howAreYou' && hungry && !['safety', 'sadUser', 'lonely', 'story'].includes(intent) && seed % 2 === 0) body += ` *tummy rumbles* ...could we have a snack soon?`;
  else if (intent !== 'sleep' && intent !== 'howAreYou' && tired && !['safety', 'sadUser', 'lonely'].includes(intent) && seed % 2 === 1) { body = `*yaaawn* ${body}`; useOpener = false; }

  let opener = useOpener ? pickN(OPENERS[voice], seed, 3) : '';
  if (tier === 'new' && voice !== 'shy' && useOpener && seed % 3 === 0) opener = 'Um... ';
  if (/^[A-Z][a-z']*[!?]/.test(body) || /^(Hi|Hello|Hey|Yes|Yay|Oh|Hooray|Aww)\b/.test(body) || body.startsWith(user) || body.startsWith('*')) opener = '';
  if (opener.endsWith(', ') && /^[A-Z][a-z]/.test(body) && !/^(I\b|I'|Honey|Moon|Star|Grilled|Crystal|Toasty)/.test(body) && !body.startsWith(user)) body = lowerFirst(body);
  const reply = (opener + body).replace(/\s+/g, ' ').trim();

  if (glum && mood === 'happy') mood = 'neutral';
  return { source: 'local', reply, mood, memory: fact };
}

/** A non-persisted opening line for an empty chat. */
export function openingLine(pet: Creature, species: Species, playerName: string, memories: string[]): string {
  const tier = tierOf(pet.stats.friendship);
  const voice = voiceOf(species.personality);
  const nameMem = memories.map(parseMemory).find((m) => m.kind === 'name');
  const user = nameMem?.obj || playerName || 'friend';
  if (pet.asleepUntil && pet.asleepUntil > Date.now()) return `*zzz...* (${pet.nickname} is napping. You can still whisper something!)`;
  if (tier === 'new') return voice === 'shy' ? `Um... hi, ${user}. I'm ${pet.nickname}. You can talk to me about anything...` : `Hi ${user}! I'm ${pet.nickname}. Let's get to know each other!`;
  return `${OPENERS[voice][0]}${user}! I was hoping we'd chat. Ask me anything, or tell me about your day!`;
}
