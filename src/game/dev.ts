// Dev helpers (window.__cv): seed a rich save for screenshots/QA. Not used by gameplay.
import { commit, flushSave, resetSave, getState, exportSave, importSave } from './store';
import { newCreature, addCreature, addItem, markSeen, addEgg, ensureDaily } from './kernel';

export function devSeed(kind: 'rich' | 'starter' = 'rich') {
  resetSave();
  commit((s) => {
    s.playerName = 'Aria';
    const a = newCreature('emberkit', 'starter', 'Pip');
    addCreature(s, a, true);
    s.onboarded = true;
    s.counters.adopted = 1;
    ensureDaily(s);
    if (kind === 'starter') return;
    a.level = 9; a.xp = 40; a.trainingCount = 6; a.exploreCount = 4; a.stats = { happiness: 82, hunger: 64, energy: 58, friendship: 47 };
    a.memories = [{ id: 'm1', text: 'Loves drawing dragons', createdAt: Date.now() - 86400e3, source: 'chat', approved: true }];
    const b = newCreature('puddlefin', 'wild', 'Bubbles'); b.level = 6; b.stats.friendship = 45; addCreature(s, b);
    const c = newCreature('lunabun', 'egg', 'Nova'); c.level = 5; c.stats.friendship = 52; addCreature(s, c);
    const d = newCreature('shroomp', 'wild'); d.level = 3; addCreature(s, d);
    for (const id of ['acornet', 'gemmouse', 'cinderhog', 'nimbusheep', 'bubblot', 'quartzowl']) markSeen(s, id, 'forest');
    s.coins = 1240; s.gems = 12; s.playerXp = 520;
    for (const [id, n] of Object.entries({ berry: 5, fish: 3, honeycake: 2, starfruit: 2, crystalcandy: 2, ball: 1, feather: 1, 'shard-flame': 1, 'fusion-core': 2, bow: 1, scarf: 1 })) addItem(s, id, n);
    s.regions.crystal.unlocked = true; s.regions.ocean.unlocked = true; s.regions.forest.expeditions = 4;
    addEgg(s, 'moon', 'rare'); s.eggs[0].warmth = 6;
    addEgg(s, 'leaf', 'common'); s.eggs[1].warmth = 5;
    s.counters.fed = 12; s.counters.explored = 4; s.counters.trained = 6;
    ensureDaily(s);
  });
  flushSave();
}

declare global { interface Window { __cv?: unknown } }
if (typeof window !== 'undefined') window.__cv = { devSeed, getState, exportSave, importSave, resetSave };

// Dev: open any URL with ?seed=rich (or starter/fresh) to load a demo save, e.g. http://localhost:5185/?seed=rich
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  const p = new URLSearchParams(location.search).get('seed');
  if (p === 'rich' || p === 'starter') { devSeed(p); history.replaceState(null, '', location.pathname); }
  else if (p === 'fresh') { resetSave(); history.replaceState(null, '', location.pathname); }
}
