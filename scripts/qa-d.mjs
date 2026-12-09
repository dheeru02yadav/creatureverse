// QA for package D (AI client, local brain, talk + memories, creatures, collection). Requires dev server on :5185.
// usage: node scripts/qa-d.mjs [outDir]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2] || 'qa-shots/d';
mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:5185';
const Q = 'nopreview=1&sat=54&sab=26';
const url = (p) => `${BASE}${p}${p.includes('?') ? '&' : '?'}${Q}`;

const results = [];
const ok = (name, cond, extra = '') => { results.push({ name, pass: !!cond, extra }); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? `  — ${extra}` : ''}`); };

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const S = () => p.evaluate(() => window.__cv.getState());
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });
const dialog = () => p.getByRole('dialog');

await p.goto(url('/adopt'));
await p.waitForTimeout(800);
await p.evaluate(() => window.__cv.devSeed('rich'));

// ---------------------------------------------------------------- AI client honesty + creature designer
const ai = await p.evaluate(async () => {
  const c = await import('/src/ai/client.ts');
  const st = await c.aiStatus(true);
  const spec = await c.generateCreatureSpec('Create a tiny magical fox with butterfly wings, crystal horns, glowing blue fur, and a shy personality.');
  const portrait = await c.generatePortrait('a fox');
  return { st, spec, portrait };
});
ok('aiStatus reports no text key (no keys configured)', ai.st.text === false, JSON.stringify(ai.st));
ok('generateCreatureSpec falls back honestly (source local + note)', ai.spec.source === 'local' && /not connected/i.test(ai.spec.note ?? ''), ai.spec.note);
const L = ai.spec.spec.look;
ok('fox spec: butterfly wings', L.wings === 'butterfly');
ok('fox spec: crystal horns', L.horns === 'crystal');
ok('fox spec: shy personality', /shy/i.test(ai.spec.spec.personality), ai.spec.spec.personality);
ok('fox spec: tiny body', L.body === 'tiny');
ok('fox spec: glowing blue fur → blue primary', /^#5aa7f5$/i.test(L.primary), `${L.primary} ${ai.spec.spec.traits.join(', ')}`);
ok('fox spec: name/species/abilities filled', ai.spec.spec.name.length > 2 && /fox/i.test(ai.spec.spec.species) && ai.spec.spec.abilities.length >= 3, `${ai.spec.spec.name} the ${ai.spec.spec.species}`);
ok('generatePortrait returns source none + note', ai.portrait.source === 'none' && !!ai.portrait.note, ai.portrait.note);

// ---------------------------------------------------------------- TALK
let s = await S();
const pip = s.activeUid;
const friendship0 = s.creatures.find((c) => c.uid === pip).stats.friendship;
const chatted0 = s.counters.chatted;
await p.goto(url(`/talk/${pip}`));
await p.waitForTimeout(1200);
await shot('01-talk-open');

// remove the seeded memory first via the Memories sheet (exercises delete)
await p.getByRole('button', { name: 'Memories' }).click();
await p.waitForTimeout(400);
await shot('02-memories-sheet-seeded');
await dialog().getByRole('button', { name: 'Delete memory' }).first().click();
await p.waitForTimeout(250);
s = await S();
ok('delete memory from sheet', s.creatures.find((c) => c.uid === pip).memories.length === 0);
await dialog().getByRole('button', { name: 'Close' }).click();
await p.waitForTimeout(300);

const input = p.getByLabel(/^Message /);
async function say(text) {
  const before = (await S()).creatures.find((c) => c.uid === pip).chat.length;
  await input.fill(text);
  await input.press('Enter');
  await p.waitForFunction(([uid, n]) => window.__cv.getState().creatures.find((c) => c.uid === uid).chat.length >= n + 2, [pip, before], { timeout: 8000 });
  await p.waitForTimeout(350);
  const c = (await S()).creatures.find((x) => x.uid === pip);
  return c.chat[c.chat.length - 1];
}
const r1 = await say('Hi Pip!');
ok('pet replies to a greeting (local, not live)', r1.from === 'pet' && r1.live === false && r1.text.length > 5, r1.text);
const r2 = await say('How are you?');
ok('pet answers how-are-you', r2.text.length > 10, r2.text);
const r3 = await say('I like drawing dragons');
ok('pet reacts to the user fact', /draw|dragon/i.test(r3.text), r3.text);
s = await S();
let pet = s.creatures.find((c) => c.uid === pip);
const pending = pet.memories.find((m) => !m.approved);
ok('memory proposed (pending, NOT approved yet)', pending && /dragon/i.test(pending.text) && pending.approved === false, pending?.text);
await p.getByText(/Remember that you like drawing dragons\?/).waitFor({ timeout: 3000 });
await shot('03-memory-proposal');
await p.getByRole('button', { name: 'Remember', exact: true }).click();
await p.waitForTimeout(400);
s = await S();
pet = s.creatures.find((c) => c.uid === pip);
ok('memory approved by the user', pet.memories.some((m) => m.approved && /dragon/i.test(m.text)));

// quick-reply chip
const chatLen = pet.chat.length;
await p.getByRole('button', { name: 'Tell me a story' }).click();
await p.waitForFunction(([uid, n]) => window.__cv.getState().creatures.find((c) => c.uid === uid).chat.length >= n + 2, [pip, chatLen], { timeout: 8000 });
await p.waitForTimeout(300);
s = await S();
pet = s.creatures.find((c) => c.uid === pip);
const story = pet.chat[pet.chat.length - 1].text;
ok('quick chip "Tell me a story" → story reply', /once upon a time/i.test(story), story.slice(0, 90) + '…');
ok('story weaves the approved memory (dragon)', /dragon/i.test(story));

const r5 = await say('what do you remember?');
ok('"what do you remember?" references dragons/drawing', /dragon/i.test(r5.text) && /draw/i.test(r5.text), r5.text);
await shot('04-talk-remember');

// "Not now" path
await say('I have a dog named Max');
s = await S();
ok('second fact proposed', s.creatures.find((c) => c.uid === pip).memories.some((m) => !m.approved && /dog/i.test(m.text)));
await p.getByRole('button', { name: 'Not now' }).click();
await p.waitForTimeout(300);
s = await S();
pet = s.creatures.find((c) => c.uid === pip);
ok('"Not now" discards the suggestion', !pet.memories.some((m) => /dog/i.test(m.text)));
ok('only approved memories remain', pet.memories.every((m) => m.approved) && pet.memories.length === 1);
ok('chat tracked (counters.chatted)', s.counters.chatted >= chatted0 + 6, `${chatted0} → ${s.counters.chatted}`);
ok('friendship gained from chatting', pet.stats.friendship > friendship0, `${friendship0} → ${pet.stats.friendship}`);
ok('mood set from latest reply', typeof pet.mood === 'string');
ok('no pet message claims live', pet.chat.filter((m) => m.from === 'pet').every((m) => m.live === false));

// edit memory in the sheet
await p.getByRole('button', { name: 'Memories' }).click();
await p.waitForTimeout(400);
await dialog().getByRole('button', { name: 'Edit memory' }).click();
await dialog().getByLabel('Edit memory').fill('Loves drawing dragons and unicorns');
await dialog().getByRole('button', { name: 'Save memory' }).click();
await p.waitForTimeout(300);
s = await S();
ok('edit memory', s.creatures.find((c) => c.uid === pip).memories[0].text === 'Loves drawing dragons and unicorns');
await shot('05-memories-sheet');
await dialog().getByRole('button', { name: 'Close' }).click();
await p.waitForTimeout(300);

// clear chat (2-tap confirm) keeps memories
await p.getByRole('button', { name: 'More' }).click();
await p.waitForTimeout(300);
await dialog().getByRole('button', { name: /Clear chat history/ }).click();
await dialog().getByRole('button', { name: /Tap again/ }).click();
await p.waitForTimeout(300);
s = await S();
pet = s.creatures.find((c) => c.uid === pip);
ok('clear chat keeps memories', pet.chat.length === 0 && pet.memories.length === 1);

// ---------------------------------------------------------------- MY CREATURES
await p.goto(url('/creatures'));
await p.waitForTimeout(1200);
await shot('06-creatures');
const bubbles = s.creatures.find((c) => c.nickname === 'Bubbles');
await p.getByRole('button', { name: 'Set Bubbles as companion' }).click();
await p.waitForTimeout(300);
s = await S();
ok('set active from card heart', s.activeUid === bubbles.uid);
await p.getByRole('button', { name: 'Moon', exact: true }).click();
await p.waitForTimeout(1400);
const moonEls = await p.locator('[data-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-element')));
ok('element filter (Moon) shows only moon creatures', moonEls.length === 1 && moonEls[0] === 'moon', moonEls.join(','));

// ---------------------------------------------------------------- CREATURE DETAIL
const shroomp = s.creatures.find((c) => c.speciesId === 'shroomp');
await p.goto(url(`/creatures/${shroomp.uid}`));
await p.waitForTimeout(1200);
await shot('07-detail');
await p.getByRole('button', { name: 'Rename' }).first().click();
await p.getByLabel('New name').fill('Ribbit');
await p.getByRole('button', { name: 'Save name' }).click();
await p.waitForTimeout(250);
s = await S();
ok('rename creature', s.creatures.find((c) => c.uid === shroomp.uid).nickname === 'Ribbit');
await p.getByLabel('Personal notes').fill('Loves the mossy log by the pond.');
await p.getByRole('button', { name: 'Save', exact: true }).click();
await p.waitForTimeout(250);
s = await S();
ok('save keeper notes', s.creatures.find((c) => c.uid === shroomp.uid).notes.includes('mossy log'));
await p.getByRole('button', { name: 'Release', exact: true }).first().click();
await p.waitForTimeout(400);
await shot('08-release-confirm');
await dialog().getByRole('button', { name: 'Release', exact: true }).click();
await p.waitForTimeout(600);
s = await S();
ok('release with confirm removes creature + returns to list', !s.creatures.some((c) => c.uid === shroomp.uid) && p.url().includes('/creatures'));

// ---------------------------------------------------------------- COLLECTION
await p.goto(url('/collection'));
await p.waitForTimeout(1200);
await shot('09-collection');
ok('collection shows all 33 species', (await p.locator('[data-dex]').count()) === 33);
const known = Object.keys(s.discoveries).length;
ok('discovered cards show art + name', (await p.locator('[data-known="1"]').count()) === known, `${known} discovered`);
await p.getByLabel('Search species').fill('ember');
await p.waitForTimeout(400);
ok('search "ember" → Emberkit only', (await p.locator('[data-dex]').count()) === 1 && (await p.locator('[data-dex="emberkit"]').count()) === 1);
await p.getByLabel('Search species').fill('aurorion');
await p.waitForTimeout(300);
ok('search can’t reveal undiscovered names', (await p.locator('[data-dex]').count()) === 0);
await p.getByLabel('Search species').fill('#3');
await p.waitForTimeout(300);
ok('search by dex number', (await p.locator('[data-dex]').count()) >= 1);
await p.getByRole('button', { name: 'Clear search' }).click();
await p.getByRole('tab', { name: 'Caught' }).click();
await p.waitForTimeout(400);
const caughtN = Object.values(s.discoveries).filter((d) => d.caught).length;
ok('status filter Caught', (await p.locator('[data-dex]').count()) === caughtN, `${caughtN} caught`);
await p.getByRole('tab', { name: 'Unknown' }).click();
await p.waitForTimeout(400);
ok('status filter Unknown', (await p.locator('[data-dex]').count()) === 33 - known && (await p.locator('[data-known="1"]').count()) === 0);
await p.getByRole('tab', { name: 'All' }).click();
await p.getByRole('button', { name: 'Crystal', exact: true }).click();
await p.waitForTimeout(400);
ok('element filter Crystal', (await p.locator('[data-dex]').count()) === 5);
await p.getByLabel('Rarity').selectOption('rare');
await p.waitForTimeout(300);
ok('rarity filter (Crystal + Rare)', (await p.locator('[data-dex]').count()) === 2);
await p.getByRole('button', { name: 'Reset' }).click();
await p.getByLabel('Region').selectOption('ocean');
await p.waitForTimeout(300);
ok('region filter Ocean (6 ocean species)', (await p.locator('[data-dex]').count()) === 6);
await p.getByLabel('Region').selectOption('all');
await p.getByLabel('Sort').selectOption('date');
await p.waitForTimeout(400);
ok('sort by discovery date puts discovered first', (await p.locator('[data-dex]').first().getAttribute('data-known')) === '1');
await p.getByLabel('Sort').selectOption('name');
await p.waitForTimeout(300);
ok('sort by name → Acornet first', (await p.locator('[data-dex]').first().getAttribute('data-dex')) === 'acornet');
await p.getByLabel('Sort').selectOption('dex');
await p.locator('[data-dex="emberkit"]').click();
await p.waitForTimeout(500);
await shot('10-dex-sheet');
await dialog().getByLabel('Field notes').fill('First friend. Warm as toast.');
await dialog().getByRole('button', { name: 'Save note' }).click();
await p.waitForTimeout(250);
s = await S();
ok('dex note saved (setDexNote)', s.discoveries.emberkit.note === 'First friend. Warm as toast.');
ok('evolution line shows 3 stages', (await dialog().getByText('Evolution line').count()) === 1 && (await dialog().getByText(/^Stage 2$/).count()) === 1 && (await dialog().getByText(/^Stage 3$/).count()) === 1);
await dialog().getByRole('button', { name: 'Close' }).click();
await p.waitForTimeout(300);
await p.locator('[data-dex="aurorion"]').click();
await p.waitForTimeout(500);
ok('undiscovered sheet hides identity + offers exploring', (await dialog().getByText('Unknown species').count()) === 1 && (await dialog().getByRole('button', { name: 'Go exploring' }).count()) === 1);
await shot('11-dex-unknown');
await dialog().getByRole('button', { name: 'Close' }).click();

// ---------------------------------------------------------------- last creature can't be released
await p.evaluate(() => window.__cv.devSeed('starter'));
await p.goto(url('/creatures/active'));
await p.waitForTimeout(1000);
await p.getByRole('button', { name: 'Release', exact: true }).first().click();
await p.waitForTimeout(400);
ok('last creature cannot be released', (await dialog().getByText(/only creature/).count()) === 1 && (await dialog().getByRole('button', { name: 'Release', exact: true }).count()) === 0);

const pass = results.filter((r) => r.pass).length;
console.log(`\n${pass}/${results.length} checks passed`);
if (errors.length) console.log('CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n'));
else console.log('No console errors.');
await b.close();
process.exit(pass === results.length && !errors.length ? 0 : 1);
