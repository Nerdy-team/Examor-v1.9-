import type { Ctx, Feature } from "@/app/_features/core/types";
import { hasGallery } from "./galleries";
import { findRailFeature } from "./items";

// A feature has a Look tab only when there is something to choose there: a gallery of designs, or more than one model (a lone "Default"
// card is not a choice: Table, Equation, Text box, Separator go straight on the page).
export const hasLookChoices = (f: Feature | undefined) => !!f && (hasGallery(f.id) || (f.library?.templates?.length ?? 0) > 1);

// The Look tab is shown (and the right panel can be on it).
export const lookShown = (ctx: Ctx) => !!ctx.shell.templatesFor && hasLookChoices(findRailFeature(ctx.shell.templatesFor, ctx));

// The tab the right panel shows: Look only when it has something to choose.
export const onLook = (ctx: Ctx) => ctx.shell.rightTab === "templates" && lookShown(ctx);
