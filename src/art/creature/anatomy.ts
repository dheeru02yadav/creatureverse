// Anatomy: turns a Look (+ stage) into body geometry and derived "traits" (species-flavoured touches that are
// still 100% driven by the Look, so custom and fused creatures get them too).
import type { Look } from '../../game/types';
import { blob, smooth, type Pt } from './geom';

export interface E { cx: number; cy: number; rx: number; ry: number }

export interface Traits {
  bird: boolean;   // beak + head tuft (no ears + feather wings)
  owl: boolean;    // facial disc + beak (cat ears + feather/crystal wings on a round body)
  manta: boolean;  // long body + wings + no ears → gliding ray
  jelly: boolean;  // tiny + no ears + fin tail → jellyfish dome + tentacles
  lava: boolean;   // chunky with no ears/horns/wings/tail → melty blob
  turtle: boolean; // no ears + crystal horns on a chunky/round body → crystal shell
  crab: boolean;   // no ears + curl horns on a chunky body → spiral shell + claws
  shroom: boolean; // no ears + nub horns → mushroom cap
  sheep: boolean;  // round ears + curl horns → wool + ram horns
  hog: boolean;    // round ears + nub horns → back spines
  moth: boolean;   // antler horns + butterfly wings + no ears → feathery antennae
  fawn: boolean;   // cat ears + antlers → sideways deer ears
  gills: boolean;  // fin ears on a blob body → axolotl gills
  mammal: boolean; // nose
  whiskers: boolean;
  plume: boolean;  // big squirrel/fox tail for fluffy tails with cat ears
  floaty: boolean;
}

export function traitsOf(L: Look): Traits {
  const blobby = L.body === 'round' || L.body === 'tiny' || L.body === 'chunky';
  const bird = L.ears === 'none' && L.wings === 'feather' && L.body !== 'long';
  const owl = L.ears === 'cat' && (L.wings === 'feather' || L.wings === 'crystal') && (L.body === 'round' || L.body === 'tiny');
  const manta = L.body === 'long' && L.wings !== 'none' && L.ears === 'none';
  const jelly = L.body === 'tiny' && L.ears === 'none' && L.tail === 'fin' && L.wings === 'none';
  const lava = L.body === 'chunky' && L.ears === 'none' && L.horns === 'none' && L.wings === 'none' && L.tail === 'none';
  const turtle = L.ears === 'none' && L.horns === 'crystal' && (L.body === 'chunky' || L.body === 'round');
  const crab = L.ears === 'none' && L.horns === 'curl' && L.body === 'chunky';
  const shroom = L.ears === 'none' && L.horns === 'nub';
  const sheep = L.ears === 'round' && L.horns === 'curl';
  const hog = L.ears === 'round' && L.horns === 'nub';
  const moth = L.ears === 'none' && L.horns === 'antler' && L.wings === 'butterfly';
  const fawn = L.ears === 'cat' && L.horns === 'antler';
  const gills = L.ears === 'fin' && blobby;
  const mammal = (L.ears === 'cat' || L.ears === 'bunny' || L.ears === 'round') && !owl;
  return {
    bird, owl, manta, jelly, lava, turtle, crab, shroom, sheep, hog, moth, fawn, gills, mammal,
    whiskers: (L.ears === 'cat' || L.ears === 'round') && !owl && !sheep && !fawn && !hog,
    plume: L.tail === 'fluffy' && L.ears === 'cat' && !owl,
    floaty: manta || jelly || moth,
  };
}

export interface Anatomy {
  kind: 'blob' | 'tall' | 'long';
  body: E; head: E;
  bodyD: string; headD: string | null;
  fx: number; fy: number; sp: number; erx: number; ery: number; mouthY: number;
  ground: number; lift: number;
  tailAt: Pt; tailRot: number; tailK: number;
  wingAt: [Pt, Pt]; wingK: number;
  neck: { x: number; y: number; w: number };
  headTop: Pt;
}

/** Long body: rounded loaf that tapers toward the tail (left). */
function loaf(e: E): string {
  const { cx, cy, rx, ry } = e;
  return smooth([
    [cx + rx * 0.82, cy - ry * 0.9], [cx + rx, cy + ry * 0.05], [cx + rx * 0.78, cy + ry * 0.92], [cx, cy + ry],
    [cx - rx * 0.7, cy + ry * 0.7], [cx - rx, cy + ry * 0.05], [cx - rx * 0.78, cy - ry * 0.62], [cx - rx * 0.1, cy - ry * 1.02],
  ]);
}

export function anatomyOf(L: Look, stage: 1 | 2 | 3, t: Traits): Anatomy {
  const e = stage - 1;
  const es = [1, 0.94, 0.88][e];
  const ground = 182;
  if (t.manta) {
    const body = { cx: 100, cy: 116, rx: 46 + e * 2, ry: 34 + e };
    return {
      kind: 'blob', body, head: body, bodyD: blob(body.cx, body.cy, body.rx, body.ry), headD: null,
      fx: 102, fy: body.cy - 4, sp: 17, erx: 8.4 * es, ery: 10 * es, mouthY: body.cy + 12,
      ground, lift: 14, tailAt: [body.cx - body.rx * 0.5, body.cy + body.ry * 0.7], tailRot: 70, tailK: 1,
      wingAt: [[body.cx - body.rx * 0.7, body.cy - 2], [body.cx + body.rx * 0.7, body.cy - 2]], wingK: 1 + e * 0.1,
      neck: { x: 100, y: body.cy + 20, w: body.rx * 0.8 }, headTop: [100, body.cy - body.ry],
    };
  }
  if (L.body === 'tall') {
    const torso = { cx: 100, cy: 0, rx: 33 + e * 2.5, ry: 30 + e * 5 };
    torso.cy = 178 - torso.ry;
    const head = { cx: 100, cy: 0, rx: 46 - e, ry: 41 - e * 0.5 };
    head.cy = torso.cy - torso.ry - head.ry * 0.5;
    return {
      kind: 'tall', body: torso, head, bodyD: blob(torso.cx, torso.cy, torso.rx, torso.ry), headD: blob(head.cx, head.cy, head.rx, head.ry, 0.04),
      fx: head.cx + 3, fy: head.cy + 3, sp: 19, erx: 8.7 * es, ery: 10.5 * es, mouthY: head.cy + 21,
      ground, lift: 0,
      tailAt: [torso.cx - torso.rx * 0.7, torso.cy + torso.ry * 0.45], tailRot: -8, tailK: 1 + e * 0.12,
      wingAt: [[torso.cx - torso.rx * 0.5, torso.cy - torso.ry * 0.55], [torso.cx + torso.rx * 0.5, torso.cy - torso.ry * 0.55]], wingK: 1 + e * 0.12,
      neck: { x: 100, y: head.cy + head.ry * 0.86, w: torso.rx * 0.95 }, headTop: [head.cx, head.cy - head.ry],
    };
  }
  if (L.body === 'long') {
    const torso = { cx: 84, cy: 0, rx: 58 + e * 4, ry: 25 + e * 2 };
    torso.cy = 172 - torso.ry;
    const head = { cx: 128 + e * 2, cy: 0, rx: 42, ry: 38 };
    head.cy = torso.cy - torso.ry - 12;
    return {
      kind: 'long', body: torso, head, bodyD: loaf(torso), headD: blob(head.cx, head.cy, head.rx, head.ry, 0.04),
      fx: head.cx + 4, fy: head.cy + 3, sp: 17, erx: 8.3 * es, ery: 10 * es, mouthY: head.cy + 19,
      ground, lift: 0,
      tailAt: [torso.cx - torso.rx * 0.86, torso.cy - torso.ry * 0.05], tailRot: 52, tailK: 1 + e * 0.1,
      wingAt: [[torso.cx - 4, torso.cy - torso.ry * 0.75], [torso.cx + 10, torso.cy - torso.ry * 0.8]], wingK: 1.05 + e * 0.1,
      neck: { x: head.cx - 2, y: head.cy + head.ry * 0.82, w: head.rx * 0.75 }, headTop: [head.cx, head.cy - head.ry],
    };
  }
  // blob bodies: round / tiny / chunky — head and body are one mochi
  const spec = {
    round: { rx: 58 - e, ry: 53 + e * 4, sp: 21, erx: 9.6, ery: 11.6, fyk: 0.1, mouth: 18 },
    tiny: { rx: 44, ry: 40 + e * 3, sp: 16, erx: 8.6, ery: 10.4, fyk: 0.06, mouth: 14 },
    chunky: { rx: 70 - e, ry: 47 + e * 3, sp: 23, erx: 9.6, ery: 11.2, fyk: 0.14, mouth: 17 },
  }[L.body === 'tiny' ? 'tiny' : L.body === 'chunky' ? 'chunky' : 'round'];
  const lift = t.jelly ? 16 : t.moth ? 6 : 0;
  const body = { cx: 100, cy: 0, rx: spec.rx, ry: spec.ry };
  body.cy = 176 - spec.ry - lift - (t.jelly ? 10 : 0);
  const fy = body.cy - body.ry * spec.fyk;
  return {
    kind: 'blob', body, head: { cx: 100, cy: body.cy - body.ry * 0.04, rx: body.rx * 0.97, ry: body.ry * 0.97 },
    bodyD: t.jelly ? jellyDome(body) : blob(body.cx, body.cy, body.rx, body.ry), headD: null,
    fx: 102, fy, sp: spec.sp, erx: spec.erx * es, ery: spec.ery * es, mouthY: fy + spec.mouth,
    ground, lift,
    tailAt: [body.cx - body.rx * 0.8, body.cy + body.ry * 0.42], tailRot: -6, tailK: L.body === 'tiny' ? 0.72 : 1 + e * 0.1,
    wingAt: [[body.cx - body.rx * 0.58, body.cy - body.ry * 0.28], [body.cx + body.rx * 0.58, body.cy - body.ry * 0.28]],
    wingK: (L.body === 'tiny' ? 0.72 : 0.95) + e * 0.1,
    neck: { x: 100, y: fy + spec.mouth + spec.sp * 0.62, w: body.rx * 0.92 }, headTop: [100, body.cy - body.ry],
  };
}

function jellyDome(b: E): string {
  const { cx, cy, rx, ry } = b;
  const pts: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI; // top half
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  // scalloped skirt along the bottom, right → left
  const n = 6, by = cy + ry * 0.55;
  for (let i = 0; i <= n; i++) {
    const x = cx + rx - (i / n) * rx * 2;
    pts.push([x, by + (i % 2 ? 9 : 2)]);
  }
  return smooth(pts, true, 0.9);
}
