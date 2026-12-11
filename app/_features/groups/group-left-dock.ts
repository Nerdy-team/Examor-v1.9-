import type { Group } from "@/app/_features/core/types";
import { leftDockPanel } from "@/app/_features/panels/left-dock";

export const leftDockGroup: Group = {
  id: "group.left-dock",
  order: 10,
  className: "flex min-h-0 flex-1 flex-col",
  features: [leftDockPanel],
};
