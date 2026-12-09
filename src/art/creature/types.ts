import type { ReactNode } from 'react';
import type { Pt } from './geom';

/** A paintable shape. Non-stroke shapes are filled; `shade` adds cel shadow + rim light (offset scale). */
export interface Shape {
  d: string;
  fill: string;
  dark?: string;     // cel shadow colour
  rim?: string;      // rim / bounce light colour
  shade?: number;    // 0 = flat; 1 = body-sized offsets
  line?: number;     // inner line width (default 1.5, 0 = none)
  sil?: boolean;     // part of the outer silhouette outline pass (default true)
  stroke?: number;   // stroke-mode shape (open path) with this width
  op?: number;
}
export interface Anim { cls: string; o: Pt; delay?: number; dur?: number }
/** A group of shapes sharing a static transform + optional CSS animation. */
export interface Node {
  key: string;
  shapes: Shape[];
  tf?: string;
  anim?: Anim;
  extra?: ReactNode;   // details drawn over the shapes (patterns, veins, highlights) — not outlined
}
export interface FxAnchors { top: Pt; eyeL: Pt; eyeR: Pt; mouth: Pt; belly: Pt; side: number }
