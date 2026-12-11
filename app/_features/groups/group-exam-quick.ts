import type { Group } from "@/app/_features/core/types";
import { examLanguageButtonPanel } from "@/app/_features/panels/exam-language-button";
import { pointsButtonPanel } from "@/app/_features/panels/points-button";
import { deleteSheetButtonPanel } from "@/app/_features/panels/delete-sheet-button";

// The exam's language and points, on the right of the top bar before Undo / Redo (the buttons hide themselves on the correction
// sheet, which has its own settings; the group stays, it pushes the right side of the bar to the end). On the sheet, the button that
// deletes it takes their place, just left of Undo.
export const examQuickGroup: Group = {
  id: "group.exam-quick",
  order: 45,
  className: "ms-auto flex shrink-0 items-center gap-0.5",
  features: [examLanguageButtonPanel, pointsButtonPanel, deleteSheetButtonPanel],
};
