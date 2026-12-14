import { mix, pack, type RGB, rng } from "../retro-racer/pixels";
import { Gfx } from "../pixel-desktop/gfx";
import { textWidth } from "../retro-racer/font";
import { type Anchor, behind, type Sprite, type View, blitScaled, blitSprite, clamp01, hex, noise1, P, text } from "./world";

/** The sky: banded gradient and sun, drifting clouds, and planes, birds and the odd balloon. */
// ---------------------------------------------------------------- sky

/** Deep blue overhead down to pale haze, in a few flat bands like the racer's sunset. */
const SKY_STOPS: [number, RGB][] = [
  [0, hex("#1438a8")],
  [0.22, hex("#1c52cf")],
  [0.44, hex("#2a74e8")],
  [0.64, hex("#4596f4")],
  [0.82, hex("#72baf9")],
  [1, hex("#a9dcff")],
];
const SKY_BANDS = 6;
const SUN_GLOW = hex("#fff6cf");

function lerpStops(t: number): RGB {
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const [a, ca] = SKY_STOPS[i];
    const [b, cb] = SKY_STOPS[i + 1];
    if (t <= b) return mix(ca, cb, (t - a) / (b - a));
  }
  return SKY_STOPS[SKY_STOPS.length - 1][1];
}

/** Where the sun sits and how big it is, shared by the painted sky and its pulsing glow. */
export const sunSpec = (W: number, H: number) => ({
  x: Math.round(W * 0.8),
  y: Math.round(H * 0.13),
  r: Math.max(4, Math.round(Math.max(W, H) * 0.02)),
});

export function paintSky(W: number, H: number): Uint32Array {
  const out = new Uint32Array(W * H);
  const horizon = H * 0.95;
  const sunX = Math.round(W * 0.8);
  const sunY = Math.round(H * 0.13);
  const sunR = Math.max(4, Math.round(Math.max(W, H) * 0.02));
  // Two crisp halo steps tinting whichever band they sit on.
  const halos = [
    { r: sunR + Math.max(2, Math.round(sunR * 0.4)), a: 0.32 },
    { r: sunR * 2 + 2, a: 0.13 },
  ];
  const edges = Array.from({ length: SKY_BANDS - 1 }, (_, i) => ({ y: horizon * ((i + 1) / SKY_BANDS) ** 1.15, seed: 41 + i * 13 }));
  const edgeY = (e: (typeof edges)[number], x: number) =>
    e.y + Math.round((noise1(x / 14, e.seed) - 0.5) * 4 + (noise1(x / 47, e.seed + 5) - 0.5) * 4);
  const dist2 = (x: number, y: number) => (x + 0.5 - sunX) ** 2 + (y + 0.5 - sunY) ** 2;

  const colourAt = (band: number, x: number, y: number): RGB => {
    const c = lerpStops((band + 0.5) / SKY_BANDS);
    const d2 = dist2(x, y);
    for (const h of halos) if (d2 <= h.r * h.r) return mix(c, SUN_GLOW, h.a);
    return c;
  };

  for (let x = 0; x < W; x++) {
    const ys = edges.map((e) => edgeY(e, x));
    for (let y = 0; y < H; y++) {
      let band = 0;
      for (const ey of ys) if (y >= ey) band++;
      out[y * W + x] = pack(colourAt(band, x, y));
    }
  }
  // Wisps of each band's colour trailing into the next.
  const r = rng(77);
  edges.forEach((e, i) => {
    for (let n = 0; n < Math.round(W / 40); n++) {
      const x0 = Math.floor(r() * W);
      const len = 6 + Math.floor(r() * 24);
      const up = r() < 0.5;
      const dy = (up ? -1 : 1) * (2 + Math.floor(r() * 2));
      const band = up ? i + 1 : i;
      for (let x = x0; x < Math.min(W, x0 + len); x++) {
        const y = Math.round(e.y) + dy;
        if (y >= 0 && y < H) out[y * W + x] = pack(colourAt(band, x, y));
      }
    }
  });
  // The sun: a pale disc with a one pixel warm rim.
  const core = P("#fffbea");
  const rim = P("#ffe38a");
  for (let y = sunY - sunR - 1; y <= sunY + sunR; y++) {
    for (let x = sunX - sunR - 1; x <= sunX + sunR; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const d2 = dist2(x, y);
      if (d2 <= (sunR - 1) ** 2) out[y * W + x] = core;
      else if (d2 <= sunR * sunR) out[y * W + x] = rim;
    }
  }
  return out;
}

// ---------------------------------------------------------------- clouds

const CLOUD = P("#ffffff");
const CLOUD_SH = P("#d5e4f6");
const CLOUD_SH2 = P("#b6cdea");

/**
 * A cumulus: round puffs on a flat base, lit from the upper left. Each puff
 * gets a clean shadow crescent on its lower right, painted back to front so
 * the puffs in front read against the ones behind, and the base sits in a
 * flat shadow band. No dither, three tones.
 */
function cumulus(seed: number, w: number): Sprite {
  const r = rng(seed * 7919 + 13);
  const n = w < 40 ? 3 : w < 100 ? 4 + Math.floor(r() * 2) : 5 + Math.floor(r() * 2);
  const ch = Math.ceil(w * 0.6) + 2;
  const base = ch - 1;
  const endR = w * 0.12;
  const puffs = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const centre = 1 - Math.abs(t - 0.5) * 2;
    const rad = w * (0.12 + 0.16 * centre) * (0.85 + r() * 0.3);
    const cx = Math.round(w / 2 + (t - 0.5) * (w - endR * 2) + (r() - 0.5) * w * 0.04);
    const cy = Math.round(base - rad * (0.2 + r() * 0.35) - centre * w * 0.04);
    return { cx, cy, rad, s: Math.max(1, Math.round(rad * 0.4)) };
  });
  const inside = (x: number, y: number, cx: number, cy: number, rad: number) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rad * rad;

  // A low body joins the puffs so the base never breaks up.
  const bx0 = puffs[0].cx;
  const bx1 = puffs[n - 1].cx;
  const bh = Math.max(1, Math.round(w * 0.08));
  const inMask = (x: number, y: number) =>
    y <= base && ((y >= base - bh && x >= bx0 && x <= bx1) || puffs.some((p) => inside(x, y, p.cx, p.cy, p.rad)));
  // Lit on each puff's upper cap, nudged up and left; everything below the caps is the shadow side, so the underside scallops.
  const lit = (x: number, y: number) =>
    puffs.some((p) => y <= p.cy + p.rad * 0.2 && inside(x + Math.round(p.s * 0.7), y + p.s, p.cx, p.cy, p.rad));

  const grid = new Uint32Array(w * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < w; x++) if (inMask(x, y)) grid[y * w + x] = lit(x, y) ? CLOUD : CLOUD_SH;
  // Drop one pixel slivers so every shade sits in a clean band.
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < ch - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const c = grid[i];
        if (!c) continue;
        const o = c === CLOUD ? CLOUD_SH : CLOUD;
        if ((grid[i - 1] === o && grid[i + 1] === o) || (grid[i - w] === o && grid[i + w] === o)) grid[i] = o;
      }
    }
  }

  let top = ch;
  let x0 = w;
  let x1 = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < w; x++) {
      if (!grid[y * w + x]) continue;
      top = Math.min(top, y);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
    }
  }
  // Flat shadow along the base, a deeper step under the shaded pockets of big clouds.
  const tall = base - top + 1;
  const sb = Math.max(1, Math.round(tall * 0.16));
  const sb2 = w >= 80 ? Math.max(1, Math.round(sb * 0.45)) : 0;
  for (let y = base - sb + 1; y <= base; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (!grid[i]) continue;
      grid[i] = y > base - sb2 && grid[i] === CLOUD_SH ? CLOUD_SH2 : CLOUD_SH;
    }
  }

  const sw = x1 - x0 + 1;
  const px = new Uint32Array(sw * tall);
  for (let y = 0; y < tall; y++) px.set(grid.subarray((top + y) * w + x0, (top + y) * w + x1 + 1), y * sw);
  return { w: sw, h: tall, px };
}

/** A long flat streak like the racer's: stacked rows, each a little offset, white over a shaded underside. */
function streak(seed: number, w: number): Sprite {
  const r = rng(seed * 104729 + 7);
  const th = Math.max(2, Math.min(5, Math.round(w / 18)));
  const pad = Math.ceil(w * 0.12);
  const sw = w + pad * 2;
  const px = new Uint32Array(sw * th);
  for (let j = 0; j < th; j++) {
    const v = (j + 0.5 - th / 2) / (th / 2);
    const half = (w / 2) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - v * v)));
    const shift = (r() - 0.5) * w * 0.2;
    const a = Math.max(0, Math.round(sw / 2 + shift - half));
    const b = Math.min(sw - 1, Math.round(sw / 2 + shift + half));
    const c = j === th - 1 ? CLOUD_SH : CLOUD;
    for (let x = a; x <= b; x++) px[j * sw + x] = c;
  }
  return { w: sw, h: th, px };
}

export interface Drift {
  seed: number;
  /** Base line of the cluster as a fraction of the height. */
  y: number;
  /** Typical width of one cloud in the cluster as a fraction of the longer screen edge. */
  size: number;
  /** Seconds for the cluster to cross the screen. */
  dur: number;
  start: number;
  /** How far the cluster fades into the sky behind it, 0 to 1. */
  haze?: number;
}

/** Far clusters: small, slow, a little hazy. */
export const FAR_CLOUDS: Drift[] = [
  { seed: 1, y: 0.12, size: 0.035, dur: 230, start: 0.1, haze: 0.28 },
  { seed: 2, y: 0.3, size: 0.03, dur: 250, start: 0.45, haze: 0.28 },
  { seed: 3, y: 0.42, size: 0.04, dur: 220, start: 0.75, haze: 0.28 },
  { seed: 4, y: 0.55, size: 0.03, dur: 260, start: 0.3, haze: 0.28 },
  { seed: 5, y: 0.22, size: 0.025, dur: 240, start: 0.92, haze: 0.28 },
  { seed: 9, y: 0.06, size: 0.03, dur: 270, start: 0.6, haze: 0.28 },
  { seed: 10, y: 0.16, size: 0.035, dur: 235, start: 0.32, haze: 0.28 },
  { seed: 11, y: 0.09, size: 0.028, dur: 255, start: 0.82, haze: 0.28 },
  { seed: 12, y: 0.26, size: 0.032, dur: 245, start: 0.05, haze: 0.28 },
];
/** Nearer clusters: bigger and quicker, full white. */
export const MID_CLOUDS: Drift[] = [
  { seed: 6, y: 0.2, size: 0.07, dur: 110, start: 0.2 },
  { seed: 7, y: 0.46, size: 0.06, dur: 125, start: 0.62 },
  { seed: 8, y: 0.62, size: 0.08, dur: 100, start: 0.93 },
  { seed: 13, y: 0.1, size: 0.065, dur: 118, start: 0.45 },
  { seed: 14, y: 0.3, size: 0.06, dur: 105, start: 0.78 },
  { seed: 15, y: 0.08, size: 0.055, dur: 130, start: 0.02 },
];

/** One cloud in a cluster: offset from the cluster's anchor, its width and drift speed relative to the cluster. */
interface Member {
  dx: number;
  dy: number;
  w: number;
  flat: boolean;
  speed: number;
  seed: number;
}

/** Lays out a cluster: a few small clouds side by side, the middle ones a bit bigger and higher. */
function cluster(d: Drift, big: number): Member[] {
  const r = rng(d.seed * 9301 + 49);
  const n = 3 + Math.floor(r() * 4);
  const unit = d.size * big;
  const out: Member[] = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    const centre = 1 - Math.abs((i + 0.5) / n - 0.5) * 2;
    const flat = r() < 0.22;
    const w = Math.round(Math.min(big * (flat ? 0.12 : 0.15), Math.max(10, unit * (0.6 + 0.6 * centre + r() * 0.4) * (flat ? 1.6 : 1))));
    out.push({
      dx: x,
      dy: Math.round((r() - 0.5) * unit * 0.6 - centre * unit * 0.3),
      w,
      flat,
      speed: 0.8 + r() * 0.4,
      seed: d.seed * 31 + i,
    });
    x += Math.round(w * (0.55 + r() * 0.5));
  }
  return out;
}

/** Fades a sprite toward the sky behind it. */
function hazed(s: Sprite, a: number): Sprite {
  if (a <= 0) return s;
  const sky = lerpStops(0.55);
  const px = s.px.map((c) => (c ? pack(mix(unpack(c), sky, a)) : 0));
  return { w: s.w, h: s.h, px };
}

const unpack = (c: number): RGB => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];

export class Clouds {
  private cache = new Map<string, Sprite>();

  private clusters = new Map<string, Member[]>();

  private get(seed: number, w: number, flat = false, haze = 0): Sprite {
    const key = `${seed}:${w}:${flat ? 1 : 0}:${haze}`;
    let s = this.cache.get(key);
    if (!s) {
      s = hazed(flat ? streak(seed, w) : cumulus(seed, w), haze);
      this.cache.set(key, s);
    }
    return s;
  }

  clear() {
    this.cache.clear();
    this.clusters.clear();
  }

  /**
   * Where every drifting cloud is right now, with fractional positions, so the
   * background canvas can glide them smoothly at screen resolution.
   */
  placed(W: number, H: number, clock: number, list: Drift[]): { s: Sprite; x: number; y: number }[] {
    const big = Math.max(W, H);
    const out: { s: Sprite; x: number; y: number }[] = [];
    for (const d of list) {
      const key = `${d.seed}:${big}`;
      let members = this.clusters.get(key);
      if (!members) {
        members = cluster(d, big);
        this.clusters.set(key, members);
      }
      const span = W + big * 0.3;
      for (const m of members) {
        const s = this.get(m.seed, m.w, m.flat, d.haze ?? 0);
        const pos = (((d.start * span + (clock * m.speed * span) / d.dur - m.dx) % span) + span) % span;
        out.push({ s, x: pos - big * 0.15, y: d.y * H + m.dy - s.h });
      }
    }
    return out;
  }

  /** Each cluster drifts as a group; its clouds keep nearly the same pace so it loosens only slowly. */
  drift(v: View, list: Drift[]) {
    const big = Math.max(v.W, v.H);
    for (const d of list) {
      const key = `${d.seed}:${big}`;
      let members = this.clusters.get(key);
      if (!members) {
        members = cluster(d, big);
        this.clusters.set(key, members);
      }
      // Every cloud is narrower than 0.15 of the long edge, so it wraps unseen past either side.
      const span = v.W + big * 0.3;
      for (const m of members) {
        const s = this.get(m.seed, m.w, m.flat, d.haze ?? 0);
        const pos = (((d.start * span + (v.clock * m.speed * span) / d.dur - m.dx) % span) + span) % span;
        blitSprite(v.g, s, pos - big * 0.15, d.y * v.H + m.dy - s.h);
      }
    }
  }

  /**
   * The opening shot: big puffy clouds at different sizes and depths with blue sky
   * between them and an open patch in the middle for the title, like a cartoon
   * opening. They drift apart sideways (`since` = seconds since they came into view)
   * and, as p rises, the camera flies forward and they swell out past the edges.
   */
  curtain(v: View, p: number, since = 0) {
    const q = clamp01(p);
    if (q >= 1) return;
    const { W, H } = v;
    const span = Math.max(W, H * 0.9);
    const cx = W / 2;
    const cy = H * 0.45;
    const zoom = 1 + 5 * q * q;
    for (const [fx, fy, fw, seed] of OPENING) {
      const s = this.get(seed, Math.max(16, Math.round(fw * span)));
      // Nearer (wider) clouds rush past faster.
      const z = 1 + (zoom - 1) * (0.7 + fw);
      // They drift apart sideways from the moment they appear, through the hold and the fly-in.
      const drift = (fx < 0.5 ? -1 : 1) * since * W * 0.014 * (0.5 + fw);
      const x = cx + (fx * W + drift - cx) * z - (s.w * z) / 2;
      // Sinking a little as they pass, so the low ones clear the bottom of the frame.
      const y = cy + (fy * H - cy) * z - s.h * z + q * H * 0.1;
      blitScaled(v, s, x, y, z);
    }
  }
}

/**
 * The opening clouds, back to front: [centre x, base y as fractions of the screen,
 * width as a fraction of the longer edge, shape seed]. Sky shows between them and
 * the middle stays clear for the title.
 */
const OPENING: [number, number, number, number][] = [
  [0.52, 0.07, 0.56, 51],
  [0.2, 0.17, 0.72, 41],
  [0.86, 0.15, 0.7, 42],
  [0.38, 0.31, 0.42, 43],
  [0.02, 0.42, 0.5, 52],
  [0.82, 0.41, 0.52, 44],
  [1.04, 0.6, 0.5, 45],
  [0.14, 0.65, 0.72, 46],
  [0.88, 0.69, 0.72, 47],
  [0.5, 0.83, 0.44, 48],
  [0.16, 1.02, 0.72, 49],
  [0.84, 1.04, 0.76, 50],
  [0.5, 1.06, 0.6, 53],
];

// ---------------------------------------------------------------- planes, birds, balloon

/** Builds a sprite from rows of characters; `.` is clear. */
function pixelMap(rows: string[], pal: Record<string, number>): Sprite {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const px = new Uint32Array(w * h);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) px[y * w + x] = pal[row[x]] ?? 0;
  });
  return { w, h, px };
}

/** An airliner side on, nose to the right: red fin, navy cheatline, windows, swept wing and an engine. */
const PLANE = pixelMap(
  [
    "RR",
    ".RR",
    ".RRR",
    "..RRWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW",
    "..RWWWKWKWKWKWKWKWKWKWKWKWKWKWWKKWW",
    "ssWWWBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBWW",
    ".sWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW",
    "...GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
    "............sssssssssssss",
    "...............DDDE...DDDE",
  ],
  {
    W: P("#f4f6f9"),
    G: P("#b9c3d1"),
    R: P("#d62a2a"),
    B: P("#1b3f9e"),
    K: P("#2e3b55"),
    s: P("#8e9bb0"),
    D: P("#59657a"),
    E: P("#c8d0dc"),
  },
);
/** Where the contrail leaves the plane, in sprite pixels. */
const TRAIL_X = 15;
const TRAIL_Y = 9;
const TRAIL: RGB = [255, 255, 255];

const BIRD = P("#1d2740");
const BIRD_FRAMES = [
  ["x.....x", ".x...x.", "..xxx.."],
  [".......", "xxx.xxx", "...x..."],
  ["..xxx..", ".x...x.", "x.....x"],
  [".......", "xxx.xxx", "...x..."],
].map((f) => pixelMap(f, { x: BIRD }));

/** Blends white over whatever is already in the frame. */
function haze(v: View, x: number, y: number, a: number) {
  if (x < 0 || y < 0 || x >= v.W || y >= v.H) return;
  const i = y * v.W + x;
  v.buf[i] = pack(mix(unpack(behind(v, i)), TRAIL, a));
}

const PANELS = [P("#e63946"), P("#ffd23d"), P("#ff8a1f"), P("#fff1d0")];
const PANELS_SH = [P("#a8222e"), P("#d9a21c"), P("#c95f0e"), P("#e0c99a")];
const SEAM = P("#7c1d24");
const MOUTH = P("#3a2418");
const ROPE = P("#5a4632");
const WICKER = P("#a8733a");
const WICKER_DK = P("#6e4520");

/** A hot-air balloon of crown radius R: striped gores with seams, shaded on the right, mouth, ropes and a wicker basket. Its anchor is the crown's centre. */
function balloonSprite(R: number): Sprite {
  const neck = Math.round(R * 1.35);
  const mouth = Math.max(1, Math.round(R * 0.28));
  const rope = Math.max(2, Math.round(R * 0.45));
  const bh = Math.max(3, Math.round(R * 0.4));
  // A touch wider than tall in the dome, so it reads full and round.
  const RW = Math.round(R * 1.12);
  const w = RW * 2 + 1;
  const h = R + neck + 2 + rope + bh;
  const px = new Uint32Array(w * h);
  const set = (x: number, y: number, c: number) => {
    if (x >= -RW && x <= RW && y >= -R && y < h - R) px[(y + R) * w + x + RW] = c;
  };
  for (let j = -R; j <= neck; j++) {
    // Near-circular dome that holds its width well below the middle, then a quick taper to the mouth.
    const half =
      j <= 0
        ? Math.round(RW * Math.sqrt(1 - (j / R) ** 2) + 0.3)
        : Math.max(mouth, Math.round(mouth + (RW - mouth) * Math.cos(((j / neck) * Math.PI) / 2) ** 0.75));
    let prev = -1;
    for (let i = -half; i <= half; i++) {
      const u = i / (half + 0.5);
      const gore = Math.min(5, Math.floor((Math.asin(u) / Math.PI + 0.5) * 6));
      const k = gore % PANELS.length;
      let c = u > 0.45 ? PANELS_SH[k] : PANELS[k];
      if (prev >= 0 && gore !== prev && j > -R + 1) c = SEAM;
      if (j > -R * 0.75 && j < -R * 0.25 && i === -Math.round(half * 0.6)) c = PANELS[3];
      prev = gore;
      set(i, j, c);
    }
  }
  // Mouth, ropes and basket.
  for (let i = -mouth; i <= mouth; i++) set(i, neck + 1, MOUTH);
  for (let k = 1; k <= rope; k++) {
    set(-mouth, neck + 1 + k, ROPE);
    set(mouth, neck + 1 + k, ROPE);
  }
  const by = neck + 2 + rope;
  for (let y = 0; y < bh; y++) {
    for (let i = -mouth - 1; i <= mouth + 1; i++) {
      const edge = y === 0 || i === -mouth - 1 || i === mouth + 1;
      set(i, by + y, edge || (i + y) % 2 === 0 ? WICKER_DK : WICKER);
    }
  }
  return { w, h, px };
}

const BLIMP_HI = P("#f3f6fa");
const BLIMP = P("#d0d8e2");
const BLIMP_SH = P("#a3afbf");
const BLIMP_DK = P("#7d899b");
const FIN = P("#d62a2a");
const FIN_DK = P("#7c120c");
const GONDOLA = P("#3b4557");
const GLASS = P("#9fd3ff");

/** A blimp side on, nose to the right unless `left`: banded silver envelope, red fins and gondola, BAD DAY painted down its side in red. */
function blimpSprite(left: boolean): Sprite {
  const L = 84;
  const b = 12;
  const w = L + 2;
  const h = b * 2 + 9;
  const px = new Uint32Array(w * h);
  const g = new Gfx();
  g.attach(px, w, h);
  const cy = b + 1;
  // Envelope: blunt nose, tapered tail.
  const halves: number[] = [];
  for (let x = 0; x < L; x++) {
    const t = (x + 0.5) / L;
    const half = t < 0.6 ? b * Math.sqrt(1 - ((0.6 - t) / 0.6) ** 2) ** 0.7 : b * Math.sqrt(1 - ((t - 0.6) / 0.4) ** 2);
    const hh = Math.round(half);
    halves.push(hh);
    for (let y = -hh; y <= hh; y++) {
      const v = y / (hh + 0.5);
      g.px(x + 1, cy + y, v < -0.55 ? BLIMP_HI : v < 0.3 ? BLIMP : v < 0.75 ? BLIMP_SH : BLIMP_DK);
    }
  }
  // Tail fins above and below, and the gondola.
  const finL = 17;
  for (let x = 1; x < finL; x++) {
    const fh = Math.round(8 * (1 - x / finL)) + (x < 3 ? 0 : 1);
    const hh = halves[x];
    g.fill(x + 1, cy - hh - fh, 1, fh, FIN);
    g.fill(x + 1, cy + hh + 1, 1, fh, FIN);
  }
  g.fill(1, cy, 14, 1, FIN);
  g.fill(40, cy + b, 18, 4, GONDOLA);
  for (let i = 0; i < 6; i++) g.px(42 + i * 3, cy + b + 1, GLASS);
  if (left) {
    for (let y = 0; y < h; y++) px.subarray(y * w, y * w + w).reverse();
  }
  // Big red lettering along the side, painted after any flip so it always reads.
  const label = "BAD DAY";
  const sc = 2;
  const tw = textWidth(label) * sc;
  const mid = left ? w - 1 - Math.round(L * 0.57) : Math.round(L * 0.57);
  const tx = mid - Math.round(tw / 2);
  const ty = cy - Math.round((5 * sc) / 2);
  text(g, label, tx + 1, ty + 1, FIN_DK, sc);
  text(g, label, tx, ty, FIN, sc);
  return { w, h, px };
}

const flyerCache = new Map<string, Sprite>();
function cached(key: string, make: () => Sprite): Sprite {
  let s = flyerCache.get(key);
  if (!s) {
    s = make();
    flyerCache.set(key, s);
  }
  return s;
}

/** An airliner every 45 s or so. */
const PLANE_CYCLE = 45;

/** The airliner and its contrail, on a fixed cycle of the clock so it needs no state. */
export function drawPlanes(v: View) {
  const { g, W, H, clock } = v;
  const big = Math.max(W, H);
  const n = Math.floor(clock / PLANE_CYCLE);
  const r = rng(n * 31 + 7);
  const t = clock - n * PLANE_CYCLE - r() * 8;
  if (t < 0) return;
  const speed = big / 16;
  const dir = r() < 0.5 ? 1 : -1;
  const y = Math.round(H * (0.05 + r() * 0.16));
  const pw = PLANE.w;
  const flight = (W + pw * 2) / speed;
  // The whole trail fades away once the plane has gone.
  const after = clamp01(1 - (t - flight) / 8);
  if (after <= 0) return;
  const x = Math.round(dir > 0 ? -pw + t * speed : W - t * speed);
  const tx = dir > 0 ? x + TRAIL_X : x + pw - 1 - TRAIL_X;
  const ty = y + TRAIL_Y;
  // Contrail: stays where it was laid. Each column is as old as the time since the plane passed it,
  // so the line lengthens across the sky, bright and tight by the plane, wider and fainter behind.
  for (let px = 0; px < W; px++) {
    const dist = dir * (tx - px);
    if (dist < 3) continue;
    const age = dist / speed;
    const a = (1 - age / 26) * after;
    const level = a > 0.7 ? 0.85 : a > 0.45 ? 0.6 : a > 0.25 ? 0.4 : a > 0.08 ? 0.2 : 0;
    if (!level) continue;
    const spread = age < 2 ? 0 : age < 8 ? 1 : 2;
    haze(v, px, ty, level);
    haze(v, px, ty - 1, age < 2 ? level * 0.6 : level);
    for (let k = 1; k <= spread; k++) {
      haze(v, px, ty - 1 - k, level * 0.45);
      haze(v, px, ty + k, level * 0.45);
    }
  }
  if (t * speed < W + pw * 2) blitSprite(g, PLANE, x, y, dir < 0);
}

/** A little red prop plane, nose to the right; the propeller is drawn separately so it can spin. */
const TOW = pixelMap(
  [
    ".RR...........",
    ".RRR.....KK...",
    "RRRRRRRRRRRRRR",
    ".RRWWWWWWWWRRRS",
    "..rrrrrrrrrrrr",
    ".....dddddd...",
    ".......k...k..",
  ],
  {
    R: P("#d62a2a"),
    r: P("#9e1b1b"),
    W: P("#fff1d0"),
    K: P("#2e3b55"),
    S: P("#ffd23d"),
    d: P("#7a1414"),
    k: P("#222831"),
  },
);
const PROP = P("#59657a");
const TOW_ROPE = P("#3d3a36");
const ROPE_LEN = 10;
const BANNER_TEXT = "YKAPF.COM";

/** The towed banner: cream cloth with red hems and lettering, a pole on the leading edge. */
function bannerSprite(): Sprite {
  const tw = textWidth(BANNER_TEXT);
  const w = tw + 7;
  const h = 9;
  const px = new Uint32Array(w * h);
  const g = new Gfx();
  g.attach(px, w, h);
  g.fill(0, 0, w, h, P("#fff6dc"));
  g.fill(0, 0, w, 1, P("#d62a2a"));
  g.fill(0, h - 1, w, 1, P("#d62a2a"));
  text(g, BANNER_TEXT, 4, 2, P("#c41e2a"));
  return { w, h, px };
}

/**
 * The slow drifters, the hot-air balloon and the blimp, with fractional positions so the
 * background canvas can glide them smoothly in front of the city instead of hopping a
 * whole big pixel at a time.
 */
export function slowFlyers(W: number, H: number, clock: number): { s: Sprite; x: number; y: number }[] {
  const big = Math.max(W, H);
  const out: { s: Sprite; x: number; y: number }[] = [];

  // Now and then a hot-air balloon drifts across.
  {
    const cycle = 150;
    const n = Math.floor(clock / cycle);
    const r = rng(n * 53 + 11);
    const t = clock - n * cycle;
    if (r() < 0.8) {
      const p = t / 120;
      if (p < 1) {
        const R = Math.max(7, Math.round(big * 0.025));
        const s = cached(`balloon:${R}`, () => balloonSprite(R));
        const x = -s.w + p * (W + s.w * 2);
        const y = H * (0.26 + r() * 0.12) + Math.sin(clock * 0.5) * 2;
        out.push({ s, x: x - (s.w >> 1), y: y - R });
      }
    }
  }

  // The blimp is nearly always up there, crawling across, about four minutes a crossing.
  {
    const cycle = 260;
    const n = Math.floor(clock / cycle);
    const r = rng(n * 37 + 19);
    const p = (clock - n * cycle + 30) / 240;
    const left = n % 2 === 1;
    if (p < 1) {
      const s = cached(`blimp:${left ? 1 : 0}`, () => blimpSprite(left));
      const x = left ? W - p * (W + s.w) : -s.w + p * (W + s.w);
      const y = H * (0.12 + r() * 0.08) + Math.sin(clock * 0.4) * 1.5;
      out.push({ s, x, y });
    }
  }
  return out;
}

/** Sky traffic in front of the city: birds on cycles of the clock, and the banner plane looping over the machine. */
export function drawFlyers(v: View, a?: Anchor) {
  const { g, W, H, clock } = v;
  const big = Math.max(W, H);

  // A small flock every 20 s or so, flapping across mid-sky.
  {
    const cycle = 19;
    const n = Math.floor(clock / cycle);
    const r = rng(n * 17 + 3);
    const t = clock - n * cycle - r() * 5;
    const speed = big / 9;
    const dir = r() < 0.5 ? 1 : -1;
    const y0 = H * (0.2 + r() * 0.3);
    const count = 3 + Math.floor(r() * 4);
    if (t >= 0 && t * speed < W + big * 0.3) {
      for (let i = 0; i < count; i++) {
        const lag = Math.ceil(i / 2) * 9;
        const side = i % 2 ? -1 : 1;
        const x = (dir > 0 ? -big * 0.1 + t * speed : W + big * 0.1 - t * speed) - dir * lag;
        const y = y0 + Math.ceil(i / 2) * side * 5 + Math.sin(clock * 2 + i) * 1.5;
        const frame = BIRD_FRAMES[Math.floor(clock * 8 + i * 1.7) % BIRD_FRAMES.length];
        blitSprite(g, frame, x - 3, y - 1);
      }
    }
  }

  // The banner plane works the station all day: just above the machine, back and forth,
  // turning round each time it's out of sight.
  if (a) {
    const banner = cached("banner", bannerSprite);
    const total = TOW.w + 1 + ROPE_LEN + banner.w;
    const speed = 26 * a.u;
    const left = -total - 8;
    const right = W + total + 8;
    const leg = right - left;
    const phase = (clock * speed) % (leg * 2);
    const dir = phase < leg ? 1 : -1;
    const head = Math.round(dir > 0 ? left + phase : right - (phase - leg));
    const y = Math.round(a.my - 14 * a.u - 10 + Math.sin(clock * 1.3));
    const planeX = dir > 0 ? head - TOW.w - 1 : head + 1;
    blitSprite(g, TOW, planeX, y, dir < 0);
    // Propeller: a tall blade and a short one in turn.
    const propX = dir > 0 ? planeX + TOW.w : planeX - 1;
    const tall = Math.floor(clock * 24) % 2 === 0;
    g.fill(propX, y + (tall ? 0 : 2), 1, tall ? 6 : 2, PROP);
    // Rope from the tail, sagging a pixel, then the banner flapping more toward its free end.
    const tailX = dir > 0 ? planeX : planeX + TOW.w - 1;
    const ry = y + 3;
    for (let k = 1; k <= ROPE_LEN; k++) g.px(tailX - dir * k, ry + Math.round(Math.sin((k / ROPE_LEN) * Math.PI)), TOW_ROPE);
    const lead = tailX - dir * (ROPE_LEN + 1);
    const by = ry - 4;
    for (let i = 0; i < banner.w; i++) {
      const col = dir > 0 ? banner.w - 1 - i : i;
      const bx = lead - dir * i;
      // Ripples move a letter-width block at a time so the lettering stays readable.
      const glyph = Math.floor(Math.max(0, col - 4) / 4);
      const seg = dir < 0 ? glyph : Math.floor((banner.w - 4) / 4) - glyph;
      const dy = seg < 2 ? 0 : Math.round(Math.sin(clock * 7 - seg * 1.1) * 0.8);
      for (let j = 0; j < banner.h; j++) g.px(bx, by + dy + j, i === 0 ? TOW_ROPE : banner.px[j * banner.w + col]);
    }
  }
}
