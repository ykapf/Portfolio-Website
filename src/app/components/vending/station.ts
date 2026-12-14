import { type Ad, ADS } from "../pixel-desktop/ads";
import { C, Gfx, truncate, wrap } from "../pixel-desktop/gfx";
import { forEachTextPixel, textWidth } from "../retro-racer/font";
import { bayer, hash2, mix, pack, type RGB, rng } from "../retro-racer/pixels";
import { type Anchor, hex, levels, P, text, type View } from "./world";

/** The station around the machine: skyline, hoardings, railing, platform and props behind it; edge, tracks and near platform in front. */
// ---------------------------------------------------------------- station

/** Real-world sizes in metres; the machine is 3 m tall, so one metre is a.mh / 3 px. */
const SIZE = {
  rail: 1.1,
  lamp: 4,
  signBottom: 1.1,
  signH: 0.45,
  signW: 1.9,
  seat: 0.45,
  benchBack: 0.85,
  benchLen: 1.8,
  posterW: 2.3,
  posterH: 1.15,
  posterBottom: 1.2,
};

const K = {
  fence: P("#2f4a3c"),
  fenceHi: P("#4d6b5a"),
  fenceDk: P("#22382d"),
  concrete: hex("#bdb7ac"),
  concreteDk: hex("#a39d92"),
  concreteLt: hex("#cfc9be"),
  joint: P("#958f85"),
  yellow: P("#f2c230"),
  yellowDk: P("#c99a16"),
  coping: P("#e8e4dc"),
  face: P("#5e5a55"),
  faceDk: P("#46423e"),
  ballast: [P("#7d756b"), P("#8f877c"), P("#665f57"), P("#9b9387")],
  sleeper: P("#4a3626"),
  sleeperHi: P("#634a35"),
  rail: P("#c9cdd3"),
  railDk: P("#6b6f75"),
  plate: P("#3b3632"),
  signBlue: P("#1d3f8f"),
  signBlueDk: P("#142c66"),
  white: P("#ffffff"),
  post: P("#3a3f47"),
  postHi: P("#5a616b"),
  postDk: P("#272b31"),
  wood: P("#8a5a32"),
  woodHi: P("#a8743f"),
  woodDk: P("#5e3b1f"),
  lamp: P("#fff3b0"),
  lampGlow: P("#fffadf"),
  shadow: P("#8c877d"),
  tactile: P("#dccf9c"),
  tactileDk: P("#b9ab78"),
  paint: P("#f4f1ea"),
};

// ---------------------------------------------------------------- skyline

/** The skyline palette before haze; each layer mixes it toward HAZE by its distance. */
const BASE = {
  glass: hex("#4a7fb8"),
  glassLt: hex("#7fb2e0"),
  glassHi: hex("#c8e4fa"),
  glassDk: hex("#2f5a8c"),
  glassMul: hex("#25496f"),
  brick: hex("#a5604a"),
  brickDk: hex("#82473a"),
  brickLt: hex("#bf7d62"),
  stone: hex("#cdbfa2"),
  stoneDk: hex("#a6987e"),
  stoneLt: hex("#e4d9c2"),
  deco: hex("#d9cdb0"),
  decoLt: hex("#ece4cf"),
  decoDk: hex("#a89a7c"),
  gold: hex("#c9a24e"),
  slab: hex("#9ea6ae"),
  slabDk: hex("#7c848d"),
  slabLt: hex("#bfc6cc"),
  win: hex("#2c3a4e"),
  winHi: hex("#7ea6cc"),
  winLit: hex("#f2dc9a"),
  blind: hex("#d8d2c0"),
  awning: hex("#3f7a52"),
  awningRed: hex("#a8443a"),
  roof: hex("#5d6168"),
  metal: hex("#8d939b"),
  metalDk: hex("#4a5058"),
  wood: hex("#6e4b30"),
  woodDk: hex("#4e3421"),
  crane: hex("#e2b23a"),
  craneDk: hex("#a87e1e"),
  red: hex("#ff4a3a"),
  signBg: hex("#3a2a30"),
  tree: hex("#3d7a46"),
  treeDk: hex("#2b5a35"),
  treeLt: hex("#64a05a"),
  trunk: hex("#4a3a2a"),
};
type Pal = Record<keyof typeof BASE, number>;
const HAZE = hex("#a6cff2");

type Kind = "glass" | "brick" | "stone" | "deco" | "slab";
type Roof = "none" | "water" | "antenna" | "crane" | "ac" | "sign";

/** One building in world units along a layer's period. */
interface Bld {
  x: number;
  w: number;
  h: number;
  kind: Kind;
  roof: Roof;
  seed: number;
}

interface Layer {
  /** Screen pixels per world unit, as a fraction of u. */
  depth: number;
  haze: number;
  fog: number;
  /** Tallest thing in the layer, roof props included, in world units. */
  top: number;
  /** Where the tile sits relative to the machine, as a fraction of its width. */
  shift: number;
  /** How much of the camera's zoom and travel the layer follows (1 = all of it, like the platform). */
  damp: number;
  /** Low haze filling in under the layer when its base floats above the platform. */
  fogC: number;
  blds: Bld[];
  trees: number[];
  pal: Pal;
  /** Rendered tiles by scale, the last few kept so two camera anchors can alternate without re-rendering. */
  sprs: Map<number, { s: number; w: number; h: number; px: Uint32Array }>;
}

/** Each layer tiles every PERIOD world units. */
const PERIOD = 640;

function makeLayer(seed: number, far: boolean): Layer {
  const r = rng(seed);
  const blds: Bld[] = [];
  const kinds: Kind[] = far ? ["glass", "glass", "deco", "slab", "stone"] : ["glass", "brick", "brick", "stone", "stone", "deco", "slab"];
  const span: Record<Kind, [number, number, number, number]> = far
    ? { glass: [20, 34, 150, 240], deco: [26, 34, 170, 230], slab: [30, 44, 110, 150], stone: [22, 32, 120, 170], brick: [20, 30, 100, 140] }
    : { glass: [24, 34, 120, 170], brick: [20, 32, 55, 90], stone: [22, 34, 70, 115], deco: [28, 36, 135, 175], slab: [34, 46, 55, 75] };
  const roofs: Record<Kind, Roof[]> = far
    ? { glass: ["antenna", "none", "none"], deco: ["none"], slab: ["crane", "ac"], stone: ["water", "none"], brick: ["water"] }
    : { glass: ["antenna", "none"], brick: ["water", "water", "ac"], stone: ["sign", "ac", "water"], deco: ["none"], slab: ["crane", "ac"] };
  let x = 3;
  let last: Kind | null = null;
  for (;;) {
    let kind = kinds[Math.floor(r() * kinds.length)];
    if (kind === last) kind = kinds[Math.floor(r() * kinds.length)];
    const [w0, w1, h0, h1] = span[kind];
    const w = Math.round(w0 + r() * (w1 - w0));
    if (x + w > PERIOD - 3) break;
    const h = Math.round(h0 + r() * (h1 - h0));
    let roof = roofs[kind][Math.floor(r() * roofs[kind].length)];
    if (roof === "crane" && x + w + 44 > PERIOD) roof = "ac";
    blds.push({ x, w, h, kind, roof, seed: Math.floor(r() * 9999) });
    last = kind;
    x += w + (far ? Math.round(r() * 5) - 2 : 1 + Math.round(r() * (r() < 0.2 ? 18 : 6)));
  }
  const trees: number[] = [];
  if (!far) for (let t = 6; t < PERIOD - 6; t += 9 + Math.floor(r() * 26)) trees.push(t);
  const haze = far ? 0.56 : 0.2;
  const pal = {} as Pal;
  for (const k of Object.keys(BASE) as (keyof typeof BASE)[]) pal[k] = pack(mix(BASE[k], HAZE, haze));
  return { depth: far ? 0.62 : 0.9, haze, fog: far ? 0.5 : 0.35, top: far ? 270 : 230, shift: far ? 0.37 : 0.5, damp: far ? 0.2 : 0.35, fogC: pack(mix(BASE.slab, HAZE, far ? 0.8 : 0.62)), blds, trees, pal, sprs: new Map() };
}

const LAYERS = [makeLayer(808, true), makeLayer(404, false)];
const off = new Gfx();

function line(g: Gfx, x0: number, y0: number, x1: number, y1: number, c: number) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) g.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
}

/** Glass tower: mullion grid, diagonal sky reflections, a shaded side and sometimes a sliced top. Returns its roof span. */
function paintGlass(g: Gfx, X: number, T: number, Wp: number, Hp: number, s: number, c: Pal, seed: number): [number, number, number] {
  const G = T + Hp;
  const slant = hash2(seed, 1) < 0.35 ? Math.round(Wp * 0.45) : 0;
  const shade = Math.max(1, Math.round(Wp * 0.24));
  const fx = Math.max(3, Math.round(5 * s));
  const fy = Math.max(3, Math.round(3.6 * s));
  const period = Wp * 1.8;
  const o = hash2(seed, 2) * period;
  for (let y = T; y < G; y++) {
    for (let i = 0; i < Wp; i++) {
      const cut = slant ? Math.round(slant * (1 - i / Wp)) : 0;
      const j = y - T;
      if (j < cut) continue;
      const side = i >= Wp - shade;
      const d = (i + j * 0.6 + o) % period;
      let col = side ? c.glassDk : c.glass;
      if (!side) {
        if (d < period * 0.07) col = c.glassHi;
        else if (d < period * 0.28) col = c.glassLt;
        else if (j < Hp * 0.3 && bayer(i, j) < 0.45 - j / (Hp * 0.7)) col = c.glassLt;
      } else if (d < period * 0.1) col = c.glass;
      if (i % fx === 0 || j % fy === 0) col = side ? c.glassMul : col === c.glassHi ? c.glassLt : c.glassMul;
      if (j === cut) col = c.glassHi;
      else if (i === 0) col = c.glassLt;
      g.px(X + i, y, col);
    }
  }
  if (slant) return [X + Wp - shade, X + Wp - 1, T];
  const crown = Math.max(1, Math.round(2.4 * s));
  g.fill(X, T + 1, Wp, crown, c.slabDk);
  g.fill(X, T + 1 + crown, Wp, 1, c.glassHi);
  return [X + 1, X + Wp - 2, T];
}

/** Brick or stone mid-rise: cornice, window grid with sills and reflections, pilasters, shopfront and awning. */
function paintMasonry(g: Gfx, X: number, T: number, Wp: number, Hp: number, s: number, c: Pal, seed: number, stone: boolean): [number, number, number] {
  const G = T + Hp;
  const body = stone ? c.stone : c.brick;
  const dk = stone ? c.stoneDk : c.brickDk;
  const lt = stone ? c.stoneLt : c.brickLt;
  g.fill(X, T, Wp, Hp, body);
  for (let y = T; y < G; y++) {
    for (let x = X; x < X + Wp; x++) {
      const n = hash2(x + seed * 7, y);
      if (n < (stone ? 0.03 : 0.08)) g.px(x, y, dk);
      else if (!stone && n > 0.965) g.px(x, y, lt);
      else if (!stone && (y - T) % 3 === 0 && n < 0.3) g.px(x, y, dk);
    }
  }
  g.fill(X + Wp - 1, T, 1, Hp, dk);
  g.fill(X, T, 1, Hp, lt);

  // Stepped parapet on stone, then the cornice with its shadow.
  const cor = Math.max(1, Math.round(1.8 * s));
  if (stone && Wp >= 10) {
    const pw = Math.round(Wp * 0.4);
    const ph = Math.max(2, Math.round(3 * s));
    g.fill(X + Math.round((Wp - pw) / 2), T - ph, pw, ph, body);
    g.fill(X + Math.round((Wp - pw) / 2), T - ph, pw, 1, lt);
    g.fill(X + Math.round((Wp - pw) / 2) + pw - 1, T - ph, 1, ph, dk);
  }
  g.fill(X - 1, T, Wp + 2, cor, lt);
  g.fill(X - 1, T + cor, Wp + 2, 1, dk);

  // Window grid, leaving a ground-floor shopfront.
  const ww = Math.max(1, Math.round(2.4 * s));
  const wh = Math.max(2, Math.round(3.4 * s));
  const gx = ww + Math.max(1, Math.round(2.6 * s));
  const gyy = wh + Math.max(2, Math.round(3 * s));
  const margin = Math.max(1, Math.round(2.4 * s));
  const cols = Math.max(1, Math.floor((Wp - 2 * margin + (gx - ww)) / gx));
  const x0 = X + Math.floor((Wp - (cols * gx - (gx - ww))) / 2);
  const shopH = Math.max(3, Math.round(7 * s));
  for (let y = T + cor + Math.max(2, Math.round(3.5 * s)); y + wh <= G - shopH - 2; y += gyy) {
    for (let k = 0; k < cols; k++) {
      const x = x0 + k * gx;
      const n = hash2(seed + k * 13, y);
      const wc = n < 0.14 ? c.blind : n > 0.955 ? c.winLit : c.win;
      g.fill(x, y, ww, wh, wc);
      if (wc === c.win && wh >= 3) g.fill(x, y, ww, 1, c.winHi);
      if (wc === c.win && ww >= 2 && wh >= 4) g.px(x + ww - 1, y + 1, c.winHi);
      if (s >= 0.8) g.fill(x - (ww >= 2 ? 1 : 0), y + wh, ww + (ww >= 2 ? 2 : 0), 1, lt);
    }
    // Floor ledges on stone.
    if (stone && s >= 0.7) g.fill(X, y + wh + 1, Wp, 1, dk);
  }
  if (stone && cols >= 4) {
    for (let k = 2; k < cols; k += 2) g.fill(x0 + k * gx - Math.ceil((gx - ww) / 2), T + cor + 1, 1, G - shopH - T - cor - 1, lt);
  }

  // Shopfront with an awning.
  g.fill(X, G - shopH, Wp, shopH, c.win);
  const aw = Math.max(1, Math.round(1.8 * s));
  g.fill(X - 1, G - shopH, Wp + 2, aw, stone ? c.awningRed : c.awning);
  for (let x = X; x < X + Wp; x += 2) g.px(x, G - shopH + aw - 1, c.blind);
  for (let x = X + 2; x < X + Wp - 2; x += Math.max(4, Math.round(6 * s))) g.fill(x, G - shopH + aw + 1, Math.max(1, Math.round(2 * s)), shopH - aw - 1, c.winHi);
  return [X + 1, X + Wp - 2, T];
}

/** Art-deco tower: setbacks with gold bands, piers and dark window strips, topped by a spire. */
function paintDeco(g: Gfx, X: number, T: number, Wp: number, Hp: number, s: number, c: Pal) {
  const G = T + Hp;
  const tiers: [number, number][] = [
    [0, 0.7],
    [0.14, 0.84],
    [0.27, 0.94],
    [0.37, 1],
  ];
  const pier = Math.max(3, Math.round(3.4 * s));
  const fl = Math.max(3, Math.round(3.6 * s));
  const band = Math.max(1, Math.round(2.2 * s));
  let top = T;
  for (const [ins, h] of tiers) {
    const a = X + Math.round(Wp * ins);
    const b = X + Wp - Math.round(Wp * ins);
    const ty = G - Math.round(Hp * h);
    top = ty;
    for (let y = ty; y < G; y++) {
      for (let x = a; x < b; x++) {
        const i = x - a;
        const j = y - ty;
        const m = i % pier;
        let col = m === 0 ? c.decoLt : m === pier - 1 ? c.deco : j % fl === 0 ? c.decoDk : c.win;
        if (col === c.win && j % fl === 1 && fl >= 4) col = c.winHi;
        if (j < band) col = j === 0 ? c.gold : c.deco;
        if (x === b - 1) col = c.decoDk;
        g.px(x, y, col);
      }
    }
  }
  // Spire with a small lantern.
  const cx = X + Math.floor(Wp / 2);
  const lw = Math.max(1, Math.round(3 * s));
  const lh = Math.max(2, Math.round(5 * s));
  g.fill(cx - Math.floor(lw / 2), top - lh, lw, lh, c.gold);
  g.fill(cx - Math.floor(lw / 2), top - lh, 1, lh, c.decoLt);
  const sp = Math.round(16 * s);
  g.fill(cx, top - lh - sp, 1, sp, c.metalDk);
  g.px(cx, top - lh - sp, c.red);
}

/** Modern slab block: ribbon windows between concrete bands. */
function paintSlab(g: Gfx, X: number, T: number, Wp: number, Hp: number, s: number, c: Pal, seed: number): [number, number, number] {
  const G = T + Hp;
  g.fill(X, T, Wp, Hp, c.slab);
  g.fill(X, T, Wp, 1, c.slabLt);
  g.fill(X + Wp - Math.max(1, Math.round(2 * s)), T, Math.max(1, Math.round(2 * s)), Hp, c.slabDk);
  const bh = Math.max(1, Math.round(2.2 * s));
  const ch = Math.max(1, Math.round(1.8 * s));
  const mull = Math.max(3, Math.round(5 * s));
  for (let y = T + Math.max(2, Math.round(3 * s)); y + bh < G - Math.round(3 * s); y += bh + ch) {
    for (let x = X + 1; x < X + Wp - 2; x++) {
      const n = hash2(x + seed, y);
      g.fill(x, y, 1, bh, (x - X) % mull === 0 ? c.slabDk : n < 0.18 ? c.winHi : n > 0.97 ? c.blind : c.win);
    }
  }
  return [X + 1, X + Wp - 2, T];
}

function waterTower(g: Gfx, x0: number, x1: number, y: number, s: number, c: Pal, seed: number) {
  const tw = Math.max(3, Math.round(8 * s));
  const th = Math.max(3, Math.round(7 * s));
  const leg = Math.max(2, Math.round(5 * s));
  if (x1 - x0 < tw + 2) return;
  const x = x0 + 1 + Math.floor(hash2(seed, 5) * (x1 - x0 - tw - 1));
  g.fill(x, y - leg, 1, leg, c.metalDk);
  g.fill(x + tw - 1, y - leg, 1, leg, c.metalDk);
  if (tw >= 5) g.fill(x + Math.floor(tw / 2), y - leg, 1, leg, c.metalDk);
  line(g, x, y - leg, x + tw - 1, y - 1, c.metalDk);
  const ty = y - leg - th;
  g.fill(x, ty, tw, th, c.wood);
  g.fill(x, ty, 1, th, c.stoneLt);
  g.fill(x + tw - 1, ty, 1, th, c.woodDk);
  for (let k = Math.max(2, Math.round(2.5 * s)); k < th; k += Math.max(2, Math.round(2.5 * s))) g.fill(x, ty + k, tw, 1, c.woodDk);
  const rc = Math.max(2, Math.round(3 * s));
  for (let k = 0; k < rc; k++) {
    const ins = Math.round(((k + 1) * tw) / (2 * (rc + 0.6)));
    g.fill(x + ins - (k === 0 ? 1 : 0), ty - 1 - k, tw - 2 * ins + (k === 0 ? 2 : 0), 1, c.roof);
  }
  g.px(x + Math.floor(tw / 2), ty - 1 - rc, c.metalDk);
}

function antenna(g: Gfx, x0: number, x1: number, y: number, s: number, c: Pal, seed: number) {
  const x = Math.round((x0 + x1) / 2 + (hash2(seed, 6) - 0.5) * (x1 - x0) * 0.4);
  const h = Math.round((16 + hash2(seed, 7) * 16) * s);
  const bw = Math.max(2, Math.round(4 * s));
  g.fill(x - Math.floor(bw / 2), y - Math.max(1, Math.round(2 * s)), bw, Math.max(1, Math.round(2 * s)), c.metalDk);
  g.fill(x, y - h, 1, h, c.metalDk);
  for (const f of [0.45, 0.7]) g.fill(x - 1, y - Math.round(h * f), 3, 1, c.metal);
  g.px(x, y - h - 1, c.red);
}

function acUnits(g: Gfx, x0: number, x1: number, y: number, s: number, c: Pal) {
  const bw = Math.max(2, Math.round(4 * s));
  const bh = Math.max(2, Math.round(3 * s));
  const hw = Math.max(3, Math.round(7 * s));
  const hh = Math.max(3, Math.round(6 * s));
  if (x1 - x0 > hw + 2) {
    g.fill(x1 - hw, y - hh, hw, hh, c.roof);
    g.fill(x1 - hw, y - hh, hw, 1, c.metal);
    g.fill(x1 - hw + Math.floor(hw / 3), y - Math.round(hh * 0.6), Math.max(1, Math.round(hw / 3)), Math.round(hh * 0.6), c.win);
  }
  for (let x = x0 + 1; x + bw < x1 - hw - 1; x += bw + Math.max(1, Math.round(2 * s))) {
    g.fill(x, y - bh, bw, bh, c.metal);
    g.fill(x, y - bh, bw, 1, c.slabLt);
    g.px(x + Math.floor(bw / 2), y - Math.ceil(bh / 2), c.metalDk);
  }
}

function crane(g: Gfx, x0: number, x1: number, y: number, s: number, c: Pal) {
  const mx = x0 + Math.floor((x1 - x0) * 0.3);
  const mh = Math.round(40 * s);
  const top = y - mh;
  const mw = s >= 1.2 ? 2 : 1;
  g.fill(mx, top, mw, mh, c.crane);
  for (let yy = top + 1; yy < y; yy += 2) g.px(mx + (mw > 1 ? ((yy >> 1) & 1) : 0), yy, c.craneDk);
  const jib = Math.round(40 * s);
  const cj = Math.round(13 * s);
  g.fill(mx - cj, top, cj + jib, 1, c.crane);
  for (let x = mx - cj; x < mx + jib; x += 2) g.px(x, top + 1, c.craneDk);
  g.fill(mx - cj, top + 1, Math.max(2, Math.round(4 * s)), Math.max(2, Math.round(3 * s)), c.metalDk);
  const apex = Math.max(3, Math.round(7 * s));
  g.fill(mx, top - apex, 1, apex, c.crane);
  line(g, mx, top - apex, mx + jib - 1, top - 1, c.craneDk);
  line(g, mx, top - apex, mx - cj, top - 1, c.craneDk);
  g.fill(mx + mw, top + 1, Math.max(2, Math.round(3 * s)), Math.max(2, Math.round(2 * s)), c.blind);
  const tx = mx + Math.round(jib * 0.7);
  const drop = Math.round(16 * s);
  g.fill(tx, top + 1, 1, drop, c.metalDk);
  g.fill(tx - Math.max(2, Math.round(5 * s)), top + 1 + drop, Math.max(4, Math.round(10 * s)), 1, c.craneDk);
}

function roofSign(g: Gfx, x0: number, x1: number, y: number, s: number, c: Pal) {
  const ts = Math.max(1, Math.round(s));
  const word = "HOTEL";
  const sw = (textWidth(word) + 4) * ts;
  const sh = 9 * ts;
  if (sw > x1 - x0 + 2) return acUnits(g, x0, x1, y, s, c);
  const sx = Math.round((x0 + x1 - sw) / 2);
  const leg = Math.max(2, Math.round(3 * s));
  g.fill(sx + ts, y - leg, 1, leg, c.metalDk);
  g.fill(sx + sw - ts - 1, y - leg, 1, leg, c.metalDk);
  g.fill(sx, y - leg - sh, sw, sh, c.signBg);
  g.fill(sx, y - leg - sh, sw, 1, c.metal);
  text(g, word, sx + 2 * ts, y - leg - sh + 2 * ts, c.red, ts);
}

function tree(g: Gfx, x: number, G: number, s: number, c: Pal, seed: number) {
  const r = Math.max(2, Math.round((6 + hash2(seed, 3) * 5) * s));
  const trunk = Math.max(2, Math.round((30 + hash2(seed, 4) * 22) * s));
  const cy = G - trunk - Math.round(r * 0.4);
  g.fill(x, cy, Math.max(1, Math.round(1.5 * s)), G - cy, c.trunk);
  g.disc(x, cy, r, c.treeDk);
  g.disc(x - Math.round(r * 0.5), cy + Math.round(r * 0.35), Math.max(1, Math.round(r * 0.7)), c.treeDk);
  g.disc(x - Math.round(r * 0.25), cy - Math.round(r * 0.25), Math.max(1, r - 2), c.tree);
  g.disc(x - Math.round(r * 0.45), cy - Math.round(r * 0.5), Math.max(1, Math.round(r * 0.35)), c.treeLt);
  for (let k = 0; k < r * 2; k++) {
    const dx = Math.round((hash2(seed + k, 11) - 0.5) * r * 1.6);
    const dy = Math.round((hash2(seed + k, 12) - 0.5) * r * 1.6);
    g.px(x + dx, cy + dy, hash2(seed + k, 13) < 0.5 ? c.treeDk : c.treeLt);
  }
}

/** Renders one tile of a layer at s px per world unit, with ground fog dithered toward the haze. */
function renderLayer(L: Layer, s: number) {
  const w = Math.max(8, Math.round(PERIOD * s));
  const h = Math.max(8, Math.round(L.top * s));
  const px = new Uint32Array(w * h);
  off.attach(px, w, h);
  const g = off;
  const c = L.pal;
  for (const b of L.blds) {
    const X = Math.round(b.x * s);
    const Wp = Math.max(3, Math.round(b.w * s));
    const Hp = Math.max(3, Math.round(b.h * s));
    const T = h - Hp;
    let span: [number, number, number] | null = null;
    if (b.kind === "glass") span = paintGlass(g, X, T, Wp, Hp, s, c, b.seed);
    else if (b.kind === "brick" || b.kind === "stone") span = paintMasonry(g, X, T, Wp, Hp, s, c, b.seed, b.kind === "stone");
    else if (b.kind === "slab") span = paintSlab(g, X, T, Wp, Hp, s, c, b.seed);
    else paintDeco(g, X, T, Wp, Hp, s, c);
    if (!span) continue;
    const [x0, x1, y] = span;
    if (b.roof === "water") waterTower(g, x0, x1, y, s, c, b.seed);
    else if (b.roof === "antenna") antenna(g, x0, x1, y, s, c, b.seed);
    else if (b.roof === "ac") acUnits(g, x0, x1, y, s, c);
    else if (b.roof === "crane") crane(g, x0, x1, y, s, c);
    else if (b.roof === "sign") roofSign(g, x0, x1, y, s, c);
  }
  for (let i = 0; i < L.trees.length; i++) tree(g, Math.round(L.trees[i] * s), h, s, c, i * 31 + 7);

  // Ground haze: the lower rows fade toward the sky colour in a few flat steps.
  const fogH = Math.round(70 * s);
  const cache = new Map<number, number>();
  for (let y = Math.max(0, h - fogH); y < h; y++) {
    const t = Math.round(((1 - (h - y) / fogH) * L.fog + (bayer(0, y) - 0.5) * 0.08) * 6) / 6;
    if (t <= 0) continue;
    for (let x = 0; x < w; x++) {
      const p = px[y * w + x];
      if (!p) continue;
      const key = p * 8 + Math.round(t * 6);
      let q = cache.get(key);
      if (q === undefined) {
        q = pack(mix([p & 255, (p >> 8) & 255, (p >> 16) & 255] as RGB, HAZE, t));
        cache.set(key, q);
      }
      px[y * w + x] = q;
    }
  }
  return { s, w, h, px };
}

/** The layer's tile at scale s, rendered on first use and kept among the last four sizes. */
function layerSprite(L: Layer, s: number) {
  let spr = L.sprs.get(s);
  if (spr) return spr;
  spr = renderLayer(L, s);
  L.sprs.set(s, spr);
  if (L.sprs.size > 4) L.sprs.delete(L.sprs.keys().next().value as number);
  return spr;
}

const colMap = new Int32Array(4096);

/** Tiles a layer across the screen with its ground on `bottom`, skipping transparent pixels; haze fills down to `floorY`. */
function drawLayer(v: View, L: Layer, s: number, cx: number, bottom: number, floorY: number) {
  const spr = layerSprite(L, s);
  const k = s / spr.s;
  const tile = spr.w * k;
  const ox = cx - tile * L.shift;
  const W = Math.min(v.W, colMap.length);
  for (let x = 0; x < W; x++) {
    const rel = (((x - ox) % tile) + tile) % tile;
    colMap[x] = Math.min(spr.w - 1, Math.floor(rel / k));
  }
  const top = Math.round(bottom - spr.h * k);
  for (let y = Math.max(0, top); y < Math.min(v.H, bottom); y++) {
    const sy = spr.h - 1 - Math.floor((bottom - 1 - y) / k);
    if (sy < 0) continue;
    const srow = sy * spr.w;
    const row = y * v.W;
    for (let x = 0; x < W; x++) {
      const p = spr.px[srow + colMap[x]];
      if (p) v.buf[row + x] = p;
    }
  }
  for (let y = Math.max(0, bottom); y < Math.min(v.H, floorY); y++) v.buf.fill(L.fogC, y * v.W, y * v.W + v.W);
}

// ---------------------------------------------------------------- hoardings

/** Poster centres in metres from the machine, clear of the sign, lamp and bench. */
const POSTER_X = [-4.9, 2.7];
const adNamed = (name: string) => ADS.find((ad) => ad.name === name) ?? ADS[0];
/** Chosen once per page load, 50/50 for each board: the bank or the smile pills on the left, the mood pills or the burger on the right. */
const POSTER_ADS: [Ad, Ad] = [
  adNamed(Math.random() < 0.5 ? "FLEECA BANK" : "SMILEX"),
  adNamed(Math.random() < 0.5 ? "ANGSTIPAN" : "GREASE KING"),
];
const posters = new Map<string, Uint32Array>();
const PAPER_BACK = hex("#e9e3d3");

/** Scales a packed colour's brightness by f. */
function tone(p: number, f: number) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return pack([c(p & 255), c((p >> 8) & 255), c((p >> 16) & 255)]);
}

/** A landscape printed poster of a desktop ad: name band, mascot, headline, strapline and the call to action as plain print. */
function drawPoster(g: Gfx, ad: Ad, w: number, h: number) {
  g.fill(0, 0, w, h, ad.bg);
  ad.deco?.(g, w, h, 0);
  const bandH = 9;
  g.fill(0, 0, w, bandH, ad.band);
  g.text(truncate(ad.name, w - 8), 4, 2, ad.nameC);
  if (ad.badge && w >= 80) {
    const bw = textWidth(ad.badge) + 6;
    g.fill(w - bw - 2, 1, bw, 7, C.red);
    g.text(ad.badge, w - bw + 1, 2, C.yellow);
  }
  g.fill(0, bandH, 28, h - bandH, ad.band);
  ad.art(g, 3, bandH + Math.max(1, Math.round((h - bandH - 22) / 2)), 0);

  const tx = 32;
  const tw = w - tx - 4;
  const foot = h - 8;
  const head = ad.head.join(" ").replace(/- /g, "");
  let y = bandH + 3;
  const big = wrap(head, Math.floor(tw / 2));
  if (big.length * 12 + y <= foot - 6 && big.every((l) => textWidth(l) * 2 <= tw)) {
    for (const l of big) {
      g.textO(l, tx + 1, y + 1, ad.headC, C.black, 2);
      y += 12;
    }
  } else {
    for (const l of wrap(head, tw)) {
      if (y + 5 > foot - 2) break;
      g.textO(l, tx + 1, y + 1, ad.headC, ad.bg);
      y += 8;
    }
  }
  y += 1;
  for (const l of wrap(ad.sub, tw)) {
    if (y + 5 > foot) break;
    g.text(l, tx, y, ad.subC);
    y += 7;
  }
  // The call to action is just printed, bottom right, with the small print beside it.
  // It stops short of the peeling corner.
  const right = w - curlSize(w, h) - 2;
  const cta = truncate(ad.cta, right - tx);
  const cw = textWidth(cta);
  g.text(cta, right - cw, h - 7, ad.headC);
  g.fill(right - cw, h - 1, cw, 1, ad.headC);
  if (right - cw - 6 - tx > 30) g.text(truncate(ad.fine, right - cw - 6 - tx), tx, h - 7, ad.fineC);
}

const curlSize = (w: number, h: number) => Math.max(3, Math.round(Math.min(w, h) * 0.14));

/** Makes a poster look pasted up: matte grain, a seam between sheets, scuffs, a nicked edge and a peeling corner. */
function paper(px: Uint32Array, w: number, h: number, seed: number, backing: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = hash2(x + seed * 131, y + seed * 17);
      const i = y * w + x;
      if (n < 0.16) px[i] = tone(px[i], 0.93);
      else if (n > 0.9) px[i] = tone(px[i], 1.06);
      // Wear: lighter scuffs creeping up from the bottom edge.
      if (y > h - 4 && n < (y - (h - 4)) * 0.09) px[i] = tone(px[i], 1.18);
    }
  }
  // Seam where two sheets overlap.
  const sx = Math.round(w * (0.52 + hash2(seed, 1) * 0.1));
  for (let y = 0; y < h; y++) {
    px[y * w + sx] = tone(px[y * w + sx], 1.1);
    if (sx + 1 < w) px[y * w + sx + 1] = tone(px[y * w + sx + 1], 0.86);
  }
  // A small nick out of the top edge.
  const nx = Math.round(w * (0.2 + hash2(seed, 2) * 0.5));
  for (let k = 0; k < 3; k++) for (let j = 0; j <= (k === 1 ? 1 : 0); j++) px[j * w + nx + k] = backing;
  // Bottom-right corner peeling back to show the paper's reverse.
  const c = curlSize(w, h);
  const back = pack(PAPER_BACK);
  for (let dy = 0; dy < c; dy++) {
    for (let dx = 0; dx < c; dx++) {
      const i = (h - c + dy) * w + (w - c + dx);
      const s = dx + dy;
      if (s >= c) px[i] = backing;
      else if (s === c - 1) px[i] = tone(back, 1.06);
      else if (dx === 0 || dy === 0) px[i] = tone(back, 0.78);
      else px[i] = tone(back, 0.86 + (s / c) * 0.16);
    }
  }
  for (let k = 1; k < c; k++) {
    const x = w - c - 1;
    const y = h - c - 1;
    if (x >= 0) px[(h - c + k) * w + x] = tone(px[(h - c + k) * w + x], 0.75);
    if (y >= 0) px[y * w + w - c + k] = tone(px[y * w + w - c + k], 0.75);
  }
}

/** The poster for an ad at w x h pixels, printed once and kept. */
function posterPixels(ad: Ad, n: number, w: number, h: number) {
  const key = `${ad.name}:${w}x${h}`;
  let px = posters.get(key);
  if (px) return px;
  px = new Uint32Array(w * h);
  off.attach(px, w, h);
  drawPoster(off, ad, w, h);
  paper(px, w, h, n + 3, K.fenceDk);
  posters.set(key, px);
  if (posters.size > 8) posters.delete(posters.keys().next().value as string);
  return px;
}

/** Two hoardings on posts along the rear railing, each with a pasted-up parody ad. */
function drawHoardings(v: View, a: Anchor, m: number, backY: number) {
  const { g, buf, W, H } = v;
  const pw = Math.round(SIZE.posterW * m);
  const ph = Math.round(SIZE.posterH * m);
  const fr = Math.max(1, Math.round(0.07 * m));
  const bottom = Math.round(backY - SIZE.posterBottom * m);
  const top = bottom - ph - 2 * fr;
  if (top >= H || bottom < 0) return;
  // Printed at a fraction of the screen resolution and blown up, so the layout stays about 70 to 110 px wide at any zoom.
  const k = Math.max(1, Math.round(a.u / 0.75));
  const bw = Math.ceil(pw / k);
  const bh = Math.ceil(ph / k);
  const postW = Math.max(1, Math.round(0.09 * m));
  for (let n = 0; n < POSTER_X.length; n++) {
    const x = Math.round(a.cx + POSTER_X[n] * m - pw / 2) - fr;
    if (x > W || x + pw + 2 * fr < 0) continue;
    // Posts down to the platform, then the frame and a little cap.
    for (const f of [0.18, 0.82]) {
      const px = Math.round(x + (pw + 2 * fr) * f - postW / 2);
      g.fill(px, bottom, postW, backY - bottom, K.post);
      g.fill(px, bottom, 1, backY - bottom, K.postHi);
    }
    g.fill(x, top, pw + 2 * fr, ph + 2 * fr, K.fence);
    g.fill(x, top, pw + 2 * fr, 1, K.fenceHi);
    g.fill(x - 1, top - Math.max(1, Math.round(0.05 * m)), pw + 2 * fr + 2, Math.max(1, Math.round(0.05 * m)), K.fenceDk);
    g.fill(x, bottom - 1, pw + 2 * fr, 1, K.fenceDk);
    const src = posterPixels(POSTER_ADS[n], n, bw, bh);
    const x0 = x + fr;
    const y0 = top + fr;
    for (let y = Math.max(0, y0); y < Math.min(H, y0 + ph); y++) {
      const srow = Math.floor((y - y0) / k) * bw;
      const row = y * W;
      for (let xx = Math.max(0, x0); xx < Math.min(W, x0 + pw); xx++) buf[row + xx] = src[srow + Math.floor((xx - x0) / k)];
    }
    // A strip of shade under the cap so the poster sits inside the frame.
    g.fill(x0, y0, pw, 1, K.fenceDk);
  }
}

// ---------------------------------------------------------------- floor

type BitKind = "crisps" | "receipt" | "can" | "butt" | "paper" | "icecream" | "gum" | "puddle" | "cup" | "glove" | "umbrella" | "sheet" | "patch" | "crack" | "drain" | "cover";
/** Kinds that are part of the floor itself, drawn before anything lying on it. */
const GROUND = new Set<BitKind>(["patch", "crack", "drain", "cover"]);
/** A bit of floor detail in metres from the machine; `d` runs from the back (0) to the front (1) of its platform. */
interface Bit {
  kind: BitKind;
  x: number;
  d: number;
  near: boolean;
  seed: number;
}

/** It has rained on some visits. */
const WET = Math.random() < 0.4;
const ICE = { x: -2.3, d: 0.7 };
const BITS: Bit[] = (() => {
  const r = rng(2468);
  const out: Bit[] = [];
  const add = (kind: BitKind, n: number, near: boolean) => {
    for (let i = 0; i < n; i++) {
      let x = (r() - 0.5) * 26;
      // Nothing under the machine or in its shadow.
      while (!near && x > -1.2 && x < 1.45) x = (r() - 0.5) * 26;
      out.push({ kind, x, d: 0.08 + r() * 0.8, near, seed: Math.floor(r() * 9999) });
    }
  };
  if (WET) add("puddle", 2, false);
  add("gum", 10, false);
  add("butt", 12, false);
  add("receipt", 3, false);
  add("crisps", 3, false);
  add("can", 2, false);
  out.push({ kind: "paper", x: 3.9, d: 0.6, near: false, seed: 11 }, { kind: "icecream", x: ICE.x, d: ICE.d, near: false, seed: 5 });
  add("gum", 8, true);
  add("butt", 7, true);
  add("receipt", 2, true);
  add("crisps", 2, true);
  add("can", 1, true);
  out.push({ kind: "butt", x: 0.5, d: 0.3, near: true, seed: 3 }, { kind: "crisps", x: -0.9, d: 0.6, near: true, seed: 8 });
  return out;
})();

const F = {
  gum: P("#7a756d"),
  gumDk: P("#5d5952"),
  butt: P("#ece7dd"),
  filter: P("#d98a3a"),
  ash: P("#6b6660"),
  paper: P("#ebe6da"),
  paperDk: P("#c9c2b2"),
  ink: P("#55524e"),
  inkLt: P("#a39e94"),
  cone: P("#d9a35a"),
  coneDk: P("#a8742f"),
  cream: P("#f4b3c8"),
  creamLt: P("#fde3ea"),
  creamDk: P("#de8aa6"),
  silver: P("#d7dade"),
  cans: [P("#c8302c"), P("#2c8a8a"), P("#3a5fc8")],
  crisps: [P("#d83a2e"), P("#2f6fd0"), P("#3a9a46"), P("#e8b820")],
  ant: P("#2a1d14"),
  wet: P("#a29c91"),
  pud: [P("#5f9fe0"), P("#8cc4f4"), P("#d6ecff")],
  sleeve: P("#8a5a32"),
  lid: P("#3a3532"),
  coffee: P("#6b4426"),
  glove: P("#34405a"),
  gloveDk: P("#232b3d"),
  brolly: P("#2a2a3a"),
  brollyHi: P("#4a4a62"),
  handle: P("#7a4a26"),
  patch: P("#c9c4b9"),
  crack: P("#8a8378"),
  grate: P("#3b3632"),
  slot: P("#1f1c1a"),
  metal: P("#7d7a74"),
  metalDk: P("#5d5952"),
  metalHi: P("#a29e96"),
};
/** Floor things are seen at a low angle, so their depth is squashed. */
const SQ = 0.45;

function drawBit(g: Gfx, b: Bit, X: number, Y: number, m: number) {
  const sz = (n: number, min = 1) => Math.max(min, Math.round(n * m));
  const h = (k: number) => hash2(b.seed, k);
  switch (b.kind) {
    case "gum": {
      const n = 2 + (b.seed % 4);
      for (let i = 0; i < n; i++) {
        const ox = Math.round((h(i) - 0.5) * 0.4 * m);
        const oy = Math.round((h(i + 9) - 0.5) * 0.12 * m);
        const w = sz(0.025 + h(i + 20) * 0.02);
        g.fill(X + ox, Y + oy, w, Math.max(1, Math.round(w * 0.6)), h(i + 30) < 0.5 ? F.gum : F.gumDk);
      }
      break;
    }
    case "butt": {
      const len = sz(0.045, 2);
      const th = sz(0.012);
      const f = Math.max(1, Math.round(len * 0.4));
      const flip = h(1) < 0.5;
      g.fill(X, Y, len, th, F.butt);
      g.fill(flip ? X + len - f : X, Y, f, th, F.filter);
      g.px(flip ? X - 1 : X + len, Y, F.ash);
      break;
    }
    case "receipt": {
      const w = sz(0.17, 3);
      const hh = sz(0.08 * SQ, 2);
      const x = Math.round(X - w / 2);
      g.fill(x, Y + hh, w, 1, K.shadow);
      g.fill(x, Y, w, hh, F.paper);
      for (let xx = x + 1; xx < x + w - 1; xx++) if (hash2(xx, b.seed) > 0.35) g.px(xx, Y + hh - 1, F.inkLt);
      g.fill(x + w - 1, Y - 1, 1, hh, K.white);
      break;
    }
    case "crisps": {
      const w = sz(0.16, 4);
      const hh = sz(0.18 * SQ, 3);
      const x = Math.round(X - w / 2);
      const col = F.crisps[b.seed % 4];
      g.fill(x + 1, Y + hh, w - 1, 1, K.shadow);
      g.fill(x, Y, w, hh, col);
      for (let xx = x; xx < x + w; xx += 2) {
        g.px(xx, Y, F.silver);
        g.px(xx + 1, Y + hh - 1, F.silver);
      }
      g.px(x + Math.floor(w / 2), Y + Math.floor(hh / 2), F.silver);
      if (w > 5) g.px(x + Math.floor(w / 2) + 1, Y + Math.floor(hh / 2), K.yellow);
      g.px(x + 1 + Math.floor(h(2) * (w - 2)), Y + 1, K.white);
      break;
    }
    case "can": {
      const w = sz(0.12, 4);
      const hh = sz(0.065, 2);
      const x = Math.round(X - w / 2);
      const col = F.cans[b.seed % 3];
      g.fill(x, Y + hh, w, 1, K.shadow);
      g.fill(x, Y, w, hh, col);
      g.fill(x + 1, Y, w - 2, 1, tone(col, 1.35));
      g.fill(x + w - 1, Y, 1, hh, F.silver);
      g.fill(x, Y, 1, hh, F.ash);
      break;
    }
    case "paper": {
      const w = sz(0.46, 8);
      const hh = sz(0.34 * SQ, 4);
      const x = Math.round(X - w / 2);
      g.fill(x + 1, Y + hh, w, 1, K.shadow);
      g.fill(x, Y, w, hh, F.paper);
      const mid = x + Math.floor(w / 2);
      g.fill(mid, Y, 1, hh, F.paperDk);
      g.fill(x + 1, Y + 1, Math.round(w * 0.32), 1, F.ink);
      g.fill(mid + 2, Y + 1, Math.max(2, Math.round(w * 0.16)), Math.max(1, Math.floor(hh / 2)), F.inkLt);
      for (let yy = Y + 3; yy < Y + hh - 1; yy += 2) {
        for (let xx = x + 1; xx < x + w - 1; xx++) if (xx !== mid && xx !== mid + 1 && hash2(xx, yy + b.seed) > 0.3) g.px(xx, yy, F.inkLt);
      }
      g.px(x + w - 1, Y, K.white);
      g.px(x + w - 2, Y, K.white);
      break;
    }
    case "icecream": {
      const rw = sz(0.14, 3);
      const rh = sz(0.14 * SQ, 2);
      for (let dy = -rh - 1; dy <= rh + 1; dy++) {
        for (let dx = -rw - 2; dx <= rw + 2; dx++) {
          const e = (dx / rw) ** 2 + (dy / rh) ** 2;
          if (e < 1 + (hash2(dx + b.seed, dy) - 0.5) * 0.7) g.px(X + dx, Y + dy, e < 0.3 && dx < 0 && dy <= 0 ? F.creamLt : e > 0.75 ? F.creamDk : F.cream);
        }
      }
      // A melted run toward the front.
      g.fill(X - Math.round(rw * 0.3), Y + rh, Math.max(1, Math.round(rw * 0.5)), 1, F.creamDk);
      // The cone, lying on its side and pointing away.
      const cl = sz(0.13, 4);
      const base = sz(0.06, 2);
      const cx = X + Math.round(rw * 0.4);
      for (let i = 0; i < cl; i++) {
        const t = Math.max(1, Math.round(base * (1 - i / cl)));
        for (let j = 0; j < t; j++) g.px(cx + i, Y - Math.floor(t / 2) + j, i === 0 ? F.creamDk : (i + j) % 3 === 0 ? F.coneDk : F.cone);
      }
      g.fill(cx + 1, Y + Math.ceil(base / 2), cl - 1, 1, K.shadow);
      break;
    }
    case "cup": {
      const w = sz(0.15, 4);
      const hh = sz(0.08, 3);
      const x = Math.round(X - w / 2);
      const lidRight = h(1) < 0.5;
      // Spilt coffee out of the lid end.
      const sx = lidRight ? x + w : x - sz(0.12, 2);
      g.fill(sx, Y + hh - Math.max(1, Math.round(hh / 3)), sz(0.12, 2), Math.max(1, Math.round(hh / 3)), F.coffee);
      g.fill(x, Y + hh, w, 1, K.shadow);
      g.fill(x, Y, w, hh, F.paper);
      g.fill(x, Y, w, 1, K.white);
      g.fill(x + Math.round(w * 0.35), Y, Math.max(1, Math.round(w * 0.3)), hh, F.sleeve);
      g.fill(lidRight ? x + w - 1 : x, Y, 1, hh, F.lid);
      break;
    }
    case "glove": {
      const w = sz(0.14, 3);
      const hh = sz(0.06, 2);
      const x = Math.round(X - w / 2);
      g.fill(x, Y + hh, w, 1, K.shadow);
      g.fill(x, Y, w, hh, F.glove);
      g.fill(x, Y, Math.max(1, Math.round(w * 0.25)), hh, F.gloveDk);
      for (let k = 0; k < 4; k++) g.px(x + w + (k % 2), Y + Math.round((k * hh) / 4), F.glove);
      g.px(x + Math.round(w * 0.6), Y - 1, F.glove);
      break;
    }
    case "umbrella": {
      const len = sz(0.8, 8);
      const th = sz(0.035);
      const x = Math.round(X - len / 2);
      g.fill(x + 1, Y + th + 1, len, 1, K.shadow);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const fat = t > 0.15 && t < 0.75 ? Math.max(1, Math.round(th * (1.6 - Math.abs(t - 0.45) * 2))) : th;
        g.fill(x + i, Y + th - fat + 1, 1, fat, i % Math.max(3, sz(0.12)) === 0 ? F.brollyHi : F.brolly);
      }
      g.px(x + len, Y + th, F.silver);
      const hk = sz(0.05, 2);
      g.fill(x - 1, Y, 1, th + 1, F.handle);
      g.fill(x - hk, Y - hk + 1, hk, 1, F.handle);
      g.fill(x - hk, Y - hk + 1, 1, hk, F.handle);
      break;
    }
    case "sheet": {
      const w = sz(0.34, 6);
      const hh = sz(0.38 * SQ, 3);
      const x = Math.round(X - w / 2);
      for (let j = 0; j < hh; j++) {
        const sk = Math.round((j - hh / 2) * 0.8);
        g.fill(x + sk, Y + j, w, 1, j === 0 ? K.white : F.paper);
        g.px(x + sk + w, Y + j, K.shadow);
        if (j > 0 && j % 2 === 0) for (let i = 1; i < w - 1; i++) if (hash2(i + b.seed, j) > 0.35) g.px(x + sk + i, Y + j, F.inkLt);
      }
      g.fill(x + Math.round((hh / 2) * 0.8), Y + hh, w, 1, K.shadow);
      break;
    }
    case "patch": {
      const w = sz(1.1 + h(1) * 0.6, 6);
      const hh = sz((0.6 + h(2) * 0.3) * 0.5, 3);
      const x = Math.round(X - w / 2);
      for (let j = 0; j < hh; j++) {
        for (let i = 0; i < w; i++) {
          const edge = i === 0 || j === 0 || i === w - 1 || j === hh - 1;
          const n = hash2(i + b.seed, j);
          if (edge) {
            if (n < 0.7) g.px(x + i, Y + j, K.joint);
          } else g.px(x + i, Y + j, n < 0.12 ? F.crack : F.patch);
        }
      }
      break;
    }
    case "crack": {
      const len = sz(0.7, 6);
      let y = Y;
      let branch = -1;
      for (let i = 0; i < len; i++) {
        const n = hash2(i, b.seed);
        if (n < 0.3) y--;
        else if (n > 0.7) y++;
        g.px(X + i, y, F.crack);
        if (branch < 0 && i > len * 0.4 && n > 0.85) branch = i;
      }
      if (branch > 0) for (let k = 1; k < Math.max(2, Math.round(len * 0.25)); k++) g.px(X + branch + k, Y + 1 + Math.round(k * 0.6), F.crack);
      break;
    }
    case "drain": {
      const w = sz(0.55, 5);
      const hh = sz(0.24 * 0.5, 3);
      const x = Math.round(X - w / 2);
      g.fill(x - 1, Y - 1, w + 2, hh + 2, F.metalDk);
      g.fill(x, Y, w, hh, F.grate);
      for (let i = 1; i < w - 1; i += 2) g.fill(x + i, Y + 1, 1, Math.max(1, hh - 2), F.slot);
      g.fill(x - 1, Y - 1, w + 2, 1, F.metalHi);
      break;
    }
    case "cover": {
      const w = sz(0.7, 6);
      const hh = sz(0.7 * 0.5, 4);
      const x = Math.round(X - w / 2);
      g.fill(x - 1, Y - 1, w + 2, hh + 2, F.metalDk);
      g.fill(x, Y, w, hh, F.metal);
      for (let j = 1; j < hh - 1; j++) for (let i = 1; i < w - 1; i++) if ((i + j * 2) % 4 === 0 || (i - j * 2 + 400) % 4 === 0) g.px(x + i, Y + j, F.metalDk);
      g.fill(x, Y, w, 1, F.metalHi);
      g.fill(x, Y, 1, hh, F.metalHi);
      g.px(x + 2, Y + Math.floor(hh / 2), F.slot);
      g.px(x + w - 3, Y + Math.floor(hh / 2), F.slot);
      break;
    }
    case "puddle": {
      const rw = sz(0.45 + h(1) * 0.35, 5);
      const rh = Math.max(2, Math.round(rw * 0.2));
      const seg = Math.max(2, Math.round(rw / 4));
      for (let dy = -rh; dy <= rh; dy++) {
        for (let dx = -rw; dx <= rw; dx++) {
          const e = (dx / rw) ** 2 + (dy / rh) ** 2;
          const lim = 1 - 0.3 * hash2(Math.floor((dx + rw) / seg), b.seed);
          if (e >= lim) continue;
          const x = X + dx;
          const y = Y + dy;
          if (e > lim * 0.7) {
            if (bayer(x, y) < 0.6) g.px(x, y, F.wet);
            continue;
          }
          // Sky reflected upside down: the near edge shows the deeper blue overhead.
          const t = (dy + rh) / (2 * rh);
          let c = bayer(x, y) < 0.25 + t * 0.6 ? F.pud[0] : F.pud[1];
          if (dy === -Math.round(rh * 0.4) && Math.abs(dx + rw * 0.2) < rw * 0.3) c = F.pud[2];
          g.px(x, y, c);
        }
      }
      break;
    }
  }
}

/** Ants trooping between the back of the platform and the dropped ice cream, there and back. */
function drawAnts(g: Gfx, m: number, pt: (x: number, d: number) => [number, number], clock: number) {
  const path = [pt(ICE.x - 1.7, 0.02), pt(ICE.x - 1.1, 0.3), pt(ICE.x - 0.5, 0.55), pt(ICE.x - 0.15, ICE.d)];
  const segs: number[] = [];
  let len = 0;
  for (let i = 1; i < path.length; i++) {
    const s = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    segs.push(s);
    len += s;
  }
  if (len < 4) return;
  const at = (p: number): [number, number] => {
    for (let i = 0; i < segs.length; i++) {
      if (p <= segs[i] || i === segs.length - 1) {
        const t = Math.min(1, p / segs[i]);
        return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t];
      }
      p -= segs[i];
    }
    return path[0];
  };
  const speed = 0.03 * m;
  const big = m >= 70;
  for (let i = 0; i < 14; i++) {
    const back = i % 2 === 1;
    const p0 = i * 0.08 * m + hash2(i, 77) * 0.05 * m + clock * speed;
    const p = ((back ? -p0 : p0) % len + len) % len;
    const [x, y] = at(p);
    const wob = hash2(i, Math.floor(clock * 3)) < 0.3 ? 1 : 0;
    const ax = Math.round(x) + (back ? 1 : 0);
    const ay = Math.round(y) + wob;
    g.px(ax, ay, F.ant);
    if (big) g.px(ax + 1, ay, F.ant);
  }
}

// ---------------------------------------------------------------- near platform

/** Ground fixtures and litter on the near platform, in metres along it and metres back from the tactile strip. */
const NEAR: Bit[] = (() => {
  const fixed: [BitKind, number, number][] = [
    ["patch", 0.4, 0.85],
    ["patch", 6.6, 0.4],
    ["patch", -5.8, 1.2],
    ["crack", -4.4, 0.5],
    ["crack", 5.3, 1.1],
    ["crack", -0.7, 0.2],
    ["drain", 2.9, 0.12],
    ["drain", -7.1, 0.12],
    ["cover", -1.6, 1.25],
    ["paper", -3.3, 0.55],
    ["sheet", -2.5, 1.05],
    ["cup", 1.7, 0.45],
    ["glove", 4.6, 1.25],
    ["umbrella", -6.1, 0.85],
    ["gum", 0.9, 1.4],
    ["gum", -0.3, 0.6],
  ];
  return fixed.map(([kind, x, d], i) => ({ kind, x, d, near: true, seed: 101 + i * 37 }));
})();

/** One to three near puddles every visit, at least one in front of the machine so phones see it. */
const NEAR_PUDDLES: Bit[] = (() => {
  const r = rng(Math.floor(Math.random() * 1e9));
  const n = 1 + Math.floor(r() * 3);
  return Array.from({ length: n }, (_, i) => ({ kind: "puddle" as const, x: i === 0 ? (r() - 0.5) * 2.4 : (r() - 0.5) * 10, d: 0.45 + r() * 1, near: true, seed: Math.floor(r() * 9999) }));
})();

/** Pigeons on the near platform: [x, d, seed]. */
const PIGEONS: [number, number, number][] = [
  [0.9, 0.8, 1],
  [1.35, 1.05, 2],
  [-2.1, 1.5, 3],
];

/** Pigeon frames facing right, 11 x 7: head up, and pecking. */
const PIGEON_UP = ["........HH.", ".......HHEB", ".......NN..", "..WWWWWNN..", "TWWwwWWDD..", ".TDDDDDDD..", "....F..F..."];
const PIGEON_PECK = ["...........", "...........", "..WWWWWWN..", "TWWwwWWDNN.", ".TDDDDDDDNH", ".........HE", "....F..F.HB"];
const PIGEON_PAL: Record<string, number> = {
  H: P("#7b808a"),
  E: P("#e07a2a"),
  B: P("#3a3a3a"),
  N: P("#4f8a76"),
  W: P("#a3a9b3"),
  w: P("#4a4e56"),
  D: P("#858a94"),
  T: P("#4a4e56"),
  F: P("#c9707a"),
};

/** A pigeon pecking about, with a little hop every few seconds; it wanders a few hops each way. */
function drawPigeon(g: Gfx, X: number, Y: number, m: number, clock: number, seed: number) {
  const p = Math.max(1, Math.round(m * 0.028));
  const T = 3.2;
  const t = clock + seed * 1.7;
  const n = Math.floor(t / T);
  const ph = t - n * T;
  // Hop count along a back-and-forth walk of four hops.
  const tri = (k: number) => {
    const q = ((k % 8) + 8) % 8;
    return q < 4 ? q : 8 - q;
  };
  const dir = seed % 2 ? 1 : -1;
  const hopping = ph > 2.7;
  const f = hopping ? (ph - 2.7) / 0.5 : 0;
  const pos = tri(n) + (tri(n + 1) - tri(n)) * f;
  const facing = (tri(n + 1) - tri(n)) * dir >= 0;
  const x = Math.round(X + pos * dir * 0.12 * m);
  const lift = hopping ? Math.round(Math.sin(f * Math.PI) * Math.max(1, 0.05 * m)) : 0;
  const peck = !hopping && ph < 2.4 && Math.floor(ph * 2.5) % 2 === 0;
  const rows = peck ? PIGEON_PECK : PIGEON_UP;
  const ox = x - Math.round(5.5 * p);
  const oy = Y - 7 * p - lift;
  if (!lift) g.fill(ox + 2 * p, Y, 6 * p, Math.max(1, Math.round(p / 2)), K.shadow);
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < 11; i++) {
      const c = PIGEON_PAL[rows[j][facing ? i : 10 - i]];
      if (c !== undefined && !(lift && rows[j][facing ? i : 10 - i] === "F")) g.fill(ox + i * p, oy + j * p, p, p, c);
    }
  }
}

/** Tactile strip, MIND THE GAP, worn concrete, drains, litter, puddles and pigeons on the near platform below `ny`. */
function dressNearPlatform(v: View, a: Anchor, ny: number) {
  const { g, W, H, clock } = v;
  const m = (a.mh / 3) * 1.15;
  // Buff tactile paving with blisters.
  const tH = Math.max(2, Math.round(0.4 * m * 0.5));
  g.fill(0, ny, W, tH, K.tactile);
  const dp = Math.max(2, Math.round(0.07 * m));
  for (let y = ny + 1, r = 0; y < ny + tH; y += dp, r++) {
    for (let x = (r % 2) * Math.floor(dp / 2); x < W; x += dp) g.px(x, y, K.tactileDk);
  }
  g.fill(0, ny + tH, W, 1, K.joint);
  // MIND THE GAP painted every 6 m, a bit worn.
  const ts = Math.max(1, Math.round(m / 45));
  const textY = ny + tH + Math.max(2, Math.round(0.1 * m * 0.5));
  const tw = textWidth("MIND THE GAP") * ts;
  const k0 = Math.floor((-a.cx / m - 6) / 6);
  for (let k = k0; k * 6 * m + a.cx < W + 6 * m; k++) {
    const x0 = Math.round(a.cx + k * 6 * m - tw / 2);
    if (x0 > W || x0 + tw < 0) continue;
    forEachTextPixel("MIND THE GAP", (px, py) => {
      if (hash2(px + k * 97, py) > 0.025) g.fill(x0 + px * ts, textY + py * ts, ts, ts, K.paint);
    });
  }
  const top = textY + 5 * ts + 2;
  if (top >= H) return;
  const pt = (x: number, d: number): [number, number] => [Math.round(a.cx + x * m), Math.round(top + d * m * 0.5)];
  const draw = (b: Bit) => {
    const [x, y] = pt(b.x, b.d);
    if (x > -m && x < W + m && y < H + 4) drawBit(g, b, x, y, m);
  };
  // Ground first, then water, then litter, then the birds.
  for (const b of NEAR) if (GROUND.has(b.kind)) draw(b);
  for (const b of NEAR_PUDDLES) draw(b);
  for (const b of NEAR) if (!GROUND.has(b.kind)) draw(b);
  for (const b of BITS) if (b.near) draw(b);
  for (const [x, d, s] of PIGEONS) {
    const [px, py] = pt(x, d);
    if (px > -m && px < W + m && py < H + 8) drawPigeon(g, px, py, m, clock, s);
  }
}

// ---------------------------------------------------------------- platform

/** A noise tile for concrete and gravel, sampled by screen position. */
const TILE = 64;
const NOISE = (() => {
  const t = new Float32Array(TILE * TILE);
  for (let i = 0; i < t.length; i++) t[i] = hash2(i % TILE, Math.floor(i / TILE) + 999);
  return t;
})();
const noiseAt = (x: number, y: number) => NOISE[(y & (TILE - 1)) * TILE + (x & (TILE - 1))];

/** Draws one skyline layer, damped for parallax: the city zooms and drifts less than the platform, the far layer least. */
function drawSkyline(v: View, a: Anchor, layer: Layer) {
  const backY = levels(a).backY;
  const rest = v.H * 0.62;
  const us = 1 + (a.u - 1) * layer.damp;
  drawLayer(v, layer, Math.round(us * layer.depth * 100) / 100, a.cx, Math.round(rest + (backY - rest) * layer.damp), backY);
}

/** The far, hazy skyline layer and the haze under it. */
export function drawSkylineFar(v: View, a: Anchor) {
  drawSkyline(v, a, LAYERS[0]);
}

/** The near, detailed skyline layer with its trees and haze. */
export function drawSkylineNear(v: View, a: Anchor) {
  drawSkyline(v, a, LAYERS[1]);
}

/** Hoardings, railing, platform surface and litter, sign, lamp, bench and the machine's shadow: everything behind the machine but the skyline. */
export function drawStationBack(v: View, a: Anchor) {
  const { g, buf, W, H } = v;
  const { cx, gy, u, mx, mw } = a;
  const L = levels(a);
  const m = a.mh / 3;
  const q = (n: number) => Math.max(1, Math.round(n * m));

  drawHoardings(v, a, m, L.backY);

  // Railing along the back: posts with caps, top and mid rails, kick rail.
  const railTop = Math.round(L.backY - SIZE.rail * m);
  const rh = q(0.05);
  g.fill(0, L.backY - q(0.1), W, q(0.1), K.fence);
  g.fill(0, L.backY - q(0.1), W, 1, K.fenceHi);
  g.fill(0, Math.round(railTop + SIZE.rail * 0.5 * m), W, Math.max(1, Math.round(rh * 0.7)), K.fence);
  const postStep = Math.max(6, Math.round(2 * m));
  const pw = q(0.06);
  for (let x = ((Math.round(cx) % postStep) + postStep) % postStep; x < W; x += postStep) {
    g.fill(x, railTop, pw, L.backY - railTop, K.fence);
    if (pw > 1) g.fill(x, railTop, 1, L.backY - railTop, K.fenceHi);
    g.fill(x - 1, railTop - 1, pw + 2, 1, K.fenceDk);
  }
  g.fill(0, railTop, W, rh, K.fence);
  g.fill(0, railTop, W, 1, K.fenceHi);
  g.fill(0, railTop + rh, W, 1, K.fenceDk);

  // Platform: concrete with paving joints, darker toward the back.
  const y0 = Math.max(0, L.backY);
  const y1 = Math.min(H, L.frontY);
  const slab = Math.max(6, Math.round(16 * u));
  for (let y = y0; y < y1; y++) {
    const depth = (y - L.backY) / Math.max(1, L.frontY - L.backY);
    const base = mix(K.concreteDk, K.concrete, Math.min(1, depth * 1.6));
    const cBase = pack(base);
    const cDk = pack(mix(base, K.concreteDk, 0.6));
    const cLt = pack(mix(base, K.concreteLt, 0.7));
    const row = y * W;
    const jointRow = Math.round((y - L.backY) / Math.max(4, 7 * u * (0.6 + depth))) !== Math.round((y + 1 - L.backY) / Math.max(4, 7 * u * (0.6 + depth)));
    for (let x = 0; x < W; x++) {
      const n = noiseAt(x, y);
      let c = n < 0.12 ? cDk : n > 0.9 ? cLt : cBase;
      if (jointRow && n < 0.8) c = K.joint;
      else if ((x - Math.round(cx) + 100000 * slab) % slab === 0 && n < 0.85) c = K.joint;
      buf[row + x] = c;
    }
  }
  // Shade along the foot of the railing.
  for (let x = 0; x < W; x++) if ((x + L.backY) % 2 === 0) g.px(x, L.backY, K.shadow);

  // Litter, gum, the odd puddle and the ice cream with its ants, kept off the yellow line.
  if (L.backY < H) {
    const floorTop = L.backY + 1;
    const floorBot = Math.round(L.frontY - 9 * u);
    const pt = (x: number, d: number): [number, number] => [Math.round(cx + x * m), Math.round(floorTop + d * (floorBot - floorTop))];
    for (const b of BITS) {
      if (b.near) continue;
      const [x, y] = pt(b.x, b.d);
      if (x > -0.6 * m && x < W + 0.6 * m) drawBit(g, b, x, y, m);
    }
    drawAnts(g, m, pt, v.clock);
  }

  // Machine shadow cast back and to the right.
  for (let y = gy - Math.round(3 * u); y < gy + Math.round(3 * u); y++) {
    for (let x = mx + Math.round(2 * u); x < mx + mw + Math.round(9 * u); x++) if ((x + y) % 2 === 0) g.px(x, y, K.shadow);
  }

  // Station name board on two posts, left of the machine, low like a real platform running-in board.
  const sw = Math.round(SIZE.signW * m);
  const sh = Math.max(9, Math.round(SIZE.signH * m));
  const sx = Math.round(mx - 0.35 * m - sw);
  const sy = Math.round(gy - (SIZE.signBottom * m) - sh);
  const spw = q(0.07);
  const feet = Math.round(gy - 4 * u);
  for (const px of [sx + Math.round(sw * 0.12), sx + sw - Math.round(sw * 0.12) - spw]) {
    g.fill(px, sy - q(0.08), spw, feet - sy + q(0.08), K.post);
    if (spw > 1) g.fill(px, sy, 1, feet - sy, K.postHi);
    g.fill(px - 1, sy - q(0.08) - 1, spw + 2, 1, K.postDk);
    g.fill(px - 1, feet - q(0.04), spw + 2, q(0.04), K.postDk);
  }
  g.fill(sx - 1, sy - 1, sw + 2, sh + 2, K.white);
  g.fill(sx, sy, sw, sh, K.signBlue);
  g.fill(sx, sy + sh - 1, sw, 1, K.signBlueDk);
  g.fill(sx - 1, sy + sh + 1, sw + 2, 1, K.postDk);
  const two = sh >= 18;
  if (two) {
    let ts = Math.max(1, Math.min(Math.floor((sh - 9) / 5), Math.floor((sw - 6) / textWidth("YKAPF"))));
    while (ts > 1 && 5 * ts + 2 + 5 * Math.max(1, Math.floor(ts / 2)) > sh - 2) ts--;
    const ss = Math.max(1, Math.floor(ts / 2));
    const hh = 5 * ts + 2 + 5 * ss;
    const ty = Math.round(sy + (sh - hh) / 2);
    text(g, "YKAPF", Math.round(sx + (sw - textWidth("YKAPF") * ts) / 2), ty, K.white, ts);
    text(g, "CENTRAL", Math.round(sx + (sw - textWidth("CENTRAL") * ss) / 2), ty + 5 * ts + 2, K.white, ss);
  } else {
    const ts = Math.max(1, Math.floor((sh - 4) / 5));
    const label = textWidth("YKAPF CENTRAL") * ts <= sw - 4 ? "YKAPF CENTRAL" : "YKAPF";
    text(g, label, Math.round(sx + (sw - textWidth(label) * ts) / 2), Math.round(sy + (sh - 5 * ts) / 2), K.white, ts);
  }

  // Lamp post further left, 4 m tall, with a lantern on a short arm.
  const lx = Math.round(sx - 0.45 * m);
  const ltop = Math.round(gy - SIZE.lamp * m);
  const lpw = q(0.08);
  const lfoot = Math.round(gy - 4 * u);
  g.fill(lx, ltop, lpw, lfoot - ltop, K.post);
  g.fill(lx, ltop, 1, lfoot - ltop, K.postHi);
  g.fill(lx - q(0.06), lfoot - q(0.35), lpw + 2 * q(0.06), q(0.35), K.post);
  g.fill(lx - q(0.06), lfoot - q(0.35), 1, q(0.35), K.postHi);
  g.fill(lx - q(0.08), lfoot - q(0.05), lpw + 2 * q(0.08), q(0.05), K.postDk);
  const arm = q(0.45);
  g.fill(lx + lpw, ltop, arm, q(0.05), K.post);
  line(g, lx + lpw, ltop + q(0.3), lx + lpw + Math.round(arm * 0.7), ltop + 1, K.post);
  const hx = lx + lpw + arm - q(0.12);
  const hw = q(0.26);
  const capH = q(0.07);
  g.fill(hx - 1, ltop, hw + 2, capH, K.postDk);
  g.fill(hx, ltop + capH, hw, q(0.18), K.lamp);
  g.fill(hx, ltop + capH, 1, q(0.18), K.lampGlow);
  g.fill(hx + 1, ltop + capH + q(0.18), Math.max(1, hw - 2), 1, K.postDk);

  // Bench to the right: three slats of seat and back on two iron frames, with armrests.
  const bx = Math.round(mx + mw + 0.3 * m);
  const bw = Math.round(SIZE.benchLen * m);
  const seatY = Math.round(gy - SIZE.seat * m);
  const backTop = Math.round(gy - SIZE.benchBack * m);
  const slat = q(0.045);
  const fw = q(0.05);
  for (let x = bx + q(0.1); x < bx + bw - q(0.1); x++) if ((x + seatY) % 2 === 0) g.px(x, gy - q(0.02), K.shadow);
  for (const fx of [bx + q(0.15), bx + bw - q(0.15) - fw]) {
    g.fill(fx, backTop, fw, gy - backTop, K.post);
    g.fill(fx - q(0.08), seatY + slat * 2, fw + q(0.16), 1, K.post);
    g.fill(fx - q(0.08), seatY + slat * 2, 1, gy - seatY - slat * 2, K.post);
    g.fill(fx + fw + q(0.08) - 1, seatY + slat * 2, 1, gy - seatY - slat * 2, K.post);
    g.fill(fx - q(0.06), seatY - q(0.22), q(0.22), Math.max(1, Math.round(slat * 0.8)), K.postDk);
  }
  for (let k = 0; k < 3; k++) {
    const yy = backTop + k * (slat + Math.max(1, q(0.06)));
    g.fill(bx, yy, bw, slat, K.wood);
    g.fill(bx, yy, bw, 1, K.woodHi);
  }
  for (let k = 0; k < 2; k++) {
    const yy = seatY - slat + k * slat;
    g.fill(bx - k, yy, bw + 2 * k, slat, k ? K.woodDk : K.wood);
  }
  g.fill(bx, seatY - slat, bw, 1, K.woodHi);
  g.fill(bx, seatY + slat, bw, 1, K.woodDk);
}

/** Platform edge, tracks and the near platform: everything in front of the machine. */
export function drawStationFront(v: View, a: Anchor) {
  const { g, buf, W, H } = v;
  const { u } = a;
  const L = levels(a);
  if (L.frontY - 7 * u >= H) return;

  // Yellow safety line with tactile dots, then the white coping.
  const yl = Math.round(L.frontY - 7 * u);
  const ylh = Math.max(2, Math.round(3 * u));
  g.fill(0, yl, W, ylh, K.yellow);
  const dot = Math.max(2, Math.round(3 * u));
  for (let x = 0; x < W; x += dot) for (let y = yl; y < yl + ylh; y += 2) if ((x / dot + (y - yl) / 2) % 2 === 0) g.px(x, y, K.yellowDk);
  g.fill(0, Math.round(L.frontY - 3 * u), W, Math.round(3 * u), K.coping);
  g.fill(0, Math.round(L.frontY - 3 * u), W, 1, K.white);
  g.fill(0, L.frontY - 1, W, 1, K.joint);

  // Platform face with drips and a shadow under the coping.
  g.fill(0, L.frontY, W, L.faceBot - L.frontY, K.face);
  for (let x = 0; x < W; x++) {
    const n = noiseAt(x, 7);
    if (n < 0.18) g.fill(x, L.frontY, 1, Math.round((L.faceBot - L.frontY) * (0.3 + n * 3)), K.faceDk);
  }
  g.fill(0, L.frontY, W, Math.max(1, Math.round(u)), K.faceDk);

  // Ballast, sleepers and rails.
  const y0 = Math.max(0, L.faceBot);
  const y1 = Math.min(H, L.trackBot);
  for (let y = y0; y < y1; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) buf[row + x] = K.ballast[Math.floor(noiseAt(x * 3, y * 5) * 4)];
  }
  const sl = Math.max(3, Math.round(9 * u));
  const sw = Math.max(2, Math.round(4 * u));
  for (let x = ((Math.round(a.cx) % sl) + sl) % sl; x < W; x += sl) {
    g.fill(x, L.farRail - Math.round(u), sw, L.nearRail - L.farRail + Math.round(3 * u), K.sleeper);
    g.fill(x, L.farRail - Math.round(u), 1, L.nearRail - L.farRail + Math.round(3 * u), K.sleeperHi);
    for (const ry of [L.farRail, L.nearRail]) g.fill(x - (sw > 2 ? 1 : 0), ry, sw + (sw > 2 ? 2 : 0), Math.max(1, Math.round(u)), K.plate);
  }
  for (const ry of [L.farRail, L.nearRail]) {
    g.fill(0, ry - Math.max(1, Math.round(u)), W, Math.max(1, Math.round(u)), K.rail);
    g.fill(0, ry, W, Math.max(1, Math.round(u)), K.railDk);
  }

  // The near platform we're standing on.
  if (L.trackBot < H) {
    g.fill(0, L.trackBot, W, Math.round(2 * u), K.coping);
    const ny = Math.round(L.trackBot + 3 * u);
    g.fill(0, ny, W, ylh, K.yellow);
    for (let y = ny + ylh; y < H; y++) {
      const row = y * W;
      const cBase = pack(K.concrete);
      const cDk = pack(K.concreteDk);
      for (let x = 0; x < W; x++) buf[row + x] = noiseAt(x + 31, y) < 0.14 ? cDk : cBase;
    }
    dressNearPlatform(v, a, ny + ylh);
  }
}
