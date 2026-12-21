import { Gfx } from "../pixel-desktop/gfx";
import { forEachTextPixel, forEachVerticalTextPixel, textWidth } from "../retro-racer/font";
import { bayer, hash2, mix, pack, type RGB, rgb } from "../retro-racer/pixels";
import { COLS, itemByCode, ITEMS, ROWS, type VendItem } from "./items";
import { Crowd } from "./people";
import { Clouds, drawFlyers, drawPlanes, FAR_CLOUDS, MID_CLOUDS, paintSky, slowFlyers, sunSpec } from "./sky";
import { drawSkylineFar, drawSkylineNear, drawStationBack, drawStationFront } from "./station";
import { Train } from "./train";
import type { Anchor, View } from "./world";

/**
 * Pixel-art projects scene: clouds part, a vending machine appears and the camera
 * pushes in on it. Picking a slot types the code, the coil winds, the item drops
 * out of shot, then a low close-up of the bin shows it land before we zoom into it.
 */

export interface VendingHost {
  open: (href: string) => void;
}

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const P = (h: string) => pack(hex(h));


const K = {
  white: P("#ffffff"),
  shade: P("#d3e3f5"),
  shadeDk: P("#b4cce8"),
  outline: P("#2a0805"),
  red: P("#d62a2a"),
  redHi: P("#f0503f"),
  redDk: P("#a3170f"),
  redDkr: P("#7c120c"),
  cream: P("#fff6d8"),
  cream2: P("#ffe39a"),
  marq: P("#c4231c"),
  bulbOn: P("#fff3a0"),
  bulbOff: P("#d89a3a"),
  glassTop: hex("#353a45"),
  glassBot: hex("#121418"),
  frame: P("#2c2f35"),
  shelf: P("#c9d0d8"),
  shelfHi: P("#eef1f4"),
  shelfDk: P("#7d8792"),
  tag: P("#ffffff"),
  tagOn: P("#ffe14d"),
  ink: P("#14161a"),
  panel: P("#262a31"),
  panelDk: P("#15181c"),
  lcd: P("#0c1a0e"),
  lcdText: P("#5dff8a"),
  lcdDim: P("#173a22"),
  key: P("#e6e8ec"),
  keySh: P("#6d747e"),
  keyLetter: P("#f2a49a"),
  keyDown: P("#ffd23d"),
  metal: P("#b8bec7"),
  metalDk: P("#7a828c"),
  hole: P("#060607"),
  holeHi: P("#1c1e23"),
  tray: P("#2a2d33"),
  flap: P("#2a2e36"),
  flapHi: P("#5b616d"),
  sticker: P("#ffe14d"),
  coilHi: P("#e4e8ee"),
  coilMid: P("#a9b0ba"),
  coilDk: P("#5a616b"),
  feet: P("#1a1a1a"),
};


const KEYS = ["A", "B", "C", "D", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "*", "#"];

/** Intro, in seconds from the scene opening. */
// One continuous push: the camera flies through the clouds and on into the machine.
// The clouds part slowly and smoothly; the push-in starts as they thin out and carries on after.
const PART_AT = 0;
const PART = 3;
const MACHINE_AT = 0.6;
const MACHINE_IN = 1;
const ZOOM_AT = 1.6;
const ZOOM = 3;
const READY_AT = ZOOM_AT + ZOOM;
/** Seconds without input before the camera eases back to show the station. */
const AFK_AFTER = 14;
const CAMERA_MOVE = 1.8;

/** Vend, in seconds. */
const TYPE_AT = [0, 0.3, 0.6];
const PRESS = 0.13;
const DROP_AT_AUTO = 0.8;
const DROP_AT_TYPED = 0.25;
const DROP = 1.3;
const COIL_TURN = 0.8;
const SOLD_OUT_HOLD = 1.4;
/** Bin close-up, from the cut. */
const BIN_LAND = 0.35;
const FLAP_AT = 0.55;
const FLAP = 0.35;
const PUSH_AT = 1.35;
const PUSH = 0.85;
const OPEN_AT = PUSH_AT + PUSH;
const BACK = 0.5;
const BIN_DONE = OPEN_AT + BACK;

interface Sprite {
  w: number;
  h: number;
  px: Uint32Array;
}

interface Slot {
  item: VendItem;
  /** Relative to the glass interior. */
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  base: number;
  sprite: Sprite;
  lean: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Vend {
  code: string;
  item?: VendItem;
  start: number;
  typed: boolean;
  side: number;
  fall: number;
  opened: boolean;
  /** Big labelled packet for the close-up, made at the cut. */
  big: Sprite | null;
}

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;
const inBox = (b: Box, x: number, y: number) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;

function text(g: Gfx, s: string, x: number, y: number, c: number, scale = 1) {
  forEachTextPixel(s, (px, py) => g.fill(x + px * scale, y + py * scale, scale, scale, c));
}

function textC(g: Gfx, s: string, cx: number, y: number, c: number, scale = 1) {
  text(g, s, Math.round(cx - (textWidth(s) * scale) / 2), y, c, scale);
}

function disc(set: (x: number, y: number, v: number) => void, cx: number, cy: number, r: number, c: number) {
  const R = Math.ceil(r);
  for (let y = -R; y <= R; y++) {
    for (let x = -R; x <= R; x++) if (x * x + y * y <= r * r + r * 0.6) set(Math.round(cx + x), Math.round(cy + y), c);
  }
}

const seedOf = (item: VendItem) => item.code.charCodeAt(0) * 31 + item.code.charCodeAt(1);

/**
 * A wordmark you can tell is lettering but can't actually read: joined strokes of
 * varying height along a baseline, like a squashed script logo. `vertical` runs it
 * up the length of the box (bottom to top) instead of across.
 */
function scribble(
  set: (x: number, y: number, v: number) => void,
  x0: number,
  y0: number,
  w: number,
  h: number,
  c: number,
  seed: number,
  vertical: boolean,
) {
  const len = vertical ? h : w;
  const tall = vertical ? w : h;
  if (len < 3 || tall < 2) return;
  const put = (a: number, b: number) => (vertical ? set(x0 + b, y0 + len - 1 - a, c) : set(x0 + a, y0 + b, c));
  const rnd = (i: number) => {
    const t = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return t - Math.floor(t);
  };
  for (let a = 0; a < len; a++) {
    // Gaps between "letters" every few pixels.
    if (rnd(a) < 0.18) continue;
    const top = rnd(a + 100) < 0.3 ? 0 : Math.round(tall * (0.3 + rnd(a + 200) * 0.3));
    for (let b = top; b < tall; b++) if (b === tall - 1 || b === top || rnd(a * 7 + b) < 0.55) put(a, b);
  }
}

/** Draws one packet of stock as a pixel sprite; `label` prints the project name across it for the close-up. */
function makeSprite(item: VendItem, colW: number, maxH: number, label = false): Sprite {
  const c = hex(item.color);
  const body = pack(c);
  const dark = pack(mix(c, [0, 0, 0], 0.32));
  const light = pack(mix(c, [255, 255, 255], 0.4));
  const ink = P(item.ink);
  let w: number;
  let h: number;
  if (item.shape === "bag") {
    w = Math.round(colW * 0.74);
    h = Math.round(w * 1.45);
  } else if (item.shape === "can" || item.shape === "soda") {
    w = Math.round(colW * 0.58);
    h = Math.round(w * 1.65);
  } else if (item.shape === "box" || item.shape === "tiles") {
    w = Math.round(colW * 0.74);
    h = Math.round(w * 1.25);
  } else if (item.shape === "bar") {
    // Stood on end in the coil.
    w = Math.max(6, Math.round(colW * 0.38));
    h = Math.round(w * 2.7);
  } else if (item.shape === "slab") {
    // Stood on end like the nougat bar, but wider.
    w = Math.max(7, Math.round(colW * 0.6));
    h = Math.round(w * 1.7);
  } else if (item.shape === "bottle") {
    w = Math.max(5, Math.round(colW * 0.42));
    h = Math.round(w * 2.6);
  } else if (item.shape === "popcorn") {
    w = Math.round(colW * 0.74);
    h = Math.round(w * 1.3);
  } else {
    w = Math.round(colW * 0.7);
    h = Math.round(w * 1.2);
  }
  w = Math.max(6, w);
  h = Math.max(6, Math.min(maxH, h));
  const px = new Uint32Array(w * h);
  const set = (x: number, y: number, v: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = v;
  };
  const edge = Math.max(1, Math.round(w / 14));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = body;
      if (x < edge || x >= w - edge) v = dark;
      else if (Math.abs(x - Math.round(w * 0.25)) < edge) v = light;
      px[y * w + x] = v;
    }
  }

  const band = Math.max(2, Math.round(h / 12));
  if (item.shape === "bag") {
    const crimp = Math.max(1, Math.round(h / 40));
    for (let x = 0; x < w; x++) {
      if (Math.floor(x / crimp) % 2) {
        for (let k = 0; k < crimp; k++) (set(x, k, 0), set(x, h - 1 - k, 0));
      }
      for (let k = 0; k < crimp; k++) (set(x, crimp + k, dark), set(x, h - 1 - crimp - k, dark));
    }
    // Crisps pictured spilling across the bottom of the packet.
    const chip = P("#f2c14e");
    const chipHi = P("#ffe7a3");
    const chipSh = P("#c98a1e");
    const cyB = Math.round(h * 0.76);
    for (let i = 0; i < 3; i++) {
      const ccx = w * (0.28 + i * 0.24);
      const ccy = cyB + (i === 1 ? -Math.round(h * 0.03) : 0);
      const rx = Math.max(1.5, w * 0.16);
      const ry = Math.max(1, h * 0.06);
      for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
        for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) {
          const d = (x / rx) ** 2 + (y / ry) ** 2;
          if (d > 1) continue;
          set(Math.round(ccx + x), ccy + y, y < -ry * 0.3 ? chipHi : d > 0.6 ? chipSh : chip);
        }
      }
    }
  } else if (item.shape === "can") {
    const rim = P("#d8dde3");
    const rimDk = P("#959ca6");
    const rh = Math.max(1, Math.round(h / 16));
    for (let x = 0; x < w; x++) {
      for (let k = 0; k < rh; k++) (set(x, k, rim), set(x, rh + k, rimDk), set(x, h - 2 * rh + k, rim), set(x, h - rh + k, rimDk));
    }
    for (const [x, y] of [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ])
      set(x, y, 0);
    // Cola can: a red, white and blue globe on the side.
    const gx = (w - 1) / 2;
    const gy = Math.round(h * 0.52);
    const gr = Math.max(2, w * 0.32);
    for (let y = -Math.ceil(gr); y <= Math.ceil(gr); y++) {
      for (let x = -Math.ceil(gr); x <= Math.ceil(gr); x++) {
        if (x * x + y * y > gr * gr + gr * 0.5) continue;
        const wave = Math.sin((x / gr) * Math.PI) * gr * 0.25;
        const v = y < wave - 1 ? P("#d6202b") : y <= wave ? P("#ffffff") : P("#1f5fd0");
        set(Math.round(gx + x), gy + y, v);
      }
    }
  } else if (item.shape === "box") {
    for (let x = 0; x < w; x++) (set(x, 0, light), set(x, h - 1, dark));
    for (let y = 2; y < 2 + band; y++) for (let x = edge; x < w - edge; x++) set(x, y, ink);
  } else if (item.shape === "tiles") {
    // A box printed like the Diskli app icon: rounded dark tile with coloured treemap blocks.
    for (const [x, y] of [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ])
      set(x, y, 0);
    const pad = Math.max(1, Math.round(w * 0.14));
    const gap = Math.max(1, Math.round(w * 0.06));
    const top = Math.round(h * 0.22);
    const bottom = h - pad;
    const split = Math.round(pad + (w - 2 * pad) * 0.55);
    const block = (x0: number, y0: number, x1: number, y1: number, c: number) => {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c);
    };
    block(pad, top, split - gap, bottom, P("#a96cf2"));
    const rh = bottom - top;
    block(split, top, w - pad, top + Math.round(rh * 0.5) - gap, P("#4cc76a"));
    block(split, top + Math.round(rh * 0.5), w - pad, top + Math.round(rh * 0.78) - gap, P("#3d8bf0"));
    block(split, top + Math.round(rh * 0.78), w - pad, bottom, P("#f5a23d"));
    for (let x = 0; x < w; x++) set(x, 0, light);
  } else if (item.shape === "bar") {
    // A chocolate bar stood on end: crimped wrapper at top and bottom, a logo band across the middle.
    for (let y = 0; y < h; y++) (set(0, y, dark), set(w - 1, y, dark));
    for (let x = 0; x < w; x++) {
      if (x % 2) (set(x, 0, 0), set(x, h - 1, 0));
      set(x, 1, light);
      set(x, h - 2, dark);
    }
    // Nougat-bar style: a long blue logo band edged in red, running nearly the whole length of the brown wrapper.
    const by0 = Math.max(3, Math.round(h * 0.1));
    const by1 = h - by0;
    const bx0 = Math.max(1, Math.round(w * 0.12));
    const bx1 = w - bx0;
    for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) set(x, y, y === by0 || y === by1 - 1 || x === bx0 || x === bx1 - 1 ? P("#d6202b") : ink);
  } else if (item.shape === "slab") {
    // A wide bar of chocolate stood up, the foil peeking out of a torn corner.
    for (let x = 0; x < w; x++) (set(x, 0, light), set(x, h - 1, dark));
    const foil = P("#d8dde3");
    const tear = Math.max(2, Math.round(Math.min(w, h) * 0.35));
    for (let y = 0; y < tear; y++) for (let x = w - tear + y; x < w; x++) set(x, y, y % 2 ? foil : P("#aab2bd"));
    // Milk-chocolate style: a white pour of milk sweeping along the bottom of the purple.
    for (let x = edge; x < w - edge; x++) {
      const y = Math.round(h * 0.78 - (x / w) * h * 0.12 + Math.sin((x / w) * Math.PI) * h * 0.05);
      set(x, y, P("#ffffff"));
      set(x, y + 1, P("#e6e0f2"));
    }
  } else if (item.shape === "soda") {
    // An old-school lemon-lime can: green up top, a blue swirl round the bottom, a yellow disc in the middle.
    const green = P("#2fa84f");
    const greenHi = P("#6fd17f");
    const blue = P("#1d4fbf");
    const blueHi = P("#4f86e8");
    const rim = P("#d8dde3");
    const rimDk = P("#959ca6");
    const rh = Math.max(1, Math.round(h / 16));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const wave = h * 0.56 + Math.sin((x / w) * Math.PI * 2) * h * 0.06;
        let v = y < wave ? green : blue;
        if (Math.abs(y - wave) < 1.2) v = P("#f2f4f7");
        if (x === Math.max(1, Math.round(w * 0.22))) v = y < wave ? greenHi : blueHi;
        if (x === 0 || x === w - 1) v = y < wave ? P("#1c7a35") : P("#12357f");
        px[y * w + x] = v;
      }
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < rh; k++) (set(x, k, rim), set(x, rh + k, rimDk), set(x, h - 2 * rh + k, rim), set(x, h - rh + k, rimDk));
    for (const [x, y] of [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ])
      set(x, y, 0);
  } else if (item.shape === "bottle") {
    // Cap, neck, shoulders, then the body with a wrap-around label.
    px.fill(0);
    const cx = (w - 1) / 2;
    const capH = Math.max(1, Math.round(h * 0.08));
    const neckH = Math.max(1, Math.round(h * 0.14));
    const shH = Math.max(1, Math.round(h * 0.1));
    for (let y = 0; y < h; y++) {
      let half = w / 2;
      if (y < capH) half = Math.max(1, w * 0.26);
      else if (y < capH + neckH) half = Math.max(1, w * 0.2);
      else if (y < capH + neckH + shH) half = w * 0.2 + ((y - capH - neckH) / shH) * w * 0.3;
      for (let x = 0; x < w; x++) {
        if (Math.abs(x - cx) > half) continue;
        let v = y < capH ? ink : body;
        if (y >= capH && (Math.abs(x - cx) > half - 1)) v = dark;
        else if (y >= capH && x === Math.round(cx - half + 1)) v = light;
        set(x, y, v);
      }
    }
    // Cola: a red label with a white wave through it.
    const ly = Math.round(h * 0.48);
    const lh = Math.max(3, Math.round(h * 0.22));
    for (let y = ly; y < ly + lh; y++) for (let x = 1; x < w - 1; x++) set(x, y, ink);
  } else if (item.shape === "popcorn") {
    // A striped carton heaped with popcorn.
    px.fill(0);
    const top = Math.round(h * 0.3);
    for (let y = top; y < h; y++) {
      const inset = Math.round(((y - top) / (h - top)) * w * 0.1);
      for (let x = inset; x < w - inset; x++) {
        const stripe = Math.floor((x - inset) / Math.max(2, Math.round(w / 7))) % 2;
        let v = stripe ? P("#fff6e6") : body;
        if (x === inset || x === w - inset - 1) v = dark;
        if (y === top) v = light;
        set(x, y, v);
      }
    }
    const puffs = [P("#fff1c2"), P("#ffe08a"), P("#ffffff")];
    for (let i = 0; i < 9; i++) {
      const pxp = Math.round(w * (0.12 + (i % 5) * 0.19));
      const pyp = Math.round(top - 1 - (i < 5 ? h * 0.08 : h * 0.18));
      const r = Math.max(1, Math.round(w * 0.11));
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) set(pxp + x, pyp + y, puffs[(i + (x + y) * 7) % 3 === 0 ? 0 : i % 3]);
    }
  } else {
    // A pouch of sugar-shelled chocolates: crimped like crisps, with sweets showing in a window.
    const crimp = Math.max(1, Math.round(h / 40));
    for (let x = 0; x < w; x++) {
      if (Math.floor(x / crimp) % 2) for (let k = 0; k < crimp; k++) (set(x, k, 0), set(x, h - 1 - k, 0));
    }
    const sweets = ["#e63946", "#ffd23d", "#2a9d8f", "#3a86ff", "#f4a261", "#7b2cbf"].map(P);
    const wy0 = Math.round(h * 0.18);
    const wy1 = Math.round(h * 0.48);
    for (let y = wy0; y < wy1; y++) for (let x = edge + 1; x < w - edge - 1; x++) set(x, y, ink);
    for (let y = wy0 + 1; y < wy1 - 1; y += 2) for (let x = edge + 2; x < w - edge - 2; x += 2) set(x + (y % 4 ? 1 : 0), y, sweets[(x * 7 + y * 3) % sweets.length]);
  }

  const letter = item.href ? item.name[0].toUpperCase() : "?";
  const glyph = (s: string, x0: number, y0: number, c2: number, sc: number) =>
    forEachTextPixel(s, (gx, gy) => {
      for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) set(x0 + gx * sc + a, y0 + gy * sc + b, c2);
    });

  if (label) {
    // Name band across the middle, letter badge below.
    const name = item.name.toUpperCase();
    const words = textWidth(name) <= w - 2 * edge - 2 ? [name] : name.split(" ");
    const longest = Math.max(...words.map(textWidth));
    const sc = Math.max(1, Math.min(3, Math.floor((w - 2 * edge - 4) / longest)));
    const lineH = 6 * sc;
    const bandH = words.length * lineH + 2 * sc + 2;
    const by = Math.round(h * 0.36 - bandH / 2);
    for (let y = by; y < by + bandH; y++) for (let x = edge; x < w - edge; x++) set(x, y, ink);
    words.forEach((wd, i) => glyph(wd, Math.round((w - textWidth(wd) * sc) / 2), by + sc + 1 + i * lineH, body, sc));
    const r = Math.min(w, h) * 0.16;
    const cy = Math.round(by + bandH + r + 3);
    disc(set, (w - 1) / 2, cy, r, ink);
    const ls = Math.max(1, Math.floor((r * 1.3) / 5));
    glyph(letter, Math.round((w - 3 * ls) / 2), Math.round(cy - 2.5 * ls), body, ls);
    return { w, h, px };
  }

  const white = P("#ffffff");
  if (item.shape === "bar") {
    // A white wordmark running up the band.
    const by0 = Math.max(3, Math.round(h * 0.1));
    const bx0 = Math.max(1, Math.round(w * 0.12));
    scribble(set, bx0 + 2, by0 + 2, w - 2 * bx0 - 4, h - 2 * by0 - 4, white, seedOf(item), true);
  } else if (item.shape === "slab") {
    // Script wordmark written up the long way.
    scribble(set, edge + 1, Math.round(h * 0.12), Math.max(3, Math.round(w * 0.45)), Math.round(h * 0.5), white, seedOf(item), true);
  } else if (item.shape === "bottle") {
    // Script wordmark across the red label.
    const ly = Math.round(h * 0.48);
    const lh = Math.max(3, Math.round(h * 0.22));
    scribble(set, 2, ly + 1, w - 4, lh - 2, white, seedOf(item), false);
  } else if (item.shape === "can") {
    // The globe is the logo; a wordmark sits above it.
    scribble(set, edge + 1, Math.round(h * 0.16), w - 2 * edge - 2, Math.max(2, Math.round(h * 0.1)), white, seedOf(item), false);
  } else if (item.shape === "soda") {
    const cy = Math.round(h * 0.5);
    const r = Math.max(2.5, Math.min(w, h) * 0.3);
    disc(set, (w - 1) / 2, cy, r, P("#ffd23d"));
    scribble(set, edge + 1, Math.round(h * 0.16), w - 2 * edge - 2, Math.max(2, Math.round(h * 0.1)), white, seedOf(item), false);
  } else if (item.shape === "popcorn") {
    const cy = Math.round(h * 0.66);
    const r = Math.max(2.5, w * 0.24);
    disc(set, (w - 1) / 2, cy, r, ink);
    if (r >= 3) glyph(letter, Math.round((w - 1) / 2 - 1), cy - 2, P("#fff6e6"), 1);
  } else if (item.shape === "tiles") {
    // The blocks are the logo.
  } else if (item.shape === "bag") {
    // The classic crisp-packet badge: a golden sun with a red banner ribbon across it.
    const cy = Math.round(h * 0.4);
    const r = Math.max(2.5, w * 0.34);
    disc(set, (w - 1) / 2, cy, r + 1, P("#f59f00"));
    disc(set, (w - 1) / 2, cy, r, P("#ffd21f"));
    const rh = Math.max(3, Math.round(r * 0.75));
    const ry = cy - Math.floor(rh / 2);
    for (let y = ry; y < ry + rh; y++) {
      for (let x = 0; x < w; x++) {
        const end = x < edge + 1 || x >= w - edge - 1;
        // Notched ribbon ends.
        if (end && (y === ry || y === ry + rh - 1)) continue;
        set(x, y, P("#d1121a"));
      }
    }
    for (let x = edge + 1; x < w - edge - 1; x++) set(x, ry, P("#ff4a4a"));
    scribble(set, edge + 2, ry + 1, w - 2 * edge - 4, rh - 2, P("#ffffff"), seedOf(item), false);
  } else {
    const cy = Math.round(h * 0.6);
    const r = Math.max(2.5, Math.min(w, h) * 0.3);
    disc(set, (w - 1) / 2, cy, r, ink);
    if (r >= 3) glyph(letter, Math.round((w - 1) / 2 - 1), cy - 2, body, 1);
  }
  return { w, h, px };
}

export function createVending(
  canvas: HTMLCanvasElement,
  host: VendingHost,
  opts: { skipIntro?: boolean; /** Canvas behind `canvas` for the sky and drifting clouds. */ bg?: HTMLCanvasElement } = {},
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = new Gfx();
  let img: ImageData | null = null;
  /** Where drawing goes: the frame itself, or one of the two camera renders mid-zoom. */
  let buf = new Uint32Array(0);
  let out = new Uint32Array(0);
  let bufA = new Uint32Array(0);
  let bufB = new Uint32Array(0);
  /** The city layer: camera renders mid-zoom, and the finished one drawn on the canvas behind. */
  let backA = new Uint32Array(0);
  let backB = new Uint32Array(0);
  let backOut = new Uint32Array(0);
  /** Scratch for drawing the machine at full size before shrinking it for the pulled-back shot. */
  let bufM = new Uint32Array(0);
  /** Height of the current drawing target (the scratch can be taller than the screen). */
  let BH = 0;
  let under = new Uint32Array(0);
  let sky = new Uint32Array(0);
  let W = 0;
  let H = 0;

  // Layout, all in native pixels. Machine parts are relative to the machine; slots to the glass interior.
  let mx = 0;
  let my = 0;
  let mw = 0;
  let mh = 0;
  let laidW = -1;
  let laidY = -1;
  let bodyH = 0;
  let marquee: Box = { x: 0, y: 0, w: 0, h: 0 };
  let glass: Box = marquee;
  let inner: Box = marquee;
  let panel: Box = marquee;
  let lcd: Box = marquee;
  let bin: Box = marquee;
  let ret: Box = marquee;
  let sticker: Box = marquee;
  let coinBox: Box = marquee;
  let keys: (Box & { k: string })[] = [];
  let slots: Slot[] = [];
  const shelfH = 7;
  /** The machine's painted, scuffed body, rebuilt whenever its size changes. */
  let bodyTex = new Uint32Array(0);
  const clouds = new Clouds();
  const crowd = new Crowd();
  let train: Train | null = null;
  let nextTrain = 0;
  let nextKind: "stop" | "pass" = "stop";
  let spawned = false;
  let camZ = 0;
  let lastPoke = 0;

  // State.
  let clock = 0;
  let last = 0;
  // The intro waits under the clouds until start() is called (when the section scrolls into view).
  let introAt = opts.skipIntro ? -100 : Number.POSITIVE_INFINITY;
  /** When the opening shot came into view; its clouds drift from then on. */
  let holdAt = Number.POSITIVE_INFINITY;
  let hover: string | null = null;
  let buffer = "";
  let flash: { k: string; until: number } | null = null;
  let vend: Vend | null = null;

  const intro = () => clock - introAt;
  const ready = () => intro() >= READY_AT;

  /** Machine size and position: pulled back to show the station at z = 0, pushed in so the glass fills the screen at z = 1. */
  function frame(z: number): [number, number] {
    let fitW = Math.round(Math.round(H * 0.8) * 0.62);
    if (fitW > W * 0.92) fitW = Math.floor(W * 0.92);
    // Pulled back: machine, platform and tracks (about 2.1 machine-widths tall), centred on tall screens.
    const wideW = Math.round(fitW * (W < H ? 0.75 : 0.55));
    const wideY = Math.max(Math.round(H * 0.16), Math.round((H - wideW * 2.11) / 2));
    // The glass bottom sits about 83% of the way down the machine.
    const m = Math.round(H * 0.03);
    let zoomW = Math.round(((H - 2 * m) / 0.83) * 0.62);
    let zoomY = m;
    // Too narrow to push in all the way (phones): fill the width and centre it instead.
    if (zoomW > W * 0.97) {
      zoomW = Math.floor(W * 0.97);
      zoomY = Math.max(m, Math.round((H - zoomW / 0.62) / 2));
    }
    const e = easeInOut(clamp01(z));
    return [Math.round(lerp(wideW, zoomW, e)), Math.round(lerp(wideY, zoomY, e))];
  }

  interface Laid {
    mx: number;
    my: number;
    mw: number;
    mh: number;
    bodyH: number;
    marquee: Box;
    glass: Box;
    inner: Box;
    panel: Box;
    lcd: Box;
    bin: Box;
    ret: Box;
    sticker: Box;
    coinBox: Box;
    keys: (Box & { k: string })[];
    slots: Slot[];
    bodyTex: Uint32Array;
  }
  /** Finished layouts by size, so the camera can switch between its two framings every frame for free. */
  const laidCache = new Map<string, Laid>();

  function layout(z: number) {
    const [w, y] = frame(z);
    if (w === laidW && y === laidY) return;
    const key = `${w}:${y}`;
    const hit = laidCache.get(key);
    if (hit) {
      ({ mx, my, mw, mh, bodyH, marquee, glass, inner, panel, lcd, bin, ret, sticker, coinBox, keys, slots, bodyTex } = hit);
      laidW = w;
      laidY = y;
      return;
    }
    const resprite = true;
    laidW = w;
    laidY = y;
    mw = w;
    mh = Math.round(mw / 0.62);
    mx = Math.floor((W - mw) / 2);
    my = y;
    const u = mw / 100;
    const feetH = Math.max(2, Math.round(2.5 * u));
    bodyH = mh - feetH;
    const pad = Math.max(3, Math.round(3 * u));
    const gap = Math.max(2, Math.round(2.5 * u));
    const mqH = Math.max(9, Math.round(13 * u));
    const lowerH = Math.max(16, Math.round(21 * u));
    const panelW = Math.max(30, Math.round(26 * u));

    marquee = { x: pad, y: pad, w: mw - 2 * pad, h: mqH };
    const midY = pad + mqH + gap;
    const lowerY = bodyH - pad - lowerH;
    const midH = lowerY - gap - midY;
    glass = { x: pad, y: midY, w: mw - 2 * pad - gap - panelW, h: midH };
    inner = { x: glass.x + 2, y: glass.y + 2, w: glass.w - 4, h: glass.h - 4 };
    panel = { x: glass.x + glass.w + gap, y: midY, w: panelW, h: midH };
    bin = { x: pad, y: lowerY, w: glass.w, h: lowerH };
    ret = { x: panel.x, y: lowerY, w: panelW, h: lowerH };

    const pi = Math.max(3, Math.round(2 * u));
    lcd = { x: panel.x + pi, y: panel.y + pi, w: panelW - 2 * pi, h: 16 };
    coinBox = { x: lcd.x, y: lcd.y + lcd.h + 3, w: lcd.w, h: Math.max(9, Math.round(6 * u)) };
    const kg = Math.max(2, Math.round(u));
    const ks = Math.floor((lcd.w - 3 * kg) / 4);
    const kx0 = lcd.x + Math.floor((lcd.w - (4 * ks + 3 * kg)) / 2);
    const ky0 = coinBox.y + coinBox.h + 4;
    keys = KEYS.map((k, i) => ({ k, x: kx0 + (i % 4) * (ks + kg), y: ky0 + Math.floor(i / 4) * (ks + kg + 1), w: ks, h: ks }));
    sticker = { x: lcd.x, y: panel.y + panel.h - pi - 9, w: lcd.w, h: 9 };

    if (!resprite) return;
    paintBody(u);
    const rowH = Math.floor((inner.h - 2) / ROWS.length);
    const colW = inner.w / COLS.length;
    const maxItemH = rowH - shelfH - 3;
    const old = new Map(slots.map((s) => [s.item.code, s.lean]));
    slots = ITEMS.map((item) => {
      const r = ROWS.indexOf(item.code[0] as (typeof ROWS)[number]);
      const c = Number(item.code[1]) - 1;
      const x = c * colW;
      const sy = 2 + r * rowH;
      return {
        item,
        x,
        y: sy,
        w: colW,
        h: rowH,
        cx: Math.round(x + colW / 2),
        base: sy + rowH - shelfH,
        sprite: makeSprite(item, colW, maxItemH),
        lean: old.get(item.code) ?? 0,
      };
    });
    laidCache.set(key, { mx, my, mw, mh, bodyH, marquee, glass, inner, panel, lcd, bin, ret, sticker, coinBox, keys, slots, bodyTex });
  }


  /** Blits a sprite centred on cx, standing on `bottom`, leaned (top widened), scaled and rotated. */
  function blit(s: Sprite, cx: number, bottom: number, lean: number, scale: number, rot: number) {
    const hh = (s.h * scale) / 2;
    const ccy = bottom - hh;
    const R = Math.ceil(Math.hypot(s.w * scale * 0.75, hh)) + 2;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const y0 = Math.max(-R, -Math.round(ccy) - 1);
    const y1 = Math.min(R, H - Math.round(ccy) + 1);
    const x0 = Math.max(-R, -Math.round(cx) - 1);
    const x1 = Math.min(R, W - Math.round(cx) + 1);
    for (let dy = y0; dy <= y1; dy++) {
      for (let dx = x0; dx <= x1; dx++) {
        const u = (dx * cos + dy * sin) / scale;
        const v = (-dx * sin + dy * cos) / scale;
        const sy = v + s.h / 2;
        if (sy < 0 || sy >= s.h) continue;
        const rf = 1 + lean * 0.22 * (1 - sy / s.h);
        const sx = u / rf + s.w / 2;
        if (sx < 0 || sx >= s.w) continue;
        const c = s.px[(sy | 0) * s.w + (sx | 0)];
        if (c) g.px(Math.round(cx + dx), Math.round(ccy + dy), c);
      }
    }
  }

  /** The coil seen end-on: a wire spiral shrinking back into the machine; `phase` winds it. */
  function coil(cx: number, cy: number, R: number, phase: number) {
    const turns = 2.6 * Math.PI;
    const steps = Math.ceil(turns * R * 1.6);
    for (let i = steps; i >= 0; i--) {
      const t = (i / steps) * turns;
      const depth = t / turns;
      const r = R * (1 - 0.35 * depth);
      const a = t + phase;
      const x = cx + r * Math.cos(a);
      const y = cy - R * 0.2 * depth + r * 0.75 * Math.sin(a);
      g.px(Math.round(x), Math.round(y), depth < 0.35 ? K.coilHi : depth < 0.7 ? K.coilMid : K.coilDk);
    }
  }

  function vendTimes(v: Vend) {
    const dropAt = v.typed ? DROP_AT_TYPED : DROP_AT_AUTO;
    return { d: clock - v.start, D: clock - v.start - dropAt };
  }

  /** Item pose while it drops: [dy, lean, scale, rot]. */
  function dropPose(v: Vend, D: number): [number, number, number, number] {
    const p = D / DROP;
    if (p < 0.4) {
      const q = easeInOut(p / 0.4);
      return [-1 + q, 1 + q * 0.4, 1 + 0.12 * q, 0];
    }
    if (p < 0.55) {
      const q = (p - 0.4) / 0.15;
      return [2 * q, 1.4 + 0.8 * q, 1.12, v.side * 0.1 * q];
    }
    const q = (p - 0.55) / 0.45;
    return [2 + v.fall * q * q, 2.2 - 0.6 * q, 1.12 - 0.04 * q, v.side * (0.1 + 0.42 * q)];
  }

  function display(): string[] {
    if (vend) {
      const { d, D } = vendTimes(vend);
      const code = vend.code;
      if (!vend.typed && d < TYPE_AT[1]) return [code[0], ""];
      if (D < 0) return [code, ""];
      if (!vend.item?.href) return vend.item?.stuck ? ["ITEM", "STUCK"] : vend.item ? ["SOLD", "OUT"] : ["NO", "SLOT"];
      if (D < DROP) return [code, "VENDING"];
      return ["ENJOY!", ""];
    }
    if (buffer) return [buffer, ""];
    if (hover) {
      const it = itemByCode(hover);
      if (it) return [it.code, it.name.toUpperCase()];
    }
    return ["PICK A", "PROJECT"];
  }

  function keyDown(): string | null {
    if (flash && clock < flash.until) return flash.k;
    if (!vend || vend.typed) return null;
    const d = clock - vend.start;
    for (let i = 0; i < 3; i++) if (d >= TYPE_AT[i] && d < TYPE_AT[i] + PRESS) return i < 2 ? vend.code[i] : "#";
    return null;
  }

  function lcdLine(s: string, y: number) {
    const avail = lcd.w - 4;
    const tw = textWidth(s);
    if (tw <= avail) {
      textC(g, s, lcd.x + lcd.w / 2, y, K.lcdText);
      return;
    }
    const loop = tw + 12;
    const off = Math.floor(clock * 14) % loop;
    g.region(lcd.x + 2, y, avail, 5, () => {
      text(g, s, -off, 0, K.lcdText);
      text(g, s, -off + loop, 0, K.lcdText);
    });
  }

  // Glare reads and rewrites pixels, so it needs the glass origin in buffer coordinates.
  let glassOX = 0;
  let glassOY = 0;
  /** Paints the cabinet: shaded red with dithered edges, speckle, scuffs, panel seams and rivets. */
  function paintBody(u: number) {
    bodyTex = new Uint32Array(mw * bodyH);
    const set = (x: number, y: number, c: number) => {
      if (x >= 0 && y >= 0 && x < mw && y < bodyH) bodyTex[y * mw + x] = c;
    };
    for (let y = 0; y < bodyH; y++) {
      for (let x = 0; x < mw; x++) {
        const edge = x === 0 || x === mw - 1 || y === 0 || y === bodyH - 1;
        const corner = (x === 0 || x === mw - 1) && (y === 0 || y === bodyH - 1);
        if (corner) continue;
        if (edge) {
          set(x, y, K.outline);
          continue;
        }
        const t = x / mw;
        const d = bayer(x, y);
        let c = K.red;
        if (t < 0.14 && d < ((0.14 - t) / 0.14) * 0.85) c = K.redHi;
        else if (t > 0.68 && d < ((t - 0.68) / 0.32) * 0.95) c = K.redDk;
        if (y > bodyH * 0.9 && d < ((y - bodyH * 0.9) / (bodyH * 0.1)) * 0.8) c = K.redDk;
        const n = hash2(x * 3 + 1, y * 7 + 5);
        if (n < 0.035) c = K.redDk;
        else if (n > 0.988) c = K.redHi;
        set(x, y, c);
      }
    }
    // Scuffs and scratches.
    for (let i = 0; i < 14; i++) {
      const sx = Math.floor(hash2(i, 91) * mw);
      const sy = Math.floor(hash2(i, 92) * bodyH);
      const len = Math.round((2 + hash2(i, 93) * 6) * u);
      const dir = hash2(i, 94) < 0.5 ? 1 : -1;
      for (let k = 0; k < len; k++) if (k % 3 !== 2) set(sx + k, sy + Math.round((k * dir) / 3), K.redHi);
    }
    // Seams between the marquee, the middle and the lower section.
    const seam = (y: number) => {
      for (let x = 2; x < mw - 2; x++) {
        set(x, y, K.redDkr);
        set(x, y + 1, K.redHi);
      }
    };
    seam(Math.round(marquee.y + marquee.h + 1));
    seam(Math.round(bin.y - 2));
    // Rivets at the corners of each panel.
    const rivet = (x: number, y: number) => {
      set(x, y, K.redHi);
      set(x + 1, y + 1, K.redDkr);
      set(x + 1, y, K.red);
    };
    for (const b of [marquee, glass, panel, bin, ret]) {
      rivet(b.x - 2, b.y - 2);
      rivet(b.x + b.w, b.y - 2);
      rivet(b.x - 2, b.y + b.h);
      rivet(b.x + b.w, b.y + b.h);
    }
  }

  /** Copies the painted cabinet into the frame (inside the machine region, so at the machine's origin). */
  function blitBody() {
    for (let y = 0; y < bodyH; y++) {
      const ay = my + y;
      if (ay < 0 || ay >= BH) continue;
      const row = y * mw;
      for (let x = 0; x < mw; x++) {
        const c = bodyTex[row + x];
        const ax = mx + x;
        if (c && ax >= 0 && ax < W) buf[ay * W + ax] = c;
      }
    }
  }

  function lighten(x: number, y: number) {
    const ax = x + glassOX;
    const ay = y + glassOY;
    if (ax < 0 || ay < 0 || ax >= W || ay >= BH) return;
    const c = buf[ay * W + ax];
    buf[ay * W + ax] = pack(mix([c & 255, (c >> 8) & 255, (c >> 16) & 255], [255, 255, 255], 0.18));
  }

  function whiteout(a: number) {
    if (a <= 0) return;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < a) buf[y * W + x] = K.white;
  }

  function drawMachine() {
    glassOX = mx + inner.x;
    glassOY = my + inner.y;
    // Side and top faces, so the cabinet reads as a box rather than a flat sign.
    const sw = Math.max(2, Math.round((mw / 100) * 4));
    const topH = Math.max(1, Math.round(sw / 2));
    for (let k = 0; k < sw; k++) {
      const x = mx + mw + k;
      const y0 = my - Math.round((k * topH) / sw) + 1;
      g.fill(x, y0, 1, bodyH - 1, k === sw - 1 ? K.outline : k % 3 === 1 ? K.redDk : K.redDkr);
    }
    for (let k = 0; k < topH; k++) g.fill(mx + 1 + (topH - k), my - topH + k, mw + sw - 2 - (topH - k), 1, k === 0 ? K.outline : K.redHi);
    g.region(mx, my, mw, mh, () => {
      // Body.
      blitBody();

      // Marquee with chasing bulbs.
      const m = marquee;
      g.fill(m.x, m.y, m.w, m.h, K.redDkr);
      g.fill(m.x + 1, m.y + 1, m.w - 2, m.h - 2, K.cream2);
      g.fill(m.x + 2, m.y + 2, m.w - 4, m.h - 4, K.cream);
      const scale = Math.max(1, Math.min(Math.floor((m.h - 4) / 6), Math.floor((m.w * 0.55) / textWidth("YKAPF"))));
      const title = textWidth("YKAPF") * scale;
      const sub = textWidth("PROJECTS");
      const withSub = title + 4 + sub <= m.w - 8 && m.h >= 13;
      const tx = Math.round(m.x + (m.w - (withSub ? title + 4 + sub : title)) / 2);
      const ty = Math.round(m.y + (m.h - 5 * scale) / 2);
      text(g, "YKAPF", tx + 1, ty + 1, K.cream2, scale);
      text(g, "YKAPF", tx, ty, K.marq, scale);
      if (withSub) {
        const sx = tx + title + 4;
        const sy = Math.round(m.y + m.h / 2 - 5.5);
        text(g, "FRESH", sx, sy, K.redDkr);
        text(g, "PROJECTS", sx, sy + 6, K.redDkr);
      }
      const tick = Math.floor(clock * 3);
      for (let x = m.x + 2, i = 0; x < m.x + m.w - 2; x += 4, i++) {
        const c = (i + tick) % 2 ? K.bulbOn : K.bulbOff;
        g.px(x, m.y + 1, c);
        g.px(x, m.y + m.h - 2, c);
      }

      // Glass and stock.
      g.fill(glass.x, glass.y, glass.w, glass.h, K.outline);
      g.fill(glass.x + 1, glass.y + 1, glass.w - 2, glass.h - 2, K.frame);
      for (let y = 0; y < inner.h; y++) {
        const t = y / inner.h;
        for (let x = 0; x < inner.w; x++) {
          const q = Math.min(1, Math.floor(t * 6 + bayer(x, y)) / 6);
          g.px(inner.x + x, inner.y + y, pack(mix(K.glassTop, K.glassBot, q)));
        }
      }
      g.fill(inner.x, inner.y, inner.w, 1, P("#fff1c4"));

      const down = keyDown();
      let lifted: { s: Slot; pose: [number, number, number, number] } | null = null;
      g.region(inner.x, inner.y, inner.w, inner.h, () => {
        for (let r = 0; r < ROWS.length; r++) {
          const row = slots.slice(r * COLS.length, (r + 1) * COLS.length);
          for (const s of row) {
            const R = Math.max(4, s.w * 0.42);
            let phase = 0;
            let show = true;
            if (vend && vend.code === s.item.code && vend.item?.href) {
              const { D } = vendTimes(vend);
              if (D >= 0) {
                phase = 2 * Math.PI * easeInOut(clamp01(D / COIL_TURN));
                show = false;
                if (D < DROP) lifted = { s, pose: dropPose(vend, D) };
              }
            }
            // Empty coils for sold-out slots; the stuck one is drawn after the shelf lip it hangs over.
            // Chocolate bars stand on end, leaning a little to the right in their coil.
            const tilt = s.item.shape === "bar" || s.item.shape === "slab" ? 0.16 : 0;
            if (show && s.item.href) blit(s.sprite, s.cx, s.base - 1 + (s.lean > 0.5 ? -1 : 0), s.lean, 1 + s.lean * 0.04, tilt);
            coil(s.cx, s.base - R * 0.6, R, phase);
          }
          const sy = row[0].base;
          g.fill(0, sy, inner.w, shelfH, K.shelf);
          g.fill(0, sy, inner.w, 1, K.shelfHi);
          g.fill(0, sy + shelfH - 1, inner.w, 1, K.shelfDk);
          // A snack tipped forward off the end of its coil, wedged against the glass.
          for (const s of row) {
            if (s.item.stuck) blit(s.sprite, s.cx + Math.round(s.w * 0.12), sy + Math.round(shelfH * 0.9), 1.6, 1, 0.42);
          }
          for (const s of row) {
            const active = vend?.code === s.item.code || hover === s.item.code;
            g.fill(s.cx - 5, sy + 1, 11, 5, active ? K.tagOn : K.tag);
            textC(g, s.item.code, s.cx + 0.5, sy + 1, K.ink);
          }
        }
        // The falling item passes in front of everything below it.
        const l = lifted as { s: Slot; pose: [number, number, number, number] } | null;
        if (l) blit(l.s.sprite, l.s.cx, l.s.base - 1 + l.pose[0], l.pose[1], l.pose[2], l.pose[3]);

        for (let y = 0; y < inner.h; y++) {
          for (const [o, wd] of [
            [0.22, 0.09],
            [0.6, 0.04],
          ]) {
            const x0 = Math.round(o * inner.w + inner.h * 0.35 - y * 0.35);
            const n = Math.max(1, Math.round(wd * inner.w));
            for (let x = Math.max(0, x0); x < Math.min(inner.w, x0 + n); x++) if ((x + y) % 2 === 0) lighten(x, y);
          }
        }
        // Fingerprints and dust on the glass.
        for (let y = 0; y < inner.h; y += 1) for (let x = 0; x < inner.w; x++) if (hash2(x + 3, y + 11) > 0.996) lighten(x, y);
      });

      // Control panel.
      g.fill(panel.x, panel.y, panel.w, panel.h, K.outline);
      g.fill(panel.x + 1, panel.y + 1, panel.w - 2, panel.h - 2, K.panel);
      g.fill(panel.x + 1, panel.y + 1, panel.w - 2, 1, P("#3a3f48"));
      g.fill(lcd.x - 1, lcd.y - 1, lcd.w + 2, lcd.h + 2, K.panelDk);
      g.fill(lcd.x, lcd.y, lcd.w, lcd.h, K.lcd);
      for (let x = lcd.x; x < lcd.x + lcd.w; x += 2) g.px(x, lcd.y + lcd.h - 1, K.lcdDim);
      const [l1, l2] = display();
      lcdLine(l1, lcd.y + 2);
      if (l2) lcdLine(l2, lcd.y + 9);

      g.fill(coinBox.x, coinBox.y, 6, coinBox.h, K.metal);
      g.fill(coinBox.x + 2, coinBox.y + 2, 2, coinBox.h - 4, K.ink);
      g.fill(coinBox.x + 8, coinBox.y, coinBox.w - 8, coinBox.h, K.metal);
      g.fill(coinBox.x + 10, coinBox.y + Math.floor(coinBox.h / 2), coinBox.w - 12, 1, K.ink);
      g.fill(coinBox.x + 8, coinBox.y + coinBox.h - 1, coinBox.w - 8, 1, K.metalDk);

      for (const k of keys) {
        const isDown = down === k.k;
        const face = isDown ? K.keyDown : /^[A-D]$/.test(k.k) ? K.keyLetter : K.key;
        const y = k.y + (isDown ? 1 : 0);
        if (!isDown) g.fill(k.x, k.y + 1, k.w, k.h, K.keySh);
        g.fill(k.x, y, k.w, k.h, face);
        if (k.w >= textWidth(k.k) + 1 && k.h >= 5) textC(g, k.k, k.x + k.w / 2, y + Math.floor((k.h - 5) / 2), K.ink);
      }

      g.fill(sticker.x, sticker.y, sticker.w, sticker.h, K.sticker);
      textC(g, "FREE", sticker.x + sticker.w / 2, sticker.y + 2, K.redDkr);

      // Delivery bin.
      g.fill(bin.x, bin.y, bin.w, bin.h, K.redDkr);
      const hole = { x: bin.x + 3, y: bin.y + 3, w: bin.w - 6, h: bin.h - 6 };
      g.fill(hole.x, hole.y, hole.w, hole.h, K.hole);
      for (let y = 0; y < hole.h; y++) for (let x = 0; x < hole.w; x++) if ((x + y) % 2 === 0) g.px(hole.x + x, hole.y + y, K.flap);
      g.fill(hole.x, hole.y, hole.w, 1, K.flapHi);
      if (hole.h >= 10) textC(g, "PUSH", hole.x + hole.w / 2, hole.y + hole.h - 7, P("#8a8f98"));

      g.fill(ret.x, ret.y, ret.w, ret.h, K.redDkr);
      const rs = Math.min(10, ret.w - 8);
      g.fill(Math.round(ret.x + (ret.w - rs) / 2), ret.y + 3, rs, Math.min(8, ret.h - 6), K.hole);
      if (ret.h >= 20) textC(g, "COIN", ret.x + ret.w / 2, ret.y + ret.h - 7, P("#ffd9d4"));

      const fw = Math.max(4, Math.round(mw * 0.09));
      g.fill(Math.round(mw * 0.08), bodyH, fw, mh - bodyH, K.feet);
      g.fill(mw - Math.round(mw * 0.08) - fw, bodyH, fw, mh - bodyH, K.feet);
    });
  }

  /** The cut: a low close-up of the delivery bin as the item lands, the flap swings up and we push into the packet. */
  function drawBinShot(v: Vend, B: number) {
    const shake = B >= BIN_LAND && B < BIN_LAND + 0.2 ? Math.round(Math.sin((B - BIN_LAND) * 80) * 1.5) : 0;
    // Machine front filling the frame, seen from low down.
    g.fill(0, 0, W, H, K.red);
    g.fill(0, 0, W, Math.round(H * 0.08), K.outline);
    g.fill(0, Math.round(H * 0.08), W, 2, K.redHi);
    g.fill(0, Math.round(H * 0.86), W, Math.round(H * 0.14), K.redDk);
    g.fill(0, Math.round(H * 0.86), W, 1, K.redDkr);
    g.fill(Math.round(W * 0.86), 0, Math.round(W * 0.14), Math.round(H * 0.86), K.redDk);

    const top = Math.round(H * 0.26) + shake;
    const bot = Math.round(H * 0.74) + shake;
    const tl = W * 0.17;
    const tr = W * 0.75;
    const bl = W * 0.12;
    const br = W * 0.8;
    const edgeAt = (y: number) => {
      const t = (y - top) / (bot - top);
      return [Math.round(lerp(tl, bl, t)), Math.round(lerp(tr, br, t))];
    };
    // Frame, then the dark opening with a tray floor.
    for (let y = top - 3; y < bot + 3; y++) {
      const [a, b] = edgeAt(Math.min(bot, Math.max(top, y)));
      g.fill(a - 3, y, b - a + 6, 1, K.redDkr);
    }
    const tray = Math.round(lerp(top, bot, 0.72));
    for (let y = top; y < bot; y++) {
      const [a, b] = edgeAt(y);
      g.fill(a, y, b - a, 1, y >= tray ? K.tray : (y - top) % 6 === 0 ? K.holeHi : K.hole);
    }

    // The packet falls in and bounces, then the camera pushes into it.
    const s = v.big;
    const push = clamp01((B - PUSH_AT) / PUSH);
    if (s) {
      const cx = (W * 0.46) | 0;
      const restY = bot - 2;
      const fall = clamp01(B / BIN_LAND);
      let y = lerp(top - 4, restY, fall * fall);
      if (B >= BIN_LAND) y = restY - Math.round(Math.abs(Math.sin(clamp01((B - BIN_LAND) / 0.25) * Math.PI)) * 4);
      const rot = v.side * lerp(0.45, -0.06, fall);
      if (push <= 0) {
        g.region(Math.round(bl), top, Math.round(br - bl), bot - top, () => blit(s, cx - Math.round(bl), y - top, 0, 1, rot));
      } else {
        const e = easeIn(push);
        const sc = lerp(1, 7, e);
        const cy = lerp(y - s.h / 2, H / 2, e);
        blit(s, lerp(cx, W / 2, e), cy + (s.h * sc) / 2, 0, sc, rot * (1 - e));
      }
    }

    // Smoked flap, hinged at the top, swinging up toward the camera.
    const open = easeOut(clamp01((B - FLAP_AT) / FLAP));
    if (push < 0.3) {
      const fb = Math.round(lerp(bot, top + (bot - top) * 0.12, open));
      for (let y = top; y < fb; y++) {
        const t = (y - top) / Math.max(1, fb - top);
        const [a0, b0] = edgeAt(y);
        const grow = open * t * 0.12 * (b0 - a0);
        const a = Math.round(a0 - grow);
        const b = Math.round(b0 + grow);
        for (let x = a; x < b; x++) if ((x + y) % 2 === 0) g.px(x, y, K.flap);
      }
      const [a, b] = edgeAt(top);
      g.fill(a, top, b - a, 2, K.flapHi);
      if (open < 0.2) {
        const sc = Math.max(1, Math.floor(W / 160));
        textC(g, "PUSH", W * 0.46, Math.round(lerp(top, fb, 0.5)), P("#8a8f98"), sc);
      }
    }

    g.fill(0, H - 3, W, 3, K.white);
  }

  function render(t: number) {
    if (!img) return;
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    clock = t;

    // Camera: the intro pushes in; later, going idle eases back out to show the station.
    const afk = ready() && !vend && clock - lastPoke > AFK_AFTER;
    if (!ready()) camZ = clamp01((intro() - ZOOM_AT) / ZOOM);
    else {
      let target = afk ? 0 : 1;
      if (!afk) {
        // Back from idle: the train and the crowd clear off before the camera pushes in again.
        train?.rush(clock);
        crowd.rush(clock);
        if (train) target = camZ;
      }
      const stepZ = dt / CAMERA_MOVE;
      camZ += Math.max(-stepZ, Math.min(stepZ, target - camZ));
    }
    // Game logic runs against whichever framing the camera is closer to.
    const rest = camZ >= 0.5 ? 1 : 0;
    layout(rest);
    const a = anchor();

    // Trains come through only while the camera is pulled back.
    if (afk && camZ < 0.02 && !train && crowd.empty) {
      if (!nextTrain) nextTrain = clock + 2;
      else if (clock >= nextTrain) {
        train = new Train(nextKind, clock);
        nextKind = nextKind === "stop" ? "pass" : "stop";
        spawned = false;
      }
    }
    if (!afk) nextTrain = 0;
    if (train) {
      if (!spawned && clock - train.start >= train.alightAt(a, W)) {
        crowd.spawn(train.doors(a), clock);
        spawned = true;
      }
      if (train.done(clock, a, W)) {
        crowd.release(clock);
        train = null;
        nextTrain = clock + 8 + Math.random() * 8;
      }
    }
    crowd.step(clock, a, W);

    let pickCode: string | null = null;
    if (vend) {
      const { D } = vendTimes(vend);
      if (D < 0 || !vend.item?.href) pickCode = vend.code;
    }
    for (const s of slots) {
      const target = (!vend && hover === s.item.code) || pickCode === s.item.code ? 1 : 0;
      s.lean += (target - s.lean) * Math.min(1, dt * 16);
      if (Math.abs(target - s.lean) < 0.02) s.lean = target;
    }

    let binShot = -1;
    let back = 0;
    if (vend) {
      const { D } = vendTimes(vend);
      const href = vend.item?.href;
      if (!href) {
        if (D >= SOLD_OUT_HOLD) vend = null;
      } else if (D >= DROP) {
        const B = D - DROP;
        if (!vend.big) {
          const openH = H * 0.48;
          const colW = Math.min(W * 0.42, (openH * 0.8) / 1.1);
          vend.big = makeSprite(vend.item as VendItem, colW, Math.round(openH * 0.85), true);
        }
        if (B >= OPEN_AT && !vend.opened) {
          vend.opened = true;
          host.open(href);
        }
        if (B >= BIN_DONE) vend = null;
        else if (B < OPEN_AT) binShot = B;
        else back = 1 - (B - OPEN_AT) / BACK;
      }
    }

    if (binShot >= 0 && vend) {
      target(out);
      drawBinShot(vend, binShot);
      whiteout(clamp01((binShot - (PUSH_AT + PUSH * 0.55)) / (PUSH * 0.45)));
      ctx?.putImageData(img, 0, 0);
      return;
    }

    // The scene is only ever laid out at the two camera framings. Mid-zoom, both are
    // rendered and scaled to the current framing, dissolving from one to the other,
    // so nothing inside the shot changes shape as the camera moves.
    // Two layers: the city (and the airliner between its layers) goes on the canvas behind,
    // with the smooth sky traffic; everything from the railing forward is on this one.
    if (camZ <= 0.001 || camZ >= 0.999) {
      target(backOut);
      drawBack(a);
      target(out);
      drawWorld(a);
    } else {
      layout(0);
      target(backA);
      drawBack(anchor());
      target(bufA);
      drawWorld(anchor());
      const [wA, yA] = [mw, my];
      layout(1);
      target(backB);
      drawBack(anchor());
      target(bufB);
      drawWorld(anchor());
      const [wB, yB] = [mw, my];
      layout(rest);
      composite(wA, yA, wB, yB, bufA, bufB, out);
      composite(wA, yA, wB, yB, backA, backB, backOut);
      target(out);
    }

    // Fly through the clouds, in screen space over everything.
    const p = easeInOut(clamp01((intro() - PART_AT) / PART));
    if (p < 1 || intro() < ZOOM_AT + ZOOM) {
      // Only open sky behind the opening clouds; the station dissolves in as the camera flies through.
      const skyOnly = 1 - clamp01((p - 0.15) / 0.55);
      if (skyOnly > 0) {
        for (let i = 0; i < buf.length; i++) {
          if (bayer(i % W, (i / W) | 0) < skyOnly) {
            buf[i] = 0;
            backOut[i] = 0;
          }
        }
      }
      // Once the camera starts pushing in, give the last clouds a gentle nudge so none linger.
      const push = clamp01((intro() - ZOOM_AT) / ZOOM);
      clouds.curtain({ g, buf, W, H, clock, sky }, Math.min(1, p + push * 0.9 + push * push * 2), holdAt === Number.POSITIVE_INFINITY ? 0 : clock - holdAt);
    }

    // Back from the close-up: fade out of white.
    whiteout(back);

    ctx?.putImageData(img, 0, 0);
    drawBackground();
  }

  // The sky and drifting clouds, on the canvas behind at screen resolution so the clouds
  // glide smoothly instead of hopping a whole (big) pixel at a time.
  const bgCtx = opts.bg?.getContext("2d") ?? null;
  let px = 1;
  let skyCanvas: HTMLCanvasElement | null = null;
  const cloudCanvas = new WeakMap<object, HTMLCanvasElement>();
  const spriteCanvas = (sp: { w: number; h: number; px: Uint32Array }) => {
    let c = cloudCanvas.get(sp);
    if (!c) {
      c = document.createElement("canvas");
      c.width = sp.w;
      c.height = sp.h;
      const data = new ImageData(sp.w, sp.h);
      new Uint32Array(data.data.buffer).set(sp.px.subarray(0, sp.w * sp.h));
      c.getContext("2d")?.putImageData(data, 0, 0);
      cloudCanvas.set(sp, c);
    }
    return c;
  };

  /** A faint halo round the sun that slowly swells and shrinks, so the sky never sits dead still. */
  function sunPulse() {
    if (!bgCtx) return;
    const sun = sunSpec(W, H);
    const breathe = 0.5 - 0.5 * Math.cos((clock / 70) * Math.PI * 2);
    const inner = sun.r * 2 + 2;
    const outer = inner + 1 + breathe * sun.r * 1.1;
    bgCtx.fillStyle = `rgba(255, 244, 200, ${0.05 + breathe * 0.07})`;
    const R = Math.ceil(outer);
    for (let y = -R; y <= R; y++) {
      for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x + 0.5, y + 0.5);
        if (d > inner && d <= outer) bgCtx.fillRect((sun.x + x) * px, (sun.y + y) * px, px, px);
      }
    }
  }

  /**
   * Maps a point placed for the pulled-back shot to the current camera, damped by depth
   * (0 = at infinity, 1 = moves with the platform), matching the skyline's parallax.
   */
  function cameraFor(depth: number) {
    const at = (z: number) => {
      const [w, y] = frame(z);
      const u = w / 100;
      return { u, cx: Math.floor((W - w) / 2) + w / 2, backY: y + Math.round(w / 0.62) - 14 * u };
    };
    const wide = at(0);
    const now = at(camZ);
    const rest = H * 0.62;
    const s = (1 + (now.u - 1) * depth) / (1 + (wide.u - 1) * depth);
    const bw = rest + (wide.backY - rest) * depth;
    const bn = rest + (now.backY - rest) * depth;
    return { s, x: (x: number) => now.cx + (x - wide.cx) * s, y: (y: number) => bn + (y - bw) * s };
  }

  let backImg: ImageData | null = null;
  let backCanvas: HTMLCanvasElement | null = null;

  function drawBackground() {
    if (!bgCtx || !skyCanvas) return;
    bgCtx.imageSmoothingEnabled = false;
    bgCtx.drawImage(skyCanvas, 0, 0, W * px, H * px);
    sunPulse();
    // Clouds, balloon and blimp are placed for the pulled-back shot, then follow the camera
    // with depth like the city does: the further away, the less they zoom and shift.
    const glide = (list: { s: Sprite; x: number; y: number }[], depth: number) => {
      const t = cameraFor(depth);
      for (const c of list) {
        bgCtx.drawImage(spriteCanvas(c.s), Math.round(t.x(c.x) * px), Math.round(t.y(c.y) * px), Math.round(c.s.w * t.s * px), Math.round(c.s.h * t.s * px));
      }
    };
    glide(clouds.placed(W, H, clock, FAR_CLOUDS), 0.15);
    glide(clouds.placed(W, H, clock, MID_CLOUDS), 0.25);
    if (backImg && backCanvas) {
      backCanvas.getContext("2d")?.putImageData(backImg, 0, 0);
      bgCtx.drawImage(backCanvas, 0, 0, W * px, H * px);
    }
    // The balloon and the blimp glide in front of the city.
    glide(slowFlyers(W, H, clock), 0.35);
  }

  const anchor = (): Anchor => ({ mx, my, mw, mh, cx: mx + mw / 2, gy: my + mh, u: mw / 100 });

  function target(b: Uint32Array, h = H) {
    buf = b;
    BH = h;
    g.attach(b, W, h);
  }

  /**
   * Draws the machine. Pushed in it's drawn directly; pulled back it's drawn at its
   * pushed-in size and shrunk with nearest-pixel sampling, so it keeps exactly the same shape and proportions
   * (fine text just becomes pixels) instead of being laid out again at a small size.
   */
  function drawMachineScaled() {
    const z = laidW === frame(1)[0] ? 1 : 0;
    if (z === 1) {
      drawMachine();
      return;
    }
    const dst = { mx, my, mw, mh };
    const back = buf;
    const backH = BH;
    // Full-size machine at the top of the scratch buffer.
    layout(1);
    const big = { mx, my, mw, mh };
    const pad = Math.ceil(big.mw * 0.06) + 2;
    const hM = big.mh + pad * 2;
    if (bufM.length < W * hM) bufM = new Uint32Array(W * hM);
    bufM.fill(0, 0, W * hM);
    my = pad;
    target(bufM, hM);
    drawMachine();
    // Restore the pulled-back layout and target.
    laidW = laidY = -1;
    layout(0);
    target(back, backH);
    // Shrink by nearest-pixel sampling (the middle of each source block), so it stays crisp pixel art.
    const k = big.mw / dst.mw;
    const x0 = dst.mx - Math.ceil(pad / k);
    const x1 = dst.mx + dst.mw + Math.ceil(pad / k);
    const y0 = dst.my - Math.ceil(pad / k);
    const y1 = dst.my + dst.mh + Math.ceil(pad / k);
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
      const sy = Math.floor(pad + (y - dst.my + 0.5) * k);
      if (sy < 0 || sy >= hM) continue;
      for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
        const sx = Math.floor(big.mx + (x - dst.mx + 0.5) * k);
        if (sx < 0 || sx >= W) continue;
        const c = bufM[sy * W + sx];
        if (c) buf[y * W + x] = c;
      }
    }
  }

  /** The city, with the airliner threading between its two layers, into the current (back) target. */
  function drawBack(a: Anchor) {
    const view: View = { g, buf, W, H, clock, sky };
    buf.fill(0);
    drawSkylineFar(view, a);
    drawPlanes(view);
    drawSkylineNear(view, a);
  }

  /** Station, machine, crowd and train at the current layout, into the current target. */
  function drawWorld(a: Anchor) {
    const view: View = { g, buf, W, H, clock, sky };
    // Open sky and city stay see-through; they're on the canvas behind.
    buf.fill(0);
    drawFlyers(view, a);
    drawStationBack(view, a);
    crowd.draw(view, a, false);

    // The machine dissolves in once the clouds have parted.
    const appear = clamp01((intro() - MACHINE_AT) / MACHINE_IN);
    if (appear > 0) {
      if (appear < 1) under.set(buf);
      drawMachineScaled();
      if (appear < 1) for (let i = 0; i < buf.length; i++) if (bayer(i % W, (i / W) | 0) >= appear) buf[i] = under[i];
    }

    crowd.draw(view, a, true);
    drawStationFront(view, a);
    train?.draw(view, a);
  }

  /**
   * Scales the pulled-back render (A) and the pushed-in render (B) so their machines
   * line up with the camera's current framing, then dithers from A to B as it zooms.
   */
  function composite(wA: number, yA: number, wB: number, yB: number, srcA: Uint32Array, srcB: Uint32Array, dst: Uint32Array) {
    const [wc, yc] = frame(camZ);
    const xc = Math.floor((W - wc) / 2);
    const xA = Math.floor((W - wA) / 2);
    const xB = Math.floor((W - wB) / 2);
    const kA = wA / wc;
    const kB = wB / wc;
    const mixB = easeInOut(clamp01((camZ - 0.2) / 0.6));
    for (let Y = 0; Y < H; Y++) {
      const ay = Math.floor(yA + (Y - yc) * kA);
      const by = Math.floor(yB + (Y - yc) * kB);
      const row = Y * W;
      for (let X = 0; X < W; X++) {
        const ax = Math.floor(xA + (X - xc) * kA);
        const bx = Math.floor(xB + (X - xc) * kB);
        const inA = ax >= 0 && ay >= 0 && ax < W && ay < H;
        const inB = bx >= 0 && by >= 0 && bx < W && by < H;
        const useB = inB && (!inA || bayer(X, Y) < mixB);
        dst[row + X] = useB ? srcB[by * W + bx] : inA ? srcA[ay * W + ax] : 0;
      }
    }
  }

  function resize(w: number, h: number, scale = 1) {
    W = w;
    H = h;
    px = scale;
    if (opts.bg) {
      opts.bg.width = W * px;
      opts.bg.height = H * px;
    }
    canvas.width = W;
    canvas.height = H;
    img = ctx?.createImageData(W, H) ?? null;
    if (!img) return;
    out = new Uint32Array(img.data.buffer);
    bufA = new Uint32Array(W * H);
    bufB = new Uint32Array(W * H);
    backA = new Uint32Array(W * H);
    backB = new Uint32Array(W * H);
    backImg = new ImageData(W, H);
    backOut = new Uint32Array(backImg.data.buffer);
    backCanvas = document.createElement("canvas");
    backCanvas.width = W;
    backCanvas.height = H;
    under = new Uint32Array(W * H);
    target(out);
    bufM = new Uint32Array(0);
    laidW = laidY = -1;
    slots = [];
    laidCache.clear();
    layout(camZ >= 0.5 ? 1 : 0);
    sky = paintSky(W, H);
    clouds.clear();
    skyCanvas = document.createElement("canvas");
    skyCanvas.width = W;
    skyCanvas.height = H;
    skyCanvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(sky.slice().buffer), W, H), 0, 0);
  }

  function slotAt(x: number, y: number): Slot | null {
    const lx = x - mx - inner.x;
    const ly = y - my - inner.y;
    if (!inBox({ x: 0, y: 0, w: inner.w, h: inner.h }, lx, ly)) return null;
    // Only stocked slots respond; empty and jammed ones can't be picked.
    return slots.find((s) => !!s.item.href && inBox(s, lx, ly)) ?? null;
  }

  function keyAt(x: number, y: number) {
    const lx = x - mx;
    const ly = y - my;
    return keys.find((k) => inBox({ x: k.x - 1, y: k.y - 1, w: k.w + 2, h: k.h + 2 }, lx, ly)) ?? null;
  }

  function startVend(code: string, typed: boolean) {
    if (vend || !ready()) return;
    buffer = "";
    const item = itemByCode(code);
    const s = slots.find((x) => x.item.code === code);
    // Far enough to drop out of the bottom of the glass, which in the pushed-in shot is the bottom of the screen.
    const fall = s ? inner.h - (s.y + s.h - shelfH - s.sprite.h) + 6 : 0;
    vend = { code, item, start: clock, typed, side: Math.random() < 0.5 ? -1 : 1, fall, opened: false, big: null };
  }

  function pressKey(k: string) {
    if (vend || !ready()) return;
    flash = { k, until: clock + PRESS };
    if (k === "*") {
      buffer = "";
      return;
    }
    if (k === "#") {
      if (buffer.length === 2) startVend(buffer, true);
      return;
    }
    if (/^[A-D]$/.test(k)) buffer = k;
    else if (buffer.length === 1) {
      buffer += k;
      startVend(buffer, true);
    }
  }

  /** Close enough to the machine to use it: pushed in and nothing in the way. */
  const usable = () => ready() && camZ >= 0.999 && !train;

  return {
    resize,
    render,
    /** The opening shot is on screen: start the clouds drifting. */
    hold() {
      if (holdAt === Number.POSITIVE_INFINITY) holdAt = clock;
    },
    /** Plays the fly-in through the clouds, once. */
    start() {
      if (introAt === Number.POSITIVE_INFINITY) introAt = clock;
    },
    /** Any input: resets the idle timer (and brings the camera back in). */
    poke() {
      lastPoke = clock;
    },
    hover(x: number, y: number) {
      hover = usable() && !vend ? (slotAt(x, y)?.item.code ?? null) : null;
    },
    leave() {
      hover = null;
    },
    clickable(x: number, y: number) {
      return usable() && !vend && (!!slotAt(x, y) || !!keyAt(x, y));
    },
    click(x: number, y: number) {
      lastPoke = clock;
      if (!usable()) return;
      const s = slotAt(x, y);
      if (s) return startVend(s.item.code, false);
      const k = keyAt(x, y);
      if (k) pressKey(k.k);
    },
  };
}

export type Vending = NonNullable<ReturnType<typeof createVending>>;
