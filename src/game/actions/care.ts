// Care actions (package A): adopt, pet, feed, play, train, sleep, wake.
// Every action returns a Reaction so the UI can animate the creature and show an in-character line.
import { commit, getState, subscribe } from '../store';
import type { Reaction, Creature, Mood, PetStats, SaveState, Species, Element } from '../types';
import { ACTION_XP, FRIENDSHIP_GAIN, ACTION_COST, NAP_MS, NAP_ENERGY, PET_COOLDOWN_MS } from '../constants';
import { changeStats, grantXp, track, addCreature, newCreature, log, speciesOf, applyDecay, spendCoins, grantReward, moodFromStats } from '../kernel';
import { SPECIES_BY_ID } from '../data/species';
import { ITEM_BY_ID } from '../data/world';

/** Adopting another starter after the first one costs coins. */
export const EXTRA_STARTER_COST = 500;
/** Welcome basket for the very first adoption (on top of the fresh-save pantry). */
export const WELCOME_BASKET = { starfruit: 1, feather: 1 } as const;

export type AdoptResult = Reaction & { uid?: string };

// ---------------------------------------------------------------- voices
type Voice = 'bold' | 'gentle' | 'calm' | 'dreamy';
function voiceOf(sp: Species): Voice {
  const p = sp.personality.toLowerCase();
  if (/bold|cheeky|brave|fearless|loyal|free/.test(p)) return 'bold';
  if (/shy|sweet|gentle|giggly|kind/.test(p)) return 'gentle';
  if (/steady|thoughtful|calm|wise|serene|patient|clever|noble|unshakable|guardian/.test(p)) return 'calm';
  return 'dreamy';
}
const SOUND: Record<Element, string> = { flame: '*crackle*', tide: '*blub blub*', leaf: '*rustle*', crystal: '*chime*', cloud: '*fwoosh*', moon: '*twinkle*' };
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const fill = (t: string, c: Creature, extra: Record<string, string> = {}) =>
  t.replace(/\{name\}/g, c.nickname).replace(/\{snd\}/g, SOUND[speciesOf(c).element]).replace(/\{(\w+)\}/g, (_, k: string) => extra[k] ?? '');

/** Lines per voice. {name} = nickname, {snd} = element sound, {food} = food name. */
const LINES: Record<string, Record<Voice, string[]>> = {
  petNew: {
    bold: ['Hey! ...okay, that was nice.', 'Heh, you scratch good.', '{snd} Fine, one more.'],
    gentle: ['Oh! ...hi. That tickles.', '*leans in a tiny bit*', 'Your hands are warm...'],
    calm: ['Mm. A kind touch.', '*closes its eyes slowly*', 'I like your rhythm.'],
    dreamy: ['Ooh, like a cloud pillow!', '*hums happily*', 'Do it again in a dream?'],
  },
  petFriend: {
    bold: ['Best keeper ever, obviously.', '{snd} You and me, partner!', 'Behind the ears! Yes!'],
    gentle: ['I feel so safe with you.', '*nuzzles your hand*', 'I saved my best purr for you.'],
    calm: ['Right here is my favourite place.', '*rests its head on you*', 'You always know.'],
    dreamy: ['I dreamt of this exact pat!', '*floats into your arms*', 'You smell like starlight.'],
  },
  petCooldown: {
    bold: ['Heh, save some for later!', 'I’m all patted out. For now.'],
    gentle: ['*already glowing from the last pat*', 'So many pats... my heart is full.'],
    calm: ['Patience. I am still enjoying the last one.', '*content sigh*'],
    dreamy: ['Still floating from the last pat...', '*sways happily*'],
  },
  feed: {
    bold: ['Nom! More!', '{snd} That hit the spot.', 'Crunchy. Approved.'],
    gentle: ['Thank you... it’s yummy.', '*small happy munches*', 'I’ll save a crumb for you.'],
    calm: ['A fine meal. Thank you.', '*chews thoughtfully*', 'Nourishing.'],
    dreamy: ['Tastes like a sunny morning!', '*munch munch, hum hum*', 'Yum, sparkly!'],
  },
  favorite: {
    bold: ['{food}!! You remembered! {snd}', 'MY FAVOURITE! You’re the best!'],
    gentle: ['{food}... my favourite. You remembered.', '*happy little tears* {food}!'],
    calm: ['{food}. You truly know me.', 'My favourite. This means a lot.'],
    dreamy: ['{food}! I was literally dreaming about it!', 'Favourite food day! {snd}'],
  },
  stuffed: {
    bold: ['Can’t. Too full. Maybe later.', '*pushes the bowl away* Stuffed!'],
    gentle: ['I’m so full... thank you though.', '*tummy too round for more*'],
    calm: ['I have eaten enough for now.', 'Save it for later, friend.'],
    dreamy: ['My tummy is a full balloon!', 'No more, I’ll float away!'],
  },
  play: {
    bold: ['Tag! You’re it! {snd}', 'Again! Faster this time!', 'Can’t catch me!'],
    gentle: ['*giggles and hides behind you*', 'That was so fun!', 'Hehe, I caught you!'],
    calm: ['A good game. My heart is light.', '*a rare little bounce*', 'Let us play again soon.'],
    dreamy: ['Wheee! Round and round!', 'Like chasing shooting stars!', '*spins happily*'],
  },
  toy: {
    bold: ['The {toy}?! Mine now!', '{snd} Watch me get it!', 'Best toy. Throw it again!'],
    gentle: ['A {toy}... for me? I love it.', '*hugs the {toy}*', 'So soft and fun!'],
    calm: ['A {toy}. Fascinating.', '*inspects the {toy}, then pounces*', 'Thank you. This is delightful.'],
    dreamy: ['The {toy} sparkles like a dream!', 'Look how it floats!', '*plays with the {toy} in a happy daze*'],
  },
  train: {
    bold: ['Did you see that?! I’m getting stronger!', '{snd} Nailed it!', 'Hah! Too easy. Next!'],
    gentle: ['I did it... I really did it!', 'Was that good? I tried my best!', '*proud little wiggle*'],
    calm: ['Discipline grows like a seed.', 'One step stronger.', '*bows proudly*'],
    dreamy: ['I flew higher than ever!', 'I think I just levelled up my heart!', 'Training is like dancing!'],
  },
  tooTired: {
    bold: ['Ugh... legs... jelly... nap first?', 'Even heroes need a nap.'],
    gentle: ['I’m so sleepy... can I rest?', '*yawns, eyes drooping*'],
    calm: ['My energy is spent. Rest, then train.', 'A tired body learns nothing.'],
    dreamy: ['Zzz... wha? Too sleepy...', '*yawns a tiny cloud*'],
  },
  tooHungry: {
    bold: ['Can’t train on an empty tummy!', '*tummy growls loudly* ...snack first?'],
    gentle: ['My tummy hurts a little... food first?', '*looks at the food bowl*'],
    calm: ['Feed me first, and I will give my all.', 'An empty belly, an empty training.'],
    dreamy: ['I’m dreaming of snacks instead...', '*tummy rumbles like thunder*'],
  },
  sleep: {
    bold: ['Fine... a short nap. Short!', '*curls up* ...wake me for snacks.'],
    gentle: ['Goodnight... stay close?', '*snuggles into a little ball*'],
    calm: ['Rest is part of the path.', '*settles down peacefully*'],
    dreamy: ['Off to dreamland! See you there!', '*yawns* ...nighty night...'],
  },
  notSleepy: {
    bold: ['Sleep? I’m wide awake! Let’s do something!', 'Nap? Nope. Too much energy!'],
    gentle: ['I’m not sleepy yet... play with me?', '*bright eyes* Not tired!'],
    calm: ['I am well rested.', 'Later, perhaps. I feel strong.'],
    dreamy: ['I can dream with my eyes open!', 'Too bouncy to nap!'],
  },
  wakeFull: {
    bold: ['I’m BACK! Fully charged!', '{snd} Good morning, world!'],
    gentle: ['*stretches* ...good morning.', 'I dreamt about you!'],
    calm: ['Rested and ready.', '*a long, satisfied stretch*'],
    dreamy: ['I had the sparkliest dream!', 'Mmm... is it morning? Yay!'],
  },
  wakeEarly: {
    bold: ['Hey! I was sleeping! ...fine.', '*grumbles* Five more minutes...'],
    gentle: ['Oh... is it time already? *rubs eyes*', '*sleepy blink*'],
    calm: ['A short rest is still a rest.', '*yawns* I am awake.'],
    dreamy: ['Wha... where did my dream go?', '*still half asleep*'],
  },
  asleep: {
    bold: ['Zzz... snack... zzz...', '*snores proudly*'],
    gentle: ['*soft little snores*', 'Zzz...'],
    calm: ['*breathes slowly, deeply asleep*', 'Zzz...'],
    dreamy: ['*mumbles about clouds*', 'Zzz... sparkles... zzz'],
  },
  sad: {
    bold: ['...you’re back. Took you long enough.', '*pretends not to care, but does*'],
    gentle: ['I missed you... a lot.', '*sniffles* You came back...'],
    calm: ['It was quiet without you.', 'I waited for you.'],
    dreamy: ['I dreamt you forgot me...', '*small sad hum*'],
  },
};
const line = (key: keyof typeof LINES, c: Creature, extra?: Record<string, string>) => fill(pick(LINES[key][voiceOf(speciesOf(c))]), c, extra);

// ---------------------------------------------------------------- helpers
const fail = (mood: Mood, text: string): Reaction => ({ ok: false, mood, line: text, deltas: {}, xp: 0 });
const isAsleep = (c: Creature, now = Date.now()) => !!c.asleepUntil && c.asleepUntil > now;

/** Run a care recipe on a creature inside one commit. */
function withPet(uid: string, fn: (s: SaveState, c: Creature, now: number) => Reaction): Reaction {
  return commit((s) => {
    applyDecay(s);
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c) return fail('neutral', 'That creature is not here.');
    return fn(s, c, Date.now());
  });
}

/** Apply stat deltas + xp, set mood, return the reaction. */
function reward(s: SaveState, c: Creature, mood: Mood, text: string, deltas: Partial<PetStats>, xp: number, now: number): Reaction {
  const before = { ...c.stats };
  changeStats(c, deltas);
  const real: Partial<PetStats> = {};
  for (const k of Object.keys(deltas) as (keyof PetStats)[]) { const d = Math.round((c.stats[k] - before[k]) * 10) / 10; if (d) real[k] = d; }
  const levelUp = xp ? grantXp(s, c, xp) : 0;
  c.mood = mood;
  c.lastCaredAt = now;
  return { ok: true, mood, line: text, deltas: real, xp, levelUp: levelUp || undefined };
}

/** A neglected pet (low happiness/hunger) greets you sadly before cheering up. */
const neglected = (c: Creature) => c.stats.happiness < 25 || (c.stats.hunger < 20 && c.stats.happiness < 40);

// ---------------------------------------------------------------- actions
export function adoptStarter(speciesId: string, nickname: string): AdoptResult {
  return commit((s): AdoptResult => {
    const sp = SPECIES_BY_ID[speciesId];
    if (!sp || !sp.starter) return fail('neutral', 'That creature is not a starter.');
    const first = s.creatures.length === 0;
    if (!first && !spendCoins(s, EXTRA_STARTER_COST)) return fail('sad', `You need ${EXTRA_STARTER_COST} coins to adopt another starter.`);
    const name = nickname.trim().slice(0, 20) || sp.name;
    const c = newCreature(sp.id, 'starter', name);
    c.mood = 'excited';
    c.stats = { happiness: 80, hunger: 75, energy: 85, friendship: 12 };
    addCreature(s, c, true); // marks discovered + caught
    track(s, 'adopted');
    if (first) {
      const basket: Record<string, number> = { ...WELCOME_BASKET };
      basket[sp.favoriteFood] = (basket[sp.favoriteFood] ?? 0) + 2;
      grantReward(s, { items: basket }, 'Welcome basket');
    }
    s.onboarded = true;
    log(s, `Welcome home, ${name} the ${sp.name}!`);
    const voice = voiceOf(sp);
    const hello = { bold: `Hi! I’m ${name}! Let’s go on adventures!`, gentle: `H-hi... I’m ${name}. Will you take care of me?`, calm: `I am ${name}. I am glad it was you.`, dreamy: `I’m ${name}! I dreamt you’d find me!` }[voice];
    return { ok: true, mood: 'excited', line: hello, deltas: {}, xp: 0, uid: c.uid };
  });
}

export function petCreature(uid: string): Reaction {
  return withPet(uid, (s, c, now) => {
    if (isAsleep(c, now)) return fail('sleepy', line('asleep', c));
    if (c.lastPetAt && now - c.lastPetAt < PET_COOLDOWN_MS) return { ...fail('happy', line('petCooldown', c)), ok: false };
    const wasSad = neglected(c);
    c.lastPetAt = now;
    track(s, 'petted');
    const close = c.stats.friendship >= 50;
    const text = wasSad ? line('sad', c) : line(close ? 'petFriend' : 'petNew', c);
    return reward(s, c, wasSad ? 'sad' : close ? 'affectionate' : 'happy', text, { happiness: 6, friendship: FRIENDSHIP_GAIN.pet }, ACTION_XP.pet, now);
  });
}

export function feed(uid: string, itemId: string): Reaction {
  return withPet(uid, (s, c, now) => {
    const it = ITEM_BY_ID[itemId];
    if (!it || it.kind !== 'food') return fail('curious', 'That doesn’t look edible...');
    if ((s.inventory[itemId] ?? 0) < 1) return fail('curious', `No ${it.name} left in the pantry.`);
    if (isAsleep(c, now)) return fail('sleepy', line('asleep', c));
    if (c.stats.hunger >= 96) return fail('neutral', line('stuffed', c));
    s.inventory[itemId] -= 1;
    track(s, 'fed');
    const sp = speciesOf(c);
    const fav = sp.favoriteFood === itemId;
    const e = it.effect ?? {};
    const deltas: Partial<PetStats> = {
      hunger: e.hunger ?? 15,
      happiness: (e.happiness ?? 0) + (fav ? 8 : 2),
      energy: e.energy ?? 0,
      friendship: fav ? FRIENDSHIP_GAIN.favoriteFood : FRIENDSHIP_GAIN.feed,
    };
    if (fav) log(s, `${c.nickname} devoured their favourite ${it.name}!`);
    const text = fav ? line('favorite', c, { food: it.name }) : line('feed', c);
    return reward(s, c, fav ? 'excited' : 'happy', text, deltas, ACTION_XP.feed + (e.xp ?? 0), now);
  });
}

export function playWith(uid: string, toyId?: string): Reaction {
  return withPet(uid, (s, c, now) => {
    if (isAsleep(c, now)) return fail('sleepy', line('asleep', c));
    const toy = toyId ? ITEM_BY_ID[toyId] : undefined;
    if (toyId && (!toy || toy.kind !== 'toy' || (s.inventory[toyId] ?? 0) < 1)) return fail('curious', 'You don’t have that toy yet.');
    const energyNeed = toy ? Math.abs(toy.effect?.energy ?? 0) + 2 : ACTION_COST.play.energy;
    if (c.stats.energy < energyNeed) return fail('sleepy', line('tooTired', c));
    if (c.stats.hunger < 12) return fail('hungry', line('tooHungry', c));
    const sp = speciesOf(c);
    const favAct = sp.favoriteActivity === 'play';
    const wasSad = neglected(c);
    track(s, 'played');
    if (toy) {
      track(s, 'toysGiven');
      const e = toy.effect ?? {};
      const deltas: Partial<PetStats> = { happiness: (e.happiness ?? 10) + (favAct ? 4 : 0), energy: e.energy ?? -4, hunger: -3, friendship: FRIENDSHIP_GAIN.toy };
      return reward(s, c, 'excited', wasSad ? line('sad', c) : line('toy', c, { toy: toy.name }), deltas, ACTION_XP.toy, now);
    }
    const deltas: Partial<PetStats> = { happiness: 12 + (favAct ? 4 : 0), energy: -ACTION_COST.play.energy, hunger: -ACTION_COST.play.hunger, friendship: FRIENDSHIP_GAIN.play };
    return reward(s, c, wasSad ? 'happy' : 'excited', wasSad ? line('sad', c) : line('play', c), deltas, ACTION_XP.play, now);
  });
}

export function train(uid: string): Reaction {
  return withPet(uid, (s, c, now) => {
    if (isAsleep(c, now)) return fail('sleepy', line('asleep', c));
    if (c.stats.energy < ACTION_COST.train.energy + 5) return fail('sleepy', line('tooTired', c));
    if (c.stats.hunger < 25) return fail('hungry', line('tooHungry', c));
    const favAct = speciesOf(c).favoriteActivity === 'train';
    c.trainingCount += 1;
    track(s, 'trained');
    if (c.trainingCount % 5 === 0) log(s, `${c.nickname} finished training session #${c.trainingCount}!`);
    const deltas: Partial<PetStats> = { energy: -ACTION_COST.train.energy, hunger: -ACTION_COST.train.hunger, happiness: favAct ? 6 : 2, friendship: FRIENDSHIP_GAIN.train };
    return reward(s, c, 'proud', line('train', c), deltas, ACTION_XP.train + (favAct ? 4 : 0), now);
  });
}

export function sleep(uid: string): Reaction {
  return withPet(uid, (s, c, now) => {
    if (isAsleep(c, now)) return fail('sleepy', line('asleep', c));
    if (c.stats.energy >= 90) return fail('excited', line('notSleepy', c));
    c.asleepUntil = now + NAP_MS;
    track(s, 'slept');
    log(s, `${c.nickname} curled up for a nap.`);
    return reward(s, c, 'sleepy', line('sleep', c), { happiness: 2 }, 0, now);
  });
}

/** Wake up: full nap energy if the nap finished, a share of it (and a grumble) if woken early. */
export function wake(uid: string): Reaction {
  return commit((s): Reaction => {
    const c = s.creatures.find((x) => x.uid === uid);
    if (!c) return fail('neutral', 'That creature is not here.');
    const now = Date.now();
    if (!c.asleepUntil) {
      // applyDecay may already have woken it up (nap finished in the background)
      return { ok: true, mood: moodFromStats(c), line: line('wakeFull', c), deltas: {}, xp: 0 };
    }
    const done = c.asleepUntil <= now;
    const frac = done ? 1 : Math.max(0, Math.min(1, 1 - (c.asleepUntil - now) / NAP_MS));
    c.asleepUntil = undefined;
    const energy = Math.round(NAP_ENERGY * frac);
    const early = frac < 0.5;
    log(s, done ? `${c.nickname} woke up refreshed.` : `${c.nickname} was woken up early.`);
    return reward(s, c, early ? 'sad' : 'happy', line(done ? 'wakeFull' : 'wakeEarly', c), { energy, happiness: early ? -3 : 3 }, 0, now);
  });
}

/** Read-only helpers for the UI. */
export const asleepLeft = (c: Creature, now = Date.now()) => (c.asleepUntil && c.asleepUntil > now ? c.asleepUntil - now : 0);
export const petCooldownLeft = (c: Creature, now = Date.now()) => (c.lastPetAt ? Math.max(0, PET_COOLDOWN_MS - (now - c.lastPetAt)) : 0);
export const adoptCost = (s: SaveState) => (s.creatures.length === 0 ? 0 : EXTRA_STARTER_COST);

// ---------------------------------------------------------------- hunger notifications
// Local browser notification when the active pet gets hungry while this tab is hidden.
// Works only while the tab is open (no push server); idempotent.
let watching = false;
let notifiedFor: string | null = null;
export function startHungerWatch() {
  if (watching || typeof window === 'undefined' || !('Notification' in window)) return;
  watching = true;
  const check = () => {
    const s = getState();
    const c = s.creatures.find((x) => x.uid === s.activeUid);
    if (!c) return;
    const hungry = c.stats.hunger < 25;
    if (!hungry) { if (notifiedFor === c.uid) notifiedFor = null; return; }
    if (notifiedFor === c.uid || !s.settings.notifications || !document.hidden || Notification.permission !== 'granted') return;
    notifiedFor = c.uid;
    try { new Notification(`${c.nickname} is hungry!`, { body: `${c.nickname} is peeking at the food bowl. Come back for a snack?`, icon: '/favicon.svg', tag: 'cv-hungry' }); } catch { /* some browsers need a service worker */ }
  };
  subscribe(check);
  setInterval(check, 60_000);
}
