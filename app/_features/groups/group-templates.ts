import type { Group } from "@/app/_features/core/types";
import { templatesPanel } from "@/app/_features/panels/templates";
import { onLook } from "@/app/_features/rail/lookTab";

// The Templates tab, once a feature was chosen in the left panel.
export const templatesGroup: Group = {
  id: "group.templates",
  order: 12,
  when: (ctx) => onLook(ctx),
  className: "ui-panel-in min-h-0 flex-1 overflow-y-auto",
  features: [templatesPanel],
};
