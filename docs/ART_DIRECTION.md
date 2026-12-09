# CREATUREVERSE — art direction & creature design rules

## Look
Premium cozy 2D storybook fantasy. Hand-painted digital illustration with soft painterly texture, rounded organic
shapes, clean soft dark outlines (#3a2d40, never pure black), vibrant pastels lit by warm magical light, soft cel
shading, gentle glow. Never 3D renders, clay, plastic sheen or photorealism. No text inside artwork.

## Palette
- UI: forest green #2f5d34 (primary), cream #fbf6ea / paper #fffdf7, ink #2a2140.
- Pastel tiles: butter #fff1b8, sky #cfe6ff, mint #dff5cf, peach #ffd9c7, lilac #e8dcff, rose #ffd6e5.
- Elements: Flame #ff8a4c, Tide #2fb6c9, Leaf #5fb04f, Crystal #9b7bff, Cloud #5aa7f5, Moon #6b5bd6. Gold #ffc83d.

## Creature design rules
1. Chubby, baby-like proportions: head ≈ 45–55 % of body height at stage 1; stage 2 a little taller; stage 3 majestic
   but still soft and friendly (never scary).
2. Big glossy eyes with two highlights, tiny blush cheeks, small mouth. Expressions carry the emotion.
3. One clear silhouette idea per species (flame tail, crystal shell, cloud body, star ears…) readable at 64 px.
4. Three-colour rule: primary body, secondary belly/inner ears/patches, accent for the element feature (horns, tail
   tip, glow). Element colour must appear somewhere.
5. Evolution keeps identity: same face, palette and signature feature; it grows, gains adornments and glow.
6. Painted art: one subject, centred, full body, plain white background (cut out to transparent WebP by
   scripts/process.py). Evolution lines are generated as one 3-subject row so all stages match.
7. Procedural SVG creatures (src/art/CreatureArt.tsx) follow the same rules and are used for any species without
   painted art, and always for creator/fusion creatures.

## Asset pipeline
`scripts/assets.mjs` (prompts) → `node scripts/gen-queue.mjs` (Antigravity, one image at a time, waits out quota)
→ `assets-src/*.png` → `python3 scripts/process.py` (cutout, row slicing, WebP, manifest) → `public/assets/**` +
`public/assets/manifest.json`. The app reads the manifest (`src/art/assets.ts`) and swaps painted art in live.
