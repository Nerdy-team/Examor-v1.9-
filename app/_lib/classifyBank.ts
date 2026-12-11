// The box of words of Sort into groups, typed right on the page ("pomme / chou / poire"): each word keeps its category while it is edited,
// a new word has none (ClassifyBlock.extra: it is printed in the box, a trap) until the teacher gives it one (the chips under the box).
import { plainText } from "./richText";
import type { ClassifyBlock } from "./types";

/** A word of the box and its category (-1: none). */
export interface BankWord {
  text: string;
  g: number;
}

const clean = (w: string) => plainText(w).trim().replace(/ +/g, " ");

/** The words of the box in a steady order: the categories' words, then the words of no category. */
export function bankWords(b: Pick<ClassifyBlock, "groups" | "extra">): BankWord[] {
  const words = b.groups.flatMap((grp, g) => grp.items.map((w) => ({ text: clean(w), g })));
  return [...words, ...(b.extra ?? []).map((w) => ({ text: clean(w), g: -1 }))].filter((w) => w.text);
}

export const bankText = (words: BankWord[]) => words.map((w) => w.text).join(" / ");

/** The words of a typed box: "/" between them. */
export const splitBank = (v: string) => plainText(v).split("/").map(clean).filter(Boolean);

/** The words just typed with their categories, from the words before: a word edited where it was keeps its category (as many words as
 * before); else the words that did not change keep theirs, and the new ones have none. */
export function reconcileBank(prev: BankWord[], next: string[]): BankWord[] {
  if (next.length === prev.length) return next.map((text, i) => ({ text, g: prev[i].g }));
  // the longest run of words in common, in order (LCS)
  const n = prev.length;
  const m = next.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = prev[i].text === next[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: BankWord[] = next.map((text) => ({ text, g: -1 }));
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (prev[i].text === next[j]) {
      out[j].g = prev[i].g;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/** What the words of the box write in the block: each category's words (its name kept), the others as words of no category. */
export function bankPatch(b: Pick<ClassifyBlock, "groups">, words: BankWord[]): Partial<ClassifyBlock> {
  const groups = b.groups.map((grp, g) => ({ ...grp, items: words.filter((w) => w.g === g).map((w) => w.text) }));
  const extra = words.filter((w) => w.g < 0 || w.g >= b.groups.length).map((w) => w.text);
  return { groups, extra: extra.length ? extra : undefined };
}
