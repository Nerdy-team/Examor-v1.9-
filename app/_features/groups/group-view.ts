import type { Group } from "@/app/_features/core/types";
import { modeExamToggle } from "@/app/_features/toggles/mode-exam";
import { modeKeyToggle } from "@/app/_features/toggles/mode-key";

export const viewGroup: Group = {
  id: "group.view",
  order: 60,
  // (beside the zoom, under the page: Workspace's "zoom-start" place)
  slot: "zoom-start",
  className: "floating-bar-shadow ui-glass flex h-10 shrink-0 items-center rounded-[14px] border border-line p-1",
  indicator: "knob",
  features: [modeExamToggle, modeKeyToggle],
};
