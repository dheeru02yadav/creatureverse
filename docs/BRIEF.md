# CREATUREVERSE — shared brief for every builder

Project: `/home/ankit705yadav/web development/creatureverse` (path has a space — always quote it).
Stack: React 19 + TypeScript (strict: `verbatimModuleSyntax` → `import type`, `erasableSyntaxOnly` → no enums,
`noUnusedLocals/Parameters`) + Vite 8 + Tailwind v4 (tokens in `src/index.css` `@theme`) + framer-motion 15 +
lucide-react 1.x (use `src/ui/Icon.tsx` `<Icon name="PawPrint" />`) + react-router-dom 7. NO three.js / WebGL / 3D.
Dev server already running: http://localhost:5185 (do not start another; if it died: `npx vite --port 5185` in background).
API server (optional AI) on :8794 proxied at /api — no keys configured, so AI paths must use local fallbacks honestly.

## Game concept
A magical creature-collection + virtual-pet game: adopt a companion, care for it, chat with it (with approved
memories), explore 6 regions, discover/collect 33 species, hatch eggs, create creatures (pickers + AI prompt), fuse
two creatures into hybrids, evolve 6 starter lines through 3 stages, play 3 mini-games, progress (XP, levels,
friendship, daily missions, achievements, login rewards, unlockable environments/accessories/regions, legendaries).

## Visual direction (the bar is HIGH — premium cozy indie game, NOT a SaaS dashboard)
- Reference (do not copy, make it our own): `docs/reference-dribbble.png` — deep forest-green primary, pastel tinted
  circles and info tiles (butter / sky / mint), chunky heavy rounded display type, floating pill bottom nav, a big
  hero creature on a soft gradient, white rounded icon buttons, big rounded "Adopt Now"-style CTA.
- Ours adds a magical storybook world: painted/layered scenery, soft glow, floating sparkles, warm light, gentle
  idle motion everywhere. 2D illustrated only. Rich, colourful, immersive; no boring white cards on white, no empty
  space deserts, no clipart emoji as primary visuals (emoji only as tiny fallbacks).
- Fonts: `font-display` (Lilita One) for titles, `font-round` (Fredoka) for buttons/labels, body Nunito.
- Use the UI kit `src/ui/kit.tsx` (Button, IconButton, Panel, SectionTitle, ScreenHeader, StatBar, InfoTile, Pill,
  ElementChip, RarityBadge, Sheet, Burst, Empty, AiBadge) and tokens (forest-*, cream, paper, ink, butter, sky, mint,
  peach, lilac, rose, element colours). Add screen-local components freely; keep the same look.
- PHONE-ONLY APP (user decision): design ONLY for phone portrait (360–412 wide, ~780–915 tall). No desktop/tablet
  layouts, no md:/lg: breakpoints. On a computer the app is shown inside a phone frame (`/preview.html`).
  Safe areas: use CSS vars `var(--sat)` (top, ~54px notch/status bar) and `var(--sab)` (bottom) — full-bleed screens
  must keep their top controls below `var(--sat)`. The floating bottom pill nav is ~84px + var(--sab): non-full-bleed
  screens already get bottom padding from App; full-bleed screens must leave that room themselves. Respect reduced motion (MotionConfig is set globally;
  CSS animations are disabled by `html.cv-reduce`).
- Feedback: every button press gives motion + `sfx(...)` (src/ui/sfx.ts). Rewards/levels use the global overlays
  automatically via `grantReward`/`grantXp`/`toast` (src/game/store.ts emit).

## Art
- Painted Antigravity art arrives slowly in `public/assets/**.webp` and is listed in `public/assets/manifest.json`.
  NEVER assume a file exists: use `useAsset(path)` / `CreatureArt` / `SceneBg` / `ItemIcon` which fall back.
  Paths are in the data (`species.art`, `region.art`, `item.art`, SCENE_ART in src/art/SceneBg.tsx).
- Creatures render via `src/art/CreatureArt.tsx` (`CreatureArt`, `CreatureView`, `SpeciesArt`). Custom & fused
  creatures are always SVG (procedural, from `Look`).

## Foundation (read before coding; do NOT edit these files — the lead owns them)
`src/game/types.ts, constants.ts, store.ts, kernel.ts, selectors.ts, dev.ts, data/species.ts, data/world.ts,
actions/progression.ts`, `src/ui/kit.tsx, Icon.tsx, sfx.ts, LoadingScreen.tsx`, `src/art/assets.ts, ItemIcon.tsx`,
`src/App.tsx, routes.ts, main.tsx, index.css`, `src/ai/contract.ts`, `server/index.mjs`.
- State: `useGame(selector)` to read; `commit(draft => {...})` to write (draft is a deep copy — mutate it). Kernel
  helpers (grantXp, changeStats, track, grantReward, addItem, removeItem, addCreature, newCreature, markSeen,
  addEgg, log, speciesOf, moodFromStats...) are draft-mutating and only valid inside commit.
- Call `track(s, key)` for every counted action so missions/achievements progress.
- Balance numbers live in constants.ts. Link between packages only via `R` paths in routes.ts.
- If you truly need a foundation change, do NOT make it: work around it inside your own files and list the
  requested change in your final report.

## Definition of done (for your package)
1. `npx tsc -b` passes with zero errors (run from the project dir). Never leave other packages' files broken.
2. Every button works; no dead ends; no fake loaders; empty states are friendly and give a next action.
3. Visual proof: run `node scripts/shots.mjs <dir> --seed rich /your/routes` (always phone 393×852 with safe areas), plus
   `--seed fresh` / `--seed starter` where relevant. Look at EVERY screenshot yourself (Read the PNG) and fix
   anything ugly, clipped, overlapping, misaligned or empty before you finish. Zero console errors in the output.
   For interactive flows write a small Playwright script under `scripts/qa-<pkg>.mjs` (viewport 393×852, open URLs
   with `?nopreview=1&sat=54&sab=26` or a wide window redirects to the preview page) that clicks through the
   flow on :5185 (seed with `window.__cv.devSeed('rich')`), asserts state changes via `window.__cv.getState()`,
   and screenshots key moments. Run it and report the results.
4. Final report: files created, how each requirement is met, the screenshot paths (desktop + mobile) for the lead
   to review, QA script results, and any foundation change requests.
