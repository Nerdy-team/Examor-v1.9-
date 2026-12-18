// The looks of a multiple choice question (Multiple choice → Templates): how its options are shown and answered (McqBlock.look), and how
// they are numbered (McqBlock.numbering). Both are picked apart, so any look goes with any numbering.
import { optionLabel } from "./i18n";
import type { Lang, McqBlock, McqLook, McqNumbering } from "./types";

/** Looks whose options sit in a shape the student colours (an oval, a frame, a pill), side by side. */
export const BOXED_LOOKS: McqLook[] = ["oval", "frame", "pill"];
/** Looks shown side by side: their template puts the options in columns. */
export const SIDE_BY_SIDE: McqLook[] = ["oval", "frame", "pill", "table"];

export const mcqLook = (b: Pick<McqBlock, "look">): McqLook => b.look ?? "simple";

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"];

/** What is written before an option: "a)" (French, the default: capitals were dropped), "أ)", "1)", "i)", "•", "–", or nothing. */
export function mcqLabel(numbering: McqNumbering | undefined, i: number, lang: Lang): string {
  switch (numbering ?? "letters") {
    case "letters":
      return `${lang === "ar" ? optionLabel(i, lang) : String.fromCharCode(97 + i)})`;
    case "upper":
      return `${String.fromCharCode(65 + i)})`;
    case "lower":
      return `${String.fromCharCode(97 + i)})`;
    case "number":
      return `${i + 1})`;
    case "roman":
      return `${ROMAN[i] ?? i + 1})`;
    case "bullet":
      return "•";
    case "dash":
      return "–";
    case "none":
      return "";
  }
}

/** Looks whose options are only their words, whatever the numbering: the ones in a shape or a cell. */
export const wordsOnly = (b: Pick<McqBlock, "look">) => SIDE_BY_SIDE.includes(mcqLook(b));

/** The option with what is written before it (only its words in a shape or a cell). */
export const mcqOptionText = (b: Pick<McqBlock, "numbering" | "look">, i: number, text: string, lang: Lang) => {
  const label = wordsOnly(b) ? "" : mcqLabel(b.numbering, i, lang);
  return label ? `${label}  ${text}` : text;
};

/** Whether the options are named on the paper (the answer key says "B : …"): not with bullets, dashes or no numbering, nor in a shape or a cell. */
export const namesOption = (b: Pick<McqBlock, "numbering" | "look">) => !wordsOnly(b) && !["bullet", "dash", "none"].includes(b.numbering ?? "letters");
