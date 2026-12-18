import type { Group } from "@/app/_features/core/types";
import { hasActiveInspector } from "@/app/_features/groups/group-active-inspector";
import { inspectorPanel } from "@/app/_features/panels/inspector-panel";
import { onLook } from "@/app/_features/rail/lookTab";

// Block / exam properties. Gives way to an inspector opened from the left panel.
export const propertiesGroup: Group = {
  id: "group.properties",
  order: 20,
  when: (ctx) => !onLook(ctx) && !hasActiveInspector(ctx),
  className: "ui-panel-in min-h-0 flex-1 overflow-y-auto",
  features: [inspectorPanel],
};
