// One-at-a-time Antigravity image queue (quota friendly). Images are harvested from
// ~/.gemini/antigravity/brain/*, copied to assets-src/<id>.png, then scripts/process.py turns them into
// public/assets/**.webp and rewrites public/assets/manifest.json.   usage: node scripts/gen-queue.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSETS, STYLE, CHAR, ROW, BG } from './assets.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'assets-src');
const BRAIN = join(process.env.HOME, '.gemini/antigravity/brain');
const AGENT = join(process.env.HOME, '.gemini/antigravity/bin/agentapi');
const LOG = join(SRC, 'queue.log');
const log = (m) => { const s = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(s); appendFileSync(LOG, s + '\n'); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (id) => 'cv_' + id.replace(/[^a-z0-9]+/gi, '_');

function env() {
  const daemon = join(process.env.HOME, '.gemini/antigravity/daemon');
  const hub = readdirSync(daemon).filter((f) => f.startsWith('hub_')).map((f) => join(daemon, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  const cfg = JSON.parse(readFileSync(hub, 'utf8'));
  return { ...process.env, ANTIGRAVITY_LS_ADDRESS: `http://127.0.0.1:${cfg.httpPort}`, ANTIGRAVITY_CSRF_TOKEN: cfg.csrfToken };
}
const order = ['backgrounds/world', 'evolution/ember', 'evolution/tide', 'evolution/leaf', 'evolution/crystal', 'evolution/cloud', 'evolution/moon',
  'creature-eggs/eggs', 'environments/map', 'habitats/forest', 'habitats/crystal', 'habitats/cloud', 'habitats/volcano', 'habitats/ocean', 'habitats/moon',
  'creatures/wild-a', 'creatures/wild-b', 'creatures/wild-c', 'food/foods', 'creatures/aurorion', 'creatures/phoenyx', 'creatures/leviathorn',
  'environments/lab', 'environments/bedroom', 'environments/nursery', 'toys/toys', 'accessories/accessories', 'rewards/rewards', 'logo/emblem'];
const all = [...ASSETS].sort((a, b) => { const ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });

function findImage(id, since) {
  const s = slug(id).toLowerCase();
  for (const d of readdirSync(BRAIN)) {
    let files; try { files = readdirSync(join(BRAIN, d)); } catch { continue; }
    for (const f of files) {
      const base = f.toLowerCase().replace(/_\d{10,}\.\w+$/, '').replace(/\.\w+$/, '');
      const p = join(BRAIN, d, f);
      if (base === s && /\.(jpe?g|png|webp)$/i.test(f) && statSync(p).mtimeMs > since) return p;
    }
  }
  return null;
}
function quotaHit(since) {
  for (const d of readdirSync(BRAIN)) {
    const t = join(BRAIN, d, '.system_generated/logs/transcript.jsonl');
    if (existsSync(t) && statSync(t).mtimeMs > since) {
      const txt = readFileSync(t, 'utf8').slice(-6000);
      const m = txt.match(/RESOURCE_EXHAUSTED[^"]{0,120}?(?:resets in|reset after) ([\dhms]+)/) || txt.match(/(RESOURCE_EXHAUSTED|429|no capacity|503)/i);
      if (m) return m[1] && /\d+[hms]/.test(m[1]) ? m[1] : 'unknown';
    }
  }
  return null;
}
const toMs = (s) => { let ms = 0; for (const [, n, u] of s.matchAll(/(\d+)([hms])/g)) ms += n * { h: 3600e3, m: 60e3, s: 1e3 }[u]; return ms || 10 * 60e3; };

for (const a of all) {
  const out = join(SRC, a.id + '.png');
  if (existsSync(out)) continue;
  for (let attempt = 1; attempt <= 10; attempt++) {
    const since = Date.now();
    const framing = a.kind === 'char' ? CHAR : a.kind === 'row' ? ROW(a.names.length) : BG;
    const prompt =
      `Generate ONE illustration with your image generation tool and give the image EXACTLY this name: ${slug(a.id)}. ` +
      `Only generate the image: do NOT save, copy, move or inspect files and do NOT run commands. Do not add any text to the image. ` +
      `If the tool reports a quota or capacity error, stop and reply with the exact error text.\n\n` +
      `ART STYLE: ${STYLE}\n\nPICTURE: ${a.desc}\n\nFRAMING: ${framing}`;
    try { execFileSync(AGENT, ['new-conversation', `--model=${process.env.AG_MODEL || 'flash'}`, `--title=CV ${a.id}`, prompt], { env: env(), encoding: 'utf8' }); }
    catch (e) { log(`agentapi failed (${e.message.slice(0, 100)}); waiting 2 min`); await sleep(120e3); continue; }
    let found = null, quota = null;
    for (let w = 0; w < 48 && !found && !quota; w++) { await sleep(5000); found = findImage(a.id, since); if (!found && w > 3) quota = quotaHit(since); }
    if (found) {
      mkdirSync(dirname(out), { recursive: true });
      execFileSync('magick', [found, out]);
      try { execFileSync('python3', [join(ROOT, 'scripts/process.py')], { stdio: 'inherit' }); } catch (e) { log('process.py failed ' + e.message.slice(0, 100)); }
      log(`OK ${a.id}`);
      await sleep(8000);
      break;
    }
    const wait = quota ? Math.min(toMs(quota) + 60e3, 90 * 60e3) : 60e3;
    log(`no image for ${a.id} (attempt ${attempt}${quota ? `, quota: ${quota}` : ', timeout'}); waiting ${Math.round(wait / 60e3)} min`);
    await sleep(wait);
  }
}
log('queue finished');
