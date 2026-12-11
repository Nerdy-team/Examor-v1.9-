// Matching: two columns of items that may differ in length, and the links between them (an item may go with several of the other column).
// Every reader goes through matchSides, which also reads the `pairs` of older files; every change writes left / right / links (and drops
// `pairs`).
import { fixOrder, mixedOrder } from "./shuffle";
import type { MatchBlock, MatchLook } from "./types";

export interface MatchSides {
  left: string[];
  right: string[];
  links: [number, number][]; // [left index, right index]
}

export const MAX_MATCH = 12; // items a column

/** The two columns and the links of a matching question (older files: its pairs, row i linked to row i). */
export function matchSides(b: Pick<MatchBlock, "pairs" | "left" | "right" | "links">): MatchSides {
  if (b.left || b.right) {
    const left = b.left ?? [];
    const right = b.right ?? [];
    const links = (b.links ?? []).filter(([l, r]) => l >= 0 && l < left.length && r >= 0 && r < right.length);
    return { left, right, links };
  }
  const pairs = b.pairs ?? [];
  return { left: pairs.map((p) => p.left), right: pairs.map((p) => p.right), links: pairs.map((_, i): [number, number] => [i, i]) };
}

/** What a change writes: the columns and links, no more `pairs`. */
export const sidesPatch = (s: MatchSides): Partial<MatchBlock> => ({ left: s.left, right: s.right, links: s.links, pairs: undefined });

export const matchLook = (b: Pick<MatchBlock, "look">): MatchLook => b.look ?? "dots";

/** The letter of the right item printed at row `r`: a, b, c… (in both languages, as the paper always printed them). */
export const rightLetter = (r: number) => String.fromCharCode(97 + r);

/** The printed order of the right column. */
export const rightOrder = (b: MatchBlock) => fixOrder(b.order, matchSides(b).right.length);

/** The right items (indexes) linked to left item `l`, in printed order. */
export function linkedRights(b: MatchBlock, l: number): number[] {
  const order = rightOrder(b);
  return matchSides(b)
    .links.filter(([x]) => x === l)
    .map(([, r]) => r)
    .sort((a, c) => order.indexOf(a) - order.indexOf(c));
}

/** The letters (as printed) left item `l` goes with: "a", "c, d". */
export function linkedLetters(b: MatchBlock, l: number, comma = ", "): string {
  const order = rightOrder(b);
  return linkedRights(b, l)
    .map((r) => rightLetter(order.indexOf(r)))
    .join(comma);
}

/** Adds or removes the link between left item `l` and right item `r`. */
export function toggleLink(b: MatchBlock, l: number, r: number): Partial<MatchBlock> {
  const s = matchSides(b);
  const has = s.links.some(([x, y]) => x === l && y === r);
  const links = has ? s.links.filter(([x, y]) => !(x === l && y === r)) : [...s.links, [l, r] as [number, number]];
  return sidesPatch({ ...s, links });
}

// The printed order with a new right item at `at` put somewhere at random, or without item `i`.
function orderWithNew(order: number[], n: number, at: number): number[] {
  const kept = fixOrder(order, n).map((k) => (k >= at ? k + 1 : k));
  kept.splice(Math.floor(Math.random() * (kept.length + 1)), 0, at);
  return kept;
}
const orderWithout = (order: number[], n: number, i: number) =>
  fixOrder(order, n)
    .filter((k) => k !== i)
    .map((k) => (k > i ? k - 1 : k));

const shift = (v: number, at: number) => (v >= at ? v + 1 : v);

/** A new pair: an item in each column, linked; the left one at `at`, the right one at the end of its column (printed somewhere mixed in). */
export function addPair(b: MatchBlock, at?: number): Partial<MatchBlock> {
  const s = matchSides(b);
  const l = Math.max(0, Math.min(at ?? s.left.length, s.left.length));
  const r = s.right.length;
  const left = [...s.left.slice(0, l), "", ...s.left.slice(l)];
  const links = s.links.map(([x, y]): [number, number] => [shift(x, l), y]);
  return { ...sidesPatch({ left, right: [...s.right, ""], links: [...links, [l, r]] }), order: orderWithNew(b.order, r, r) };
}

/** A new item in one column only, linked to nothing. */
export function addItem(b: MatchBlock, side: "left" | "right"): Partial<MatchBlock> {
  const s = matchSides(b);
  if (side === "left") return sidesPatch({ ...s, left: [...s.left, ""] });
  return { ...sidesPatch({ ...s, right: [...s.right, ""] }), order: orderWithNew(b.order, s.right.length, s.right.length) };
}

/** Removes an item of a column, with its links. */
export function removeItem(b: MatchBlock, side: "left" | "right", i: number): Partial<MatchBlock> {
  const s = matchSides(b);
  const drop = (v: number) => (v > i ? v - 1 : v);
  if (side === "left") {
    const links = s.links.filter(([x]) => x !== i).map(([x, y]): [number, number] => [drop(x), y]);
    return sidesPatch({ left: s.left.filter((_, k) => k !== i), right: s.right, links });
  }
  const links = s.links.filter(([, y]) => y !== i).map(([x, y]): [number, number] => [x, drop(y)]);
  return { ...sidesPatch({ left: s.left, right: s.right.filter((_, k) => k !== i), links }), order: orderWithout(b.order, s.right.length, i) };
}

/** Changes the words of an item. */
export function setItem(b: MatchBlock, side: "left" | "right", i: number, value: string): Partial<MatchBlock> {
  const s = matchSides(b);
  const list = [...s[side]];
  list[i] = value;
  return sidesPatch({ ...s, [side]: list });
}

/** Another version of the exam: the left column mixed (its links follow), the right one printed in a new order. */
export function permuteMatch(b: MatchBlock, random: () => number): MatchBlock {
  const s = matchSides(b);
  if (s.left.length < 2 && s.right.length < 2) return b;
  const perm = mixedOrder(s.left.length, random); // new row k shows old item perm[k]
  const left = perm.map((k) => s.left[k]);
  const links = s.links.map(([x, y]): [number, number] => [perm.indexOf(x), y]);
  return { ...b, ...sidesPatch({ left, right: s.right, links }), order: mixedOrder(s.right.length, random) };
}
