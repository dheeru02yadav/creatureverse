// Screenshot routes. usage: node scripts/shots.mjs <outDir> [--seed rich|starter|fresh] [--mobile] /route1 /route2 ...
// Phone-only app: always 393x852 @2x with iPhone safe areas (sat 54 / sab 26). --mobile is accepted and ignored. Requires dev server on :5185.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2);
const out = args.shift();
const seed = args.includes('--seed') ? args[args.indexOf('--seed') + 1] : 'rich';
const mobile = args.includes('--mobile');
const routes = args.filter((a, i) => a.startsWith('/') && args[i - 1] !== '--seed');
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
void mobile;
const Q = '?nopreview=1&sat=54&sab=26';
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await p.goto('http://localhost:5185/adopt' + Q);
await p.waitForTimeout(800);
if (seed !== 'fresh') { await p.evaluate((k) => window.__cv.devSeed(k), seed); }
else { await p.evaluate(() => window.__cv.resetSave()); }
for (const r of routes) {
  await p.goto('http://localhost:5185' + r + (r.includes('?') ? '&' + Q.slice(1) : Q));
  await p.waitForTimeout(1600);
  const name = (r === '/' ? 'home' : r.slice(1).replace(/[\/?=&]/g, '_'));
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log('shot', name);
}
if (errors.length) console.log('ERRORS:\n' + [...new Set(errors)].join('\n'));
await b.close();
