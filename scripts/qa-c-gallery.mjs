// Gallery screenshots of the procedural creature renderer. usage: node scripts/qa-c-gallery.mjs <outDir>
// Mounts /creator?gallery=... (CreatorScreen renders src/art/creature/Gallery.tsx when the flag is present).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'shots/c-gallery';
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const Q = 'nopreview=1&sat=54&sab=26';
await p.goto(`http://localhost:5185/adopt?${Q}`);
await p.waitForTimeout(600);
await p.evaluate(() => { window.__cv.devSeed('rich'); });
const pages = [
  ['zoom', 'gallery=1&from=0&count=4&size=170&moods=neutral,happy'],
  ['zoom2', 'gallery=1&from=9&count=4&size=170&moods=neutral,sad'],
  ['g1', 'gallery=1&from=0&count=11&size=104'],
  ['g2', 'gallery=1&from=11&count=11&size=104'],
  ['g3', 'gallery=1&from=22&count=11&size=104'],
  ['moods1', 'gallery=moods&from=0&count=6&size=104&moods=neutral,happy,sleepy,sad,affectionate,curious,excited,proud,hungry'],
  ['extras', 'gallery=1&from=0&count=0&size=120&extras=1'],
];
for (const [name, q] of (process.argv[3] ? pages.filter((x) => process.argv[3].split(',').includes(x[0])) : pages)) {
  await p.goto(`http://localhost:5185/creator?${q}&${Q}`);
  await p.waitForSelector('#gallery');
  await p.addStyleTag({ content: '*{animation-play-state:paused!important} nav,.sticky{display:none!important} main{padding:0!important;max-width:none!important}' });
  await p.waitForTimeout(700);
  await p.locator('#gallery').screenshot({ path: `${out}/${name}.png` });
  console.log('shot', name);
}
if (errors.length) console.log('ERRORS:\n' + [...new Set(errors)].join('\n'));
await b.close();
