// The "titled box" look of a text box (Free question → Templates): its first paragraph, the question, on a band at the top, in bold; the
// context under it. One colour (the box's border) makes the line round the box and under the band, and a light shade of it fills the band.
import { lighten } from "./headingDesigns";
import type { TextboxBlock } from "./types";

/** The colour a titled box starts in (the "Original" of its colour dots). */
export const TITLED_COLOR = "#a3a3a3";
export const TITLED_RADIUS = 6;

export const isTitled = (b: Pick<TextboxBlock, "look">) => b.look === "titled";

/** The colour of a titled box: its border, else the one it starts in. */
export const titledColor = (b: Pick<TextboxBlock, "border">) => b.border ?? TITLED_COLOR;

/** The fill of a titled box's band: a light shade of its colour. */
export const bandFill = (b: Pick<TextboxBlock, "border">) => bandOf(titledColor(b));

/** The band's fill for a colour (missing = the one a titled box starts in). */
export const bandOf = (color: string | undefined) => lighten(color ?? TITLED_COLOR, 0.75);
