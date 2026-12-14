import { forEachTextPixel, textWidth } from "../retro-racer/font";
import { bayer, hash2, mix, pack, type RGB, rng } from "../retro-racer/pixels";
import { type Anchor, behind, clamp01, hex, levels, P, type View } from "./world";

/** Trains on the near track: an express flashing straight through, or a stopper that pulls in, waits and pulls out. */
// ---------------------------------------------------------------- train

const T = {
  white: P("#eef1f4"),
  whiteHi: P("#ffffff"),
  whiteDk: P("#c4cad2"),
  red: P("#d62a2a"),
  redHi: P("#f0503f"),
  redDk: P("#a3170f"),
  redDkr: P("#7c120c"),
  low: P("#3b4049"),
  lowHi: P("#59606b"),
  lowDk: P("#2a2e35"),
  roof: P("#a3a9b1"),
  roofHi: P("#c9cdd3"),
  roofDk: P("#7a8089"),
  gutter: P("#4a4f57"),
  sole: P("#1e2126"),
  soleHi: P("#454b54"),
  outline: P("#121417"),
  rubber: P("#15181c"),
  alu: P("#8d949d"),
  aluHi: P("#c3c8ce"),
  ceil: P("#d8d2b4"),
  seat: P("#34466a"),
  sil: P("#0a0d12"),
  yellow: P("#f4c430"),
  yellowHi: P("#ffe27a"),
  yellowDk: P("#c9971a"),
  housing: P("#22252a"),
  head: P("#fffbe6"),
  tail: P("#ff3b2f"),
  lampOff: P("#6f747b"),
  tailOff: P("#5a1a16"),
  ledBg: P("#0d0906"),
  amber: P("#ffb030"),
  box: P("#30343b"),
  boxHi: P("#4a5059"),
  boxDk: P("#22252a"),
  wheel: P("#1b1d21"),
  rim: P("#2a2d32"),
  web: P("#34383e"),
  tread: P("#8a9099"),
  hub: P("#555b64"),
  frame: P("#2e3238"),
  frameHi: P("#4f555e"),
  frameDk: P("#1d2024"),
  spring: P("#868c95"),
  brake: P("#6b4630"),
  bag: P("#17191c"),
  gang: P("#26292e"),
  gangHi: P("#363a41"),
  coupler: P("#3a3e45"),
  insul: P("#d9cfb8"),
  insulDk: P("#8a7f6a"),
  panto: P("#2b2f35"),
  pantoHi: P("#6b717a"),
  interior: P("#0e1116"),
  floor: P("#4a4f58"),
  pole: P("#e8c547"),
  doorLamp: P("#ff9a1a"),
};

const GLASS_TOP = hex("#3a4b5f");
const GLASS_BOT = hex("#10161e");
const GLASS = Array.from({ length: 6 }, (_, i) => pack(mix(GLASS_TOP, GLASS_BOT, i / 5)));
const GRIME = hex("#4a3f33");
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];
const HEAD_GLOW: RGB = [255, 247, 214];
const TAIL_GLOW: RGB = [255, 70, 50];

export type TrainKind = "pass" | "stop";

const CARS = 4;
/** Seconds the express is on screen, nose in to tail out. */
const PASS = 1;
/** Seconds the dust and litter it kicks up take to settle after the tail has gone. */
const SETTLE = 0.6;
/** Seconds the stopper takes to brake from the right edge to its stand. */
const ARRIVE = 6;
/** Seconds stood at the platform. */
const DWELL = 3;
/** Seconds from starting to move until the tail clears the left edge. */
const LEAVE = 1.9;
const DESTINATION = "YKAPF CENTRAL";
const ROUTE = "1Y42";
const CAR_NO = ["71041", "72041", "73041", "74041"];

const un = (c: number): RGB => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A painted train: every car, gangway and bogie in one sprite, nose tip at x = m. */
interface Built {
  w: number;
  h: number;
  px: Uint32Array;
  m: number;
  doors: Rect[];
  lamps: [number, number][];
  head: [number, number];
  tail: [number, number];
}

const cache = new Map<string, Built>();

/** The cached sprite for this size, painted at half resolution and doubled to match the machine's chunky pixels, smeared sideways when `blur` is set. */
function trainSprite(th: number, cl: number, gap: number, blur: number, tag: number): Built {
  const key = `${th}:${cl}:${gap}:${blur}:${tag}`;
  let s = cache.get(key);
  if (!s) {
    if (cache.size > 12) cache.clear();
    s = blur > 0 ? smear(trainSprite(th, cl, gap, 0, tag), blur) : double(paintTrain(Math.round(th / 2), Math.round(cl / 2), Math.max(2, Math.round(gap / 2)), tag));
    cache.set(key, s);
  }
  return s;
}

/** Nearest-neighbour 2x of a painted train, positions included. */
function double(s: Built): Built {
  const w = s.w * 2;
  const h = s.h * 2;
  const px = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = s.px[(y >> 1) * s.w + (x >> 1)];
  const two = ([x, y]: [number, number]): [number, number] => [x * 2, y * 2];
  return {
    w,
    h,
    px,
    m: s.m * 2,
    doors: s.doors.map((d) => ({ x: d.x * 2, y: d.y * 2, w: d.w * 2, h: d.h * 2 })),
    lamps: s.lamps.map(two),
    head: two(s.head),
    tail: two(s.tail),
  };
}

/** Horizontal box blur with dithered coverage at the ends, for the express. */
function smear(s: Built, r: number): Built {
  const { w, h } = s;
  const out = new Uint32Array(w * h);
  const k = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let n = 0;
    const row = y * w;
    const add = (x: number, sign: number) => {
      if (x < 0 || x >= w) return;
      const c = s.px[row + x];
      if (!c) return;
      sr += sign * (c & 255);
      sg += sign * ((c >>> 8) & 255);
      sb += sign * ((c >>> 16) & 255);
      n += sign;
    };
    for (let x = -r; x < r; x++) add(x, 1);
    for (let x = 0; x < w; x++) {
      add(x + r, 1);
      if (n > 0 && n / k > bayer(x >> 1, y >> 1) * 0.9 + 0.05) out[row + x] = pack([Math.round(sr / n), Math.round(sg / n), Math.round(sb / n)]);
      add(x - r, -1);
    }
  }
  return { ...s, px: out };
}

const TAG_VARIANTS = 6;
const WORDS = ["YK", "KAPF", "WOW", "ZAP", "POW", "YKAPF"];
const TAGS = ["ZK7", "RX", "OMZ", "K2", "YK", "VEX", "DR8"];
/** Spray palettes: two fills, highlight, outer glow. */
const SPRAY: [number, number, number, number][] = [
  [P("#ff4fb8"), P("#9b3dff"), P("#ffd1f0"), P("#ffffff")],
  [P("#7dff3a"), P("#1fc7a8"), P("#e6ffd0"), P("#1a1033")],
  [P("#ff8a1f"), P("#ffe23a"), P("#fff6c8"), P("#2b6cff")],
  [P("#2fd6ff"), P("#2b5bff"), P("#d8f7ff"), P("#ff4fb8")],
  [P("#ffe23a"), P("#ff3b6b"), P("#fffbe0"), P("#1a1033")],
];
const SPRAY_INK = P("#1a0f24");

/** Spray paint on the car sides: 1 to 3 bubble pieces with outline, highlight and drips, plus a few scrawled tags. */
function paintGraffiti(px: Uint32Array, w: number, b: { m: number; cl: number; gap: number; top: number; mid: number; bot: number; th: number }, tag: number) {
  const h = px.length / w;
  const rnd = rng(tag * 7919 + 17);
  const body = (x: number, y: number) => x >= 0 && x < w && y >= b.top && y < b.bot && y < h && px[y * w + x] !== 0;
  const pieces = 1 + Math.floor(rnd() * 3);
  const cars = [0, 1, 2, 3].sort(() => rnd() - 0.5);
  for (let p = 0; p < pieces; p++) {
    const car = cars[p];
    const word = WORDS[Math.floor(rnd() * WORDS.length)];
    const [f1, f2, hi, glow] = SPRAY[Math.floor(rnd() * SPRAY.length)];
    const sc = Math.max(2, Math.round(b.th * (0.045 + rnd() * 0.02)));
    const skew = rnd() < 0.5 ? 0 : 0.25;
    // Letter mask: each font pixel becomes a fat blob, letters bob up and down a little.
    const mw = word.length * 4 * sc + 8;
    const mh = 5 * sc + 8 + sc;
    const mask = new Uint8Array(mw * mh);
    const bob = Array.from(word, () => Math.round((rnd() - 0.5) * sc));
    for (let i = 0; i < word.length; i++)
      forEachTextPixel(word[i], (tx, ty) => {
        const cx = 4 + i * 4 * sc + tx * sc + sc / 2 - i * Math.round(sc * 0.4);
        const cy = 4 + sc / 2 + ty * sc + sc / 2 + bob[i];
        // Rounded square, a touch bigger than the font pixel so neighbours fuse into fat strokes.
        const r = sc / 2 + 1;
        for (let y = Math.floor(cy - r); y < Math.ceil(cy + r); y++)
          for (let x = Math.floor(cx - r); x < Math.ceil(cx + r); x++) {
            const corner = (x === Math.floor(cx - r) || x === Math.ceil(cx + r) - 1) && (y === Math.floor(cy - r) || y === Math.ceil(cy + r) - 1);
            if (!corner && x >= 0 && y >= 0 && x < mw && y < mh) mask[y * mw + x] = 1;
          }
      });
    const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < mw && y < mh ? mask[y * mw + x] : 0);
    const near = (x: number, y: number, d: number) => {
      for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (Math.abs(i) + Math.abs(j) <= d && at(x + i, y + j)) return true;
      return false;
    };
    const carX = b.m + car * (b.cl + b.gap);
    const ox = carX + Math.round(b.cl * 0.1 + rnd() * Math.max(1, b.cl * 0.8 - mw));
    const oy = b.mid - Math.round(mh * (0.45 + rnd() * 0.25));
    const split = Math.round(mh * (0.45 + rnd() * 0.15));
    for (let y = 0; y < mh; y++)
      for (let x = 0; x < mw; x++) {
        const X = ox + x + Math.round((mh - y) * skew);
        const Y = oy + y;
        if (!body(X, Y)) continue;
        let c = 0;
        if (at(x, y)) {
          c = y < split || (y === split && (x & 1) === 0) ? f1 : f2;
          if (!at(x, y - 1) || !at(x - 1, y)) c = hi;
          else if (!at(x, y + 1) && (x & 1) === 0) c = f2;
        } else if (near(x, y, 1)) c = SPRAY_INK;
        else if (near(x, y, 2)) c = glow;
        if (c) px[Y * w + X] = c;
      }
    // A couple of drips off the bottom of the letters.
    for (let d = 0; d < 2 + Math.floor(rnd() * 3); d++) {
      const x = Math.floor(rnd() * mw);
      let y = mh - 1;
      while (y > 0 && !at(x, y)) y--;
      if (!at(x, y)) continue;
      const X = ox + x + Math.round((mh - y) * skew);
      const len = 2 + Math.floor(rnd() * Math.max(2, sc * 1.5));
      for (let k = 1; k <= len; k++) if (body(X, oy + y + 1 + k)) px[(oy + y + 1 + k) * w + X] = k === len ? SPRAY_INK : f2;
    }
  }
  // Scrawled tags in marker, slanting up as they go.
  const tags = 2 + Math.floor(rnd() * 3);
  for (let t = 0; t < tags; t++) {
    const word = TAGS[Math.floor(rnd() * TAGS.length)];
    const ink = [SPRAY_INK, P("#ffffff"), P("#c0c6ce"), SPRAY[Math.floor(rnd() * SPRAY.length)][0]][Math.floor(rnd() * 4)];
    const car = Math.floor(rnd() * 4);
    const ox = b.m + car * (b.cl + b.gap) + Math.round(rnd() * (b.cl - textWidth(word) - 4));
    const oy = b.top + 4 + Math.round(rnd() * (b.bot - b.top - 12));
    forEachTextPixel(word, (tx, ty) => {
      const X = ox + tx;
      const Y = oy + ty - Math.floor(tx / 4);
      if (body(X, Y)) px[Y * w + X] = ink;
    });
    // Underline swoosh.
    for (let k = 0; k < textWidth(word) + 2; k++) {
      const X = ox - 1 + k;
      const Y = oy + 6 - Math.floor(k / 4) + (k > textWidth(word) ? -1 : 0);
      if (body(X, Y)) px[Y * w + X] = ink;
    }
  }
}

/** Paints the whole train once: livery, windows, doors, cabs, roof kit, under-frame and bogies. */
function paintTrain(th: number, cl: number, gap: number, tag: number): Built {
  const pad = Math.round(th * 0.15);
  const m = Math.max(3, Math.round(th * 0.05));
  const w = m * 2 + CARS * cl + (CARS - 1) * gap;
  const h = pad + th + 1;
  const px = new Uint32Array(w * h);
  const get = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < h ? px[y * w + x] : 0);
  const set = (x: number, y: number, c: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c;
  };
  const rect = (x: number, y: number, rw: number, rh: number, c: number) => {
    for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, c);
  };
  const tint = (x: number, y: number, to: RGB, amt: number) => {
    const c = get(x, y);
    if (c) set(x, y, pack(mix(un(c), to, amt)));
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: number) => {
    const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  };
  const disc = (cx: number, cy: number, r: number, c: number) => {
    const rr = r * r + r * 0.6;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rr) set(x, y, c);
  };
  const Y = (f: number) => pad + Math.round(f * th);

  // Body levels, roof to rail: roof, gutter, cant, windows, red band, pinstripe, lower panel, sole bar.
  const yGut = Y(0.07);
  const yDoor = Y(0.2);
  const yWin0 = Y(0.25);
  const yWin1 = Y(0.5);
  const yRed0 = Y(0.55);
  const yRed1 = Y(0.63);
  const yPin = Y(0.65);
  const yLow1 = Y(0.79);
  const ySole = Y(0.82);
  const r = Math.max(3, Math.round(th * 0.07));
  const wy = pad + th - r;
  const wb = Math.round(th * 0.32);
  const N = Math.round(th * 0.28);
  const rr = Math.max(2, Math.round(th * 0.05));
  const dw = Math.max(8, 2 * Math.round(cl * 0.05));
  const mg = Math.max(2, Math.round(th * 0.035));
  const pillar = Math.max(2, Math.round(th * 0.04));
  const cabDoorW = Math.round(th * 0.12);
  const doors: Rect[] = [];
  const lamps: [number, number][] = [];
  let head: [number, number] = [0, 0];
  let tail: [number, number] = [0, 0];

  /** Window with rubber surround, interior lights, seats, the odd passenger and a sky reflection. */
  const paintWindow = (x: number, y: number, ww: number, wh: number, seed: number, people: number) => {
    if (ww < 3 || wh < 3) return;
    const gx0 = x + 1;
    const gy0 = y + 1;
    const gw = ww - 2;
    const gh = wh - 2;
    const inG = (px2: number, py2: number) => px2 >= gx0 && py2 >= gy0 && px2 < gx0 + gw && py2 < gy0 + gh;
    const setG = (px2: number, py2: number, c: number) => {
      if (inG(px2, py2)) set(px2, py2, c);
    };
    for (let j = 0; j < gh; j++) {
      const t = gh > 1 ? j / (gh - 1) : 0;
      for (let i = 0; i < gw; i++) set(gx0 + i, gy0 + j, GLASS[Math.min(5, Math.floor(t * 5 + bayer(gx0 + i, gy0 + j)))]);
    }
    const rnd = rng(seed);
    if (people >= 0) {
      for (let i = 0; i < gw; i++) set(gx0 + i, gy0, T.ceil);
      if (gh >= 8) {
        const sy = gy0 + Math.round(gh * 0.6);
        const sw = Math.max(3, Math.round(th * 0.05));
        for (let sx = gx0 + 1; sx < gx0 + gw - 1; sx += sw + 1) {
          for (let j = sy; j < gy0 + gh; j++) for (let i = 0; i < sw; i++) setG(sx + i, j, T.seat);
        }
      }
      const count = people > 0 ? people : rnd() < 0.35 ? 0 : rnd() < 0.6 ? 1 : 2;
      const hr = Math.max(1, Math.round(th * 0.028));
      for (let p = 0; p < count; p++) {
        const hx = gx0 + 1 + Math.floor(rnd() * Math.max(1, gw - 2));
        const hy = gy0 + Math.round(gh * (0.38 + rnd() * 0.12));
        for (let j = -hr; j <= hr; j++) for (let i = -hr; i <= hr; i++) if (i * i + j * j <= hr * hr + hr * 0.6) setG(hx + i, hy + j, T.sil);
        const sw2 = Math.round(hr * 1.5);
        for (let j = hy + hr; j < gy0 + gh; j++) for (let i = -sw2; i <= sw2; i++) if (j > hy + hr || Math.abs(i) < sw2) setG(hx + i, j, T.sil);
      }
    }
    // Sky reflection: a wide and a thin diagonal band.
    const off = Math.floor(rnd() * (gw + gh));
    const bw = Math.max(2, Math.round(gw * 0.18));
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const k = i + j - off;
        if (k >= 0 && k < bw) tint(gx0 + i, gy0 + j, WHITE, j < gh * 0.3 ? 0.32 : 0.2);
      }
    // Frame: deep shadow along the top and left, glass edge right, a light sill below.
    for (let i = 0; i < ww; i++) {
      set(x + i, y, GLASS[5]);
      set(x + i, y + wh - 1, GLASS[4]);
      set(x + i, y + wh, T.aluHi);
    }
    for (let j = 0; j < wh; j++) {
      set(x, y + j, GLASS[5]);
      set(x + ww - 1, y + j, GLASS[3]);
    }
  };

  /** Red plug door with two leaves, door windows, centre seal, open buttons and a step. */
  const paintDoor = (x: number, seed: number) => {
    const y0 = yDoor;
    const y1 = yLow1;
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / (y1 - y0);
      for (let i = 0; i < dw; i++) {
        const d = bayer(x + i, y);
        let c = T.red;
        if (i === 0) c = T.redHi;
        else if (i === dw - 1) c = T.redDk;
        else if (t > 0.6 && d < ((t - 0.6) / 0.4) * 0.7) c = T.redDk;
        set(x + i, y, c);
      }
    }
    for (let y = y0; y < y1; y++) set(x + dw / 2 - 1, y, T.redDkr);
    for (let i = 0; i < dw; i++) set(x + i, y0, T.redDkr);
    const lw = dw / 2 - 3;
    const dwy0 = yWin0;
    const dwh = Math.round((yWin1 - yWin0) * 0.95);
    paintWindow(x + 1, dwy0, lw, dwh, seed, -1);
    paintWindow(x + dw / 2 + 1, dwy0, lw, dwh, seed + 1, -1);
    rect(x, y1 - 1, dw, 1, T.yellow);
    lamps.push([x + dw + 1, y0 - 3]);
    rect(x + dw + 1, y0 - 3, 1, 1, T.lampOff);
    doors.push({ x, y: y0, w: dw, h: y1 - y0 });
  };

  /** Nose profile: columns cut away from the car end on row y. */
  const PROFILE: [number, number][] = [
    [0, 0.95],
    [0.05, 0.82],
    [0.12, 0.64],
    [0.44, 0.12],
    [0.54, 0.03],
    [0.62, 0],
    [0.8, 0],
    [0.82, 0.03],
  ];
  const noseIn = (y: number) => {
    const f = (y - pad) / th;
    for (let i = 1; i < PROFILE.length; i++) {
      const [f0, v0] = PROFILE[i - 1];
      const [f1, v1] = PROFILE[i];
      if (f <= f1) return Math.round(N * (v0 + (v1 - v0) * clamp01((f - f0) / (f1 - f0))));
    }
    return Math.round(N * PROFILE[PROFILE.length - 1][1]);
  };

  /** A driving cab on one end of car `ox`; dir 1 faces left (leading), -1 faces right (trailing). */
  const paintCab = (ox: number, dir: 1 | -1, lit: boolean) => {
    const X = (lx: number) => (dir === 1 ? ox + lx : ox + cl - 1 - lx);
    const R = (lx: number, y: number, rw: number, rh: number, c: number) => rect(dir === 1 ? ox + lx : ox + cl - lx - rw, y, rw, rh, c);
    // Shape the nose, with a highlight down the leading edge.
    for (let y = pad; y < ySole; y++) {
      const ins = noseIn(y);
      for (let lx = 0; lx < ins; lx++) set(X(lx), y, 0);
      tint(X(ins), y, WHITE, 0.3);
      tint(X(ins + 1), y, WHITE, 0.12);
    }
    // Yellow warning panel on the lower front, raked back towards the bottom.
    const yy0 = Y(0.44);
    for (let y = yy0; y < yLow1; y++) {
      const ins = noseIn(y);
      const end = Math.round(N * 0.45 + (y - yy0) * 0.3);
      const t = (y - yy0) / (yLow1 - yy0);
      for (let lx = ins; lx <= end; lx++) {
        const d = bayer(X(lx), y);
        let c = T.yellow;
        if (lx - ins < 2) c = T.yellowHi;
        else if (t > 0.55 && d < ((t - 0.55) / 0.45) * 0.8) c = T.yellowDk;
        set(X(lx), y, c);
      }
    }
    // Raked windscreen with its rubber, a reflection and a wiper.
    const ws0 = Y(0.13);
    const ws1 = Y(0.42);
    const wsW = Math.round(N * 0.24);
    for (let y = ws0; y <= ws1; y++) {
      const ins = noseIn(y) + 1;
      for (let i = 0; i <= wsW; i++) {
        const edge = y === ws0 || i === 0;
        const t = (y - ws0) / (ws1 - ws0);
        let c = edge ? GLASS[5] : GLASS[Math.min(5, Math.floor(t * 5 + bayer(X(ins + i), y)))];
        const k = i * 2 - (y - ws0);
        if (!edge && k >= 2 && k < 5) c = pack(mix(un(c), WHITE, 0.3));
        set(X(ins + i), y, c);
      }
    }
    const wpx = noseIn(ws1) + 1 + Math.round(wsW * 0.8);
    const wtop = Y(0.27);
    line(X(wpx), ws1 - 1, X(noseIn(wtop) + 3), wtop, T.aluHi);
    set(X(wpx), ws1 - 1, T.rubber);
    // Cab side window with the driver, then the cab door.
    const sw0 = Math.round(N * 0.8);
    const sww = N - sw0 + Math.round(th * 0.05);
    paintWindow(dir === 1 ? ox + sw0 : ox + cl - sw0 - sww, yWin0, sww, Y(0.42) - yWin0, ox + dir, lit ? 1 : 0);
    const cd = N + Math.round(th * 0.07);
    for (let y = yDoor; y < yLow1; y++) tint(X(cd), y, BLACK, 0.25);
    const dww = cabDoorW - 4;
    paintWindow(dir === 1 ? ox + cd + 2 : ox + cl - cd - 2 - dww, yWin0, dww, Math.round((yWin1 - yWin0) * 0.55), ox + 7, -1);
    R(cd + 1, ySole, cabDoorW - 2, 1, T.alu);
    // Light cluster: headlight and marker leading, red tail light trailing.
    const ly = Y(0.6);
    const lh = Math.max(3, Math.round(th * 0.06));
    const lins = noseIn(ly + 1);
    const lw = Math.max(4, Math.round(th * 0.11));
    R(lins + 1, ly, lw, lh, T.housing);
    const bulb = Math.max(2, Math.round(th * 0.035));
    R(lins + 2, ly + 1, bulb, lh - 2, lit ? T.head : T.lampOff);
    R(lins + 3 + bulb, ly + 1, Math.max(1, lw - bulb - 3), lh - 2, lit ? T.tailOff : T.tail);
    if (lit) head = [X(lins + 2), ly + Math.floor(lh / 2)];
    else tail = [X(lins + 3 + bulb), ly + Math.floor(lh / 2)];
    // Marker lamp up on the dome.
    const my = Y(0.09);
    set(X(noseIn(my) + 2), my, lit ? T.head : T.tail);
    set(X(noseIn(my) + 3), my, T.housing);
    // Coupler and obstacle deflector.
    const cy = Y(0.74);
    const ch = Math.max(2, Math.round(th * 0.03));
    for (let lx = -m + 1; lx < 2; lx++) for (let j = 0; j < ch; j++) set(X(lx), cy + j, j === 0 ? T.boxHi : T.coupler);
    R(-m + 1, cy - 1, 2, ch + 2, T.rubber);
    for (let y = ySole; y < Y(0.93); y++) {
      const t = (y - ySole) / (Y(0.93) - ySole);
      const a0 = Math.round(N * (0.05 + t * 0.2));
      for (let lx = a0; lx < Math.round(N * 0.6); lx++) set(X(lx), y, lx === a0 ? T.boxHi : y === ySole ? T.soleHi : T.lowDk);
    }
  };

  /** Under-floor equipment boxes between the bogies. */
  const paintBox = (x: number, y: number, bw: number, bh: number, style: number) => {
    for (let j = 0; j < bh; j++)
      for (let i = 0; i < bw; i++) {
        let c = T.box;
        if (j === 0 || i === 0) c = T.boxHi;
        else if (j === bh - 1 || i === bw - 1) c = T.boxDk;
        else if (style === 1 && j > bh / 2) c = T.boxDk;
        set(x + i, y + j, c);
      }
    for (let j = Math.floor(bh / 2); j < bh; j++) for (let i = 0; i < bw; i++) if (bayer(x + i, y + j) < ((j - bh / 2) / bh) * 0.8) tint(x + i, y + j, GRIME, 0.35);
  };

  /** A bogie: air bag, wheels with polished treads, brakes, side frame, springs and axleboxes. */
  const paintBogie = (bx: number) => {
    const bagW = Math.round(r * 1.4);
    rect(bx - Math.floor(bagW / 2), ySole, bagW, wy - Math.round(r * 0.6) - ySole, T.bag);
    rect(bx - Math.floor(bagW / 2) + 1, ySole + 1, bagW - 2, 1, T.lowDk);
    const half = Math.round(wb / 2);
    for (const s of [-1, 1]) {
      const wx = bx + s * half;
      disc(wx, wy, r, T.rim);
      disc(wx, wy, r - 1, T.wheel);
      for (let i = -r; i <= r; i++) {
        const dy = r - 2;
        if (i * i + dy * dy <= (r - 1) * (r - 1)) set(wx + i, wy + dy, T.tread);
      }
      disc(wx, wy, Math.max(1, Math.round(r * 0.3)), T.hub);
      rect(wx - s * (r - 1) - (s > 0 ? 1 : 0), wy - Math.round(r * 0.35), 2, Math.round(r * 0.7), T.brake);
    }
    const f0 = bx - half - Math.round(r * 0.7);
    const f1 = bx + half + Math.round(r * 0.7);
    const ft = wy - Math.round(r * 0.55);
    const fb = wy - Math.round(r * 0.1);
    const m0 = bx - half + Math.round(r * 0.8);
    const m1 = bx + half - Math.round(r * 0.8);
    for (let x = f0; x <= f1; x++) {
      const mid = x >= m0 && x <= m1;
      const top = mid ? wy - Math.round(r * 0.35) : ft;
      const bot = mid ? wy + Math.round(r * 0.35) : fb;
      for (let y = top; y <= bot; y++) {
        let c = y === top ? T.frameHi : y === bot ? T.frameDk : T.frame;
        if (y > top && bayer(x, y) < 0.25) c = pack(mix(un(c), GRIME, 0.35));
        set(x, y, c);
      }
    }
    const ab = Math.max(2, Math.round(r * 0.8));
    const sw = Math.max(2, Math.round(r * 0.6));
    for (const s of [-1, 1]) {
      const wx = bx + s * half;
      for (let y = ft - Math.round(r * 0.6); y < ft; y++) rect(wx - Math.floor(sw / 2), y, sw, 1, (y & 1) === 0 ? T.spring : T.frameDk);
      rect(wx - Math.floor(sw / 2) - 1, ft - Math.round(r * 0.6) - 1, sw + 2, 1, T.frameHi);
      rect(wx - Math.floor(ab / 2), wy - Math.floor(ab / 2), ab, ab, T.boxHi);
      rect(wx - Math.floor(ab / 2) + 1, wy - Math.floor(ab / 2) + 1, ab - 1, ab - 1, T.hub);
      set(wx, wy, T.frameDk);
    }
  };

  for (let c = 0; c < CARS; c++) {
    const ox = m + c * (cl + gap);
    const cabL = c === 0;
    const cabR = c === CARS - 1;

    // Livery bands with dithered shading top to bottom, speckle and rounded roof corners.
    for (let y = pad; y < ySole; y++) {
      for (let lx = 0; lx < cl; lx++) {
        const x = ox + lx;
        const e = Math.min(lx, cl - 1 - lx);
        const dy = y - pad;
        if (e < rr && dy < rr) {
          const ex = rr - e - 0.5;
          const ey = rr - dy - 0.5;
          if (ex * ex + ey * ey > rr * rr) continue;
        }
        const d = bayer(x, y);
        const n = hash2(x * 3 + 1, y * 7 + 5);
        let col: number;
        if (y < yGut - 1) {
          const t = (y - pad) / Math.max(1, yGut - 1 - pad);
          col = T.roof;
          if (t < 0.3 && d < 0.7) col = T.roofHi;
          else if (t > 0.55 && d < ((t - 0.55) / 0.45) * 0.9) col = T.roofDk;
          if (n < 0.01) col = T.roofDk;
        } else if (y === yGut - 1) col = T.gutter;
        else if (y === yGut) col = T.whiteHi;
        else if (y < yRed0) {
          const t = (y - yGut) / (yRed0 - yGut);
          col = T.white;
          if (t < 0.15 && d < ((0.15 - t) / 0.15) * 0.8) col = T.whiteHi;
          else if (t > 0.6 && d < ((t - 0.6) / 0.4) * 0.7) col = T.whiteDk;
          if (n < 0.006) col = T.whiteDk;
        } else if (y === yRed0) col = T.redHi;
        else if (y < yRed1) {
          const t = (y - yRed0) / (yRed1 - yRed0);
          col = T.red;
          if (t > 0.5 && d < ((t - 0.5) / 0.5) * 0.7) col = T.redDk;
          if (n < 0.008) col = T.redDk;
        } else if (y === yRed1) col = T.redDkr;
        else if (y < yPin) col = d < 0.3 ? T.whiteDk : T.white;
        else if (y === yPin) col = T.lowHi;
        else if (y < yLow1) {
          const t = (y - yPin) / (yLow1 - yPin);
          col = T.low;
          if (t > 0.4 && d < ((t - 0.4) / 0.6) * 0.85) col = T.lowDk;
          if (n < 0.008) col = T.lowHi;
        } else col = y === yLow1 ? T.soleHi : T.sole;
        set(x, y, col);
      }
    }
    // Roof conduit and walkway lines.
    for (let lx = Math.round(cl * 0.06); lx < cl - Math.round(cl * 0.06); lx++) {
      set(ox + lx, yGut - 2, T.roofDk);
    }
    // A couple of panel seams.
    for (const f of [0.15, 0.85]) {
      const sx = ox + Math.round(cl * f);
      for (let y = yGut + 1; y < yLow1; y++) {
        tint(sx, y, BLACK, 0.12);
      }
    }

    // Doors and windows between them.
    const d0 = Math.round(cl * 0.3) - dw / 2;
    const d1 = Math.round(cl * 0.7) - dw / 2;
    const end = Math.round(th * 0.06);
    const segs: [number, number][] = [
      [cabL ? N + Math.round(th * 0.07) + cabDoorW + mg : end, d0 - mg],
      [d0 + dw + mg, d1 - mg],
      [d1 + dw + mg, cabR ? cl - (N + Math.round(th * 0.07) + cabDoorW + mg) : cl - end],
    ];
    segs.forEach(([s0, s1], si) => {
      const len = s1 - s0;
      const target = Math.round(th * 0.36);
      const n = Math.max(1, Math.round((len + pillar) / (target + pillar)));
      const ww = Math.floor((len - (n - 1) * pillar) / n);
      for (let k = 0; k < n; k++) paintWindow(ox + s0 + k * (ww + pillar), yWin0, ww, yWin1 - yWin0, c * 97 + si * 13 + k * 5 + 1, 0);
    });
    paintDoor(ox + d0, c * 31 + 3);
    paintDoor(ox + d1, c * 31 + 17);

    // Destination display in the cant, centred between the doors.
    const room = yDoor - yGut - 2;
    const m0 = d0;
    const m1 = d1 + dw;
    const sc = room >= 14 && textWidth(DESTINATION) * 2 + 4 <= m1 - m0 ? 2 : 1;
    const msg = textWidth(DESTINATION) * sc + 4 <= m1 - m0 ? DESTINATION : ROUTE;
    if (room >= 7 * sc) {
      const tw = textWidth(msg) * sc;
      const pw = tw + 2 + sc * 2;
      const ph = 5 * sc + sc * 2;
      const px0 = ox + Math.round((m0 + m1 - pw) / 2);
      const py0 = yGut + 1 + Math.floor((yDoor - yGut - 1 - ph) / 2);
      rect(px0, py0, pw, ph, T.ledBg);
      forEachTextPixel(msg, (tx, ty) => rect(px0 + 1 + sc + tx * sc, py0 + sc + ty * sc, sc, sc, T.amber));
    }
    // Car number and logo on the lower panel.
    const ny = yPin + Math.floor((yLow1 - yPin - 5) / 2) + 1;
    if (yLow1 - yPin >= 7) {
      forEachTextPixel(CAR_NO[c], (tx, ty) => set(ox + d0 + dw + mg + 2 + tx, ny + ty, T.whiteDk));
      const lgx = Math.max(ox + Math.round(cl * 0.5) - 6, ox + d0 + dw + mg + 2 + textWidth(CAR_NO[c]) + 4);
      rect(lgx, ny - 1, 11, 7, T.red);
      rect(lgx, ny - 1, 11, 1, T.redHi);
      forEachTextPixel("YK", (tx, ty) => set(lgx + 2 + tx, ny + ty, T.whiteHi));
    }

    // Grime: dribbles under the windows and dirt creeping up from the bottom.
    for (let i = 0; i < 4; i++) {
      const sx = ox + Math.floor(hash2(c * 31 + i, 77) * cl);
      const len = Math.round((0.04 + hash2(c * 31 + i, 78) * 0.1) * th);
      for (let k = 0; k < len; k++) if (k % 3 !== 2) tint(sx, yWin1 + 2 + k, GRIME, 0.18);
    }
    const gy0 = Y(0.55);
    for (let y = gy0; y < ySole; y++) {
      const p = ((y - gy0) / (ySole - gy0)) * 0.15;
      for (let lx = 0; lx < cl; lx++) if (hash2((ox + lx) * 5 + 3, y * 11) < p) tint(ox + lx, y, GRIME, 0.3);
    }
    // Car ends a touch darker.
    for (let y = pad; y < ySole; y++) {
      tint(ox, y, BLACK, 0.2);
      tint(ox + cl - 1, y, BLACK, 0.2);
    }

    if (cabL) paintCab(ox, 1, true);
    if (cabR) paintCab(ox, -1, false);

    // Under-frame: brake pipe, equipment boxes, bogies.
    for (let lx = 4; lx < cl - 4; lx++) set(ox + lx, ySole + 1, T.floor);
    const bc0 = Math.round(cl * 0.17);
    const bc1 = Math.round(cl * 0.83);
    const b0 = bc0 + Math.round(wb / 2) + r + 3;
    const b1 = bc1 - Math.round(wb / 2) - r - 3;
    const rnd = rng(1000 + c * 17);
    for (let x = b0; x < b1; ) {
      const bw = Math.min(b1 - x, Math.round(th * (0.08 + rnd() * 0.16)));
      const bh = Math.round(th * (0.05 + rnd() * 0.06));
      if (bw > 3 && rnd() > 0.15) paintBox(ox + x, ySole, bw, bh, Math.floor(rnd() * 3));
      x += bw + 1 + Math.floor(rnd() * 3);
    }
    paintBogie(ox + bc0);
    paintBogie(ox + bc1);

    // Gangway bellows and coupler to the next car.
    if (c < CARS - 1) {
      const gx = ox + cl;
      for (let y = Y(0.1); y < Y(0.8); y++) rect(gx, y, gap, 1, (y & 1) === 0 ? T.gang : T.gangHi);
      rect(gx - 2, Y(0.83), gap + 4, Math.max(2, Math.round(th * 0.025)), T.coupler);
    }
  }

  // Air-con pods on the roof.
  for (let c = 0; c < CARS; c++) {
    const ox = m + c * (cl + gap);
    const a0 = ox + Math.round(cl * (c === 1 ? 0.6 : 0.38));
    const aw = Math.round(cl * 0.24);
    const ah = Math.max(3, Math.round(th * 0.05));
    for (let j = 0; j < ah + 1; j++)
      for (let i = 0; i < aw; i++) {
        if (j === 0 && (i === 0 || i === aw - 1)) continue;
        let col = j === 0 ? T.roofHi : j === ah ? T.roofDk : T.roof;
        if (j > 0 && j < ah && i > aw * 0.2 && i < aw * 0.8 && i % 3 === 0) col = T.gutter;
        if (i === 0) col = T.roofHi;
        if (i === aw - 1) col = T.roofDk;
        set(a0 + i, pad - ah + j, col);
      }
  }

  if (tag) paintGraffiti(px, w, { m, cl, gap, top: yGut + 2, mid: yRed0, bot: yLow1, th }, tag);

  // Outline round the whole silhouette.
  const src = px.slice();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!src[i]) continue;
      const open = x === 0 || x === w - 1 || y === 0 || !src[i - 1] || !src[i + 1] || !src[i - w] || (y < h - 1 && !src[i + w]);
      if (open) px[i] = T.outline;
    }

  // Pantograph on the second car: insulators, base frame, a single folding arm and the pan head.
  {
    const b = m + (cl + gap) + Math.round(cl * 0.28);
    const span = Math.round(th * 0.2);
    const hI = Math.max(2, Math.round(pad * 0.22));
    for (const ix of [b, b + span]) for (let j = 0; j < hI; j++) rect(ix, pad - 1 - j, 2, 1, j % 2 === 0 ? T.insul : T.insulDk);
    const by = pad - hI - 1;
    rect(b - 1, by, span + 4, 1, T.panto);
    const bx = b + Math.round(span * 0.85);
    const kx = b - Math.round(th * 0.03);
    const ky = Math.round(pad * 0.5);
    const hx = b + Math.round(th * 0.13);
    line(bx, by, kx, ky, T.panto);
    line(bx + 1, by, kx + 1, ky, T.pantoHi);
    line(kx, ky, hx, 2, T.panto);
    line(bx - 2, by, Math.round((bx + kx) / 2), Math.round((by + ky) / 2) + 1, T.pantoHi);
    const hw = Math.round(th * 0.07);
    rect(hx - hw, 1, hw * 2 + 1, 1, T.panto);
    rect(hx - hw + 2, 0, hw * 2 - 3, 1, T.rubber);
    set(hx - hw - 1, 2, T.panto);
    set(hx + hw + 1, 2, T.panto);
    set(hx - hw - 2, 3, T.panto);
    set(hx + hw + 2, 3, T.panto);
  }

  return { w, h, px, m, doors, lamps, head, tail };
}

/** One train event: an express passing through, or a stopper that pulls in, waits and leaves. */
export class Train {
  readonly start: number;
  /** Graffiti variant painted on this train, 0 for a clean one (about 1 in 4 are tagged). */
  private readonly tag: number;
  private hurry = -1;

  constructor(
    readonly kind: TrainKind,
    start: number,
  ) {
    this.start = start;
    const seed = Math.floor(start * 1000);
    this.tag = hash2(seed, 9) < 0.25 ? 1 + Math.floor(hash2(seed, 10) * TAG_VARIANTS) : 0;
  }

  /** Shown after the user comes back: get out of the way quickly. */
  rush(clock: number) {
    if (this.hurry < 0) this.hurry = clock;
  }

  /** Train height rail to roof (roof about level with the machine top), car length and gangway gap. */
  private dims(a: Anchor) {
    const th = Math.round(a.mh * 1.18);
    const cl = Math.round(th * 2.4);
    const gap = Math.max(3, Math.round(th * 0.04));
    return { th, cl, gap, len: CARS * cl + (CARS - 1) * gap };
  }

  /** Where the run starts and ends, plus the stopper's stand and braking time. */
  private path(a: Anchor, W: number) {
    const lu = this.dims(a).len / a.u;
    const enter = (W - a.cx) / a.u + 10;
    const exit = -(a.cx / a.u) - lu - 10;
    const stopX = -lu / 2;
    return { enter, exit, stopX, tIn: ARRIVE };
  }

  /** Nose x (world units from the machine centre) and how far the doors are open, or null once gone. */
  private at(t: number, a: Anchor, W: number): { x: number; open: number } | null {
    const { enter, exit, stopX, tIn } = this.path(a, W);
    if (this.kind === "pass") {
      const x = enter - ((enter - exit) / PASS) * t;
      return t > PASS + SETTLE ? null : { x, open: 0 };
    }
    // Brake evenly to a stand with the middle of the train at the machine.
    if (t < tIn) {
      const k = 1 - t / tIn;
      return { x: stopX + (enter - stopX) * k * k, open: 0 };
    }
    const tt = t - tIn;
    if (tt < DWELL) return { x: stopX, open: clamp01((tt - 0.35) / 0.5) * clamp01((DWELL - 0.3 - tt) / 0.45) };
    // Pull away hard enough to clear the screen in LEAVE seconds.
    const k = (tt - DWELL) / LEAVE;
    return k >= 1 ? null : { x: stopX - (stopX - exit) * k ** 1.7, open: 0 };
  }

  /** Seconds from the start until it pulls away, leaving the people who got off on the platform. */
  alightAt(a: Anchor, W: number): number {
    if (this.kind !== "stop") return Number.POSITIVE_INFINITY;
    return this.path(a, W).tIn + DWELL;
  }

  /** Door positions in world units, for where people appear. */
  doors(a: Anchor): number[] {
    const { cl, gap, len } = this.dims(a);
    const stopX = -(len / a.u) / 2;
    const out: number[] = [];
    for (let c = 0; c < CARS; c++) for (const f of [0.3, 0.7]) out.push(stopX + (c * (cl + gap) + cl * f) / a.u);
    return out;
  }

  /** Time since the start, speeding through what's left once rushed. */
  private age(clock: number) {
    if (this.hurry < 0) return clock - this.start;
    return this.hurry - this.start + (clock - this.hurry) * 3;
  }

  done(clock: number, a: Anchor, W: number) {
    return this.age(clock) > 0.5 && this.at(this.age(clock), a, W) === null;
  }

  draw(v: View, a: Anchor) {
    const { buf, W, H } = v;
    const t = this.age(v.clock);
    const st = this.at(t, a, W);
    if (!st) return;
    const { th, cl, gap } = this.dims(a);
    const pass = this.kind === "pass";
    const blur = pass ? Math.max(3, Math.round(th * 0.08)) : 0;
    const s = trainSprite(th, cl, gap, blur, this.tag);
    const railTop = levels(a).nearRail - Math.max(1, Math.round(a.u));
    const sx = Math.round(a.cx + st.x * a.u) - s.m;
    // The express judders a pixel on the rail joints.
    const frame = Math.floor(v.clock * 30);
    const sy = railTop - (s.h - 1) - (pass && hash2(frame, 5) < 0.4 ? 1 : 0);
    if (pass) {
      const { enter, exit } = this.path(a, W);
      this.speedFx(v, s, sx, sy, railTop, ((enter - exit) / PASS) * a.u, th, frame);
    }
    const x0 = Math.max(0, sx);
    const x1 = Math.min(W, sx + s.w);
    if (x1 <= x0) return;
    for (let j = 0; j < s.h; j++) {
      const y = sy + j;
      if (y < 0 || y >= H) continue;
      const srow = j * s.w - sx;
      const row = y * W;
      for (let x = x0; x < x1; x++) {
        const c = s.px[srow + x];
        if (c) buf[row + x] = c;
      }
    }

    const put = (x: number, y: number, c: number) => {
      const X = sx + x;
      const Y = sy + y;
      if (X >= 0 && Y >= 0 && X < W && Y < H) buf[Y * W + X] = c;
    };
    // Doors slide open while it stands, with the lamp above each one lit.
    if (st.open > 0) {
      for (const d of s.doors) {
        const gw = 2 * Math.round((st.open * (d.w - 4)) / 2);
        if (gw <= 0) continue;
        const gx = d.x + Math.round((d.w - gw) / 2);
        for (let y = d.y + 1; y < d.y + d.h; y++) {
          for (let i = 0; i < gw; i++) {
            let c = T.interior;
            if (y === d.y + 1) c = i % 2 === 0 ? T.ceil : T.interior;
            else if (y >= d.y + d.h - 2) c = T.floor;
            else if (gw >= 3 && i === Math.floor(gw / 2) && y > d.y + 2) c = T.pole;
            put(gx + i, y, c);
          }
        }
      }
      for (const [lx, ly] of s.lamps) {
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) put(lx + i, ly + j, T.doorLamp);
      }
    }
    // Light glow spilling off the head and tail lights.
    const glow = (lx: number, ly: number, r: number, col: RGB) => {
      const cx = sx + lx;
      const cy = sy + ly;
      for (let y = cy - r; y <= cy + r; y++) {
        if (y < 0 || y >= H) continue;
        for (let x = cx - r; x <= cx + r; x++) {
          if (x < 0 || x >= W) continue;
          const d = Math.hypot(x - cx, y - cy) / r;
          if (d >= 1 || bayer(x >> 1, y >> 1) >= (1 - d) * 0.8) continue;
          const sxp = x - sx;
          const syp = y - sy;
          if (sxp >= 0 && syp >= 0 && sxp < s.w && syp < s.h && s.px[syp * s.w + sxp] && d < 0.3) continue;
          const c = behind(v, y * W + x);
          buf[y * W + x] = pack(mix(un(c), col, 0.45));
        }
      }
    };
    glow(s.head[0], s.head[1], Math.max(3, Math.round(th * 0.07)), HEAD_GLOW);
    glow(s.tail[0], s.tail[1], Math.max(2, Math.round(th * 0.04)), TAIL_GLOW);
    if (pass) this.streaks(v, s, sx, sy, th, frame);
  }

  /** Express only: colour runs torn off the tail and speed lines raking across the train. */
  private streaks(v: View, s: Built, sx: number, sy: number, th: number, frame: number) {
    const { buf, W, H } = v;
    const tailX = sx + s.w - s.m;
    for (let j = 0; j < s.h - Math.round(th * 0.12); j++) {
      const y = sy + j;
      if (y < 0 || y >= H || hash2(j, frame) > 0.45) continue;
      // Start each run where that row of the train actually ends, so it follows the nose shape.
      let k0 = s.w - 1;
      while (k0 > s.w - s.m - Math.round(th * 0.4) && !s.px[j * s.w + k0]) k0--;
      const c = s.px[j * s.w + k0];
      if (!c) continue;
      const L = Math.round(th * (0.3 + hash2(j * 7, frame + 3) * 0.9));
      for (let k = 0; k < L; k++) {
        const x = sx + k0 + 1 + k;
        if (x < 0 || x >= W) continue;
        if (bayer(x, y) < (1 - k / L) * 0.85) buf[y * W + x] = c;
      }
    }
    // Speed lines over the body, fresh every frame.
    const top = Math.max(0, sy + Math.round(th * 0.1));
    const bot = Math.min(H, sy + s.h - Math.round(th * 0.05));
    if (bot <= top) return;
    const x0 = Math.max(0, sx);
    const x1 = Math.min(W, tailX + Math.round(th * 0.6));
    for (let i = 0; i < 14; i++) {
      const y = top + Math.floor(hash2(i, frame * 3) * (bot - top));
      const len = Math.round(th * (0.4 + hash2(i, frame * 3 + 1) * 1.6));
      const start = x0 + Math.floor(hash2(i, frame * 3 + 2) * Math.max(1, x1 - x0));
      const amt = 0.25 + hash2(i, frame) * 0.25;
      for (let x = start; x < Math.min(x1, start + len); x++) buf[y * W + x] = pack(mix(un(buf[y * W + x]), WHITE, amt));
    }
  }

  /** Express only: dust and litter sucked up off the track behind the tail, settling once it's gone. */
  private speedFx(v: View, s: Built, sx: number, sy: number, railTop: number, speed: number, th: number, frame: number) {
    const { buf, W, H } = v;
    const tailX = sx + s.w - s.m;
    const dust = hex("#b9a98a");
    // Low haze over the rails right behind the tail.
    const hw = Math.round(th * 0.9);
    const hh = Math.round(th * 0.16);
    for (let y = railTop - hh; y <= railTop + 2; y++) {
      if (y < 0 || y >= H) continue;
      for (let x = Math.max(0, tailX); x < Math.min(W, tailX + hw); x++) {
        const fx = (x - tailX) / hw;
        const fy = (railTop - y) / hh;
        const a = (1 - fx) * (1 - Math.max(0, fy)) * 0.7;
        if (bayer(x + frame, y) < a) buf[y * W + x] = pack(mix(un(buf[y * W + x]), dust, 0.45));
      }
    }
    // Particles: each lifts when the tail passes its spot, gets dragged along, then drifts down.
    for (let i = 0; i < 46; i++) {
      const px0 = hash2(i, 41) * W;
      const age = (px0 - tailX) / speed;
      const paper = i % 5 === 0;
      const life = paper ? 1.2 : 0.7;
      if (age < 0 || age > life) continue;
      const drag = th * (0.4 + hash2(i, 42) * 0.8);
      const lift = th * (0.1 + hash2(i, 43) * (paper ? 0.5 : 0.3));
      const x = Math.round(px0 - drag * (1 - Math.exp(-age * 5)) + Math.sin(age * 9 + i) * 2);
      const up = Math.sin(Math.min(1, age / life) * Math.PI);
      const y = Math.round(railTop - lift * up + age * age * th * 0.2);
      if (x < 0 || x >= W - 1 || y < 0 || y >= H - 1) continue;
      if (paper) {
        const c = (frame + i) % 4 < 2 ? T.whiteHi : T.whiteDk;
        buf[y * W + x] = c;
        if ((frame + i) % 3 !== 0) buf[y * W + x + 1] = c;
      } else if (bayer(x, y) < 1 - age / life) buf[y * W + x] = pack(mix(un(buf[y * W + x]), dust, 0.75));
    }
  }
}
