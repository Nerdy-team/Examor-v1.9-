import type { Bar } from "@/app/_features/core/types";
import { brandLogoPanel } from "@/app/_features/panels/brand-logo";
import { exportGroup } from "@/app/_features/groups/group-export";
import { editGroup } from "@/app/_features/groups/group-edit";
import { fileGroup } from "@/app/_features/groups/group-file";
import { saveGroup } from "@/app/_features/groups/group-save";
import { examQuickGroup } from "@/app/_features/groups/group-exam-quick";
import { titleGroup } from "@/app/_features/groups/group-title";
import { windowGroup } from "@/app/_features/groups/group-window";

// The first row of the window (there is no native title bar): its empty parts move the window,
// and the window buttons sit at its end. No z-index on purpose: the window buttons must be able
// to rise above open dialogs; the menus carry their own z-index.
// Logo, File and Save on the left; the exam's name and save status in the middle; the exam's language and points, Undo / Redo and
// Export & Print on the right.
export const topBar: Bar = {
  id: "bar.top",
  position: "top",
  order: 10,
  dragRegion: true,
  className: "relative flex h-12 shrink-0 items-center gap-1.5 border-b border-line bg-surface px-3",
  features: [brandLogoPanel],
  groups: [fileGroup, saveGroup, titleGroup, examQuickGroup, editGroup, exportGroup, windowGroup],
};
