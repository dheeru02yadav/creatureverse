// QA for package B (explore / expedition / hatchery / mini-games).
// usage: node scripts/qa-b.mjs [outDir]   (dev server on :5185). Phone 393x852 with safe areas.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || '/tmp/cv-qa-b';
mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:5185';
const Q = '?nopreview=1&sat=54&sab=26';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log('  ✓', msg); } else { fail++; console.log('  ✗', msg); } };
const S = () => p.evaluate(() => window.__cv.getState());
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const go = async (r) => { await p.goto(BASE + r + Q); await p.waitForTimeout(1200); };
/** patch the save through export/import (dev only) */
const patch = (fn) => p.evaluate((src) => { const s = JSON.parse(window.__cv.exportSave()); new Function('s', src)(s); window.__cv.importSave(JSON.stringify(s)); }, fn);
const tap = async (sel) => { await p.locator(sel).first().click(); };

await p.goto(BASE + '/adopt' + Q); await p.waitForTimeout(800);
await p.evaluate(() => window.__cv.devSeed('rich'));

// ------------------------------------------------------------------ EXPEDITION
console.log('Expedition');
await go('/explore');
await shot('01-explore');
let s0 = await S();
const pet0 = s0.creatures.find((c) => c.uid === s0.activeUid);
await tap('[data-testid=go-explore]');
await p.waitForTimeout(1600);
let s1 = await S();
const pet1 = s1.creatures.find((c) => c.uid === s1.activeUid);
ok(p.url().includes('/explore/forest'), 'navigated to /explore/forest');
ok(s1.expedition?.region === 'forest' && s1.expedition.spots.length === 3, 'expedition started with 3 spots');
ok(Math.abs(pet0.stats.energy - 12 - pet1.stats.energy) < 0.6, `energy cost applied (${pet0.stats.energy} → ${pet1.stats.energy})`);
await shot('02-expedition-start');

// resume after refresh
await go('/explore/forest');
ok((await S()).expedition?.id === s1.expedition.id, 'expedition resumes after a refresh');

// force a creature encounter on the first spot (pity counter)
await patch("s.regions.forest.sinceCreature = 4;");
await p.waitForTimeout(300);
await tap('[data-spot="0"]');
await p.waitForTimeout(1700);
let s2 = await S();
ok(s2.expedition.spots[0].opened && s2.expedition.spots[0].result.kind === 'creature', `spot 0 → creature (${s2.expedition.spots[0].result?.speciesId})`);
ok(!!s2.discoveries[s2.expedition.spots[0].result.speciesId], 'encountered species marked seen');
await shot('03-encounter');
const ownedBefore = s2.creatures.length;
await tap('[data-testid=befriend]');
await p.waitForTimeout(400);
await shot('04-befriend-pick');
const foodBtn = p.locator('[data-testid^=food-]:not([data-testid=food-none])').first();
const foodId = (await foodBtn.getAttribute('data-testid')).replace('food-', '');
const foodBefore = s2.inventory[foodId];
await foodBtn.click();
await p.waitForTimeout(1800);
await shot('05-befriend-result');
let s3 = await S();
const r0 = s3.expedition.spots[0].result;
ok(r0.befriended || r0.fled, `befriend resolved (${r0.befriended ? 'befriended' : 'ran away'})`);
ok(s3.inventory[foodId] === foodBefore - 1, `offered food consumed (${foodId})`);
ok(r0.befriended ? s3.creatures.length === ownedBefore + 1 : s3.creatures.length === ownedBefore, 'creature roster updated correctly');
await tap('[data-testid=outcome-ok]');
await p.waitForTimeout(500);

for (const id of [1, 2]) {
  await tap(`[data-spot="${id}"]`);
  await p.waitForTimeout(1700);
  const st = await S();
  const res = st.expedition.spots[id].result;
  ok(st.expedition.spots[id].opened && !!res, `spot ${id} → ${res?.kind}`);
  if (id === 1) await shot('06-reveal');
  if (res.kind === 'creature') await tap('[data-testid=let-go]');
  else await tap('[data-testid=found-ok]');
  await p.waitForTimeout(600);
}
const s4 = await S();
ok(s4.expedition.spots.every((x) => x.opened), 'all 3 spots opened');
await shot('07-all-searched');
await tap('[data-testid=end-expedition]');
await p.waitForTimeout(1500);
await shot('08-summary');
const s5 = await S();
const pet5 = s5.creatures.find((c) => c.uid === s5.activeUid);
ok(s5.expedition === null, 'expedition cleared');
ok(s5.regions.forest.expeditions === s0.regions.forest.expeditions + 1, 'region expedition count +1');
ok(s5.counters.explored === s0.counters.explored + 1, "counter 'explored' +1");
ok(pet5.exploreCount === pet0.exploreCount + 1, 'pet exploreCount +1');
ok(pet5.level > pet0.level || pet5.xp !== pet0.xp, 'pet gained expedition XP');

// ------------------------------------------------------------------ HATCHERY
console.log('Hatchery');
await p.evaluate(() => window.__cv.devSeed('rich'));
await go('/hatchery');
await shot('10-hatchery');
const h0 = await S();
const egg = h0.eggs.find((e) => e.element === 'leaf') ?? h0.eggs[0];
const startWarm = egg.warmth;
await tap(`[data-egg="${egg.id}"]`);
await p.waitForTimeout(300);
let h1 = await S();
ok(Math.abs(h1.eggs.find((e) => e.id === egg.id).warmth - (startWarm + 0.5)) < 0.05, `tap warms +0.5 (${startWarm} → ${h1.eggs.find((e) => e.id === egg.id).warmth})`);
await tap(`[data-egg="${egg.id}"]`); // cooldown: should not warm again immediately
await p.waitForTimeout(100);
ok(Math.abs((await S()).eggs.find((e) => e.id === egg.id).warmth - h1.eggs.find((e) => e.id === egg.id).warmth) < 0.05, 'warm cooldown respected');
for (let i = 0; i < 30; i++) {
  const e = (await S()).eggs.find((x) => x.id === egg.id);
  if (!e || e.warmth >= e.need) break;
  await p.waitForTimeout(950);
  await tap(`[data-egg="${egg.id}"]`);
}
await p.waitForTimeout(400);
const h2 = await S();
ok(h2.eggs.find((e) => e.id === egg.id).warmth >= egg.need, 'egg fully warmed');
await shot('11-egg-ready');
await tap(`[data-hatch="${egg.id}"]`);
await p.waitForTimeout(1500);
await shot('12-hatching');
await p.waitForTimeout(2200);
await shot('13-hatched');
const h3 = await S();
ok(!h3.eggs.some((e) => e.id === egg.id), 'egg removed');
ok(h3.creatures.length === h0.creatures.length + 1 && h3.creatures.at(-1).origin === 'egg', 'creature added with origin egg');
ok(h3.counters.eggsHatched === h0.counters.eggsHatched + 1, "counter 'eggsHatched' +1");
await p.locator('[data-testid=nickname]').fill('Sprout');
await tap('[data-testid=nickname-save]');
await p.waitForTimeout(500);
ok((await S()).creatures.at(-1).nickname === 'Sprout', 'nickname saved');

// ------------------------------------------------------------------ MINI-GAMES
console.log('Mini-games');
await go('/play');
await shot('20-games-hub');
const g0 = await S();
await go('/play/memory');
await shot('21-memory-start');
await tap('[data-testid=game-start]');
await p.waitForTimeout(3600); // countdown
await shot('22-memory-play');
// play through: match every pair using the card data attributes
for (let round = 0; round < 10; round++) {
  const cards = await p.$$eval('[data-card]:not([data-matched=true])', (els) => els.map((e) => ({ i: e.getAttribute('data-card'), k: e.getAttribute('data-kind') })));
  if (!cards.length) break;
  const k = cards[0].k; const pair = cards.filter((c) => c.k === k).slice(0, 2);
  await tap(`[data-card="${pair[0].i}"]`); await p.waitForTimeout(150);
  await tap(`[data-card="${pair[1].i}"]`); await p.waitForTimeout(650);
}
await p.waitForTimeout(1500);
await shot('23-memory-end');
const g1 = await S();
ok(g1.minigames.memory.plays === g0.minigames.memory.plays + 1, 'memory play recorded');
ok(g1.minigames.memory.best > 0, `best score saved (${g1.minigames.memory.best})`);
ok(g1.counters.minigames === g0.counters.minigames + 1, "counter 'minigames' +1");
ok(g1.coins > g0.coins, `coins rewarded (+${g1.coins - g0.coins})`);
// idempotent: re-render / double finish must not reward twice
await p.waitForTimeout(800);
ok((await S()).minigames.memory.plays === g1.minigames.memory.plays, 'finish is idempotent (no double reward)');

for (const g of ['snack', 'spark']) {
  await go(`/play/${g}`);
  await shot(`24-${g}-start`);
  await tap('[data-testid=game-start]');
  await p.waitForTimeout(4200);
  await shot(`25-${g}-play`);
  // a few interactions so the game is exercised
  for (let i = 0; i < 6; i++) {
    if (g === 'snack') { const want = await p.getAttribute('[data-want]', 'data-want').catch(() => null); if (want) await tap(`[data-food="${want}"]`).catch(() => {}); }
    else await p.keyboard.press('Space');
    await p.waitForTimeout(g === 'snack' ? 500 : 420);
  }
  await shot(`26-${g}-mid`);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (errors.length) console.log('CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n'));
else console.log('No console errors.');
await b.close();
process.exit(fail ? 1 : 0);
