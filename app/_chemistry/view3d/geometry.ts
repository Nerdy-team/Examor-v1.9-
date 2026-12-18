// The 3D bench's shapes, worked out from the same mm specs and inner profiles the diagram uses (catalog/glass.ts,
// core/vessel.ts): glassware is turned (a lathe) from its inner radius at every height, its liquid is the same shape cut at
// the level, its graduations a strip that follows its outside. World units are cm (1 mm = 0.1).

import * as THREE from "three";
import { specOf } from "../catalog/glass";
import { brimOf, innerR, levelAt } from "../core/vessel";

/** mm → world units (cm) */
export const MM = 0.1;

/** the glass's thickness, mm */
export const WALL = 1.3;

/** the bottom and the brim of a piece of glassware's inside, mm from its bottom */
export function insideOf(kind: string): { floor: number; top: number } {
  return { floor: levelAt(kind, 0), top: levelAt(kind, brimOf(kind)) };
}

/** heights from a to b, about every `step` mm, both ends included */
function heights(a: number, b: number, step: number): number[] {
  const n = Math.max(1, Math.ceil((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

const glassCache = new Map<string, THREE.BufferGeometry>();

/** a smooth maximum of a and b: never below either, exactly the larger once they are k apart, rounding the corner
 *  where they cross (by k / 4 at most) */
const smoothMax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};

/** How a piece's glass is shaped beyond its inside (only the look: the inside, its volumes and levels are the profile's).
 *  An Erlenmeyer flask: its shoulder rounded where the cone meets the neck (the glass's inner face moves out a little
 *  there, so the liquid, drawn to the sharp profile, stays inside it), its heel rounded, a rolled lip at its brim. */
interface Finish {
  /** the glass's inner face at height y, mm (at least the profile's inner radius) */
  inner: (y: number) => number;
  /** the radius of the rounded heel, mm (0: a sharp corner) */
  heel: number;
  /** the radius of the rolled lip's bead, mm (0: a plain rounded rim) */
  lip: number;
}

const finishCache = new Map<string, Finish>();

function finishOf(kind: string): Finish {
  const hit = finishCache.get(kind);
  if (hit) return hit;
  const s = specOf(kind);
  const { floor, top } = insideOf(kind);
  const plain = (y: number) => innerR(kind, Math.min(top, Math.max(y, floor)));
  let f: Finish = { inner: plain, heel: 0, lip: 0 };
  if (s.family === "erlenmeyer") {
    // the cone's line (carried on past the shoulder) and the neck, joined by a smooth maximum
    const shoulder = s.h - (s.shape?.neckH ?? 35);
    const ya = floor;
    const yb = shoulder - 10;
    const ra = plain(ya);
    const slope = (plain(yb) - ra) / (yb - ya);
    const neck = plain(top);
    const round = Math.max(4, neck * 0.4);
    f = {
      inner: (y) => (y < floor ? ra : smoothMax(ra + slope * (y - ya), neck, round)),
      heel: 3,
      lip: WALL * 1.15,
    };
  }
  finishCache.set(kind, f);
  return f;
}

/** the glass's outer radius at a height, mm */
export function outerR(kind: string, y: number): number {
  return finishOf(kind).inner(y) + WALL;
}

/** The glass of a turned piece: its outside up from the bottom, the rim, its inside back down to the floor (closed there,
 *  or open at a tip: a burette, a pipette). mm. */
export function glassGeometry(kind: string): THREE.BufferGeometry {
  const hit = glassCache.get(kind);
  if (hit) return hit;
  const { floor, top } = insideOf(kind);
  const f = finishOf(kind);
  const open = floor < 0.05; // a tube open at its tip
  const pts: THREE.Vector2[] = [];
  const step = specOf(kind).h > 250 ? 2 : 1;
  const arc = (cx: number, cy: number, r: number, from: number, to: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
    }
  };
  if (!open) pts.push(new THREE.Vector2(0, 0));
  // the outside up: from its heel (rounded: a quarter round from the bottom up to the wall)
  const outTop = f.lip ? top - 2 * f.lip - 0.4 : top;
  if (f.heel && !open) {
    const R = outerR(kind, f.heel);
    arc(R - f.heel, f.heel, f.heel, -Math.PI / 2, 0, 8);
    for (const y of heights(f.heel, outTop, step).slice(1)) pts.push(new THREE.Vector2(outerR(kind, y), y));
  } else {
    for (const y of heights(0, outTop, step)) pts.push(new THREE.Vector2(outerR(kind, y), y));
  }
  let inFrom = top;
  if (f.lip) {
    // a rolled lip: a bead round the brim, from the outside over the top to the inside
    const b = f.lip;
    const cx = outerR(kind, top) - WALL + b;
    arc(cx + 0.2, top - b, b, -Math.PI / 2, Math.PI, 14);
    inFrom = top - b;
  } else {
    // the rim, a little rounded
    pts.push(new THREE.Vector2(innerR(kind, top) + WALL * 0.5, top + WALL * 0.4));
  }
  for (const y of heights(floor, inFrom, step).reverse()) pts.push(new THREE.Vector2(Math.max(0.2, f.inner(y)), y));
  if (!open) pts.push(new THREE.Vector2(0, floor));
  else pts.push(new THREE.Vector2(innerR(kind, 0) + WALL, 0));
  const g = new THREE.LatheGeometry(pts, f.lip ? 64 : 48);
  g.computeVertexNormals();
  glassCache.set(kind, g);
  return g;
}

/** how far a liquid climbs the glass at its edge (its meniscus), mm, and how fast the curve flattens toward the middle */
const MENISCUS = { rise: 1.6, reach: 1.8 };

/** the meniscus's curve at a level: from the wall (where it is highest) to the middle (its bottom, on the level), as
 *  (radius, height) points */
function meniscusCurve(kind: string, lv: number, inset: number): THREE.Vector2[] {
  const R = Math.max(0.05, innerR(kind, lv) - inset);
  const m = Math.min(MENISCUS.rise, R * 0.35);
  const n = 10;
  return Array.from({ length: n + 1 }, (_, k) => {
    const x = R * (1 - k / n);
    return new THREE.Vector2(x, lv + m * Math.exp(-(R - x) / MENISCUS.reach));
  });
}

/** The liquid inside, from a height up to a level (a layer over another: from its bottom), mm. Closed at both ends; its
 *  top curved up at the glass (a meniscus) unless `meniscus` is false (a layer under another, a tube upside down). The
 *  level is the meniscus's bottom, as it is read. */
export function liquidGeometry(kind: string, level: number, from?: number, meniscus = true): THREE.BufferGeometry | null {
  const { floor, top } = insideOf(kind);
  const lv = Math.min(level, top);
  const start = Math.max(floor, Math.min(from ?? floor, lv));
  if (lv - start < 0.05) return null;
  const inset = 0.15;
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, start)];
  for (const y of heights(start, lv, 1.5)) pts.push(new THREE.Vector2(Math.max(0.05, innerR(kind, y) - inset), y));
  if (meniscus && lv < top - 0.5) pts.push(...meniscusCurve(kind, lv, inset));
  else pts.push(new THREE.Vector2(0, lv));
  const g = new THREE.LatheGeometry(pts, 40);
  g.computeVertexNormals();
  return g;
}

/** A liquid's curved surface alone (to draw it a little darker: the line the eye reads a level on). */
export function meniscusGeometry(kind: string, level: number): THREE.BufferGeometry | null {
  const { floor, top } = insideOf(kind);
  if (level <= floor + 0.3 || level >= top - 0.5) return null;
  const pts = meniscusCurve(kind, level, 0.1).reverse();
  return new THREE.LatheGeometry(pts, 40);
}

const sleeveCache = new Map<string, THREE.BufferGeometry>();

/** how far round its front a piece's graduations reach, radians (thin tubes: further round, so the numbers fit) */
export const arcOf = (kind: string): number => {
  const f = specOf(kind).family;
  return f === "burette" || f === "pipetteGrad" ? 2.6 : 1.7;
};

/** the graduations' radius at a height, mm: just off the glass */
export function sleeveRadius(kind: string, y: number): number {
  return outerR(kind, y) + 0.12;
}

/** The front of a piece's outside, just off the glass, for its graduations: an arc facing the viewer (+z), its v along the
 *  height (v = y / h). */
export function sleeveGeometry(kind: string, arc = arcOf(kind)): THREE.BufferGeometry {
  const key = `${kind}|${arc}`;
  const hit = sleeveCache.get(key);
  if (hit) return hit;
  const h = specOf(kind).h;
  const pts = heights(0, h, 1).map((y) => new THREE.Vector2(sleeveRadius(kind, y), y));
  const g = new THREE.LatheGeometry(pts, 24, -arc / 2, arc);
  sleeveCache.set(key, g);
  return g;
}

/** a CSS colour ("rgb(r g b)", "rgb(r, g, b)", "#rrggbb") as a three.js colour, and how see-through a liquid of it looks */
export function colourOf(css: string): { color: THREE.Color; opacity: number } {
  const c = new THREE.Color();
  const nums = css.match(/\d+(\.\d+)?/g)?.map(Number);
  if (css.startsWith("#")) c.set(css);
  else if (nums && nums.length >= 3) c.setRGB(nums[0] / 255, nums[1] / 255, nums[2] / 255, THREE.SRGBColorSpace);
  else c.set("#cfe6f8");
  // clear, pale liquids are mostly see-through; strongly coloured ones much less
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl, THREE.SRGBColorSpace);
  const strength = Math.min(1, hsl.s * (1 - Math.abs(hsl.l - 0.5) * 1.2) * 1.6 + (1 - hsl.l) * 0.9);
  return { color: c, opacity: 0.32 + 0.5 * strength };
}
