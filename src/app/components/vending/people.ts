import { bayer, mix, pack, type RGB, rng } from "../retro-racer/pixels";
import { type Anchor, blitSprite, hex, levels, type Sprite, type View } from "./world";

/** Rush hour: a train's worth of passengers pour out, mill about and walk off either side. */

// ---------------------------------------------------------------- palette

const INK: RGB = [24, 20, 30];
const dark = (c: RGB, t = 0.28) => mix(c, INK, t);
const lite = (c: RGB, t = 0.25) => mix(c, [255, 248, 232], t);
const unpack = (n: number): RGB => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255];
const H = (a: string[]) => a.map(hex);

const SKINS = H(["#f6d8c4", "#efc3a2", "#e2ad88", "#c98e64", "#a96d45", "#87542f", "#623b22", "#45291a"]);
const HAIRS = H(["#17120f", "#17120f", "#2b1c13", "#4a2e1c", "#6e4426", "#8c5a2b", "#a5532a", "#c9a25e", "#dcc28c"]);
const GREYS = H(["#8e8b87", "#b5b2ad", "#dcdad5"]);
const SUITS = H(["#1f2638", "#2b2e35", "#18191d", "#3c4048", "#2a3550", "#4a4340"]);
const SHIRTS = H(["#f1f1ec", "#dfe8f3", "#c9d8ea", "#f0e6dc", "#e8d9e6"]);
const TIES = H(["#8c1f2b", "#1f3a6e", "#2f5a3a", "#6b4a8c", "#b5893a"]);
const COATS = H(["#c4a87a", "#b89665", "#c4a87a", "#2a3448", "#1d1e22", "#5b5048", "#7a6a55", "#4d5a48"]);
const CASUAL = H(["#33373e", "#5c6470", "#7e8a96", "#2e4057", "#6e2a35", "#3f5a45", "#8a7a62", "#cfc7b8", "#e7e3da", "#1c1d21", "#2c6e8e"]);
const BRIGHT = H(["#d8342c", "#f2b51e", "#1f9e89", "#e65f9a", "#2f62d8", "#f07a2a", "#7b4fc9", "#3fae4a"]);
const JEANS = H(["#2d3e5c", "#3f5679", "#5b7398", "#1e2633", "#2a2a2e"]);
const TROUSERS = H(["#24272d", "#3a3d44", "#2a3142", "#5a4e3e", "#8a7b62", "#4a4f3a"]);
const SHOES = H(["#17171a", "#3a2618", "#5a3a22", "#1f1f24"]);
const TRAINERS = H(["#efefec", "#d9d9d6", "#2a2a2e", "#c43c3c", "#3a6fd8"]);
const TIGHTS = H(["#2a2426", "#1c1a1c"]);
const HIVIS = H(["#d9f22a", "#ff8a1c"]);
const HARDHAT = H(["#f4f4f0", "#f2c81c", "#f08a1c", "#2f62d8"]);
const OVERALLS = H(["#1f3a6e", "#2a4a8a", "#3a3f47", "#6e1f22", "#2f4a3a"]);
const TABARDS = H(["#2a8a8a", "#3a5aa8", "#6e2a4a", "#e2e2dc"]);
const PRAMS = H(["#1f2a44", "#2b2e35", "#6e2a35", "#3f5a45", "#7e8a96"]);
const DOGS = H(["#c99a55", "#1f1c1a", "#6b4226", "#ece6da", "#8a8c92", "#a5652f"]);
const LUGGAGE = H(["#1f2a44", "#18191d", "#b8312f", "#2a8a8a", "#a9adb3", "#6a3fa0", "#e0a020"]);
const BAGS = H(["#3a2618", "#18191d", "#5a3a22", "#6e2a35", "#2b2e35"]);
const STRIPE = hex("#dfe3e6");
const TYRE = hex("#1c1c1f");
const METAL = hex("#9aa0a6");
const EYE = hex("#241a16");
const SCREEN = hex("#9fd0ff");

// ---------------------------------------------------------------- looks

type Kind =
  | "suit"
  | "trench"
  | "office"
  | "casual"
  | "student"
  | "builder"
  | "mechanic"
  | "cleaner"
  | "parent"
  | "cyclist"
  | "dog"
  | "tourist"
  | "elderly"
  | "phone"
  | "jogger";
type HairStyle = "short" | "buzz" | "bald" | "quiff" | "curly" | "long" | "bob" | "pony" | "bun";
type Hat = "" | "hard" | "beanie" | "cap" | "flat" | "sun";
type Outer = "" | "suit" | "coat" | "jacket" | "hoodie" | "puffer" | "vest" | "tabard" | "cardigan" | "overall";
type Held = "" | "briefcase" | "laptop" | "tote" | "phone" | "coffee" | "cane" | "toolbox";
type Pull = "" | "stroller" | "cart" | "bike" | "dog" | "suitcase";
type Gait = "walk" | "jog" | "shuffle";

interface Look {
  kind: Kind;
  female: boolean;
  /** Height relative to an average adult. */
  tall: number;
  build: number;
  skin: RGB;
  hair: RGB;
  style: HairStyle;
  hat: Hat;
  hatC: RGB;
  top: RGB;
  sleeves: "long" | "short" | "none";
  outer: Outer;
  outerC: RGB;
  shirt: RGB;
  tie: RGB | null;
  belt: boolean;
  bottoms: RGB;
  lower: "pants" | "shorts" | "skirt";
  legC: RGB;
  shoes: RGB;
  boots: boolean;
  heels: boolean;
  beard: boolean;
  glasses: boolean;
  backpack: RGB | null;
  phones: RGB | null;
  held: Held;
  heldC: RGB;
  pull: Pull;
  pullC: RGB;
  pullC2: RGB;
  dogSize: number;
  gait: Gait;
  lean: number;
  /** Walking speed in body heights per second. */
  k: number;
}

const KINDS: [Kind, number][] = [
  ["suit", 14],
  ["trench", 8],
  ["office", 12],
  ["casual", 13],
  ["student", 9],
  ["builder", 6],
  ["mechanic", 3],
  ["cleaner", 2],
  ["parent", 3],
  ["cyclist", 3],
  ["dog", 3],
  ["tourist", 4],
  ["elderly", 4],
  ["phone", 8],
  ["jogger", 3],
];
const KIND_SUM = KINDS.reduce((s, k) => s + k[1], 0);

/** Kinds that can walk alongside someone else. */
const COMPANIONS: Kind[] = ["suit", "trench", "office", "casual", "student", "phone", "tourist"];

function makeLook(seed: number, forced?: Kind): Look {
  const r = rng(seed * 7919 + 13);
  const pick = <V>(a: V[]) => a[Math.floor(r() * a.length)];
  const chance = (p: number) => r() < p;
  let kind = forced;
  if (!kind) {
    let n = r() * KIND_SUM;
    kind = KINDS[KINDS.length - 1][0];
    for (const [k, w] of KINDS) {
      if ((n -= w) < 0) {
        kind = k;
        break;
      }
    }
  }
  const female = kind === "builder" ? chance(0.1) : kind === "mechanic" ? chance(0.2) : kind === "cleaner" ? chance(0.6) : chance(0.5);
  const skin = pick(SKINS);
  const style: HairStyle = female
    ? pick<HairStyle>(["long", "long", "long", "bob", "bob", "pony", "pony", "bun", "curly", "short"])
    : pick<HairStyle>(["short", "short", "short", "short", "buzz", "buzz", "quiff", "curly", "bald", "long"]);
  const casualTop = () => (chance(0.2) ? pick(BRIGHT) : pick(CASUAL));
  const top = casualTop();
  const o: Look = {
    kind,
    female,
    tall: female ? 0.88 + r() * 0.1 : 0.95 + r() * 0.12,
    build: 0.92 + r() * 0.2,
    skin,
    hair: pick(HAIRS),
    style,
    hat: "",
    hatC: pick(CASUAL),
    top,
    sleeves: "long",
    outer: "",
    outerC: top,
    shirt: pick(SHIRTS),
    tie: null,
    belt: false,
    bottoms: pick(JEANS),
    lower: "pants",
    legC: skin,
    shoes: pick(SHOES),
    boots: false,
    heels: false,
    beard: !female && chance(0.22),
    glasses: chance(0.2),
    backpack: null,
    phones: null,
    held: "",
    heldC: pick(BAGS),
    pull: "",
    pullC: pick(PRAMS),
    pullC2: pick(PRAMS),
    dogSize: 0.75 + r() * 0.4,
    gait: "walk",
    lean: 0.02,
    k: 0.62 + r() * 0.2,
  };
  const casualOuter = () => {
    const q = r();
    if (q < 0.35) {
      o.outer = "puffer";
      o.outerC = chance(0.25) ? pick(BRIGHT) : pick(CASUAL);
    } else if (q < 0.7) {
      o.outer = "jacket";
      o.outerC = pick(CASUAL);
    }
  };
  switch (kind) {
    case "suit":
      o.outer = "suit";
      o.outerC = pick(SUITS);
      o.bottoms = o.outerC;
      o.tie = !female && chance(0.7) ? pick(TIES) : null;
      if (female && chance(0.5)) {
        o.lower = "skirt";
        o.legC = chance(0.6) ? pick(TIGHTS) : skin;
      }
      o.heels = female && chance(0.5);
      o.held = pick<Held>(["briefcase", "briefcase", "laptop", "laptop", "coffee", "phone", ""]);
      o.k = 0.78 + r() * 0.22;
      break;
    case "trench":
      o.outer = "coat";
      o.outerC = pick(COATS);
      o.belt = chance(0.7);
      o.bottoms = pick(TROUSERS);
      if (female && chance(0.4)) {
        o.lower = "skirt";
        o.legC = pick(TIGHTS);
        o.bottoms = o.outerC;
      }
      o.heels = female && chance(0.4);
      o.held = pick<Held>(["briefcase", "coffee", female ? "tote" : "laptop", ""]);
      o.k = 0.68 + r() * 0.2;
      break;
    case "office":
      o.top = chance(0.6) ? pick(SHIRTS) : pick(CASUAL);
      if (chance(0.45)) {
        o.outer = chance(0.6) ? "jacket" : "cardigan";
        o.outerC = pick(chance(0.5) ? SUITS : CASUAL);
      }
      o.bottoms = pick(TROUSERS);
      o.glasses = chance(0.35);
      o.held = pick<Held>(["laptop", "laptop", "coffee", female ? "tote" : "briefcase"]);
      break;
    case "casual":
      casualOuter();
      o.shoes = pick(TRAINERS);
      o.held = pick<Held>(["coffee", "coffee", "phone", female ? "tote" : "", ""]);
      o.phones = chance(0.15) ? pick(BRIGHT) : null;
      if (chance(0.12)) {
        o.hat = "beanie";
        o.hatC = pick(CASUAL);
      }
      break;
    case "student":
      o.outer = "hoodie";
      o.outerC = chance(0.5) ? pick(BRIGHT) : pick(CASUAL);
      o.backpack = chance(0.5) ? pick(BRIGHT) : pick(CASUAL);
      o.phones = chance(0.6) ? (chance(0.5) ? pick(BRIGHT) : hex("#1c1c1f")) : null;
      o.shoes = pick(TRAINERS);
      o.tall *= 0.96;
      if (chance(0.25)) {
        o.hat = "beanie";
        o.hatC = pick(BRIGHT);
      }
      o.k = 0.7 + r() * 0.25;
      break;
    case "builder":
      o.top = pick(H(["#2b2e35", "#5a5f66", "#3a4a5e", "#7a3a2a"]));
      o.sleeves = chance(0.4) ? "short" : "long";
      o.outer = "vest";
      o.outerC = pick(HIVIS);
      o.hat = "hard";
      o.hatC = pick(HARDHAT);
      o.bottoms = pick(H(["#3a3d44", "#5a4e3e", "#2d3e5c", "#4a4f3a"]));
      o.boots = true;
      o.shoes = pick(H(["#8a5a2a", "#4a3020", "#2a2a2a"]));
      o.held = pick<Held>(["toolbox", "coffee", "", ""]);
      o.heldC = hex("#c0392b");
      o.beard = !female && chance(0.4);
      o.build *= 1.06;
      break;
    case "mechanic":
      o.top = pick(OVERALLS);
      o.outer = "overall";
      o.outerC = o.top;
      o.bottoms = o.top;
      o.boots = true;
      o.shoes = hex("#1f1f22");
      o.held = chance(0.4) ? "toolbox" : "";
      o.heldC = hex("#c0392b");
      if (chance(0.3)) {
        o.hat = "cap";
        o.hatC = pick(CASUAL);
      }
      break;
    case "cleaner":
      o.top = pick(H(["#2b2e35", "#3a3f47", "#1f2638"]));
      o.outer = "tabard";
      o.outerC = pick(TABARDS);
      o.bottoms = pick(TROUSERS);
      o.shoes = hex("#1f1f22");
      o.pull = "cart";
      o.pullC = hex("#e8c21c");
      o.pullC2 = pick(H(["#3a7bd5", "#c0392b", "#8a8a8a"]));
      o.k = 0.5 + r() * 0.1;
      break;
    case "parent":
      casualOuter();
      o.shoes = pick(TRAINERS);
      o.pull = "stroller";
      o.k = 0.55 + r() * 0.12;
      break;
    case "cyclist":
      o.outer = chance(0.5) ? "jacket" : "";
      o.outerC = chance(0.4) ? pick(BRIGHT) : pick(CASUAL);
      o.top = chance(0.4) ? pick(BRIGHT) : o.top;
      o.backpack = chance(0.4) ? pick(CASUAL) : null;
      o.shoes = pick(TRAINERS);
      o.pull = "bike";
      o.pullC = chance(0.6) ? pick(BRIGHT) : pick(CASUAL);
      o.k = 0.66 + r() * 0.14;
      break;
    case "dog":
      casualOuter();
      o.shoes = pick(TRAINERS);
      o.pull = "dog";
      o.pullC = pick(DOGS);
      o.pullC2 = hex(pick(["#c0392b", "#2f62d8", "#2a8a3a", "#f2b51e"]));
      o.k = 0.56 + r() * 0.16;
      break;
    case "tourist":
      o.top = pick(BRIGHT);
      o.sleeves = "short";
      if (chance(0.5)) {
        o.lower = "shorts";
        o.bottoms = pick(H(["#c2ab82", "#8a7b62", "#5b7398", "#4a4f3a"]));
      }
      o.shoes = pick(TRAINERS);
      if (chance(0.55)) {
        o.hat = chance(0.5) ? "cap" : "sun";
        o.hatC = pick(chance(0.5) ? BRIGHT : H(["#e8dcc0", "#d9c9a0", "#f1f1ec"]));
      }
      o.backpack = chance(0.35) ? pick(CASUAL) : null;
      o.pull = "suitcase";
      o.pullC = pick(LUGGAGE);
      o.glasses = chance(0.3);
      o.k = 0.52 + r() * 0.14;
      break;
    case "elderly":
      o.hair = pick(GREYS);
      o.style = female ? pick<HairStyle>(["bob", "bun", "short", "curly"]) : pick<HairStyle>(["short", "bald", "bald", "buzz"]);
      o.outer = chance(0.6) ? "coat" : "cardigan";
      o.outerC = pick(H(["#6b5a48", "#5b5048", "#4d5a48", "#7a6a55", "#3c4048", "#8a6a6a", "#5a4a6a"]));
      o.bottoms = pick(TROUSERS);
      if (female && chance(0.5)) {
        o.lower = "skirt";
        o.legC = mix(skin, [120, 100, 90], 0.25);
        o.bottoms = pick(H(["#5b5048", "#3c4048", "#6e4a4a"]));
      }
      o.shoes = pick(H(["#3a2618", "#5a3a22", "#1f1f24"]));
      if (!female && chance(0.45)) {
        o.hat = "flat";
        o.hatC = pick(H(["#5a5048", "#4a4f3a", "#6b5a48"]));
      }
      o.glasses = chance(0.6);
      o.held = chance(0.6) ? "cane" : female ? "tote" : "";
      o.gait = "shuffle";
      o.lean = 0.1;
      o.tall *= 0.94;
      o.k = 0.3 + r() * 0.1;
      break;
    case "phone":
      if (chance(0.5)) casualOuter();
      else {
        o.top = pick(SHIRTS);
        o.bottoms = pick(TROUSERS);
      }
      o.held = "phone";
      o.lean = 0.05;
      o.k = 0.48 + r() * 0.14;
      break;
    case "jogger":
      o.top = pick(BRIGHT);
      o.sleeves = chance(0.5) ? "none" : "short";
      if (female && chance(0.5)) o.bottoms = hex("#1c1c1f");
      else {
        o.lower = "shorts";
        o.bottoms = pick(H(["#1c1c1f", "#1f2638", "#3a3d44"]));
      }
      o.shoes = pick(BRIGHT);
      if (female) o.style = "pony";
      o.phones = chance(0.4) ? hex("#efefec") : null;
      o.gait = "jog";
      o.lean = 0.06;
      o.glasses = false;
      o.k = 1.7 + r() * 0.4;
      break;
  }
  if (o.held === "tote") o.heldC = pick(H(["#c4a87a", "#3a2618", "#18191d", "#e8dcc0", "#6e2a35"]));
  if (o.held === "laptop") o.heldC = pick(H(["#18191d", "#2b2e35", "#3a2618", "#2a3550"]));
  if (o.held === "briefcase") o.heldC = pick(H(["#18191d", "#3a2618", "#5a3a22"]));
  return o;
}

// ---------------------------------------------------------------- raster

/** A scratch canvas with the few shapes a pixel person is built from. */
class Canvas {
  readonly px: Uint32Array;
  /** When set, only empty pixels are written (for things behind what's already drawn). */
  under = false;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = new Uint32Array(w * h);
  }

  dot(x: number, y: number, c: RGB) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    const k = j * this.w + i;
    if (this.under && this.px[k]) return;
    this.px[k] = pack(c);
  }

  disc(cx: number, cy: number, rx: number, ry: number, c: RGB, dk?: RGB) {
    rx = Math.max(0.6, rx);
    ry = Math.max(0.6, ry);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1.05) this.dot(x, y, dk && dx * 0.8 + dy * 0.4 > 0.45 ? dk : c);
      }
    }
  }

  /** A capsule from (x0, y0) to (x1, y1); the side away from the light takes `dk`. */
  limb(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB, dk?: RGB) {
    const rr = Math.max(0.55, r);
    const ex = x1 - x0;
    const ey = y1 - y0;
    const l2 = ex * ex + ey * ey || 1e-6;
    for (let y = Math.floor(Math.min(y0, y1) - rr); y <= Math.ceil(Math.max(y0, y1) + rr); y++) {
      for (let x = Math.floor(Math.min(x0, x1) - rr); x <= Math.ceil(Math.max(x0, x1) + rr); x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let t = ((px - x0) * ex + (py - y0) * ey) / l2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = px - (x0 + ex * t);
        const dy = py - (y0 + ey * t);
        if (dx * dx + dy * dy > rr * rr + 0.1) continue;
        // Flat shade on the far side, with a checker of it where the light turns.
        const side = dx * 0.85 + dy * 0.25;
        const shade = dk && (side > rr * 0.3 || (rr >= 2 && side > -rr * 0.15 && ((x + y) & 1) === 0));
        this.dot(x, y, shade ? (dk as RGB) : c);
      }
    }
  }

  /** A filled polygon from flat [x, y, ...] points; the right of each row takes `dk`. */
  poly(pts: number[], c: RGB, dk?: RGB, frac = 0.3) {
    const n = pts.length / 2;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 1; i < pts.length; i += 2) {
      y0 = Math.min(y0, pts[i]);
      y1 = Math.max(y1, pts[i]);
    }
    const xs: number[] = [];
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yc = y + 0.5;
      xs.length = 0;
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2];
        const ay = pts[i * 2 + 1];
        const j = (i + 1) % n;
        const bx = pts[j * 2];
        const by = pts[j * 2 + 1];
        if (ay <= yc !== by <= yc) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = xs[k];
        const xb = xs[k + 1];
        const cut = xb - Math.max(1, (xb - xa) * frac);
        const band = xb - xa >= 6 ? cut - Math.max(1, (xb - xa) * 0.16) : cut;
        for (let x = Math.round(xa); x < Math.round(xb); x++) {
          const shade = dk && (x + 0.5 > cut || (x + 0.5 > band && ((x + y) & 1) === 0));
          this.dot(x, y, shade ? (dk as RGB) : c);
        }
      }
    }
  }

  /** Rings every shape with a darker shade of whatever it touches. */
  outline() {
    const { w, h, px } = this;
    const src = px.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        if (src[k]) continue;
        const n = (x > 0 && src[k - 1]) || (x < w - 1 && src[k + 1]) || (y > 0 && src[k - w]) || (y < h - 1 && src[k + w]);
        if (n) px[k] = pack(mix(unpack(n), INK, 0.7));
      }
    }
  }
}

// ---------------------------------------------------------------- figures

/** Walk frames per cycle; then standing and standing-on-the-phone, each with a weight-shifted twin. */
const N = 8;
const IDLE = N;
const PHONE_IDLE = N + 1;
const SHIFT = 2;

const GAIT: Record<Gait, { amp: number; bend: number; arm: number; elbow: number; stride: number }> = {
  walk: { amp: 0.4, bend: 0.85, arm: 0.36, elbow: 0.18, stride: 0.78 },
  jog: { amp: 0.62, bend: 1.5, arm: 0.55, elbow: 1.45, stride: 1.3 },
  shuffle: { amp: 0.24, bend: 0.5, arm: 0.14, elbow: 0.25, stride: 0.48 },
};

// Body proportions, in body heights.
const THIGH = 0.245;
const SHIN = 0.235;
const ANKLE = 0.03;
const UARM = 0.165;
const FARM = 0.15;

/** A sprite with the body's centre column and where its shadows fall. */
interface Fig extends Sprite {
  ox: number;
  /** Pairs of [x0, x1] columns to shade on the ground. */
  shadows: number[];
}

/** Two-bone reach from a shoulder to a target, elbow hanging down. */
function reach(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number): number[] {
  let dx = tx - sx;
  let dy = ty - sy;
  let d = Math.hypot(dx, dy) || 1e-6;
  const max = (l1 + l2) * 0.98;
  if (d > max) {
    dx = (dx / d) * max;
    dy = (dy / d) * max;
    d = max;
  }
  d = Math.max(d, Math.abs(l1 - l2) + 0.5);
  const base = Math.atan2(dy, dx);
  const t = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const e1y = sy + Math.sin(base + t) * l1;
  const e2y = sy + Math.sin(base - t) * l1;
  const a = e1y > e2y ? base + t : base - t;
  return [sx + Math.cos(a) * l1, sy + Math.sin(a) * l1, sx + dx, sy + dy];
}

/** Paints one frame of a person `s` px tall, facing right. */
function paint(o: Look, s: number, frame: number, ink = true): Fig {
  const half = Math.ceil(s * 1.05) + 3;
  const top = Math.ceil(s * 0.1) + 3;
  const CW = half * 2;
  const CH = s + top + 2;
  const cv = new Canvas(CW, CH);
  const ox = half;
  const G = CH - 1;
  const X = (u: number) => ox + u * s;
  const Y = (v: number) => G - v * s;
  const walk = frame < N;
  const ph = ((frame % N) / N) * Math.PI * 2;
  const g = GAIT[o.gait];
  const phoneUp = o.held === "phone" || frame === PHONE_IDLE || frame === PHONE_IDLE + SHIFT;
  const shifted = frame >= N + SHIFT;
  const spans: number[] = [X(-0.16), X(0.18)];

  // Legs, relative to the hip in body heights, y down.
  const legAt = (p: number, still: number) => {
    const a = walk ? g.amp * Math.sin(p) : still;
    const b = walk ? g.bend * Math.max(0, Math.cos(p)) : 0;
    const kx = Math.sin(a) * THIGH;
    const ky = Math.cos(a) * THIGH;
    const sa = a - b;
    return { kx, ky, ax: kx + Math.sin(sa) * SHIN, ay: ky + Math.cos(sa) * SHIN, sa };
  };
  const nl = legAt(ph, shifted ? -0.02 : 0.06);
  const fl = legAt(ph + Math.PI, shifted ? 0.1 : -0.05);
  const hipY = G - (ANKLE + Math.max(nl.ay, fl.ay)) * s;
  const lean = o.lean + (o.gait === "jog" && walk ? 0.08 : 0) + (phoneUp ? 0.03 : 0);
  const tl = Math.tan(lean);
  const T = (u: number, v: number): [number, number] => [X(u) + v * tl * s, hipY - v * s];

  // Torso outline as [v, back, front] knots.
  const hw = 0.066 * o.build;
  const cw = 0.074 * o.build;
  const knots: number[][] = [
    [-0.12, -hw * 1.05, hw * 1.05],
    [0.02, -hw, hw],
    [0.12, -hw * 1.02, hw * 0.98],
    [0.21, -cw, cw * (o.female ? 1.08 : 1)],
    [0.28, -cw * 0.95, cw * 0.88],
    [0.315, -cw * 0.62, cw * 0.5],
  ];
  const edge = (v: number, side: 1 | 2) => {
    if (v <= knots[0][0]) return knots[0][side];
    for (let i = 1; i < knots.length; i++) {
      if (v <= knots[i][0]) {
        const t = (v - knots[i - 1][0]) / (knots[i][0] - knots[i - 1][0]);
        return knots[i - 1][side] + (knots[i][side] - knots[i - 1][side]) * t;
      }
    }
    return knots[knots.length - 1][side];
  };
  const slice = (v0: number, v1: number, grow = 0): number[] => {
    const vs = [v0, ...knots.map((k) => k[0]).filter((v) => v > v0 && v < v1), v1];
    const pts: number[] = [];
    for (const v of vs) pts.push(...T(edge(v, 1) - grow, v));
    for (let i = vs.length - 1; i >= 0; i--) pts.push(...T(edge(vs[i], 2) + grow, vs[i]));
    return pts;
  };

  const sleeveC = ["suit", "coat", "jacket", "hoodie", "puffer", "cardigan", "overall"].includes(o.outer) ? o.outerC : o.top;
  const [shx, shy] = T(-0.005, 0.285);
  const armR = 0.03 * s * o.build * (o.outer === "puffer" ? 1.2 : 1);

  const swing = (p: number, k: number): number[] => {
    const ua = (walk ? -g.arm * k * Math.sin(p) : 0.03) + lean * 0.6;
    const fa = ua + (walk ? g.elbow + 0.35 * k * Math.max(0, -Math.sin(p)) : 0.08);
    const ex = shx + Math.sin(ua) * UARM * s;
    const ey = shy + Math.cos(ua) * UARM * s;
    return [ex, ey, ex + Math.sin(fa) * FARM * s, ey + Math.cos(fa) * FARM * s];
  };
  const to = (x: number, y: number) => reach(shx, shy, x, y, UARM * s, FARM * s);

  // Head placement (bowed a touch over a phone).
  const hx = T(0.022, 0.405)[0] + (phoneUp ? 0.01 * s : 0);
  const hy = T(0.022, 0.405)[1] + (phoneUp ? 0.012 * s : 0);
  const rx = 0.057 * s;
  const ry = 0.066 * s;

  // Where each hand goes.
  const bob = walk ? Math.abs(Math.sin(ph)) * 0.01 * s : 0;
  let near: number[];
  let far: number[];
  const k = o.held === "briefcase" || o.held === "toolbox" || o.held === "tote" ? 0.55 : 1;
  if (o.pull === "stroller" || o.pull === "cart") {
    near = to(X(0.31), Y(0.57));
    far = to(X(0.29), Y(0.57));
  } else if (o.pull === "bike") {
    near = to(X(0.25), Y(0.6));
    far = to(X(0.23), Y(0.6));
  } else {
    far = swing(ph + Math.PI, o.pull === "dog" ? 0.7 : 1);
    if (phoneUp) near = to(hx + (shifted ? 0.06 : 0.05) * s, hy + (shifted ? 0.09 : 0.1) * s);
    else if (o.pull === "suitcase") near = to(X(-0.25), Y(0.46));
    else if (o.pull === "dog") near = to(X(0.17), Y(0.47) + bob);
    else if (o.held === "cane") near = to(X(0.17), Y(0.46));
    else if (o.held === "coffee") near = to(X(0.15), Y(0.63));
    else near = swing(ph, k);
  }

  const drawArm = (arm: number[], isNear: boolean) => {
    const [ex, ey, wx, wy] = arm;
    const t = isNear ? 0 : 0.22;
    const up = dark(o.sleeves === "none" ? o.skin : sleeveC, t);
    const fore = dark(o.sleeves === "long" ? sleeveC : o.skin, t);
    if (o.sleeves === "short") {
      cv.limb(shx, shy, ex, ey, armR * 0.92, dark(o.skin, t), dark(o.skin, t + 0.2));
      cv.limb(shx, shy, shx + (ex - shx) * 0.55, shy + (ey - shy) * 0.55, armR * 1.05, up, dark(up, 0.25));
    } else cv.limb(shx, shy, ex, ey, armR, up, dark(up, 0.25));
    cv.limb(ex, ey, wx, wy, armR * 0.9, fore, dark(fore, 0.25));
    if (o.sleeves === "long" && s >= 40) cv.dot(ex, ey, dark(fore, 0.4));
    const l = Math.hypot(wx - ex, wy - ey) || 1;
    cv.disc(wx + ((wx - ex) / l) * 0.012 * s, wy + ((wy - ey) / l) * 0.012 * s, 0.024 * s, 0.024 * s, dark(o.skin, t));
  };

  const shoe = (ax: number, ay: number, sa: number, col: RGB) => {
    const tilt = sa * 0.7;
    const fx = Math.cos(tilt);
    const fy = -Math.sin(tilt);
    const r = (o.heels ? 0.019 : o.boots ? 0.03 : 0.025) * s;
    const y = ay + 0.006 * s;
    if (o.boots) cv.limb(ax, y - 0.05 * s, ax, y, r * 1.05, col, dark(col, 0.25));
    cv.limb(ax - fx * 0.02 * s, y - fy * 0.02 * s, ax + fx * 0.085 * s, y + fy * 0.085 * s, r, col, dark(col, 0.3));
    if (s >= 40) cv.dot(ax + fx * 0.045 * s, y + fy * 0.045 * s - r * 0.7, lite(col, 0.4));
  };

  const drawLeg = (L: ReturnType<typeof legAt>, isFar: boolean) => {
    const t = isFar ? 0.2 : 0;
    const hx0 = X(isFar ? -0.012 : 0.012);
    const kx = hx0 + L.kx * s;
    const ky = hipY + L.ky * s;
    const ax = hx0 + L.ax * s;
    const ay = hipY + L.ay * s;
    const pants = o.lower === "pants";
    const thighC = dark(pants ? o.bottoms : o.legC, t);
    const shinC = dark(pants ? o.bottoms : o.legC, t);
    cv.limb(hx0, hipY, kx, ky, 0.05 * s, thighC, dark(thighC, 0.22));
    cv.limb(kx, ky, ax, ay, 0.04 * s, shinC, dark(shinC, 0.22));
    if (o.lower === "shorts") {
      const sc = dark(o.bottoms, t);
      cv.limb(hx0, hipY, hx0 + (kx - hx0) * 0.6, hipY + (ky - hipY) * 0.6, 0.056 * s, sc, dark(sc, 0.22));
    }
    if (pants && s >= 40) {
      // A crease behind the knee and a shade where the trouser breaks over the shoe.
      cv.dot(kx - 0.015 * s, ky, dark(thighC, 0.35));
      cv.dot(ax + 0.012 * s, ay - 0.03 * s, dark(shinC, 0.3));
    }
    shoe(ax, ay, L.sa, dark(o.shoes, t));
    return [kx, ky];
  };

  // ---- behind the body: long hair hangs, the far arm and leg.
  if (o.pull !== "bike") drawArm(far, false);
  const fk = drawLeg(fl, true);
  const nk = drawLeg(nl, false);
  if (o.pull === "bike") drawArm(far, false);

  // ---- torso.
  const neckTop = T(0.012, 0.35);
  cv.limb(...T(0.005, 0.3), neckTop[0], neckTop[1], 0.026 * s, o.skin, dark(o.skin, 0.2));
  cv.poly(slice(-0.06, 0.07), o.bottoms, dark(o.bottoms, 0.25));
  cv.poly(slice(0.04, 0.32), o.top, dark(o.top, 0.22));
  const oc = o.outerC;
  const odk = dark(oc, 0.25);
  const fr = (v: number) => edge(v, 2);
  const bk = (v: number) => edge(v, 1);
  // A hem from the hip to `depth` below it, flaring over the legs.
  const hem = (v0: number, depth: number, col: RGB) => {
    const by = hipY + depth * s;
    const t = Math.min(1, depth / THIGH);
    const kxs = [X(0.012) + (nk[0] - X(0.012)) * t, X(-0.012) + (fk[0] - X(-0.012)) * t];
    const back = Math.min(kxs[0], kxs[1], X(-hw)) - 0.04 * s;
    const front = Math.max(kxs[0], kxs[1], X(hw)) + 0.04 * s;
    cv.poly([...T(bk(v0) - 0.006, v0), ...T(fr(v0) + 0.006, v0), front, by, back, by], col, dark(col, 0.25));
  };
  switch (o.outer) {
    case "suit":
      cv.poly(slice(-0.08, 0.322, 0.004), oc, odk);
      cv.poly([...T(fr(0.31) - 0.035, 0.31), ...T(fr(0.31) + 0.004, 0.31), ...T(fr(0.17), 0.17)], o.shirt);
      cv.limb(...T(fr(0.31) - 0.035, 0.31), ...T(fr(0.17), 0.17), 0.5, dark(oc, 0.4));
      if (o.tie) cv.limb(...T(fr(0.29) - 0.008, 0.29), ...T(fr(0.13) - 0.006, 0.13), 0.011 * s, o.tie);
      cv.dot(...T(fr(0.06) - 0.012, 0.06), dark(oc, 0.5));
      break;
    case "coat":
      cv.poly(slice(-0.05, 0.325, 0.008), oc, odk);
      hem(-0.02, 0.26, oc);
      if (o.belt) {
        cv.poly(slice(0.05, 0.05 + Math.max(1.2 / s, 0.018), 0.01), dark(oc, 0.35));
        cv.dot(...T(fr(0.06) - 0.02, 0.058), lite(oc, 0.45));
      }
      cv.poly([...T(fr(0.32) - 0.03, 0.325), ...T(fr(0.32) + 0.01, 0.325), ...T(fr(0.22) + 0.006, 0.22)], lite(oc, 0.2));
      cv.dot(...T(fr(0.15) - 0.012, 0.15), dark(oc, 0.5));
      cv.dot(...T(fr(-0.01) - 0.012, -0.01), dark(oc, 0.5));
      break;
    case "jacket":
      cv.poly(slice(-0.04, 0.322, 0.005), oc, odk);
      cv.poly([...T(fr(0.29) - 0.022, 0.29), ...T(fr(0.29) + 0.002, 0.29), ...T(fr(0.0) + 0.002, 0.0), ...T(fr(0.0) - 0.018, 0.0)], o.top);
      break;
    case "hoodie":
      cv.poly(slice(-0.05, 0.322, 0.005), oc, odk);
      cv.disc(...T(bk(0.3) + 0.025, 0.325), 0.045 * s, 0.03 * s, dark(oc, 0.12));
      cv.limb(...T(fr(0.03) - 0.07, 0.03), ...T(fr(0.03) - 0.005, 0.03), Math.max(0.5, 0.007 * s), dark(oc, 0.3));
      cv.dot(...T(fr(0.25) - 0.004, 0.25), lite(oc, 0.6));
      break;
    case "puffer":
      cv.poly(slice(-0.07, 0.335, 0.014), oc, odk);
      for (const v of [0.01, 0.07, 0.13, 0.19, 0.25]) cv.poly(slice(v, v + Math.max(1.1 / s, 0.012), 0.014), dark(oc, 0.28));
      break;
    case "vest": {
      cv.poly(slice(-0.02, 0.31, 0.004), oc, odk);
      const sw = Math.max(1.2 / s, 0.022);
      cv.poly(slice(0.07, 0.07 + sw, 0.004), STRIPE);
      cv.poly(slice(0.18, 0.18 + sw, 0.004), STRIPE);
      break;
    }
    case "tabard":
      cv.poly(slice(-0.1, 0.31, 0.003), oc, odk);
      cv.poly([...T(fr(0.02) - 0.06, 0.04), ...T(fr(0.02) - 0.005, 0.04), ...T(fr(-0.05) - 0.005, -0.05), ...T(fr(-0.05) - 0.06, -0.05)], dark(oc, 0.15));
      break;
    case "cardigan":
      cv.poly(slice(-0.04, 0.32, 0.004), oc, odk);
      for (const v of [0.04, 0.12, 0.2]) cv.dot(...T(fr(v) - 0.006, v), lite(oc, 0.45));
      break;
    case "overall":
      cv.poly(slice(0.03, 0.045 + Math.max(1 / s, 0.012)), dark(oc, 0.3));
      cv.poly([...T(fr(0.22) - 0.05, 0.24), ...T(fr(0.22) - 0.01, 0.24), ...T(fr(0.17) - 0.01, 0.17), ...T(fr(0.17) - 0.05, 0.17)], dark(oc, 0.15));
      cv.dot(...T(bk(-0.03) + 0.005, -0.03), hex("#c0392b"));
      break;
  }
  if (o.lower === "skirt" && o.outer !== "coat") hem(0.02, o.kind === "elderly" ? 0.24 : 0.17, o.bottoms);

  // ---- bags on the body.
  if (o.backpack) {
    const b = o.backpack;
    cv.poly([...T(bk(0.29) - 0.06, 0.295), ...T(bk(0.29) + 0.012, 0.295), ...T(bk(0.07) + 0.012, 0.06), ...T(bk(0.07) - 0.09, 0.06), ...T(bk(0.18) - 0.095, 0.2)], b, dark(b, 0.25), 0.25);
    cv.limb(...T(-0.01, 0.3), ...T(0.035, 0.19), Math.max(0.5, 0.01 * s), dark(b, 0.35));
  }
  if (o.held === "laptop") {
    cv.limb(...T(0.035, 0.31), ...T(-0.09, 0.02), Math.max(0.5, 0.009 * s), dark(o.heldC, 0.3));
    cv.poly([...T(-0.13, 0.04), ...T(0.05, 0.04), ...T(0.05, -0.12), ...T(-0.13, -0.12)], o.heldC, dark(o.heldC, 0.25));
    cv.poly([...T(-0.13, 0.04), ...T(0.05, 0.04), ...T(0.05, 0.0), ...T(-0.13, 0.0)], lite(o.heldC, 0.12));
  }
  if (o.held === "tote") {
    cv.limb(...T(0.0, 0.31), ...T(-0.07, 0.12), Math.max(0.5, 0.009 * s), dark(o.heldC, 0.3));
    cv.poly([...T(-0.12, 0.13), ...T(0.03, 0.13), ...T(0.05, -0.02), ...T(-0.14, -0.02)], o.heldC, dark(o.heldC, 0.25));
  }

  // ---- head.
  const hairC = o.hair;
  if (o.style === "long") {
    cv.poly([hx - rx * 1.12, hy - ry * 0.2, hx - rx * 0.05, hy - ry * 0.2, hx - rx * 0.05, hy + ry + 0.1 * s, hx - rx * 0.6, hy + ry + 0.12 * s, hx - rx * 1.2, hy + ry + 0.08 * s], hairC, dark(hairC, 0.2));
  }
  cv.disc(hx, hy, rx, ry, o.skin);
  for (let y = Math.floor(hy); y <= Math.ceil(hy + ry); y++) {
    for (let x = Math.floor(hx - rx); x <= Math.ceil(hx + rx); x++) {
      const dx = (x + 0.5 - hx) / rx;
      const dy = (y + 0.5 - hy) / ry;
      if (dx * dx + dy * dy <= 1.05 && dy > 0.62 && dx < 0.3) cv.dot(x, y, dark(o.skin, 0.14));
    }
  }
  const mask = (test: (dx: number, dy: number) => boolean, col: RGB, shade = true) => {
    for (let y = Math.floor(hy - ry * 1.9); y <= Math.ceil(hy + ry * 1.3); y++) {
      for (let x = Math.floor(hx - rx * 2); x <= Math.ceil(hx + rx * 2); x++) {
        const dx = (x + 0.5 - hx) / rx;
        const dy = (y + 0.5 - hy) / ry;
        if (!test(dx, dy)) continue;
        cv.dot(x, y, shade && dy < -0.72 && dx > -0.4 && dx < 0.5 ? lite(col, 0.22) : shade && dx < -0.75 ? dark(col, 0.18) : col);
      }
    }
  };
  const r2 = (dx: number, dy: number) => dx * dx + dy * dy;
  const cap = (lim: number, front: number, back: number) => (dx: number, dy: number) =>
    r2(dx, dy) <= lim && (dy < front || (dx < -0.25 && dy < back));
  // Face first so the hair can frame it.
  const eyeX = hx + rx * 0.48;
  const eyeY = hy - ry * 0.05 + (phoneUp ? 0.5 : 0);
  if (s >= 48) cv.dot(hx + rx + 0.2, hy + ry * 0.12, o.skin);
  if (s >= 48) cv.dot(hx - rx * 0.12, hy + ry * 0.1, dark(o.skin, 0.25));
  if (o.beard) {
    const bc = o.kind === "elderly" ? GREYS[2] : hairC;
    mask((dx, dy) => r2(dx, dy) <= 1.05 && dy > 0.18 && dx > -0.3, bc, false);
  }
  if (s >= 54) cv.dot(hx + rx * 0.62, hy + ry * 0.5, o.beard ? dark(hairC, 0.4) : mix(o.skin, [120, 40, 40], 0.45));
  switch (o.style) {
    case "short":
      mask(cap(1.22, -0.42, 0.2), hairC);
      break;
    case "buzz":
      mask(cap(1.06, -0.55, 0.0), hairC);
      break;
    case "bald":
      mask((dx, dy) => r2(dx, dy) <= 1.08 && dx < -0.45 && dy > -0.35 && dy < 0.3, hairC);
      break;
    case "quiff":
      mask((dx, dy) => cap(1.22, -0.42, 0.2)(dx, dy) || (r2(dx - 0.1, dy + 0.1) <= 1.55 && dy < -0.72 && dx > -0.3), hairC);
      break;
    case "curly":
      mask((dx, dy) => r2(dx + 0.12, dy + 0.12) <= 1.4 + 0.12 * Math.sin(dx * 11) * Math.cos(dy * 9) && (dy < -0.3 || dx < -0.2), hairC);
      break;
    case "bob":
      mask(cap(1.32, -0.32, 0.95), hairC);
      break;
    default:
      mask(cap(1.24, -0.38, 0.55), hairC);
  }
  if (o.style === "pony") {
    const sway = walk ? Math.sin(ph * 2) * 0.012 * s : 0;
    cv.limb(hx - rx * 0.95, hy - ry * 0.35, hx - rx * 1.5 + sway, hy + ry * 1.05, 0.026 * s, hairC, dark(hairC, 0.2));
  }
  if (o.style === "bun") cv.disc(hx - rx * 0.55, hy - ry * 0.95, 0.034 * s, 0.03 * s, hairC, dark(hairC, 0.2));
  cv.dot(eyeX, eyeY, EYE);
  if (s >= 70) cv.dot(eyeX, eyeY - 2, dark(hairC, 0.2));
  if (o.glasses) {
    const fc = hex("#2a2428");
    cv.limb(hx - rx * 0.15, eyeY - 0.5, eyeX - 1, eyeY - 0.5, 0.5, fc);
    cv.dot(eyeX + 1, eyeY, fc);
    if (s >= 64) cv.dot(eyeX, eyeY - 1, fc);
  }
  const hc = o.hatC;
  const brim = (x0: number, x1: number, y: number) => cv.limb(x0, y, x1, y, Math.max(0.6, 0.012 * s), dark(hc, 0.15));
  switch (o.hat) {
    case "hard":
      mask((dx, dy) => r2(dx, dy + 0.05) <= 1.35 && dy < -0.3, hc);
      brim(hx - rx * 1.15, hx + rx * 1.5, hy - ry * 0.34);
      break;
    case "beanie":
      mask((dx, dy) => r2(dx, dy) <= 1.25 && dy < -0.22, hc);
      mask((dx, dy) => r2(dx, dy) <= 1.3 && dy >= -0.45 && dy < -0.22, dark(hc, 0.25), false);
      break;
    case "cap":
      mask((dx, dy) => r2(dx, dy) <= 1.2 && dy < -0.38, hc);
      brim(hx + rx * 0.4, hx + rx * 1.6, hy - ry * 0.4);
      break;
    case "flat":
      mask((dx, dy) => r2(dx - 0.1, dy) <= 1.22 && dy < -0.42, hc);
      brim(hx + rx * 0.5, hx + rx * 1.35, hy - ry * 0.44);
      break;
    case "sun":
      mask((dx, dy) => r2(dx, dy) <= 1.2 && dy < -0.35, hc);
      brim(hx - rx * 1.7, hx + rx * 1.7, hy - ry * 0.38);
      break;
  }
  if (o.phones) {
    const pc = o.phones;
    mask((dx, dy) => {
      const q = r2(dx + 0.1, dy + 0.05);
      return q > 1.25 && q <= 1.65 && dy < -0.15 && dx > -1.25 && dx < 0.4;
    }, pc, false);
    cv.disc(hx - rx * 0.15, hy + ry * 0.08, rx * 0.42, ry * 0.42, pc, dark(pc, 0.3));
  }

  // ---- what they push or walk with, in front of the body.
  if (o.pull === "stroller") {
    const pc = o.pullC;
    cv.disc(X(0.64), Y(0.47), 0.11 * s, 0.14 * s, o.pullC2, dark(o.pullC2, 0.25));
    cv.poly([X(0.38), Y(0.47), X(0.74), Y(0.47), X(0.72), Y(0.33), X(0.66), Y(0.25), X(0.44), Y(0.25), X(0.39), Y(0.32)], pc, dark(pc, 0.25));
    for (const wx of [0.43, 0.68]) cv.disc(X(wx), Y(0.065), 0.065 * s, 0.065 * s, TYRE);
    spans.push(X(0.36), X(0.76));
  }
  if (o.pull === "cart") {
    const pc = o.pullC;
    cv.poly([X(0.38), Y(0.33), X(0.66), Y(0.33), X(0.63), Y(0.07), X(0.41), Y(0.07)], pc, dark(pc, 0.25));
    cv.poly([X(0.37), Y(0.35), X(0.67), Y(0.35), X(0.67), Y(0.32), X(0.37), Y(0.32)], dark(pc, 0.3));
    cv.poly([X(0.42), Y(0.43), X(0.53), Y(0.43), X(0.53), Y(0.34), X(0.42), Y(0.34)], METAL, dark(METAL, 0.25));
    for (const wx of [0.43, 0.61]) cv.disc(X(wx), Y(0.035), 0.035 * s, 0.035 * s, TYRE);
    spans.push(X(0.38), X(0.66));
  }
  let collar: number[] = [];
  if (o.pull === "dog") {
    const d = o.dogSize;
    const dc = o.pullC;
    const cx = X(0.48 + 0.2 * d);
    const sh = 0.2 * d;
    const by = Y(sh) + (walk ? Math.abs(Math.sin(ph * 2)) * 0.008 * s : 0);
    const legLen = sh * s;
    const dogLeg = (x: number, p: number, isFar: boolean) => {
      const a = walk ? 0.45 * Math.sin(p) : 0;
      const col = isFar ? dark(dc, 0.25) : dc;
      cv.limb(x, by, x + Math.sin(a) * legLen, G - 0.012 * s, 0.022 * d * s, col, dark(col, 0.2));
    };
    const fx = cx + 0.1 * d * s;
    const bx = cx - 0.1 * d * s;
    dogLeg(fx - 1, ph * 2 + Math.PI, true);
    dogLeg(bx - 1, ph * 2, true);
    const wag = walk ? Math.sin(ph * 4) * 0.03 * s : 0.02 * s;
    cv.limb(bx - 0.03 * d * s, by - 0.01 * s, bx - 0.09 * d * s, by - 0.09 * d * s + wag, 0.015 * d * s, dc, dark(dc, 0.2));
    cv.limb(bx - 0.02 * d * s, by, fx + 0.02 * d * s, by - 0.01 * s, 0.055 * d * s, dc, dark(dc, 0.22));
    if (dc === DOGS[3]) cv.disc(cx - 0.02 * d * s, by - 0.02 * d * s, 0.04 * d * s, 0.035 * d * s, hex("#6b4226"));
    dogLeg(fx + 1, ph * 2, false);
    dogLeg(bx + 1, ph * 2 + Math.PI, false);
    const hdx = fx + 0.08 * d * s;
    const hdy = by - 0.07 * d * s;
    cv.limb(fx + 0.01 * d * s, by - 0.02 * d * s, hdx, hdy, 0.035 * d * s, dc);
    cv.disc(hdx, hdy, 0.045 * d * s, 0.045 * d * s, dc, dark(dc, 0.2));
    cv.limb(hdx, hdy + 0.005 * s, hdx + 0.065 * d * s, hdy + 0.02 * d * s, 0.024 * d * s, dc, dark(dc, 0.2));
    cv.dot(hdx + 0.085 * d * s, hdy + 0.012 * d * s, INK);
    cv.limb(hdx - 0.02 * d * s, hdy - 0.025 * d * s, hdx - 0.035 * d * s, hdy + 0.03 * d * s, 0.018 * d * s, dark(dc, 0.35));
    cv.dot(hdx + 0.015 * d * s, hdy - 0.012 * d * s, INK);
    collar = [hdx - 0.03 * d * s, hdy + 0.04 * d * s];
    cv.limb(collar[0], collar[1] - 1, collar[0] + 0.01 * s, collar[1] - 0.04 * d * s, Math.max(0.6, 0.01 * s), o.pullC2);
    spans.push(Math.round(bx - 0.12 * d * s), Math.round(hdx + 0.09 * d * s));
  }
  let caseTop: number[] = [];
  if (o.pull === "suitcase") {
    const tilt = 0.42;
    const ux = Math.sin(tilt);
    const uy = -Math.cos(tilt);
    const sx = Math.cos(tilt);
    const sy = Math.sin(tilt);
    const bx = X(-0.47);
    const by = G - 0.03 * s;
    const ht = 0.36 * s;
    const wd = 0.2 * s;
    const b0 = [bx - (sx * wd) / 2, by - (sy * wd) / 2];
    const b1 = [bx + (sx * wd) / 2, by + (sy * wd) / 2];
    const pc = o.pullC;
    cv.poly([b0[0], b0[1], b1[0], b1[1], b1[0] + ux * ht, b1[1] + uy * ht, b0[0] + ux * ht, b0[1] + uy * ht], pc, dark(pc, 0.25));
    for (const f of [0.33, 0.66]) {
      const px = b0[0] + (b1[0] - b0[0]) * f;
      const py = b0[1] + (b1[1] - b0[1]) * f;
      cv.limb(px + ux * 0.03 * s, py + uy * 0.03 * s, px + ux * (ht - 0.03 * s), py + uy * (ht - 0.03 * s), 0.5, dark(pc, 0.2));
    }
    cv.disc(b0[0], b0[1], 0.026 * s, 0.026 * s, TYRE);
    caseTop = [bx + ux * ht, by + uy * ht];
    spans.push(Math.round(b0[0] - 0.03 * s), Math.round(b1[0] + ux * ht));
  }

  // ---- near arm and what's in the hand.
  if (o.held === "coffee" && !phoneUp) {
    const [, , wx, wy] = near;
    cv.poly([wx - 0.016 * s, wy - 0.06 * s, wx + 0.026 * s, wy - 0.06 * s, wx + 0.022 * s, wy + 0.008 * s, wx - 0.012 * s, wy + 0.008 * s], hex("#ece8de"), hex("#cfc9bb"));
    cv.poly([wx - 0.014 * s, wy - 0.035 * s, wx + 0.024 * s, wy - 0.035 * s, wx + 0.023 * s, wy - 0.012 * s, wx - 0.013 * s, wy - 0.012 * s], hex("#8a5a2b"));
  }
  drawArm(near, true);
  const [, , wx, wy] = near;
  if (phoneUp) {
    cv.poly([wx - 0.008 * s, wy - 0.055 * s, wx + 0.02 * s, wy - 0.055 * s, wx + 0.02 * s, wy + 0.004 * s, wx - 0.008 * s, wy + 0.004 * s], hex("#1e1e24"));
    cv.dot(wx + 0.01 * s, wy - 0.035 * s, SCREEN);
  } else if (o.held === "briefcase" || o.held === "toolbox") {
    const bw = 0.17 * s;
    const bh = (o.held === "toolbox" ? 0.1 : 0.12) * s;
    const t0 = wy + 0.015 * s;
    cv.poly([wx - bw / 2, t0, wx + bw / 2, t0, wx + bw / 2, t0 + bh, wx - bw / 2, t0 + bh], o.heldC, dark(o.heldC, 0.25));
    if (o.held === "toolbox") cv.poly([wx - bw / 2, t0, wx + bw / 2, t0, wx + bw / 2, t0 + 0.025 * s, wx - bw / 2, t0 + 0.025 * s], METAL);
  }

  if (ink) cv.outline();

  // ---- thin parts, drawn without outlines.
  const line = (x0: number, y0: number, x1: number, y1: number, col: RGB, r = 0.5) => cv.limb(x0, y0, x1, y1, Math.max(0.5, r), col);
  if (o.held === "cane" && !phoneUp) {
    const tip = X(0.27 - (walk ? 0.05 * Math.sin(ph) : 0));
    line(wx, wy, tip, G - 0.6, hex("#4a2e1c"), 0.012 * s);
    line(wx, wy - 0.01 * s, wx - 0.03 * s, wy - 0.005 * s, hex("#4a2e1c"), 0.012 * s);
  }
  if (o.pull === "dog" && collar.length) {
    const mx = (wx + collar[0]) / 2;
    const my = Math.max(wy, collar[1]) + 0.05 * s;
    let px = wx;
    let py = wy;
    for (let i = 1; i <= 16; i++) {
      const t = i / 16;
      const qx = (1 - t) * (1 - t) * wx + 2 * (1 - t) * t * mx + t * t * collar[0];
      const qy = (1 - t) * (1 - t) * wy + 2 * (1 - t) * t * my + t * t * collar[1];
      line(px, py, qx, qy, dark(o.pullC2, 0.3));
      px = qx;
      py = qy;
    }
  }
  if (o.pull === "suitcase" && caseTop.length) line(caseTop[0], caseTop[1], wx, wy, METAL, 0.008 * s);
  if (o.pull === "stroller") {
    const fc = hex("#3a3d44");
    line(wx, wy, X(0.4), Y(0.47), fc, 0.012 * s);
    line(X(0.45), Y(0.3), X(0.43), Y(0.07), fc);
    line(X(0.65), Y(0.3), X(0.68), Y(0.07), fc);
    for (const cx of [0.43, 0.68]) {
      const a = ph + cx * 9;
      const R = 0.045 * s;
      line(X(cx) - Math.cos(a) * R, Y(0.065) - Math.sin(a) * R, X(cx) + Math.cos(a) * R, Y(0.065) + Math.sin(a) * R, METAL);
    }
  }
  if (o.pull === "cart") {
    line(wx, wy, X(0.4), Y(0.33), METAL, 0.01 * s);
    line(X(0.6), Y(0.3), X(0.54), Y(0.9), hex("#3a7bd5"), 0.01 * s);
  }
  if (o.pull === "bike") {
    // Walked on the far side, so it sits behind everything already drawn.
    cv.under = true;
    const fc = o.pullC;
    const R = 0.17 * s;
    const rw = [X(-0.31), G - R];
    const fw = [X(0.32), G - R];
    const bb = [X(-0.02), G - 0.15 * s];
    const seat = [X(-0.1), Y(0.5)];
    const head = [X(0.25), Y(0.46)];
    const fr2 = 0.014 * s;
    line(bb[0], bb[1], seat[0], seat[1], fc, fr2);
    line(seat[0], seat[1], head[0], head[1], fc, fr2);
    line(bb[0], bb[1], head[0], head[1] + 0.06 * s, fc, fr2);
    line(head[0], head[1], fw[0], fw[1], fc, fr2);
    line(bb[0], bb[1], rw[0], rw[1], fc, fr2);
    line(seat[0], seat[1], rw[0], rw[1], fc, fr2);
    line(seat[0] - 0.04 * s, seat[1] - 0.02 * s, seat[0] + 0.04 * s, seat[1] - 0.02 * s, INK, 0.012 * s);
    line(head[0], head[1], X(0.25), Y(0.6), METAL, fr2);
    line(X(0.22), Y(0.6), X(0.3), Y(0.6), INK, 0.012 * s);
    const ca = ph;
    line(bb[0] - Math.cos(ca) * 0.05 * s, bb[1] - Math.sin(ca) * 0.05 * s, bb[0] + Math.cos(ca) * 0.05 * s, bb[1] + Math.sin(ca) * 0.05 * s, METAL);
    for (const [cx, cy] of [rw, fw]) {
      const tyre = Math.max(1.2, 0.03 * s);
      for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
        for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d <= R && d >= R - tyre) cv.dot(x, y, TYRE);
        }
      }
      for (let i = 0; i < 3; i++) {
        const a = ph / 2 + (i * Math.PI) / 3;
        const rr = R - tyre;
        line(cx - Math.cos(a) * rr, cy - Math.sin(a) * rr, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, METAL);
      }
      cv.disc(cx, cy, 0.8, 0.8, METAL);
    }
    cv.under = false;
    spans.push(Math.round(rw[0] - R * 0.7), Math.round(rw[0] + R * 0.7), Math.round(fw[0] - R * 0.7), Math.round(fw[0] + R * 0.7));
  }

  // Crop to what was drawn, keeping the ground row at the bottom.
  let x0 = CW;
  let x1 = -1;
  let y0 = CH - 1;
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      if (!cv.px[y * CW + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
    }
  }
  if (x1 < x0) {
    x0 = ox;
    x1 = ox;
  }
  const w = x1 - x0 + 1;
  const h = CH - y0;
  const px = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) px.set(cv.px.subarray((y + y0) * CW + x0, (y + y0) * CW + x1 + 1), y * w);
  const shadows: number[] = [];
  for (let i = 0; i < spans.length; i += 2) {
    const a = Math.max(0, Math.round(spans[i]) - x0);
    const b = Math.min(w - 1, Math.round(spans[i + 1]) - x0);
    if (b > a) shadows.push(a, b);
  }
  return { w, h, px, ox: ox - x0, shadows };
}

/** A soft dithered patch of shade on the platform, columns x0..x1 on row y. */
function shadow(v: View, x0: number, x1: number, y: number) {
  const cx = (x0 + x1 + 1) / 2;
  const hw = (x1 - x0 + 1) / 2;
  for (let dy = -1; dy <= 1; dy++) {
    const yy = y + dy;
    if (yy < 0 || yy >= v.H) continue;
    for (let xx = Math.max(0, x0); xx <= Math.min(v.W - 1, x1); xx++) {
      const t = 1 - ((xx + 0.5 - cx) / hw) ** 2 - (dy / 1.6) ** 2;
      if (t * 1.4 <= bayer(xx, yy)) continue;
      const i = yy * v.W + xx;
      const c = v.buf[i];
      const r = (c & 255) * 0.74;
      const gg = ((c >>> 8) & 255) * 0.74;
      const b = ((c >>> 16) & 255) * 0.74;
      v.buf[i] = ((255 << 24) | (b << 16) | (gg << 8) | r) >>> 0;
    }
  }
}

// ---------------------------------------------------------------- crowd

/** An average adult's height as a share of the machine's (3 m machine, 1.8 m person). */
const BODY = 0.6;
/** World units walked to cross the platform's full depth. */
const DEPTH_U = 30;
/** From spawn, by when everyone should be gone (the train clears about 2 s in). */
const CLEAR_BY = 20;

/**
 * Feet rows people walk between: in front of the machine, bench, signs and lamp
 * (which stand against the rear railing) and behind the yellow line.
 */
function band(a: Anchor): [number, number] {
  const top = a.gy + 3 * a.u;
  return [top, Math.max(top + 1, levels(a).frontY - 8 * a.u)];
}

const OUT = 0;
const MILL = 1;
const PAUSE = 2;
const LEAVE = 3;

interface Person {
  seed: number;
  look: Look;
  /** World units from the machine centre. */
  x: number;
  /** 0 at the back of the platform to 1 at the front. */
  depth: number;
  /** The depth they settle into; sets their size. */
  lane: number;
  face: number;
  exit: number;
  /** Walk cycle, 0 to 1. */
  phase: number;
  moving: boolean;
  /** Speed last frame, world units per second. */
  vel: number;
  appear: number;
  state: number;
  tx: number;
  td: number;
  /** Seconds of a brief stop on the way out (0 for none). */
  pause: number;
  /** When that stop starts; 0 until they head for the exit. */
  pauseAt: number;
  until: number;
  /** Weight shifted to the other foot while standing. */
  alt: boolean;
  phone: boolean;
  weave: number;
  wf: number;
  lead: Person | null;
  offX: number;
  offD: number;
  gone: boolean;
}

/** People who got off the train, spreading out and walking off either side. */
export class Crowd {
  private people: Person[] = [];
  private order: Person[] = [];
  private cache = new Map<string, Fig>();
  private born = 0;
  private released = false;
  private deadline = 0;
  private hurry = -1;
  private last = 0;
  // The last view, so spawn() can tell which doors are on screen.
  private cx = 240;
  private u = 0.8;
  private W = 480;
  private hu = 100;

  spawn(doors: number[], clock: number) {
    const r = rng(Math.floor(clock * 1000) + 7);
    this.cache.clear();
    this.people = [];
    this.born = clock;
    this.released = false;
    this.deadline = clock + CLEAR_BY;
    this.hurry = -1;
    this.last = clock;
    const { cx, u, W, hu } = this;
    const sx = (x: number) => cx + x * u;
    let open = doors.filter((d) => sx(d) > W * 0.03 && sx(d) < W * 0.97);
    if (!open.length) open = [...doors].sort((p, q) => Math.abs(sx(p) - W / 2) - Math.abs(sx(q) - W / 2)).slice(0, 2);
    const queue = new Map<number, number>();
    const n = Math.round((45 + r() * 35) * Math.max(0.45, Math.min(1, W / 480)));
    const make = (door: number, kind?: Kind): Person => {
      const seed = Math.floor(r() * 1e9);
      const look = makeLook(seed, kind);
      const q = queue.get(door) ?? 0;
      queue.set(door, q + 1);
      const x = door + (r() - 0.5) * 6;
      const nearSide = sx(x) < W / 2 ? -1 : 1;
      const slow = look.gait === "shuffle" || look.pull === "cart";
      const exit = !slow && r() < 0.3 ? -nearSide : nearSide;
      const lane = 0.04 + r() * 0.86;
      return {
        seed,
        look,
        x,
        depth: 0.97,
        lane,
        face: exit,
        exit,
        phase: r(),
        moving: false,
        vel: 0,
        appear: clock + 0.05 + Math.min(1.8, q * 0.13 + r() * 0.15),
        state: OUT,
        tx: x + (r() - 0.3) * exit * 0.9 * hu,
        td: lane,
        pause: r() < 0.25 ? 0.7 + r() * 0.7 : 0,
        pauseAt: 0,
        until: 0,
        alt: false,
        phone: look.held === "phone" || r() < 0.55,
        weave: 0.03 + r() * 0.1,
        wf: 0.3 + r() * 0.6,
        lead: null,
        offX: 0,
        offD: 0,
        gone: false,
      };
    };
    while (this.people.length < n) {
      const door = open[Math.floor(r() * open.length)];
      const lead = make(door);
      this.people.push(lead);
      const size = lead.look.gait === "walk" && !lead.look.pull ? (r() < 0.16 ? 2 : r() < 0.05 ? 3 : 1) : 1;
      for (let i = 1; i < size; i++) {
        const f = make(door, COMPANIONS[Math.floor(r() * COMPANIONS.length)]);
        f.look.held = f.look.held === "phone" ? "coffee" : f.look.held;
        f.look.k = lead.look.k;
        f.appear = lead.appear + 0.15 + r() * 0.3;
        f.lead = lead;
        f.offX = i === 1 ? 3 + r() * 4 : 12 + r() * 6;
        f.offD = i === 1 ? (r() < 0.5 ? -0.13 : 0.13) : 0.04;
        this.people.push(f);
      }
    }
  }

  /** The user is back: everyone hurries off within a couple of seconds. */
  rush(clock: number) {
    if (this.hurry >= 0) return;
    this.hurry = clock;
    this.released = true;
    this.deadline = clock + 1.8;
    this.people = this.people.filter((p) => clock >= p.appear);
    for (const p of this.people) {
      p.lead = null;
      p.state = LEAVE;
      p.exit = this.cx + p.x * this.u < this.W / 2 ? -1 : 1;
    }
  }

  /** The train has cleared: those milling about head for the exits. */
  release(clock: number) {
    if (this.released) return;
    this.released = true;
    this.deadline = Math.max(this.deadline, clock + 15);
  }

  get empty() {
    return this.people.length === 0;
  }

  private seek(p: Person, tx: number, td: number, v: number, dt: number) {
    const dx = tx - p.x;
    const dd = (td - p.depth) * DEPTH_U;
    const d = Math.hypot(dx, dd);
    if (d < 1e-3) return 0;
    const st = Math.min(d, v * dt);
    p.x += (dx / d) * st;
    p.depth += (dd / d) * (st / DEPTH_U);
    return st;
  }

  /** Moves everyone on; removes those who have fully left the screen. */
  step(clock: number, a: Anchor, W: number) {
    const dt = Math.min(0.1, Math.max(0, clock - this.last));
    this.last = clock;
    this.cx = a.cx;
    this.u = a.u;
    this.W = W;
    const hu = (a.mh * BODY) / a.u;
    this.hu = hu;
    // Should the train never report clearing, don't keep people waiting for it.
    if (!this.released && clock - this.born > 5) this.release(clock);
    const rushing = this.hurry >= 0;
    const edgeL = -a.cx / a.u;
    const edgeR = (W - a.cx) / a.u;
    for (const p of this.people) {
      if (clock < p.appear) continue;
      const sp = p.look.k * hu * p.look.tall * 0.85;
      let dist = 0;
      if (p.lead?.gone) {
        p.exit = p.lead.exit;
        p.lead = null;
        p.state = LEAVE;
      }
      const l = p.lead;
      if (l) {
        // Keep step with whoever they're travelling with.
        const tx = l.x - l.face * p.offX;
        const td = Math.max(0.02, Math.min(0.98, l.depth + p.offD));
        dist = this.seek(p, tx, td, Math.max(sp, l.vel * 1.2), dt);
        p.face = l.face;
        p.exit = l.exit;
        p.state = l.state;
      } else if (p.state === OUT || p.state === MILL) {
        dist = this.seek(p, p.tx, p.td, sp * (p.state === OUT ? 0.8 : 0.6), dt);
        if (Math.abs(p.tx - p.x) > 1.5) p.face = Math.sign(p.tx - p.x);
        const there = Math.abs(p.tx - p.x) < 1 && Math.abs(p.td - p.depth) < 0.03;
        if (!p.until) p.until = clock + 4;
        if (this.released) p.state = LEAVE;
        else if (there || (p.until > 0 && clock > p.until)) {
          // The train is still going: keep drifting along toward the exit side, never standing.
          p.state = MILL;
          const q = Math.sin(clock * 3.1 + p.seed);
          p.tx = p.x + p.exit * (0.15 + 0.15 * Math.abs(q)) * hu;
          p.td = Math.max(0.03, Math.min(0.95, p.lane + q * 0.15));
          p.until = clock + 2;
        }
      } else if (p.state === PAUSE) {
        // A short stop: weight shifts, and anyone not on their phone glances back and forth.
        if (!p.phone) p.face = clock > p.until - 0.3 || Math.floor((p.until - clock) / 0.35) % 2 ? p.exit : -p.exit;
        if (clock >= p.until || rushing) p.state = LEAVE;
      } else {
        if (!p.pauseAt) p.pauseAt = clock + 0.8 + (p.seed % 100) / 45;
        if (p.pause > 0 && !rushing && clock >= p.pauseAt) {
          p.state = PAUSE;
          p.until = clock + p.pause;
          p.pause = 0;
        }
        p.face = p.exit;
        const edge = p.exit < 0 ? edgeL - 1.3 * hu : edgeR + 1.3 * hu;
        const time = Math.max(rushing ? 0.2 : 2.5, this.deadline - clock);
        const v = Math.max(sp * (1 + 0.08 * Math.sin(clock * 0.7 + p.seed)), Math.abs(edge - p.x) / time);
        const wt = Math.max(0.02, Math.min(0.97, p.lane + p.weave * Math.sin(clock * p.wf + p.seed)));
        p.depth += Math.max(-0.12 * dt, Math.min(0.12 * dt, wt - p.depth));
        p.x += p.exit * v * dt;
        dist = v * dt;
      }
      p.vel = dt > 0 ? dist / dt : 0;
      p.moving = p.vel > 0.03 * hu;
      p.alt = Math.floor(clock * 2.2 + (p.seed % 7)) % 2 === 1;
      const stride = GAIT[p.look.gait].stride * hu * p.look.tall;
      p.phase = (p.phase + Math.min(dist / stride, dt * 3)) % 1;
    }
    const [top, bot] = band(a);
    const clearOf = Math.min(1, (a.gy + 4 * a.u - top) / Math.max(1, bot - top));
    this.people = this.people.filter((p) => {
      if (clock < p.appear) return true;
      const f = this.figure(p, a);
      // Passing the machine: keep clearly in front of it, never through it.
      if (f.x <= a.mx + a.mw + 2 * a.u && f.x + f.s.w >= a.mx - 2 * a.u) p.depth = Math.max(p.depth, clearOf);
      if (f.x <= W && f.x + f.s.w >= 0) return true;
      p.gone = true;
      return false;
    });
    this.order = [...this.people].sort((p, q) => p.depth - q.depth || p.x - q.x);
  }

  /** The sprite for someone right now, and its left edge on screen. */
  private figure(p: Person, a: Anchor) {
    const h = Math.max(10, Math.round(a.mh * BODY * p.look.tall * (0.88 + 0.2 * p.lane)));
    let frame: number;
    if (p.moving) frame = Math.floor(p.phase * N) % N;
    else frame = (p.look.held === "phone" || (p.state === PAUSE && p.phone) ? PHONE_IDLE : IDLE) + (p.alt ? SHIFT : 0);
    const key = `${p.seed}:${h}:${frame}`;
    let s = this.cache.get(key);
    if (!s) {
      if (this.cache.size > 2500) this.cache.clear();
      s = paint(p.look, h, frame);
      this.cache.set(key, s);
    }
    const sx = Math.round(a.cx + p.x * a.u);
    const flip = p.face < 0;
    return { s, x: flip ? sx - (s.w - 1 - s.ox) : sx - s.ox, flip };
  }

  /** Draws everyone; they all stand in front of the machine, so only the `front` pass draws. */
  draw(v: View, a: Anchor, front: boolean) {
    if (!front) return;
    const [top, bot] = band(a);
    for (const p of this.order) {
      if (v.clock < p.appear || p.gone) continue;
      const feet = Math.round(top + (bot - top) * p.depth);
      const { s, x, flip } = this.figure(p, a);
      for (let i = 0; i < s.shadows.length; i += 2) {
        const x0 = flip ? s.w - 1 - s.shadows[i + 1] : s.shadows[i];
        const x1 = flip ? s.w - 1 - s.shadows[i] : s.shadows[i + 1];
        shadow(v, x + x0, x + x1, feet);
      }
      blitSprite(v.g, s, x, feet - s.h + 1, flip);
    }
  }
}
