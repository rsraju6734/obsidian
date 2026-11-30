"use client";
import type { HeroSlotDTO } from "@/lib/types";

export type Colorway = { name: string; hex: string; front: string; back: string | null };

/** Colourways for a slot: product colourways, with the slot's own artwork first. */
export function colorwaysFor(slot: HeroSlotDTO): Colorway[] {
  const own: Colorway = { name: slot.label || "Shown", hex: slot.tint, front: slot.frontImage, back: slot.backImage };
  const list = slot.product?.colorways ?? [];
  const match = list.findIndex((c) => c.front === slot.frontImage);
  if (match >= 0) return [list[match]!, ...list.filter((_, i) => i !== match)];
  return [own, ...list];
}

/** Mutable state shared between the WebGL scene and the HTML overlay (no React re-render per frame). */
export type HeroRuntime = {
  progress: number; // 0..1 scroll through pinned hero
  spotlight: number; // slot index pulled into scene 02, -1 = auto (front-most at transition)
  frontIndex: number; // which track is currently front-centre in the orbit
  colorway: number; // index into colorwaysFor(spotlight slot)
  dragYaw: number; // radians added by the visitor dragging the spotlight garment
  dragging: boolean;
  targetAngle: number | null; // requested orbit angle (from dot navigation), degrees
  ready: boolean;
  reducedMotion: boolean;
  /** Feedback impulses (squash & stretch). `pulseAt` is performance.now() in ms. */
  pulseIndex: number;
  pulseAt: number;
  hover: number; // garment under the pointer, -1 = none
};

export function createRuntime(): HeroRuntime {
  return {
    progress: 0,
    spotlight: -1,
    frontIndex: 1,
    colorway: 0,
    dragYaw: 0,
    dragging: false,
    targetAngle: null,
    ready: false,
    reducedMotion: false,
    pulseIndex: -1,
    pulseAt: 0,
    hover: -1,
  };
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const easeInOutCubic = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** 0 → 1 → 0 bump over [a, b] (used for anticipation and arcs). */
export const bump = (a: number, b: number, x: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));
