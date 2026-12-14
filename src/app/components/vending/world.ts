import type { Gfx } from "../pixel-desktop/gfx";
import { forEachTextPixel, textWidth } from "../retro-racer/font";
import { bayer, hash2, mix, pack, type RGB, rgb, rng } from "../retro-racer/pixels";

/**
 * Shared pieces for the scene around the vending machine: colours, sprites,
 * the view and anchor every layer draws against, and the station's levels.
 * The layers themselves live in sky.ts, station.ts, train.ts and people.ts.
 */

export const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
export const P = (h: string) => pack(hex(h));

export interface Sprite {
  w: number;
  h: number;
  px: Uint32Array;
}

export interface View {
  g: Gfx;
  buf: Uint32Array;
  W: number;
  H: number;
  clock: number;
  /** The sky behind the frame: open sky is left see-through (0) in `buf` and drawn on a canvas behind. */
  sky?: Uint32Array;
}

/** The colour at a pixel, looking through to the sky where the frame is see-through. */
export const behind = (v: View, i: number) => v.buf[i] || (v.sky ? v.sky[i] : 0);

/** Where the machine stands; everything in the station is placed and sized from it. */
export interface Anchor {
  mx: number;
  my: number;
  mw: number;
  mh: number;
  /** Machine centre x. */
  cx: number;
  /** Floor line under the machine's feet. */
  gy: number;
  /** One hundredth of the machine's width. */
  u: number;
}

export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Smooth 1D value noise in [0, 1). */
export function noise1(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash2(i, seed);
  const b = hash2(i + 1, seed);
  const t = f * f * (3 - 2 * f);
  return a + (b - a) * t;
}

export function text(g: Gfx, s: string, x: number, y: number, c: number, scale = 1) {
  forEachTextPixel(s, (px, py) => g.fill(x + px * scale, y + py * scale, scale, scale, c));
}

/** Draws a sprite with its top-left at (x, y); `flip` mirrors it. */
export function blitSprite(g: Gfx, s: Sprite, x: number, y: number, flip = false) {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  for (let j = 0; j < s.h; j++) {
    for (let i = 0; i < s.w; i++) {
      const c = s.px[j * s.w + (flip ? s.w - 1 - i : i)];
      if (c) g.px(x0 + i, y0 + j, c);
    }
  }
}

/** Nearest-neighbour scaled draw, for clouds the camera flies through. */
export function blitScaled(v: View, s: Sprite, x: number, y: number, scale: number) {
  const w = Math.round(s.w * scale);
  const h = Math.round(s.h * scale);
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(v.W, Math.round(x) + w);
  const y1 = Math.min(v.H, Math.round(y) + h);
  for (let py = y0; py < y1; py++) {
    const sy = Math.min(s.h - 1, Math.floor((py - y) / scale));
    for (let px = x0; px < x1; px++) {
      const c = s.px[sy * s.w + Math.min(s.w - 1, Math.floor((px - x) / scale))];
      if (c) v.buf[py * v.W + px] = c;
    }
  }
}

/** Heights of the platform, edge and rails, all measured from the machine. */
export interface Levels {
  backY: number;
  frontY: number;
  faceBot: number;
  farRail: number;
  nearRail: number;
  trackBot: number;
}

export function levels(a: Anchor): Levels {
  const { gy, u } = a;
  const backY = Math.round(gy - 14 * u);
  const frontY = Math.round(gy + 24 * u);
  const faceBot = Math.round(frontY + 9 * u);
  const farRail = Math.round(faceBot + 4 * u);
  const nearRail = Math.round(faceBot + 13 * u);
  const trackBot = Math.round(faceBot + 17 * u);
  return { backY, frontY, faceBot, farRail, nearRail, trackBot };
}

