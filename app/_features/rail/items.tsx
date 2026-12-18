import { ClipboardCheck, FileText, FlaskConical, Image as ImageIcon, LibraryBig, Search, Shapes, SquareDashed } from "lucide-react";
import type { ReactNode } from "react";
import type { Ctx, Feature, Option, RailId } from "@/app/_features/core/types";
import { arabicGroup } from "@/app/_features/groups/group-arabic";
import { frenchGroup } from "@/app/_features/groups/group-french";
import { mathGroup } from "@/app/_features/groups/group-math";
import { physicsGroup } from "@/app/_features/groups/group-physics";
import { insertContentOption } from "@/app/_features/options/insert.content";
import { insertGraphsOption } from "@/app/_features/options/insert.graphs";
import { insertMediaOption } from "@/app/_features/options/insert.media";
import { insertQuestionsOption } from "@/app/_features/options/insert.questions";
import { layoutPageSettingsOption } from "@/app/_features/options/layout.page-settings";
import { paperFontField } from "@/app/_features/fields/field-paper-font";
import { toolQuestionFree } from "@/app/_features/tools/tool-question-free";
import { toolChartStudio } from "@/app/_features/tools/tool-chart-studio";
import type { Subject } from "@/app/_lib/subjects";

// The far-left rail and what the left panel shows for each item. Plain data, like the sections of the old toolbox: the features are
// the same objects, only gathered differently.
//  · "rows": the features of `options`, one row each, under their headings (with the panel's search above);
//  · "shapes": the gallery of shapes; "library": the Library (it has its own search); "find": Find and replace (Ctrl+F, Ctrl+H);
//  · "correction": the stickers and the settings of the correction sheet.
// `when`: the item is in the rail only then (Correction: only while the correction sheet is shown).
// `top`: drawn above the rows: the page thumbnails (Page) or the subject of the exam (Lab).
export type RailItem = {
  id: RailId;
  label: string; // English key
  icon: ReactNode;
  view: "rows" | "shapes" | "library" | "find" | "correction";
  options?: (ctx: Ctx) => Option[];
  top?: "pages" | "subject";
  when?: (ctx: Ctx) => boolean;
  hidden?: boolean; // no button in the rail: its panel opens from elsewhere (Shapes: the drawing bar's "More shapes…"; Find: File menu, Ctrl+F)
};

const icon = (Icon: typeof Shapes) => <Icon size={20} strokeWidth={1.6} />;

// The tools of each subject (Lab): the chosen subject's, or every subject's under its name while the exam is "General".
const SUBJECT_TOOLS: { subject: Subject; features: Feature[] }[] = [
  { subject: "Math", features: mathGroup.features },
  { subject: "Physics", features: physicsGroup.features },
  { subject: "Arabic", features: arabicGroup.features },
  { subject: "French", features: frenchGroup.features },
];

const labOptions = (ctx: Ctx): Option[] =>
  SUBJECT_TOOLS.filter((s) => ctx.shell.subject === "General" || s.subject === ctx.shell.subject).map((s) => ({
    id: `option.lab.${s.subject.toLowerCase()}`,
    label: (t) => t("{subject} tools", { subject: t(s.subject) }),
    features: s.features,
  }));

export const railItems: RailItem[] = [
  { id: "correction", label: "Answer key", icon: icon(ClipboardCheck), view: "correction", when: (ctx) => !!ctx.shell.sheet },
  { id: "fields", label: "Questions", icon: icon(SquareDashed), view: "rows", options: () => [{ ...insertQuestionsOption, label: undefined }] },
  { id: "content", label: "Content", icon: icon(ImageIcon), view: "rows", // (one list, no headings: "Content", "Graphs" and "Media" headed one or three rows each)
    options: () => [{ id: "option.content.all", features: [insertContentOption, insertGraphsOption, insertMediaOption].flatMap((o) => o.features) }] },
  { id: "shapes", label: "Shapes", icon: icon(Shapes), view: "shapes", hidden: true },
  {
    id: "page",
    label: "Page",
    icon: icon(FileText),
    view: "rows",
    top: "pages",
    options: () => [
      {
        id: "option.page.design",
        // (no headings: "Page design" and "Text size" each headed one row)
        // (one row: paper size, margins, border, header and footer together on one screen)
        features: layoutPageSettingsOption.features,
      },
      { id: "option.page.paper-font", features: [paperFontField] },
    ],
  },
  { id: "lab", label: "Lab", icon: icon(FlaskConical), view: "rows", top: "subject", options: labOptions },
  { id: "library", label: "Library", icon: icon(LibraryBig), view: "library" },
  { id: "find", label: "Find", icon: icon(Search), view: "find", hidden: true },
];

export const railItem = (id: RailId) => railItems.find((r) => r.id === id) ?? railItems.find((r) => r.id === "fields")!;

/** The items in the rail now (Correction only while the correction sheet is shown). */
export const railShown = (ctx: Ctx) => railItems.filter((r) => !r.hidden && (!r.when || r.when(ctx)));

/** The item whose panel is on the left: the one chosen, or Fields while the chosen one is out of the rail (Correction, back on the exam). */
export function shownRail(ctx: Ctx): RailItem {
  const item = railItem(ctx.shell.rail);
  return !item.when || item.when(ctx) ? item : railItem("fields");
}

// Tools no longer in a panel whose templates still show for their blocks (a text box selected shows the Free question designs).
const OFF_PANEL: Feature[] = [toolQuestionFree, toolChartStudio];

// Every feature the rail's panels hold (the Lab's of every subject, the kinds folded under a row), to find the one the Templates tab is showing.
export function findRailFeature(id: string | null, ctx: Ctx): Feature | undefined {
  if (!id) return undefined;
  const all = railItems.flatMap((r) => (r.id === "lab" ? SUBJECT_TOOLS.flatMap((s) => s.features) : (r.options?.(ctx).flatMap((o) => o.features) ?? [])));
  return [...all, ...all.flatMap((f) => f.subTools ?? []), ...OFF_PANEL].find((f) => f.id === id);
}
