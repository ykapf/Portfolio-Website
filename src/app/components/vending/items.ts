/**
 * What's in the vending machine. Rows A to D, columns 1 to 5, like a real machine.
 * A slot with an `href` vends and opens it. Slots without one are empty coils (SOLD OUT if
 * typed on the keypad), except STUCK, a snack left hanging off its coil that can't be picked.
 * `#section` scrolls the page, `/path` routes in the site, anything else opens a new tab.
 */

import { GITHUB_URL, LINKEDIN_URL } from "../pixel-desktop/ui";

/** Crisps, can, lemon-lime soda can, box, app-icon tile box, chocolate bar, wide chocolate slab, bottle, popcorn, sweets pouch. */
export type Shape = "bag" | "can" | "soda" | "box" | "tiles" | "bar" | "slab" | "bottle" | "popcorn" | "candy";

export interface VendItem {
  code: string;
  name: string;
  href?: string;
  shape: Shape;
  /** Packet colour. */
  color: string;
  /** Label and stripe colour. */
  ink: string;
  /** Jammed half off its coil: drawn hanging, never vends. */
  stuck?: boolean;
}

/** The one slot with a snack jammed on its coil. */
export const STUCK = "C3";

export const ROWS = ["A", "B", "C", "D"] as const;
export const COLS = [1, 2, 3, 4, 5] as const;

// Spread out with empty coils between them.
const PROJECTS: Record<string, Omit<VendItem, "code">> = {
  A1: { name: "GTA Radio", href: "#gta-radio", shape: "bag", color: "#e3141b", ink: "#1a1a1a" },
  A3: { name: "Media", href: "#media", shape: "popcorn", color: "#e62117", ink: "#1a1a1a" },
  A5: { name: "Kaplan", href: "https://www.kaplanconstruction.co.uk", shape: "slab", color: "#4b1d8f", ink: "#f2d27a" },
  B2: { name: "YKAPF 95", href: "#pixel-desktop", shape: "soda", color: "#008080", ink: "#ffffff" },
  B4: { name: "Racer", href: "#pixel-hero", shape: "bottle", color: "#3b1f14", ink: "#d6202b" },
  C1: { name: "Manhattan", href: "https://www.manhattan-events.co.uk/", shape: "candy", color: "#ffcd28", ink: "#5b3a1e" },
  C5: { name: "GitHub", href: GITHUB_URL, shape: "bar", color: "#5b3a1e", ink: "#2f6fd6" },
  D1: { name: "Diskli", href: "#diskli", shape: "tiles", color: "#1c1c22", ink: "#a96cf2" },
  D5: { name: "lobbv", href: "https://www.lobbv.com", shape: "box", color: "#ffd23d", ink: "#111111" },
  D3: { name: "LinkedIn", href: LINKEDIN_URL, shape: "can", color: "#0b3c9e", ink: "#ffffff" },
  // D4: { name: "Big Hunt 2", href: "#big-hunt-2", shape: "bag", color: "#c026d3", ink: "#ffffff" },
};

/** Filler stock for slots without a project yet, so the machine never looks empty. */
const FILLER: { shape: Shape; color: string; ink: string }[] = [
  { shape: "bar", color: "#5b3a29", ink: "#ffd27a" },
  { shape: "bag", color: "#ffd400", ink: "#c0392b" },
  { shape: "can", color: "#7b2cbf", ink: "#ffffff" },
  { shape: "bar", color: "#c1121f", ink: "#ffffff" },
  { shape: "bag", color: "#3a86ff", ink: "#ffffff" },
  { shape: "box", color: "#f4a261", ink: "#3d1f00" },
  { shape: "can", color: "#e9c46a", ink: "#264653" },
  { shape: "bag", color: "#2a9d8f", ink: "#ffffff" },
  { shape: "bar", color: "#ff006e", ink: "#ffffff" },
  { shape: "bag", color: "#8ac926", ink: "#1b3a00" },
  { shape: "can", color: "#ef476f", ink: "#ffffff" },
  { shape: "box", color: "#118ab2", ink: "#ffffff" },
];

export const ITEMS: VendItem[] = ROWS.flatMap((row, r) =>
  COLS.map((col, c) => {
    const code = `${row}${col}`;
    const project = PROJECTS[code];
    if (project) return { code, ...project };
    const fill = FILLER[(r * COLS.length + c) % FILLER.length];
    if (code === STUCK) return { code, name: "Stuck", shape: "bag", color: "#1f5fc4", ink: "#c0392b", stuck: true };
    return { code, name: "Sold out", ...fill };
  }),
);

export const itemByCode = (code: string) => ITEMS.find((i) => i.code === code);
