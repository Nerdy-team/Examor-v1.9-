// The answer styles of "Put in order" (Put in order → Templates, OrderBlock.look): how a list of items is ranked by the student, and how
// the words of a sentence are shown.
import { optionLabel } from "./i18n";
import type { Lang, OrderBlock, OrderLook } from "./types";

/** A look as shown: the list looks, and the two of a sentence ("slashes" is a sentence with no look). */
export type OrderShown = OrderLook | "slashes";

export const LIST_LOOKS: OrderLook[] = ["box", "boxEnd", "circle", "brackets", "dots", "table", "chain"];
export const SENTENCE_LOOKS: OrderShown[] = ["slashes", "tiles"];

/** The look the block is drawn in: a look that belongs to the other kind (a list kept "tiles") reads as that kind's first look. */
export function orderLook(b: Pick<OrderBlock, "style" | "look">): OrderShown {
  if (b.style === "sentence") return b.look === "tiles" ? "tiles" : "slashes";
  return b.look && b.look !== "tiles" ? b.look : "box";
}

/** The letter of the item printed at row `r` ("letters and arrows"): A, B, C… (أ، ب، ج… in Arabic). */
export const chainLetter = (r: number, lang: Lang) => optionLabel(r, lang);
