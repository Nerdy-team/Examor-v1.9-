// The answer styles of Sort into groups (Sort into groups → Templates, ClassifyBlock.look), and the words of the question in the mixed order
// the paper prints them (the box of words, the numbered list, the rows of a table of ticks…).
import { plainText } from "./richText";
import { shuffled } from "./shuffle";
import type { ClassifyBlock, ClassifyLook } from "./types";

export const classifyLook = (b: Pick<ClassifyBlock, "look">): ClassifyLook => b.look ?? "table";

/** Looks that print the box of words (the others list the words themselves). */
export const BANK_LOOKS: ClassifyLook[] = ["table", "boxes"];

/** A word of the question, as printed (`g`: the category it belongs to). */
export interface ClassifyWord {
  text: string;
  g: number;
}

/** The words of all categories, mixed up the same way every time for this block (the same order as its box of words). */
export function classifyWords(b: Pick<ClassifyBlock, "groups" | "id" | "extra">): ClassifyWord[] {
  // (the words of no category too, g -1: traps)
  const all = [...b.groups.flatMap((grp, g) => grp.items.map((w) => ({ w, g }))), ...(b.extra ?? []).map((w) => ({ w, g: -1 }))];
  const words = all.map(({ w, g }) => ({ text: plainText(w).trim().replace(/ +/g, " "), g })).filter((w) => w.text);
  return shuffled(words, b.id);
}

/** The numbers (as printed in the numbered list) of the words of category `g`: "1, 4". */
export function wordNumbers(b: Pick<ClassifyBlock, "groups" | "id" | "extra">, g: number, comma = ", "): string {
  return classifyWords(b)
    .map((w, k) => (w.g === g ? String(k + 1) : ""))
    .filter(Boolean)
    .join(comma);
}
