import type { Bar } from "@/app/_features/core/types";
import { examSummaryGroup } from "@/app/_features/groups/group-exam-summary";
import { leftDockGroup } from "@/app/_features/groups/group-left-dock";

// The left panel: the panel of the rail item chosen, and the exam's status line at its foot. Closed (gone) when the rail item open is
// pressed again, or with Ctrl+[.
export const leftPanelBar: Bar = {
  id: "bar.left-panel",
  position: "left",
  order: 10,
  collapse: { width: 232, minWidth: 200, maxWidth: 440, label: "Tools panel", hide: "Hide tools panel", show: "Show tools panel", hotkey: "Ctrl+[", closedWidth: 0, edgeTab: false },
  className: "flex flex-col bg-subtle",
  groups: [leftDockGroup, examSummaryGroup],
};
